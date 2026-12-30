"""Temporary phone testing only. Never use the production data directory."""

import os
import secrets
import shutil
from tempfile import TemporaryDirectory

from flask import abort, g, request, session

storage = TemporaryDirectory(prefix="ethiofarm-preview-")
os.environ["ETHIO_DATA"] = storage.name
for key in (
    "OPENAI_API_KEY",
    "AFROMESSAGE_TOKEN",
    "DATABASE_URL",
    "GEMINI_API_KEY",
    "SESSION_SECRET",
    "FREE_ACCOUNTS",
):
    os.environ.pop(key, None)

from app import app, database, root, ac

if root.resolve() != __import__("pathlib").Path(storage.name).resolve():
    raise RuntimeError("Preview must be started in its own process")

import sqlite3

with sqlite3.connect(database) as seed:
    seed.executemany(
        "insert into users(name,role,admin,approved,lang,district) values(?,?,?,?,'en','Adama')",
        [
            ("Farmer", "farmer", 0, 1),
            ("Buyer", "buyer", 0, 1),
            ("Admin", "farmer", 1, 1),
            ("Feed trader", "feed_trader", 0, 0),
        ],
    )
    seed.execute(
        "insert into items(owner,title,town,kind,kg,price,notes) values(1,'Demo maize','Adama','Crops',200,52,'Sample listing for negotiation practice')"
    )
    seed.execute(
        "insert into items(owner,title,town,kind,kg,price,notes) values(1,'Demo straw','Adama','Feed',80,10,'Sample feed listing')"
    )


def sandbox():
    if "sandbox" not in session:
        if request.path != "/api" or request.method != "GET":
            abort(403)
        if sum(1 for p in root.iterdir() if p.is_dir()) >= 200:
            abort(503)
        session["sandbox"] = secrets.token_hex(16)
        folder = root / session["sandbox"]
        folder.mkdir()
        shutil.copyfile(database, folder / "farm.db")
    folder = root / session["sandbox"]
    if request.method == "POST":
        action = request.path.rsplit("/", 1)[-1]
        if action not in (
            "logout",
            "sample",
            "message",
            "price",
            "unprice",
            "approve",
            "revoke",
            "sell",
            "remove",
            "offer",
            "accept",
            "counter",
            "decline",
        ):
            abort(403)
        if (
            action == "sell"
            and sum(p.stat().st_size for p in root.glob("*/*.jpg")) > 100_000_000
        ):
            abort(413)
    return folder


app.config["TEST_FOLDER"] = sandbox


@app.post("/api/sample")
def sample():
    user = g.db.execute(
        "select * from users where id=?", (request.form.get("id"),)
    ).fetchone()
    if not user:
        abort(404)
    return ac.signin(user)
