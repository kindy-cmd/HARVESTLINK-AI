import io, os, tempfile, unittest
from unittest.mock import patch
from PIL import Image

temp = tempfile.TemporaryDirectory()
os.environ["ETHIO_DATA"] = temp.name
for key in (
    "DATABASE_URL",
    "SUPABASE_DB_PASSWORD",
    "SESSION_SECRET",
    "GEMINI_API_KEY",
    "GEMINI_ADULT_PILOT",
    "FREE_ACCOUNTS",
    "HTTPS_ONLY",
    "AFROMESSAGE_TOKEN",
    "OPENAI_API_KEY",
):
    os.environ.pop(key, None)
if os.getenv("ETHIO_TEST_PG"):
    assert os.environ["ETHIO_TEST_PG"].startswith("postgresql:///ethio_test_")
    os.environ["DATABASE_URL"] = os.environ["ETHIO_TEST_PG"]
from app import app


def post(client, action, expected=200, **data):
    r = client.post("/api/" + action, data=data, headers={"X-EthioFarm": "1"})
    assert r.status_code == expected, (action, r.status_code, r.data)


def state(client):
    return client.get("/api").json


def image():
    buf = io.BytesIO()
    Image.new("RGB", (100, 100), "green").save(buf, "PNG")
    buf.seek(0)
    return buf, "leaf.png"


class Farm(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        owners = patch(
            "accounts.OWNERS", {"+251912345670": "test0", "+251912345671": "test1"}
        )
        owners.start()
        cls.addClassCleanup(owners.stop)
        cls.users = [app.test_client() for _ in range(4)]
        for i, c in enumerate(cls.users):
            with patch("accounts.sms") as sms:
                phone = f"091234567{i}"
                post(c, "otp", phone=phone, purpose="register")
                assert sms.call_args.args[0] == "+251" + phone[1:]
                code = sms.call_args.args[1].split()[3].strip(".")
                post(
                    c,
                    "verify",
                    phone=phone,
                    code=code,
                    pin="654321",
                    role="buyer" if i == 3 else "farmer",
                    name="test" + str(i),
                    lang="en",
                )
        post(cls.users[2], "sell", 403)
        post(cls.users[0], "approve", id=3)

    def test_recovery(self):
        client = app.test_client()
        with patch("accounts.sms") as sms:
            post(client, "otp", purpose="recover", phone="0912345673")
            code = sms.call_args.args[1].split()[3].strip(".")
            post(client, "verify", phone="+251912345673", pin="9876", code=code)
            post(client, "verify", 400, phone="+251912345673", pin="1234", code=code)
        self.assertIsNone(state(self.users[3])["me"])
        post(self.users[3], "login", phone="0912345673", pin="9876")

    def test_prices(self):
        a, b, s, c = self.users
        post(c, "price", 403)
        post(a, "price", crop="Teff", region="Jimma", source="Test", price="130")
        self.assertEqual(state(c)["prices"][0]["price"], 130)
        self.assertNotIn("members", state(c))
        post(a, "unprice", id=state(c)["prices"][0]["id"])

    def test_messages(self):
        a, b, s, c = self.users
        i = self.listing()
        post(c, "message", recipient=3, id=i, body="Hello")
        post(s, "message", recipient=4, id=i, body="Hi")
        self.assertEqual(len(state(c)["messages"]), 2)
        self.assertFalse(state(a)["messages"])
        post(s, "remove", id=i)

    @patch("accounts.sms")
    def test_sim_change(self, sms):
        member = app.test_client()
        old = "0712000000"
        new = "0712000001"

        def code():
            return sms.call_args.args[1].split()[3].strip(".")

        post(member, "otp", phone=old, purpose="register")
        post(
            member,
            "verify",
            phone=old,
            code=code(),
            name="review",
            role="farmer",
            lang="om",
            pin="4321",
            answer="private",
        )
        uid = state(member)["me"]["id"]
        other = app.test_client()
        post(other, "review", phone=old, answer="private")
        post(self.users[1], "assist", 403, phone=new, id=uid)
        import time

        with patch("accounts.now", return_value=int(time.time()) + 86405):
            post(self.users[1], "assist", phone=new, id=uid)
            post(other, "verify", phone=new, code=code(), pin="8754")
        self.assertIsNone(state(member)["me"])
        self.assertEqual(state(other)["me"]["id"], uid)

    @patch("accounts.sms")
    def test_expiry(self, sms):
        client = app.test_client()
        num = "0712121212"
        post(client, "otp", phone=num, purpose="register")
        code = sms.call_args.args[1].split()[3].strip(".")
        import time

        with patch("accounts.now", return_value=int(time.time()) + 301):
            post(client, "verify", 400, phone=num, code=code, pin="8124")

    def test_roles(self):
        self.assertEqual([state(c)["me"]["admin"] for c in self.users], [1, 1, 0, 0])
        c = app.test_client()
        post(c, "otp", 409, phone="0912345670", purpose="register")
        post(c, "login", phone="0912345670", pin="654321")
        self.assertEqual(state(c)["me"]["admin"], 1)
        post(c, "logout")
        post(self.users[0], "login", phone="0912345670", pin="654321")
        post(c, "sell", 401)

    def listing(self):
        seller = self.users[2]
        post(
            seller,
            "sell",
            title="Straw",
            town="Jimma",
            kind="Feed",
            price="11",
            kg="50",
            photo=image(),
        )
        item = state(seller)["items"][0]
        with seller.get("/photos/" + item["image"]) as r:
            self.assertEqual(r.mimetype, "image/jpeg")
        return item["id"]

    def test_moderation(self):
        i = self.listing()
        post(self.users[3], "remove", 403, id=i)
        post(self.users[1], "remove", id=i)

    def test_trade(self):
        a, b, s, c = self.users
        i = self.listing()
        post(c, "offer", id=i, price=9, contact="buyer")
        post(b, "offer", id=i, price=8, contact="other")
        self.assertFalse(state(a)["offers"])
        o = state(c)["offers"][0]["id"]
        post(c, "accept", 403, id=o)
        post(s, "counter", id=o, price=10, response="seller")
        post(c, "accept", id=o)
        self.assertEqual(state(c)["offers"][0]["status"], "Accepted")
        self.assertEqual(state(b)["offers"][0]["status"], "Declined")
        self.assertFalse(state(a)["items"])
        post(b, "offer", 400, id=i, price=8, contact="other")

    @patch("app.urllib.request.urlopen")
    @patch.dict(os.environ, OPENAI_API_KEY="unit-test")
    def test_photo(self, api):
        api.return_value.__enter__.return_value.read.return_value = (
            b'{"choices":[{"message":{"content":"unclear"}}]}'
        )
        post(self.users[0], "scan", photo=image())
        api.assert_called_once()


class OwnerAccess(unittest.TestCase):
    @patch("accounts.sms")
    def test_owners_only(self, sms):
        for phone, name in [
            ("0987404108", None),
            ("0928231186", "Kindye Derjew"),
            ("0913490970", "Nahom Zeme"),
        ]:
            c = app.test_client()
            post(c, "otp", phone=phone, purpose="register")
            code = sms.call_args.args[1].split()[3].strip(".")
            post(
                c,
                "verify",
                phone=phone,
                code=code,
                pin="6234",
                name="Other",
                role="farmer",
                lang="en",
            )
            me = state(c)["me"]
            self.assertEqual(me["admin"], int(bool(name)))
            self.assertEqual(me["name"], name or "Other")


class Pilot(unittest.TestCase):
    def setUp(self):
        self.free = patch.dict(app.config, FREE_ACCOUNTS=True)
        self.free.start()
        self.addCleanup(self.free.stop)
        self.codes = patch.dict(
            os.environ, KINDYE_SETUP_CODE="K" * 32, NAHOM_SETUP_CODE="N" * 32
        )
        self.codes.start()
        self.addCleanup(self.codes.stop)
        self.seller = app.test_client()
        self.buyer = app.test_client()

    def register(self, client, name, role="farmer", **kwargs):
        return client.post(
            "/api/join",
            headers={"X-EthioFarm": "1"},
            data=dict(
                name=name, role=role, lang="en", password="secret-password", **kwargs
            ),
        )

    def test_status(self):
        status = self.buyer.get("/status")
        self.assertEqual(status.status_code, 200)
        self.assertEqual(
            status.json["mode"], "shared" if os.getenv("DATABASE_URL") else "local"
        )
        self.assertEqual(status.json["gemini"], "off")
        self.assertEqual(
            status.json["leaf_models"],
            dict(
                potato="Husain MobileNetV2",
                maize="CropGuard",
                pepper="CropGuard",
                tomato="CropGuard",
            ),
        )
        self.assertNotIn("users", status.json)

    @patch("urllib.request.urlopen")
    def test_private_leaf_screening(self, outbound):
        self.assertEqual(self.seller.get("/status").json["crop_doctor"], "CropGuard")
        self.assertEqual(state(self.seller)["ai"], "CropGuard")
        with patch("accounts.OWNERS", {"097": "Leaf owner"}), patch(
            "free_accounts.INVITES",
            {"097": "KINDYE_SETUP_CODE", "098": "NAHOM_SETUP_CODE"},
        ):
            self.register(self.seller, "Leaf owner", activation="K" * 32)
        params = dict(crop="maize", lang="en", consent="yes")
        post(self.buyer, "diagnose", 401, **params)
        self.register(self.buyer, "Another farmer")
        post(self.buyer, "diagnose", 403, **params)
        for change in [dict(consent=""), dict(crop="teff"), dict(lang="xx")]:
            post(self.seller, "diagnose", 400, **(params | change))
        post(
            self.seller,
            "diagnose",
            400,
            photo=(io.BytesIO(b"not an image"), "bad.jpg"),
            **params,
        )
        retry = self.seller.post(
            "/api/diagnose",
            headers={"X-EthioFarm": "1"},
            data=dict(photo=image(), **params),
        )
        self.assertEqual(retry.status_code, 200)
        self.assertFalse(retry.json["matched"])
        self.assertEqual(retry.json["reason"], "small")
        self.assertIn("too small", retry.json["result"])
        for reason in ("uncertain", "disagree"):
            with patch("cropguard.screen", return_value=(None, reason)):
                response = self.seller.post(
                    "/api/diagnose",
                    headers={"X-EthioFarm": "1"},
                    data=dict(params, crop="potato", photo=image()),
                )
            self.assertEqual(response.status_code, 200)
            self.assertFalse(response.json["matched"])
            self.assertEqual(response.json["reason"], reason)
            self.assertIn("Potato field guide", response.json["result"])
            self.assertIn("early blight", response.json["result"])
            self.assertIn("late blight", response.json["result"])
            self.assertNotIn("Possible match", response.json["result"])
        self.assertFalse(state(self.seller)["history"])
        with patch("cropguard.screen", return_value=(8, None)):
            post(self.seller, "diagnose", photo=image(), **params)
        result = state(self.seller)["history"][0]
        self.assertIn("Common rust", result["result"])
        self.assertEqual(set(result), {"owner", "result", "lang", "stamp"})
        self.assertFalse(state(self.buyer)["history"])
        post(self.seller, "eraseHistory")
        self.assertFalse(state(self.seller)["history"])
        with self.assertLogs(app.logger, level="ERROR"), patch(
            "cropguard.screen", side_effect=RuntimeError
        ):
            post(
                self.seller,
                "diagnose",
                503,
                **(params | dict(crop="potato", photo=image())),
            )
        self.assertFalse(state(self.seller)["history"])
        with patch.dict(os.environ, GEMINI_API_KEY="test", GEMINI_ADULT_PILOT="1"):
            self.assertEqual(self.seller.get("/status").json["leaf_models"], {})
            post(self.seller, "diagnose", 503, photo=image(), **params)
        outbound.assert_not_called()

    def test_no_sms_or_admin_bypass(self):
        self.assertEqual(self.register(self.buyer, "Nahom Zeme").status_code, 403)
        self.assertEqual(
            self.register(self.buyer, "kindye derjew", activation="N" * 32).status_code,
            403,
        )
        post(self.buyer, "otp", 404)
        post(self.buyer, "sample", 401)
        self.assertIsNone(state(self.buyer)["me"])
        self.register(self.buyer, "Guest", phone="0928231186", admin="1")
        self.assertFalse(state(self.buyer)["me"]["admin"])
        post(self.buyer, "approve", 403, id=1)
        post(self.buyer, "sell", 403)

    def test_reset_rotates_code_and_sessions(self):
        first = self.register(self.buyer, "Trader").json["recovery"]
        post(self.seller, "signin", name="Trader", password="secret-password")
        post(
            self.buyer,
            "restore",
            name="Trader",
            recovery=first,
            password="new password",
        )
        self.assertIsNone(state(self.seller)["me"])
        post(self.seller, "signin", 401, name="Trader", password="secret-password")
        post(
            self.seller,
            "restore",
            403,
            name="Trader",
            password="other password",
            recovery=first,
        )
        post(self.seller, "signin", name="Trader", password="new password")
        self.assertNotIn("recovery", state(self.seller)["me"])

    def test_shared_trade(self):
        with patch("accounts.OWNERS", {"091": "Owner pilot"}), patch(
            "free_accounts.INVITES",
            {"091": "KINDYE_SETUP_CODE", "092": "NAHOM_SETUP_CODE"},
        ):
            res = self.register(self.seller, "Owner pilot", activation="K" * 32)
            self.assertEqual(res.status_code, 200)
            self.assertTrue(state(self.seller)["me"]["admin"])
            self.assertEqual(
                self.register(
                    self.buyer, "Owner pilot", activation="K" * 32
                ).status_code,
                409,
            )
        self.register(self.buyer, "FeedPilot", "feed_trader")
        member = state(self.buyer)["me"]["id"]
        post(self.seller, "revoke", 403, id=state(self.seller)["me"]["id"])
        post(self.seller, "approve", id=member)
        listing = dict(
            title="Straw",
            kind="Feed",
            kg=200,
            price=7,
            town="Adama",
            ref="test-reference",
        )
        post(self.buyer, "sell", **listing, photo=image())
        post(self.buyer, "sell", **listing)
        items = [i for i in state(self.seller)["items"] if i["title"] == "Straw"]
        self.assertEqual(len(items), 1)
        item = items[0]
        ident = item["id"]
        with self.seller.get("/photos/" + item["image"]) as response:
            self.assertEqual(response.status_code, 200)
        post(self.seller, "save", id=ident)
        self.assertIn(ident, state(self.seller)["saved"])
        post(self.seller, "edit", 403, id=ident)
        post(self.buyer, "edit", id=ident, kg=100, price=8)
        post(self.seller, "offer", id=ident, price=7, contact="Test")
        post(self.buyer, "edit", 409, id=ident, kg=120, price=10)
        post(self.buyer, "report", id=ident, reason="review")
        self.assertEqual(state(self.seller)["flags"][0]["item"], ident)
        self.assertNotIn("flags", state(self.buyer))
        post(self.seller, "dismiss", id=ident)
        post(self.buyer, "remove", id=ident)
        self.assertNotIn(ident, state(self.seller)["saved"])
        post(self.seller, "revoke", id=member)
        self.assertIsNone(state(self.buyer)["me"])
        with self.seller.get("/photos/" + item["image"]) as response:
            self.assertEqual(response.status_code, 404)

    @patch("gemini.urllib.request.urlopen")
    @patch.dict(os.environ, GEMINI_API_KEY="fake-key-for-tests")
    def test_gemini(self, api):
        with patch("accounts.OWNERS", {"093": "Owner Gemini"}), patch(
            "free_accounts.INVITES",
            {"093": "KINDYE_SETUP_CODE", "094": "NAHOM_SETUP_CODE"},
        ):
            self.register(self.seller, "Owner Gemini", activation="K" * 32)
        post(self.seller, "scan", 503, consent="yes", photo=image())
        api.assert_not_called()
        with patch.dict(os.environ, GEMINI_ADULT_PILOT="1"):
            self.register(self.buyer, "unapproved")
            post(
                self.buyer,
                "ask",
                403,
                consent="yes",
                question="How to store straw?",
                lang="en",
            )
            post(self.seller, "ask", 400, question="What?", lang="en")
            api.return_value.__enter__.return_value.read.return_value = b'{"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":"See an adviser."}]}}]}'
            post(self.seller, "scan", photo=image(), lang="om", consent="yes")
            request = api.call_args.args[0]
            self.assertIn(b"Afaan Oromoo", request.data)
            self.assertNotIn("fake-key", request.full_url)
            self.assertEqual(
                state(self.seller)["history"][0]["result"], "See an adviser."
            )
            post(
                self.seller,
                "ask",
                question="Why do leaves dry?",
                lang="en",
                consent="yes",
            )
            self.assertEqual(len(state(self.seller)["history"]), 1)
            post(self.seller, "eraseHistory")
            self.assertEqual(state(self.seller)["history"], [])
            api.side_effect = __import__("urllib.error").error.HTTPError(
                "https://test", 429, "quota", {}, None
            )
            post(self.seller, "ask", 429, question="Rain?", lang="am", consent="yes")

    @patch("storage.psycopg.connect")
    @patch.dict(
        os.environ,
        DATABASE_URL="postgresql://postgres.project:[YOUR-PASSWORD]@aws-0-test.pooler.supabase.com:5432/postgres",
        SUPABASE_DB_PASSWORD="special:/?#@pass",
    )
    def test_session_pooler_configuration(self, connect):
        import storage

        storage.postgres()
        self.assertEqual(connect.call_args.kwargs["sslmode"], "verify-full")
        self.assertEqual(connect.call_args.kwargs["password"], "special:/?#@pass")
        self.assertNotIn("[YOUR-PASSWORD]", connect.call_args.args[0])
