"""Driver boundary tests. No provider connection or credentials required."""

import os
import unittest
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
    @patch("storage.ssl.get_default_verify_paths")
    def test_host_ca_and_separate_password(self, paths, connect):
        paths.return_value.cafile = "/etc/ssl/certs/ca-certificates.crt"
        for marker in ("", ":[YOUR-DATABASE-PASSWORD]", ":[YOUR-PASSWORD]"):
            os.environ["DATABASE_URL"] = POOLER.replace("@", marker + "@")
            storage.postgres()
            args = connect.call_args
            self.assertEqual(args.kwargs["sslrootcert"], paths.return_value.cafile)
            self.assertEqual(args.kwargs["sslmode"], "verify-full")
            self.assertEqual(
                args.kwargs["password"], os.environ["SUPABASE_DB_PASSWORD"]
            )
            self.assertNotIn("[YOUR-", args.args[0])

    @patch("storage.psycopg.connect")
    def test_driver_diagnostics_do_not_expose_credentials(self, connect):
        for reason, code in [
            ("Tenant or user not found", "DB-PROJECT"),
            ("password authentication failed for user", "DB-AUTH"),
            ("SSL error: certificate verify failed", "DB-TLS"),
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
                RuntimeError, code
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
