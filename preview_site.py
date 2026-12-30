"""Existing Render entry point. Never attach sample roles to a shared database."""

import os

if os.environ.get("DATABASE_URL"):
    if len(os.getenv("SESSION_SECRET", "")) < 32:
        raise RuntimeError(
            "Set SESSION_SECRET to a random value with at least 32 characters"
        )
    os.environ["HTTPS_ONLY"] = "1"
    os.environ["FREE_ACCOUNTS"] = "1"
    # No paid fallbacks on this service.
    for key in ("AFROMESSAGE_TOKEN", "OPENAI_API_KEY"):
        os.environ.pop(key, None)
    from app import app
else:
    from sandbox_site import app
