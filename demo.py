"""Run a disposable, loopback-only classroom demonstration without SMS billing."""

import os
from tempfile import TemporaryDirectory

if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        os.environ["ETHIO_DATA"] = folder
        os.environ["HTTPS_ONLY"] = "0"
        os.environ.pop("OPENAI_API_KEY", None)
        from app import app, ac

        def simulator(number, message):
            print("SIMULATED SMS (fictional numbers only)", message, flush=True)

        ac.sms = simulator
        app.run(host="127.0.0.1", port=8787)
