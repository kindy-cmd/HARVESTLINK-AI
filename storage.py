"""Server-only connections. A configured PostgreSQL deployment never falls back to SQLite."""

import atexit
import os
import sqlite3
import ssl
import tempfile
from functools import cache
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

SUPABASE_ROOTS = Path(__file__).resolve().parent / "certs" / "supabase-roots.pem"


@cache
def _pooler_bundle(system_ca):
    """libpq takes one CA file. Merge the two trust stores once per process."""
    if not system_ca:
        return str(SUPABASE_ROOTS)
    try:
        folder = tempfile.TemporaryDirectory(prefix="ethiofarm-db-")
        atexit.register(folder.cleanup)
        bundle = Path(folder.name) / "roots.pem"
        bundle.write_bytes(
            Path(system_ca).read_bytes() + b"\n" + SUPABASE_ROOTS.read_bytes()
        )
        return str(bundle)
    except OSError:
        raise RuntimeError(
            "DB-TLS-FILE: Cannot prepare the database CA bundle."
        ) from None


def _root_cert(pooler):
    # An explicit trust policy takes precedence, even for Supabase.
    if override := os.getenv("PGSSLROOTCERT"):
        return override
    # The libpq wheel can use different OpenSSL defaults from the OS.
    system_ca = ssl.get_default_verify_paths().cafile
    if not system_ca and Path("/etc/ssl/certs/ca-certificates.crt").is_file():
        system_ca = "/etc/ssl/certs/ca-certificates.crt"
    if pooler:
        return _pooler_bundle(system_ca)
    return system_ca or "system"


def _connection_error(error):
    """Map driver errors to fixed messages. A raw error can contain the DSN."""
    detail = str(error).lower()
    if "tenant or user not found" in detail or "tenant not found" in detail:
        return "DB-PROJECT: Copy the Session pooler URI for this Supabase project again. Check username and region."
    if (
        "password authentication failed" in detail
        or "invalid password" in detail
        or error.sqlstate == "28P01"
    ):
        return "DB-AUTH: Check SUPABASE_DB_PASSWORD against the project's database password. Use the raw value."
    if "no password supplied" in detail:
        return "DB-PASSWORD: Set SUPABASE_DB_PASSWORD in Render."
    if "does not match host name" in detail or "hostname mismatch" in detail:
        return (
            "DB-TLS-HOST: Check the exact hostname in the Supabase Session pooler URI."
        )
    if "root certificate file" in detail or "could not read root certificate" in detail:
        return "DB-TLS-FILE: Check PGSSLROOTCERT and CA file permissions."
    if "certificate verify failed" in detail or "unknown ca" in detail:
        return "DB-TLS-CA: Check the provider's current root certificates and PGSSLROOTCERT."
    if any(
        term in detail
        for term in (
            "could not translate",
            "failed to resolve",
            "name or service not known",
            "name resolution",
        )
    ):
        return "DB-DNS: Check the hostname in the Supabase Session pooler URI."
    if (
        "too many connections" in detail
        or "max client" in detail
        or "maxclients" in detail
    ):
        return "DB-LIMIT: Session pooler connections exhausted. Check active database clients."
    if "timeout" in detail or "timed out" in detail:
        return "DB-TIMEOUT: Check project availability, pooler port 5432 and network restrictions."
    if "refused" in detail or "unreachable" in detail:
        return "DB-NETWORK: Check project availability and the IPv4 Session pooler endpoint."
    if (
        "eof detected" in detail
        or "closed unexpectedly" in detail
        or "reset by peer" in detail
    ):
        return "DB-DISCONNECT: Check the Supabase pooler logs and project health."
    if "certificate" in detail or "ssl error" in detail or "tls" in detail:
        return "DB-TLS: Check Supabase pooler logs for a TLS handshake failure. Keep verification enabled."
    if isinstance(error, psycopg.ProgrammingError):
        return "DB-URI: Use the full postgresql:// Session pooler URI in DATABASE_URL."
    return "DB-CONNECT: Check the project status and database logs in Supabase."


def postgres():
    uri = os.environ["DATABASE_URL"].strip()
    for placeholder in (
        "[YOUR-DATABASE-PASSWORD]",
        "[YOUR-PASSWORD]",
        "[YOUR_PASSWORD]",
    ):
        uri = uri.replace(placeholder, "")
    if not uri.startswith(("postgresql://", "postgres://")):
        raise RuntimeError("DB-URI: DATABASE_URL must be a PostgreSQL connection URI.")
    options = {}
    try:
        params = psycopg.conninfo.conninfo_to_dict(uri)
        host = params.get("host", "")
        pooler = host.lower().endswith(".pooler.supabase.com") and "," not in host
        if pooler:
            role, _, project = params.get("user", "").rpartition(".")
            if params.get("port", "5432") != "5432" or not role or not project:
                raise RuntimeError(
                    "DB-POOLER: Copy the Supabase Session pooler URI with its project username and port 5432."
                )
            if not (os.getenv("SUPABASE_DB_PASSWORD") or params.get("password")):
                raise RuntimeError("DB-PASSWORD: Set SUPABASE_DB_PASSWORD in Render.")
        # Only local Unix sockets skip TLS.
        if not (host.startswith("/") and not params.get("hostaddr")):
            options.update(sslmode="verify-full", sslrootcert=_root_cert(pooler))
        if password := os.getenv("SUPABASE_DB_PASSWORD"):
            options["password"] = password
        return psycopg.connect(
            uri,
            **options,
            row_factory=dict_row,
            connect_timeout=10,
            prepare_threshold=None,
        )
    except psycopg.Error as error:
        raise RuntimeError(_connection_error(error)) from None
    except ValueError:
        raise RuntimeError("DB-URI: Check the Session pooler URI format.") from None


def initialize():
    with postgres() as conn:
        conn.execute("select pg_advisory_xact_lock(901214)")
        conn.execute(Path(__file__).with_name("postgres.sql").read_text())


class Postgres:
    def __init__(self):
        self.conn = postgres()
        self.conn.execute("set search_path = ethiofarm, pg_catalog")
        self.conn.commit()

    def execute(self, sql, params=()):
        # Both backends share fixed application SQL with ? value placeholders.
        return self.conn.execute(sql.replace("?", "%s"), params or None)

    def commit(self):
        self.conn.commit()

    def close(self):
        self.conn.close()


def connect(folder):
    if os.getenv("DATABASE_URL"):
        return Postgres()
    db = sqlite3.connect(folder / "farm.db", timeout=10)
    db.row_factory = sqlite3.Row
    return db


def serialize(db, scope):
    """Serialize competing confirmations / counteroffers until commit."""
    if isinstance(db, Postgres):
        db.execute("select pg_advisory_xact_lock(?)", (scope,))
    else:
        db.execute("begin immediate")


def insert_id(db, sql, values):
    if isinstance(db, Postgres):
        return db.execute(sql + " returning id", values).fetchone()["id"]
    return db.execute(sql, values).lastrowid
