"""Driver boundary tests. No provider connection or credentials required."""

import hashlib
import os
import ssl
import unittest
from pathlib import Path
from unittest.mock import patch

import psycopg
import storage

POOLER = (
    "postgresql://postgres.project@aws-1-eu-west-1.pooler.supabase.com:5432/postgres"
)


@patch.dict(
    os.environ,
    DATABASE_URL=POOLER,
    SUPABASE_DB_PASSWORD="not-real:/?#@pass",
    PGSSLROOTCERT="",
)
class DatabaseStartup(unittest.TestCase):
    @patch("storage.psycopg.connect")
    def test_pooler_ca_and_separate_password(self, connect):
        for marker in ("", ":[YOUR-DATABASE-PASSWORD]", ":[YOUR-PASSWORD]"):
            os.environ["DATABASE_URL"] = POOLER.replace("@", marker + "@")
            storage.postgres()
            args = connect.call_args
            self.assertEqual(args.kwargs["sslmode"], "verify-full")
            self.assertEqual(
                args.kwargs["password"], os.environ["SUPABASE_DB_PASSWORD"]
            )
            self.assertNotIn("[YOUR-", args.args[0])

        bundle = args.kwargs["sslrootcert"]
        ctx = ssl.create_default_context(cafile=bundle)
        fingerprints = {hashlib.sha256(c).hexdigest() for c in ctx.get_ca_certs(True)}
        self.assertTrue(
            {
                "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
                "5f9b77951a7aa1303f9b58eea9bfa89e358cfdc15f9786ff10d4930a722c9ae2",
            }.issubset(fingerprints)
        )
        self.assertEqual(
            storage.SUPABASE_ROOTS.read_bytes().count(b"BEGIN CERTIFICATE"), 2
        )
        if system_ca := ssl.get_default_verify_paths().cafile:
            self.assertIn(Path(system_ca).read_bytes(), Path(bundle).read_bytes())
        self.assertEqual(storage._pooler_bundle(None), str(storage.SUPABASE_ROOTS))

    @patch("storage.psycopg.connect")
    @patch("storage.ssl.get_default_verify_paths")
    def test_pooler_roots_are_scoped_and_override_is_preserved(self, paths, connect):
        paths.return_value.cafile = "/system.pem"
        with patch.dict(
            os.environ, DATABASE_URL=POOLER.replace(".com", ".com.example")
        ):
            storage.postgres()
            self.assertEqual(connect.call_args.kwargs["sslrootcert"], "/system.pem")
        with patch.dict(os.environ, PGSSLROOTCERT="/private.pem"):
            storage.postgres()
            self.assertEqual(connect.call_args.kwargs["sslrootcert"], "/private.pem")
            self.assertEqual(connect.call_args.kwargs["sslmode"], "verify-full")

    @patch("storage.psycopg.connect")
    def test_driver_diagnostics_do_not_expose_credentials(self, connect):
        for reason, code in [
            ("Tenant or user not found", "DB-PROJECT"),
            ("password authentication failed for user", "DB-AUTH"),
            ("SSL error: certificate verify failed", "DB-TLS-CA"),
            ("server certificate does not match host name", "DB-TLS-HOST"),
            ("root certificate file does not exist", "DB-TLS-FILE"),
            ("SSL error: unexpected eof detected", "DB-DISCONNECT"),
            ("SSL error: handshake failure", "DB-TLS"),
            ("failed to resolve host", "DB-DNS"),
            ("timeout expired", "DB-TIMEOUT"),
            ("connection refused", "DB-NETWORK"),
            ("MaxClientsInSessionMode", "DB-LIMIT"),
            ("unexpected error", "DB-CONNECT"),
        ]:
            connect.side_effect = psycopg.OperationalError(
                reason + " " + POOLER + " " + os.environ["SUPABASE_DB_PASSWORD"]
            )
            with self.subTest(reason=reason), self.assertRaisesRegex(
                RuntimeError, f"^{code}:"
            ) as err:
                storage.postgres()
            self.assertNotIn(POOLER, str(err.exception))
            self.assertNotIn(os.environ["SUPABASE_DB_PASSWORD"], str(err.exception))

    @patch("storage.psycopg.connect")
    def test_wrong_settings_stop_before_network(self, connect):
        for uri, code in [
            ("https://example.supabase.co", "DB-URI"),
            (POOLER.replace("5432", "6543"), "DB-POOLER"),
            (POOLER.replace("postgres.project", "postgres"), "DB-POOLER"),
            (POOLER, "DB-PASSWORD"),
        ]:
            with patch.dict(os.environ, DATABASE_URL=uri, SUPABASE_DB_PASSWORD=""):
                with self.assertRaisesRegex(RuntimeError, code):
                    storage.postgres()
        connect.assert_not_called()
