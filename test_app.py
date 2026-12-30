import io, os, tempfile, unittest
from unittest.mock import patch
from PIL import Image

temp = tempfile.TemporaryDirectory()
os.environ["ETHIO_DATA"] = temp.name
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
