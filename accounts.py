import os, re, secrets, time, sqlite3, json, urllib.request, hmac
import jwt
import storage, psycopg
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from flask import g, request, abort, current_app, jsonify

hasher = PasswordHasher()
# Alternate contact numbers are never authentication aliases.
OWNERS = {"+251928231186": "Kindye Derjew", "+251913490970": "Nahom Zeme"}


def migrate(db):
    db.execute("BEGIN IMMEDIATE")
    cols = {r[1] for r in db.execute("pragma table_info(users)")}
    for col in [
        "phone text",
        "role text",
        "district text",
        "crop text",
        "lang text",
        "approved integer default 0",
        "version integer default 0",
        "answer text",
        "joined integer",
        "recovery text",
    ]:
        if col.split()[0] not in cols:
            db.execute("alter table users add column " + col)
    db.executescript("""
    create table if not exists favorites(owner integer,item integer,primary key(owner,item));
    create table if not exists flags(item integer, reporter integer, reason text, stamp integer,primary key(item,reporter));
    create unique index if not exists phones on users(phone);
    create table if not exists codes(phone text primary key,purpose text,digest text,expires integer,target integer);
    create table if not exists attempts(bucket text,stamp integer);
    create table if not exists logs(actor integer,action text,target integer,stamp integer);
    create table if not exists prices(id integer primary key,crop text,region text,price real,source text,stamp integer);
    create table if not exists diagnoses(owner integer,result text,lang text,stamp integer);
    create table if not exists messages(sender integer,recipient integer,item integer,body text,stamp integer);
    create table if not exists reviews(target integer primary key,available integer);
    create table if not exists submissions(owner integer,ref text,primary key(owner,ref));
    """)


def now():
    return int(time.time())


def phone(name="phone"):
    m = re.fullmatch(r"(?:\+?251|0)([97][0-9]{8})", request.form.get(name, "").strip())
    if not m:
        abort(400, "Use an Ethiopian mobile number")
    return "+251" + m[1]


def pin():
    p = request.form.get("pin", "")
    if not re.fullmatch("[0-9]{4,6}", p):
        abort(400, "Use a 4–6 digit PIN")
    return p


def verify(digest, secret):
    try:
        return bool(digest and hasher.verify(digest, secret))
    except VerificationError:
        return False


def limit(bucket, n):
    q = g.db.execute
    storage.serialize(g.db, 901216)
    q("delete from attempts where stamp<?", (now() - 900,))
    if (
        q(
            "select count(*) as total from attempts where bucket=?", (bucket,)
        ).fetchone()["total"]
        >= n
    ):
        abort(429, "Try again in 15 minutes")
    q("insert into attempts values(?,?)", (bucket, now()))
    g.db.commit()


def identify():
    g.uid = g.me = None
    try:
        claims = jwt.decode(
            request.cookies.get("farm", ""),
            current_app.secret_key,
            algorithms=["HS256"],
            options={"require": ["exp", "sub", "version"]},
        )
    except jwt.InvalidTokenError:
        return
    g.me = g.db.execute(
        "select id,name,admin,role,approved,district,crop,lang from users where id=? and version=?",
        (claims["sub"], claims["version"]),
    ).fetchone()
    if g.me:
        g.uid = g.me["id"]


def signin(user, recovery=None):
    token = jwt.encode(
        dict(sub=str(user["id"]), exp=now() + 43200, version=user["version"]),
        current_app.secret_key,
        algorithm="HS256",
    )
    res = jsonify(ok=True, recovery=recovery)
    res.set_cookie(
        "farm",
        token,
        max_age=43200,
        httponly=True,
        secure=current_app.config["SESSION_COOKIE_SECURE"],
        samesite="Lax",
    )
    return res


def sms(to, message):
    token = os.getenv("AFROMESSAGE_TOKEN")
    if not token:
        abort(503, "SMS is not configured. Contact the site administrator.")
    payload = {"to": to, "message": message}
    for k in ("from", "sender"):
        if os.getenv("AFROMESSAGE_" + k.upper()):
            payload[k] = os.getenv("AFROMESSAGE_" + k.upper())
    req = urllib.request.Request(
        "https://api.afromessage.com/api/send",
        json.dumps(payload).encode(),
        {"Authorization": "Bearer " + token, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            if json.load(r).get("acknowledge") == "success":
                return
    except (OSError, ValueError):
        pass
    abort(503, "Could not deliver SMS. Please retry later.")


def digest(num, code):
    return hmac.digest(
        current_app.secret_key.encode(), (num + code).encode(), "sha256"
    ).hex()


def issue(num, purpose, target):
    code = f"{secrets.randbelow(1000000):06}"
    g.db.execute(
        "insert into codes values(?,?,?,?,?) on conflict(phone) do update set purpose=excluded.purpose,digest=excluded.digest,expires=excluded.expires,target=excluded.target",
        (num, purpose, digest(num, code), now() + 300, target),
    )
    sms(
        num,
        "EthioFarm verification code " + code + ". Valid for 5 minutes. Do not share.",
    )
    g.db.commit()
    return jsonify(purpose=purpose, phone=num)


def log(action, target):
    g.db.execute(
        "insert into logs(actor,action,target,stamp) values(?,?,?,?)",
        (g.uid, action, target, now()),
    )


def auth(action, field):
    q = g.db.execute
    if action == "logout":
        q("update users set version=version+1 where id=?", (g.uid,))
        g.db.commit()
        res = jsonify(ok=True)
        res.delete_cookie("farm")
        return res
    num = phone()
    limit("ip" + str(request.remote_addr), 60)
    limit(action + num, 3 if action in ("otp", "review", "assist") else 6)
    storage.serialize(g.db, 901215)
    user = q("select * from users where phone=?", (num,)).fetchone()
    if action == "login":
        if not user or not verify(user["password"], pin()):
            abort(401, "Invalid phone or PIN")
        return signin(user)
    if action == "review":
        if not user or not verify(user["answer"], field("answer").casefold()):
            abort(403, "Unable to verify answer")
        q(
            "insert into reviews values(?,?) on conflict do nothing",
            (user["id"], now() + 86400),
        )
        sms(
            num,
            "EthioFarm recovery review requested. Contact your cooperative if this was not you.",
        )
        log("recovery review", user["id"])
        g.db.commit()
        return jsonify(ok=True)
    if action == "assist":
        if num in OWNERS:
            abort(403)
        if not g.me or not g.me["admin"]:
            abort(403)
        target = q("select * from users where id=?", (field("id"),)).fetchone()
        if not target or target["admin"] or user:
            abort(403, "Choose a new unused number for a non-admin member")
        review = q(
            "select available from reviews where target=?", (target["id"],)
        ).fetchone()
        if review and review["available"] > now():
            abort(403, "Wait for the 24-hour review period")
        log("in-person recovery approval", target["id"])
        return issue(num, "assist", target["id"])
    if action == "otp":
        purpose = field("purpose")
        if purpose not in ("register", "recover"):
            abort(400)
        if (purpose == "register") == bool(user):
            abort(409, "Check registration status and phone number")
        return issue(num, purpose, user["id"] if user else None)
    record = q("select * from codes where phone=?", (num,)).fetchone()
    if (
        not record
        or record["expires"] <= now()
        or not hmac.compare_digest(record["digest"], digest(num, field("code", 6)))
    ):
        abort(400, "Invalid or expired code")
    q("delete from codes where phone=?", (num,))
    hashed = hasher.hash(pin())
    if record["purpose"] == "register":
        role = field("role")
        if role not in ("farmer", "buyer", "feed_trader"):
            abort(400)
        admin = int(num in OWNERS)
        name = OWNERS.get(num) or field("name", 32)
        if not admin and name.casefold() in {n.casefold() for n in OWNERS.values()}:
            abort(409, "This display name belongs to a website owner")
        answer = field("answer", optional=True)
        try:
            q(
                "insert into users(name,password,admin,phone,role,district,crop,lang,approved,answer,joined) values(?,?,?,?,?,?,?,?,?,?,?)",
                (
                    name,
                    hashed,
                    admin,
                    num,
                    role,
                    field("district", optional=True),
                    field("crop", optional=True),
                    field("lang", 3),
                    admin,
                    hasher.hash(answer.casefold()) if answer else None,
                    now(),
                ),
            )
        except (sqlite3.IntegrityError, psycopg.IntegrityError):
            abort(409, "Choose a different display name or phone")
    else:
        target = record["target"]
        if user and user["id"] != target:
            abort(409)
        q(
            "update users set password=?,phone=?,version=version+1 where id=?",
            (hashed, num, target),
        )
        q("delete from codes where target=?", (target,))
        q("delete from reviews where target=?", (target,))
        log("PIN reset", target)
    profile = q("select * from users where phone=?", (num,)).fetchone()
    g.db.commit()
    return signin(profile)


def rows(sql, *params):
    return [dict(r) for r in g.db.execute(sql, params)]


def extra():
    data = dict(prices=rows("select * from prices order by stamp desc limit 100"))
    if g.me:
        data.update(
            saved=[
                x["item"]
                for x in rows("select item from favorites where owner=?", g.uid)
            ],
            history=rows(
                "select * from diagnoses where owner=? order by stamp desc limit 20",
                g.uid,
            ),
            messages=rows(
                "select messages.*,users.name,title from messages join users on sender=users.id join items on item=items.id where sender=? or recipient=? order by stamp desc limit 100",
                g.uid,
                g.uid,
            ),
        )
        if g.me["admin"]:
            data.update(
                flags=rows(
                    "select flags.*,title from flags join items on items.id=flags.item order by stamp desc limit 100"
                ),
                members=rows(
                    "select id,name,phone,role,district,approved,admin,available from users left join reviews on users.id=target"
                ),
                audit=rows("select * from logs order by stamp desc limit 100"),
            )
    return data
