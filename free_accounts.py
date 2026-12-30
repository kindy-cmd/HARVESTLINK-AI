"""Password accounts for the no-SMS deployment. No phone claims from public signup."""

import os
import secrets
import sqlite3

import psycopg
from flask import abort, g, jsonify, request

import accounts as ac
import storage

# The secret belongs to one owner, is never a password, and works for initial setup only.
INVITES = {"+251928231186": "KINDYE_SETUP_CODE", "+251913490970": "NAHOM_SETUP_CODE"}


def password():
    value = request.form.get("password", "")
    if len(value) < 10 or len(value) > 128 or not value.strip():
        abort(400, "Use a password of 10 to 128 characters.")
    return value


def owner_identity(name):
    for num, key in INVITES.items():
        if ac.OWNERS.get(num, "").casefold() == name.casefold():
            return num, key
    return None, None


def enrollment(name, code):
    num, key = owner_identity(name)
    if not num:
        if code:
            abort(400, "Choose the owner name that matches this setup code.")
        return None
    expected = os.getenv(key, "")
    other = next(v for v in INVITES.values() if v != key)
    if (
        len(expected) < 32
        or expected == os.getenv(other)
        or not secrets.compare_digest(expected.encode(), code.encode())
    ):
        abort(403, "Owner setup requires a unique private activation code.")
    return num


def auth(action, field):
    if action == "logout":
        return ac.auth(action, field)
    if action not in ("join", "signin", "restore"):
        abort(404)
    name = field("name", 32)
    if any(ord(c) < 32 for c in name):
        abort(400)
    # Use a canonical username across the browser, PostgreSQL and SQLite.
    ac.limit("password:" + name.casefold(), 8)
    ac.limit("password-ip:" + str(request.remote_addr), 60)
    db = g.db
    q = db.execute
    storage.serialize(db, 901215)
    row = q("select * from users where lower(name)=lower(?)", (name,)).fetchone()
    pw = password()
    if action == "signin":
        if not row or not ac.verify(row["password"], pw):
            abort(401, "Check your username and password.")
        return ac.signin(row)
    recovery = secrets.token_urlsafe(20)
    digest = ac.digest("recovery:", recovery)
    if action == "join":
        role = field("role")
        if role not in ("farmer", "buyer", "feed_trader"):
            abort(400)
        num = enrollment(name, field("activation", 128, True))
        if row:
            abort(409, "Username is already in use.")
        admin = int(bool(num))
        if num:
            name = ac.OWNERS[num]
        try:
            q(
                """insert into users(name,password,admin,phone,role,district,crop,lang,approved,recovery,joined)
                values(?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    name,
                    ac.hasher.hash(pw),
                    admin,
                    num,
                    role,
                    field("district", optional=True),
                    field("crop", optional=True),
                    field("lang", 3),
                    admin,
                    digest,
                    ac.now(),
                ),
            )
        except (sqlite3.IntegrityError, psycopg.IntegrityError):
            abort(409, "Account already exists.")
    else:
        test = ac.digest("recovery:", field("recovery", 100))
        if (
            not row
            or not row["recovery"]
            or not secrets.compare_digest(row["recovery"], test)
        ):
            abort(403, "Check your username and recovery code.")
        q(
            "update users set password=?,recovery=?,version=version+1 where id=?",
            (ac.hasher.hash(pw), digest, row["id"]),
        )
    profile = q("select * from users where lower(name)=lower(?)", (name,)).fetchone()
    ac.log(
        (
            "password reset"
            if action == "restore"
            else ("owner activated" if profile["admin"] else "member registered")
        ),
        profile["id"],
    )
    db.commit()
    return ac.signin(profile, recovery)
