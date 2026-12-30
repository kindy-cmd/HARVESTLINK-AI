"""Server-only connections. A configured PostgreSQL deployment never falls back to SQLite."""

import os
import sqlite3
from pathlib import Path
import psycopg
from psycopg.rows import dict_row


def postgres():
    uri = (
        os.environ["DATABASE_URL"]
        .strip()
        .replace("[YOUR-PASSWORD]", "")
        .replace("[YOUR_PASSWORD]", "")
    )
    options = {}
    if not uri.startswith("postgresql:///"):
        options.update(sslmode="verify-full", sslrootcert="system")
    if password := os.getenv("SUPABASE_DB_PASSWORD"):
        options["password"] = password
    try:
        conn = psycopg.connect(
            uri,
            **options,
            row_factory=dict_row,
            connect_timeout=10,
            prepare_threshold=None,
        )
    except (psycopg.Error, ValueError):
        raise RuntimeError(
            "Database connection failed. Check the Session pooler URI, password, TLS and project availability."
        ) from None
    return conn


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
