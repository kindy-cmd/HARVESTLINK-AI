"""Run a disposable, loopback-only classroom demonstration without SMS billing."""

import os
from tempfile import TemporaryDirectory

if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        os.environ["ETHIO_DATA"] = folder
        os.environ["HTTPS_ONLY"] = "0"
        for key in (
            "DATABASE_URL",
            "SESSION_SECRET",
            "GEMINI_API_KEY",
            "OPENAI_API_KEY",
            "FREE_ACCOUNTS",
        ):
            os.environ.pop(key, None)
        from app import app, ac

        def simulator(number, message):
            print("SIMULATED SMS (fictional numbers only)", message, flush=True)

        ac.sms = simulator
        app.run(host="127.0.0.1", port=8787)
