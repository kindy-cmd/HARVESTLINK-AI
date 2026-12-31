# Supabase database certificates

`supabase-roots.pem` contains the two production public root certificates from
[Supabase CLI for Linux x64, version 3.8.0](https://www.npmjs.com/package/@supabase/cli-linux-x64/v/3.8.0)
under the [MIT license](LICENSE). The CLI archive was checked against the npm
registry's SHA-512 integrity value. The staging and localhost certificates are excluded.

Both roots have the common name `Supabase Root 2021 CA`. Their DER SHA-256
fingerprints distinguish the two keys.

| Issued | Expires | SHA-256 |
| --- | --- | --- |
| 2021-04-28 | 2031-04-26 | `807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa` |
| 2025-09-03 | 2035-09-01 | `5f9b77951a7aa1303f9b58eea9bfa89e358cfdc15f9786ff10d4930a722c9ae2` |

EthioFarm adds these roots to the OS trust bundle only for a single
`*.pooler.supabase.com` database host. It verifies both the chain and hostname.
No system trust settings are modified. An explicit `PGSSLROOTCERT` overrides this bundle.

When Supabase rotates its roots, verify the new certificates against the
official provider distribution and update the bundle, fingerprints and tests together.
