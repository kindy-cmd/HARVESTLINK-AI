const oromo = {
  Market: "Gabaa",
  "Crop doctor": "Fayyaa midhaanii",
  Weather: "Qilleensa",
  Profit: "Bu’aa",
  Offers: "Dhiyeessa",
  "Sign in": "Seeni",
  "Create account": "Galmaa’i",
  "Sell produce": "Oomisha gurguri",
  "Compare prices": "Gatii wal bira qabi",
  Marketplace: "Gabaa",
  "All listings": "Hunda",
  Crops: "Midhaan",
  "Animal feed": "Nyaata beeyladaa",
  "Search crops or locations": "Midhaan ykn bakka barbaadi",
  Example: "Fakkeenya",
  "Farm to market.": "Qonna irraa gara gabaatti",
  "ETHIOPIAN FARM MARKET": "GABAA QONNAA ITOOPHIYAA",
  "Buy and sell crops and animal feed directly with farmers across Ethiopia.":
    "Midhaanii fi nyaata beeyladaa qonnaan bultoota Itoophiyaa irraa kallattiin bitaa fi gurguraa.",
  "5-day forecast": "Raaga guyyaa shanii",
  "Rain probability": "Carraa roobaa",
  "Rain likely today. Cover harvested grain.":
    "Har’a roobni ni eegama. Midhaan sassaabame haguugaa.",
  "Check soil moisture before watering.":
    "Bishaan kennuu dura jiidhina biyyee ilaalaa.",
  "Forecast unavailable. Check your connection and try again.":
    "Raagni hin argamu. Intarneetii keessan ilaalaa.",
  "Field guide": "Gorsa qonnaa",
  "AI is unavailable. Use the guide below.":
    "AI hin argamu. Gorsa armaan gadii dubbisaa.",
  "Leaf spots · Avoid wetting leaves when watering. Clean tools between plants and ask an extension worker about spreading spots.":
    "Tuqaa baalaa · Yeroo bishaan kennitan baala hin jiisinaa. Meeshaalee qulqulleessaa. Yoo babal’ate ogeessa qonnaa mariisisaa.",
  "Yellow leaves · Check for waterlogged soil and inspect leaf undersides for pests before applying fertilizer.":
    "Baala keelloo · Xaa’oo kennuu dura biyyeen bishaan quufuu fi ilbiisota jala baalaa ilaalaa.",
  "Feed · Store dry straw off the ground. Never feed moldy or pesticide-contaminated residues.":
    "Nyaata beeyladaa · Cidii gogaa lafa irraa ol kaa’aa. Cidii tortore ykn qorichaan faalame hin nyaachisinaa.",
  "Use a clear daylight photo of one affected leaf. AI can be wrong. Confirm with a local agricultural adviser.":
    "Suuraa baala miidhame tokkoo ifa guyyaatiin kaasaa. AI dogoggoruu danda’a. Ogeessa qonnaa gaafadhaa.",
  "Profit calculator": "Shallaggii bu’aa",
  "Quantity (kg)": "Hamma (kg)",
  "Production costs": "Baasii oomishaa",
  "Transport costs": "Baasii geejjibaa",
  "Other costs": "Baasii biroo",
  "Expected profit ": "Bu’aa eegamu ",
  "Price per kg (ETB)": "Gatii kiiloo (ETB)",
  Revenue: "Galii",
  Phone: "Bilbila",
  Dashboard: "Fuula koo",
  "Sign out": "Ba’i",
  "Forgot PIN": "PIN dagadhe",
  "Send code": "Koodii ergi",
  Messages: "Ergaawwan",
  Farmer: "Qonnaan bulaa",
  Buyer: "Bitaa",
  "Feed trader": "Daldalaa nyaata beeyladaa",
  "Display name": "Maqaa",
  Woreda: "Aanaa",
  "Primary crop": "Midhaan ijoo",
  "Verify and continue": "Mirkaneessi",
  Product: "Oomisha",
  Photo: "Suuraa",
  Town: "Magaalaa",
  "Publish listing": "Maxxansi",
};
const language = () =>
  ["am", "om"].includes(localStorage.lang) ? localStorage.lang : "en";
function languages() {
  modal(
    "English · አማርኛ · Afaan Oromoo",
    ["English", "አማርኛ", "Afaan Oromoo"]
      .map((l, i) => btn(l, "changeLanguage(" + i + ")"))
      .join(""),
  );
}
function changeLanguage(i) {
  localStorage.lang = ["en", "am", "om"][i];
  am = i === 1;
  dialog.close();
  render();
}
const privacy = () =>
  "<small>" +
  t(
    "We use your number for account access. Admins see profiles. Listings are public. Messages go to trading partners. AI photos are sent abroad for analysis.",
    "ስልክዎ ለመለያ ማረጋገጫ ያገለግላል። አስተዳዳሪዎች መገለጫዎን ያያሉ። ምርቶች ለሁሉም ይታያሉ። መልእክቶች ለገበያ አጋር ይላካሉ። ፎቶዎች ለትንታኔ ወደ ውጭ ይላካሉ።",
    "Lakkoofsa bilbilaa seensaaf fayyadamna. Bulchitoonni odeeffannoo keessan ilaalu. Beeksisni uummataaf mul’ata. Ergaan gara nama daldala keessaniitti deema. Suuraan AI qorannoof biyya alaatti ergama.",
  ) +
  "</small>";
const phone = () =>
  field(
    "phone",
    t("Phone", "ስልክ"),
    "tel",
    'pattern="(\\+?251|0)(9|7)[0-9]{8}" placeholder="09… / 07…" autocomplete="tel"',
  );
const pin = () =>
  field(
    "pin",
    "PIN (4–6)",
    "password",
    'inputmode="numeric" pattern="[0-9]{4,6}"',
  );
const optional = (name, label) =>
  "<label>" + label + '<input name="' + name + '" maxlength="60"></label>';
const answer = () =>
  t("Private recovery word", "የግል መልሶ ማግኛ ቃል", "Jecha iccitii");
async function switchSample(id) {
  const body = new FormData();
  body.set("id", id);
  const r = await fetch("/api/sample", {
    method: "POST",
    headers: { "X-EthioFarm": "1" },
    body,
  });
  if (!r.ok) return notice("Refresh to start a new test session.");
  category = 0;
  query = "";
  go(id === 3 ? 6 : 0);
}
function account() {
  if (state.preview && !state.me)
    return modal(
      "Choose a test account",
      ["Farmer", "Buyer", "Admin", "Feed trader"]
        .map((name, i) => btn(name, "switchSample(" + (i + 1) + ")"))
        .join(""),
    );
  if (state.me) return go(5);
  let login = t("Sign in", "ግባ");
  modal(
    login,
    form("login", phone() + pin(), login) +
      '<div class="actions">' +
      btn(t("Create account", "ይመዝገቡ"), "requestCode('register')") +
      btn(t("Forgot PIN", "ፒን ረሳሁ"), "requestCode('recover')") +
      "</div>" +
      privacy(),
  );
}
function requestCode(mode) {
  modal(
    mode === "register"
      ? t("Create account", "ይመዝገቡ")
      : t("Forgot PIN", "ፒን ረሳሁ"),
    form(
      "otp",
      phone() + '<input type="hidden" name="purpose" value="' + mode + '">',
      t("Send code", "ኮድ ላክ"),
    ) +
      privacy() +
      (mode === "recover"
        ? "<details><summary>Lost SIM</summary><p>Visit your cooperative with proof of identity. An administrator can authorize your new number. If you set a private word, you can request a delayed review here.</p>" +
          btn("Use approved new number", "verifyScreen('assist','')") +
          form(
            "review",
            phone() + field("answer", answer()),
            "Request 24-hour review",
          ) +
          "</details>"
        : ""),
  );
}
function verifyScreen(purpose, num) {
  let profile =
    purpose === "register"
      ? '<label>Role<select name="role"><option value="farmer">' +
        t("Farmer", "ገበሬ") +
        '</option><option value="buyer">' +
        t("Buyer", "ገዢ") +
        '</option><option value="feed_trader">' +
        t("Feed trader", "መኖ ነጋዴ") +
        "</option></select></label>" +
        field("name", t("Display name", "ስም")) +
        optional("district", t("Woreda", "ወረዳ")) +
        optional("crop", t("Primary crop", "ዋና ሰብል")) +
        optional("answer", answer() + " (optional)")
      : "";
  modal(
    t("Verify phone", "ስልክ ያረጋግጡ", "Bilbila mirkaneessi"),
    form(
      "verify",
      (num
        ? '<input type="hidden" name="phone" value="' + esc(num) + '">'
        : phone()) +
        field(
          "code",
          "SMS (5 min)",
          "text",
          'autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}"',
        ) +
        pin() +
        profile,
      t("Verify and continue", "አረጋግጥ"),
    ),
  );
}
function message(item, recipient) {
  modal(
    t("Messages", "መልዕክቶች"),
    form(
      "message",
      '<input type="hidden" name="recipient" value="' +
        recipient +
        '"><textarea name="body" maxlength="500" required></textarea>',
      t("Send", "ላክ", "Ergi"),
      item,
    ),
  );
}
const date = (stamp) => new Date(1000 * stamp).toLocaleString();
function dashboard() {
  let u = state.me;
  if (!u) {
    page = 0;
    return market();
  }
  let mine = state.items.filter((x) => x.owner === u.id);
  main.innerHTML = `<section class="panel"><div class="row"><h2>${esc(u.name)}</h2>${btn("↻", "load()")}</div><p>${esc(u.role)} · ${esc(u.district)} · ${u.admin ? "Administrator" : u.approved ? "Approved" : "Posting pending approval"}</p><div class="actions">${btn(t("Profit", "ትርፍ"), "go(3)")}${btn(t("Offers", "ቅናሾች"), "go(4)")}${u.admin ? btn("Admin panel", "go(6)", "user", "primary") : ""}</div><h3>${t("My listings", "የእኔ ምርቶች", "Beeksisa koo")}</h3>${mine.map((x) => btn(esc(x.title) + " · " + money(x.price), "detail(" + x.id + ")")).join("") || "—"}</section>
<section class="panel"><h3>${t("Messages", "መልዕክቶች")}</h3>${state.messages.map((x) => "<p>" + esc(x.title) + " · " + esc(x.name) + " · " + date(x.stamp) + "</p>" + esc(x.body) + (x.sender !== u.id ? btn("Reply", "message(" + x.item + "," + x.sender + ")") : "")).join("") || "—"}</section>
<section class="panel"><h3>${t("Diagnosis history", "የምርመራ ታሪክ", "Seenaa qorannoo")}</h3>${state.history.map((x) => "<details><summary>" + date(x.stamp) + "</summary>" + esc(x.result) + "</details>").join("") || "—"}</section><section class="panel">${privacy()}${form("logout", "", t("Sign out", "ውጣ"))}</section>`;
}
function admin() {
  if (!state.me?.admin) {
    page = 0;
    return market();
  }
  main.innerHTML = `<section class="panel"><h2>Admin panel</h2><input type="search" placeholder="Name, phone or woreda" oninput="members(this.value)"><div id="members"></div></section><section class="panel"><h3>Record market price</h3>${form("price", field("crop", "Crop") + field("region", "Region") + price() + field("source", "Source"), "Save snapshot")}${snapshots(true)}</section><section class="panel"><h3>Audit log</h3>${state.audit.map((x) => "<p>" + date(x.stamp) + " · " + (x.actor || "Self service") + " · " + esc(x.action) + " · #" + esc(x.target) + "</p>").join("")}</section>`;
  members("");
}
function members(q) {
  $("#members").innerHTML = state.members
    .filter((x) =>
      [x.name, x.phone, x.district]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
    .map(
      (x) =>
        `<details><summary>#${x.id} ${esc(x.name)} · ${x.approved ? "Approved" : "Pending"}</summary>${esc([x.role, x.phone, x.district].join(" · "))}${x.approved ? "" : form("approve", "", "Approve", x.id)}${x.available ? "Review after " + date(x.available) : ""}${x.admin ? "" : form("assist", '<label><input type="checkbox" required> I verified identity in person. Send a code to the new number.</label>' + phone(), "Authorize replacement SIM", x.id)}</details>`,
    )
    .join("");
}
function snapshots(admin = false) {
  return (state.prices || [])
    .map(
      (x) =>
        "<p>" +
        esc(x.crop) +
        " · " +
        esc(x.region) +
        " · " +
        money(x.price) +
        "/kg<br><small>" +
        esc(x.source) +
        " · " +
        date(x.stamp) +
        "</small></p>" +
        (admin
          ? form("unprice", "", "Remove price", x.id)
          : btn("Use price", "usePrice(" + x.price + ",1)")),
    )
    .join("");
}

// Store only compressed submissions. Never persist credentials or API responses.
function pendingStore(method, value) {
  return new Promise((resolve, reject) => {
    let open = indexedDB.open("farm-outbox", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("pending", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      let db = open.result,
        tx = db.transaction("pending", "readwrite"),
        store = tx.objectStore("pending");
      let req = method === "getAll" ? store.getAll() : store[method](value);
      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}
async function queueAction(action, data) {
  if (
    !state.me ||
    !confirm(
      "Save this submission and photo on this device, then send automatically when online? Avoid shared devices.",
    )
  )
    throw Error();
  await pendingStore("put", {
    id: data.get("ref"),
    uid: state.me.id,
    action,
    fields: Array.from(data.entries()),
  });
}
let sending = false;
async function flushQueue() {
  if (sending || !state.me || !navigator.onLine || !window.indexedDB) return;
  sending = true;
  try {
    let changed = false;
    for (let job of await pendingStore("getAll")) {
      if (job.uid !== state.me?.id || !["sell", "scan"].includes(job.action))
        continue;
      let body = new FormData();
      for (let [k, v] of job.fields) body.append(k, v);
      body.set("queuedOwner", job.uid);
      let r = await fetch("/api/" + job.action, {
        method: "POST",
        headers: { "X-EthioFarm": "1" },
        body,
      });
      if (!r.ok) {
        notice("Delivery pending. Sign in or check your posting permissions.");
        continue;
      }
      await pendingStore("delete", job.id);
      changed = true;
    }
    if (changed) {
      notice("Queued work sent. Check your dashboard.");
      await load();
    }
  } catch {
    notice("Cannot sync saved requests.");
  } finally {
    sending = false;
  }
}
window.addEventListener("online", () => load());
