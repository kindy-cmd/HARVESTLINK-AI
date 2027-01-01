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
  state.passwordAccounts
    ? "<small>" +
      t(
        "Your username and listings are public. Admins see your profile. Messages are shared with trading partners. Use a unique password and keep your recovery code private.",
        "ስምና ምርቶችዎ ለሁሉም ይታያሉ። የይለፍ ቃልና ኮድዎን በሚስጥር ይያዙ።",
        "Maqaan kee fi beeksisni kee uummataaf mul’atu. Jecha darbii fi koodii kee iccitiin eegi.",
      ) +
      "</small>"
    : "<small>" +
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
  if (state.offline)
    return notice(
      t(
        "Reconnect to sign in.",
        "ለመግባት ግንኙነትዎን ያረጋግጡ።",
        "Seenuuf intarneetii barbaachisa.",
      ),
    );
  if (state.preview && !state.me)
    return modal(
      "Choose a test account",
      ["Farmer", "Buyer", "Admin", "Feed trader"]
        .map((name, i) => btn(name, "switchSample(" + (i + 1) + ")"))
        .join(""),
    );
  if (state.me) return go(5);
  if (state.passwordAccounts) return passwordScreen();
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
  main.innerHTML = `<section class="panel"><div class="row"><h2>${esc(u.name)}</h2>${btn("↻", "load()")}</div><p>${esc(u.role)} · ${esc(u.district)} · ${u.admin ? t("Administrator", "አስተዳዳሪ", "Bulchaa") : u.approved ? t("Approved", "ጸድቋል", "Hayyamame") : u.role === "buyer" ? t("Buyer", "ገዢ") : t("Posting pending approval", "ፈቃድ በመጠባበቅ ላይ", "Hayyama eeggachaa jira")}</p><div class="actions">${btn(t("Profit", "ትርፍ"), "go(3)")}${btn(t("Offers", "ቅናሾች"), "go(4)")}${u.admin ? btn("Admin panel", "go(6)", "user", "primary") : ""}</div><h3>${t("Saved listings", "የተቀመጡ ምርቶች", "Beeksisa kuufame")}</h3>${
    state.items
      .filter((x) => state.saved.includes(x.id))
      .map((x) =>
        btn(esc(x.title) + " · " + money(x.price), "detail(" + x.id + ")"),
      )
      .join("") || "—"
  }<h3>${t("My listings", "የእኔ ምርቶች", "Beeksisa koo")}</h3>${mine.map((x) => btn(esc(x.title) + " · " + money(x.price), "detail(" + x.id + ")")).join("") || "—"}</section>
<section class="panel"><h3>${t("Messages", "መልዕክቶች")}</h3>${state.messages.map((x) => "<p>" + esc(x.title) + " · " + esc(x.name) + " · " + date(x.stamp) + "</p>" + esc(x.body) + (x.sender !== u.id ? btn(t("Reply", "መልስ", "Deebisi"), "message(" + x.item + "," + x.sender + ")") : "")).join("") || "—"}</section>
<section class="panel"><h3>${t("Diagnosis history", "የምርመራ ታሪክ", "Seenaa qorannoo")}</h3>${state.history.map((x) => "<details><summary>" + date(x.stamp) + "</summary>" + esc(x.result) + "</details>").join("") || "—"}${state.history.length ? form("eraseHistory", '<label class="check"><input type="checkbox" required>Confirm deletion</label>', "Erase history") : ""}</section><section class="panel">${privacy()}${form("logout", "", t("Sign out", "ውጣ"))}</section>`;
}
function admin() {
  if (!state.me?.admin) {
    page = 0;
    return market();
  }
  main.innerHTML = `<section class="panel"><h2>Admin panel</h2><div class="stats"><div><strong>${state.members.length}</strong>Members</div><div><strong>${state.members.filter((x) => !x.approved).length}</strong>Pending</div><div><strong>${state.items.length}</strong>Listings</div></div>${reports()}<h3>Accounts</h3><input type="search" placeholder="Name, phone or woreda" oninput="members(this.value)"><div id="members"></div></section><section class="panel"><h3>Record market price</h3>${form("price", field("crop", "Crop") + field("region", "Region") + price() + field("source", "Source"), "Save snapshot")}${snapshots(true)}</section><section class="panel"><h3>Audit log</h3>${state.audit.map((x) => "<p>" + date(x.stamp) + " · " + (x.actor || "Self service") + " · " + esc(x.action) + " · #" + esc(x.target) + "</p>").join("")}</section>`;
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
        `<details><summary>#${x.id} ${esc(x.name)} · ${x.approved ? "Approved" : "Pending"}</summary>${esc([x.role, x.phone, x.district].join(" · "))}${x.approved ? (x.admin ? "" : form("revoke", "", "Revoke posting approval", x.id)) : form("approve", "", "Approve", x.id)}${x.available ? "Review after " + date(x.available) : ""}${x.admin || state.passwordAccounts || state.preview ? "" : form("assist", '<label><input type="checkbox" required> I verified identity in person. Send a code to the new number.</label>' + phone(), "Authorize replacement SIM", x.id)}</details>`,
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
    scope: state.shared ? "shared" : "local",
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
      if (
        job.scope !== (state.shared ? "shared" : "local") ||
        job.uid !== state.me?.id ||
        !["sell", "scan"].includes(job.action)
      )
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

function passwordScreen(mode = "signin") {
  const join = mode === "join",
    owner = mode === "owner",
    reset = mode === "restore";
  const title = owner
    ? t("Activate owner account", "የባለቤት መለያ ያግብሩ", "Herrega abbaa hojii bani")
    : join
      ? t("Create account", "ይመዝገቡ")
      : reset
        ? t("Reset password", "የይለፍ ቃል ይቀይሩ", "Jecha darbii haaromsi")
        : t("Sign in", "ግባ");
  const username = owner
    ? "<label>" +
      t("Owner", "ባለቤት", "Abbaa") +
      '<select name="name"><option>Kindye Derjew</option><option>Nahom Zeme</option></select></label>'
    : field(
        "name",
        t("Username", "የተጠቃሚ ስም", "Maqaa fayyadamaa"),
        "text",
        'autocomplete="username"',
      );
  const credentials = field(
    "password",
    mode === "signin"
      ? t("Password", "የይለፍ ቃል", "Jecha darbii")
      : t(
          "New password (10+ characters)",
          "አዲስ የይለፍ ቃል (10+)",
          "Jecha darbii haaraa (10+)",
        ),
    "password",
    'minlength="10" maxlength="128" autocomplete="' +
      (mode === "signin" ? "current-password" : "new-password") +
      '"',
  );
  const profile = join
    ? "<label>" +
      t("Role", "ድርሻ", "Gahee") +
      '<select name="role"><option value="farmer">' +
      t("Farmer", "ገበሬ") +
      '</option><option value="buyer">' +
      t("Buyer", "ገዢ") +
      '</option><option value="feed_trader">' +
      t("Feed trader", "መኖ ነጋዴ") +
      "</option></select></label>" +
      optional("district", t("Woreda", "ወረዳ")) +
      optional("crop", t("Primary crop", "ዋና ሰብል"))
    : owner
      ? '<input type="hidden" name="role" value="farmer">' +
        field(
          "activation",
          t("Private setup code", "የማግበሪያ ኮድ", "Koodii dhuunfaa"),
          "password",
          'autocomplete="off"',
        )
      : reset
        ? field(
            "recovery",
            t("Recovery code", "የመልሶ ማግኛ ኮድ", "Koodii deebisuu"),
            "password",
            'autocomplete="off"',
          )
        : "";
  modal(
    title,
    form(owner ? "join" : mode, username + profile + credentials, title) +
      '<div class="actions">' +
      (mode === "signin"
        ? btn(t("Create account", "ይመዝገቡ"), "passwordScreen('join')") +
          btn(
            t("Forgot password", "የይለፍ ቃል ረሳሁ", "Jecha darbii dagadhe"),
            "passwordScreen('restore')",
            "",
            "plain",
          ) +
          btn(
            t("Owner setup", "የባለቤት መለያ", "Abbaa hojii"),
            "passwordScreen('owner')",
            "",
            "plain",
          )
        : btn(t("Sign in", "ግባ"), "passwordScreen()")) +
      "</div>" +
      privacy(),
  );
}
function recoveryNotice(code) {
  modal(
    t(
      "Save your recovery code",
      "የመልሶ ማግኛ ኮድዎን ያስቀምጡ",
      "Koodii deebisuu olkaa’i",
    ),
    "<p>" +
      t(
        "Write this down privately. It is shown once and replaces any previous code. You need it if you forget your password.",
        "በሚስጥር ያስቀምጡ። አንድ ጊዜ ብቻ ይታያል። የይለፍ ቃል ቢረሱ ያስፈልጋል።",
        "Dhuunfatti barreessi. Al tokko qofa mul’ata. Jecha darbii yoo dagatte si barbaachisa.",
      ) +
      '</p><code class="secret">' +
      esc(code) +
      "</code>" +
      btn(t("I've saved it", "አስቀምጫለሁ", "Olkaa’eera"), "go(5)", "", "primary"),
  );
  dialog.onclose = () => {
    dialog.replaceChildren();
    load();
  };
}
function listingMenu(x) {
  const saved = state.saved.includes(x.id);
  let html = form(
    saved ? "unsave" : "save",
    "",
    saved
      ? t("Remove bookmark", "ከተቀመጡት አስወግድ", "Kuusaa keessaa haqi")
      : t("Save listing", "ምርት አስቀምጥ", "Beeksisa olkaa’i"),
    x.id,
  );
  if (x.owner === state.me.id) {
    html +=
      "<details><summary>" +
      t("Edit listing", "ምርት ያስተካክሉ", "Beeksisa sirreessi") +
      "</summary>" +
      form(
        "edit",
        field(
          "kg",
          t("Quantity (kg)", "ክብደት (ኪሎ)"),
          "number",
          'value="' + x.kg + '"',
        ) +
          field(
            "price",
            t("Price per kg (ETB)", "በኪሎ ዋጋ (ብር)"),
            "number",
            'value="' + x.price + '"',
          ) +
          '<textarea name="notes" maxlength="400">' +
          esc(x.notes) +
          "</textarea>",
        t("Update listing", "አዘምን", "Haaromsi"),
        x.id,
      ) +
      "</details>";
  } else {
    html +=
      "<details><summary>" +
      t("Report listing", "ሪፖርት ያድርጉ", "Gabaasi") +
      "</summary>" +
      form(
        "report",
        field("reason", t("Reason", "ምክንያት", "Sababa")),
        t("Send report", "ላክ", "Gabaasa ergi"),
        x.id,
      ) +
      "</details>";
  }
  return html;
}
function leafCheck() {
  const intro =
    '<div class="leaf-intro">' +
    icon("leaf") +
    t("AI leaf check", "የቅጠል ምርመራ በ AI", "Sakatta'iinsa baalaa AI") +
    "</div><p>" +
    t(
      "Photograph one leaf in daylight against a plain background. Fill the frame and leave people out of the photo.",
      "አንድ ቅጠል በቀን ብርሃን በአንድ ቀለም ዳራ ላይ በቅርብ ፎቶ ያንሱ። ሰዎችን በፎቶው ውስጥ አያካትቱ።",
      "Baala tokko ifa guyyaatiin duubbee halluu tokko qabu irratti dhiyeessii suuraa kaasi. Namoota hin hammatin.",
    ) +
    "</p>";
  if (!state.me)
    return intro + btn(t("Sign in", "ግባ"), "account()", "user", "primary");
  if (!state.me.approved)
    return (
      intro +
      "<p>" +
      t(
        "An administrator must approve your account before you can check a leaf.",
        "ቅጠል ለመመርመር መለያዎ በአስተዳዳሪ መጽደቅ አለበት።",
        "Baala sakatta'uuf bulchaan herrega kee mirkaneessuu qaba.",
      ) +
      "</p>"
    );
  const crops = [
    ["maize", t("Maize", "በቆሎ", "Boqqolloo")],
    ["potato", t("Potato", "ድንች", "Dinichaa")],
    ["tomato", t("Tomato", "ቲማቲም", "Timaatima")],
    ["pepper", t("Bell pepper", "ቃሪያ (ደወል)", "Qaaraa mi'aawaa")],
  ];
  return (
    intro +
    '<form class="leaf-check" onsubmit="submitForm(event,\'diagnose\')" onchange="resetLeafResult(this)">' +
    "<label>" +
    t("Crop", "ሰብል", "Midhaan") +
    '<select name="crop" required><option value="">' +
    t("Choose a crop", "ሰብል ይምረጡ", "Midhaan filadhu") +
    "</option>" +
    crops
      .map(([id, text]) => '<option value="' + id + '">' + text + "</option>")
      .join("") +
    "</select></label>" +
    '<small class="potato-note" hidden>' +
    t(
      "Husain MobileNetV2 often misses potato blight. An unclear result does not mean the plant is healthy.",
      "Husain MobileNetV2 ብዙ ጊዜ የድንች ዋግን ላይለይ ይችላል። ግልጽ ውጤት አለመገኘቱ ተክሉ ጤናማ ነው ማለት አይደለም።",
      "Husain MobileNetV2 yeroo baay’ee dhibee gubaa baala dinichaa adda baasuu dhiisuu danda’a. Bu’aan ifa ta’e yoo dhabame biqilichi fayyaa dha jechuu miti.",
    ) +
    "</small>" +
    "<label>" +
    t("Leaf photo", "የቅጠል ፎቶ", "Suuraa baalaa") +
    '<input type="file" name="photo" required accept="image/jpeg,image/png,image/webp" onchange="previewLeaf(this)"></label>' +
    '<img class="detailPhoto" alt="' +
    t("Selected leaf", "የተመረጠው ቅጠል", "Baala filatame") +
    '" hidden>' +
    '<label class="check"><input type="checkbox" name="consent" value="yes" required>' +
    t(
      "I agree to send this photo to EthioFarm for analysis. Only the written advice is saved in my history.",
      "ፎቶው ለምርመራ ወደ EthioFarm እንዲላክ እስማማለሁ። የጽሑፍ ምክሩ ብቻ በታሪኬ ውስጥ ይቀመጣል።",
      "Suuraa kana qorannoof gara EthioFarm erguuf nan waliigala. Gorsi barreeffamaa qofti seenaa koo keessatti kuufama.",
    ) +
    '</label><button class="primary">' +
    icon("scan-line") +
    t("Analyze photo", "ፎቶ መርምር", "Suuraa qoradhu") +
    '</button><output aria-live="polite"></output></form><small>' +
    t(
      "Experimental AI. A photo alone cannot confirm a disease. Ask a local agricultural adviser before treatment.",
      "ይህ የሙከራ AI ነው። ፎቶ ብቻ በሽታን አያረጋግጥም። ከሕክምና በፊት የግብርና ባለሙያ ያማክሩ።",
      "AI yaalii irra jiru. Suuraan qofti dhukkuba hin mirkaneessu. Yaala dura ogeessa qonnaa gaafadhu.",
    ) +
    "</small>"
  );
}

function resetLeafResult(form) {
  form.querySelector("output").textContent = "";
  form.querySelector(".potato-note").hidden = form.elements.crop.value !== "potato";
}

function previewLeaf(input) {
  const img = input.form.querySelector("img");
  input.form.elements.consent.checked = false;
  img.hidden = true;
  img.removeAttribute("src");
  if (!input.files.length) return;
  const url = URL.createObjectURL(input.files[0]);
  img.onload = () => {
    img.hidden = false;
    URL.revokeObjectURL(url);
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}

function aiForm() {
  if (state.ai === "CropGuard") return leafCheck();
  if (state.offline)
    return (
      "<p>" +
      t(
        "Reconnect to check a leaf. The field guide is available below.",
        "ቅጠል ለመመርመር እንደገና ከበይነ መረብ ጋር ይገናኙ። ከታች ያለውን መመሪያ ይመልከቱ።",
        "Baala sakatta’uuf intarneetii irra deebi’ii wal qunnamsiisi. Gorsi qonnaa armaan gadi jira.",
      ) +
      "</p>" +
      btn(t("Try again", "እንደገና ይሞክሩ", "Irra deebi’i"), "load()")
    );
  if (!state.ai && state.preview)
    return t(
      "This demo includes the field guide only. The shared website supports leaf checks.",
      "ይህ ማሳያ የእርሻ ምክር ብቻ ይዟል። የቅጠል ምርመራ በጋራ ድረ ገጹ ላይ ይገኛል።",
      "Agarsiisni kun gorsa qonnaa qofa qaba. Marsariitii waliinii irratti baala sakatta’uun ni danda’ama.",
    );
  if (!state.ai)
    return (
      "<p>" +
      t(
        "Leaf checks are unavailable on this server. Use the field guide below.",
        "በዚህ አገልጋይ ላይ የቅጠል ምርመራ አይገኝም። ከታች ያለውን ምክር ይመልከቱ።",
        "Sarvarii kana irratti baala sakatta’uun hin danda’amu. Gorsa armaan gadii dubbisi.",
      ) +
      '</p><a href="/status">' +
      t("Check service status", "የአገልግሎቱን ሁኔታ ይመልከቱ", "Haala tajaajilaa ilaali") +
      "</a>"
    );
  if (!state.me) return btn(t("Sign in", "ግባ"), "account()");
  const gemini = state.ai === "Gemini";
  if (gemini && !state.me.approved)
    return t(
      "Account approval required for AI.",
      "ለ AI የመለያ ፈቃድ ያስፈልጋል።",
      "AI fayyadamuuf hayyamni barbaachisa.",
    );
  const consent =
    '<label class="check"><input type="checkbox" name="consent" value="yes" required>' +
    (gemini
      ? t(
          "I am 18 or older and agree to send this to Google Gemini. Free requests may be reviewed and used to improve products. Do not include personal data.",
          "ዕድሜዬ 18 ወይም ከዚያ በላይ ነው። ወደ Google Gemini ለመላክ ተስማምቻለሁ። ጥያቄው ለማሻሻያ ሊውል ይችላል። የግል መረጃ አያካትቱ።",
          "Umriin koo waggaa 18 fi isaa ol. Gara Google Gemini erguuf walii galeera. Gaaffiin fooyya’iinsaaf ooluu danda’a. Odeeffannoo dhuunfaa hin dabaliin.",
        )
      : t(
          "Send photo to OpenAI without personal details.",
          "ፎቶውን ወደ OpenAI ላክ።",
          "Suuraa gara OpenAI ergi.",
        )) +
    "</label>";
  return (
    form(
      "scan",
      optional("crop", t("Primary crop", "ዋና ሰብል")) + photo(true) + consent,
      t("Analyze photo", "ፎቶ መርምር"),
    ) +
    (gemini
      ? "<details><summary>" +
        t(
          "Ask a farming question",
          "የግብርና ጥያቄ ይጠይቁ",
          "Gaaffii qonnaa gaafadhu",
        ) +
        "</summary>" +
        form(
          "ask",
          '<textarea required name="question" maxlength="600" rows="4"></textarea>' +
            consent,
          t("Ask Gemini", "Gemini ይጠይቁ", "Gemini gaafadhu"),
        ) +
        "</details>"
      : "")
  );
}
function reports() {
  return (
    "<h3>" +
    t("Listing reports", "የምርት ሪፖርቶች", "Gabaasa beeksisaa") +
    " · " +
    state.flags.length +
    "</h3>" +
    state.flags
      .map(
        (f) =>
          "<details><summary>" +
          esc(f.title) +
          " · #" +
          f.item +
          "</summary>" +
          esc(f.reason) +
          "<p>" +
          date(f.stamp) +
          "</p>" +
          (state.items.some((x) => x.id === f.item)
            ? btn("Review listing", "detail(" + f.item + ")")
            : "") +
          form("dismiss", "", "Dismiss all reports for this listing", f.item) +
          "</details>",
      )
      .join("")
  );
}
function options() {
  const change = (key, l) =>
    btn(
      (localStorage[key] === "1" ? "✓ " : "") + l,
      "toggleOption('" + key + "')",
    );
  modal(
    t("Website preferences", "የድር ገጽ ምርጫ", "Filannoo marsariitii"),
    '<div class="actions">' +
      change(
        "lite",
        t("Hide listing images", "የምርት ፎቶዎችን ደብቅ", "Suuraa dhoksi"),
      ) +
      change("night", t("Dark mode", "ጨለማ ገጽታ", "Haala dukkanaa")) +
      "</div>" +
      privacy(),
  );
}
function toggleOption(key) {
  localStorage[key] = localStorage[key] === "1" ? "0" : "1";
  dialog.close();
  render();
}
function academy() {
  const tips = [
    [
      t("Soil and planting", "አፈርና ዘር", "Biyyee fi facaasa"),
      t(
        "Check drainage before planting. Ask the local extension office about sowing dates and varieties for your altitude. Use a soil test to plan fertilizer.",
        "ከመዝራት በፊት የውሃ ፍሳሽን ያረጋግጡ። ስለ ዘር ወቅትና ዝርያ የአካባቢውን ባለሙያ ያማክሩ። ለማዳበሪያ እቅድ አፈር ያስመርምሩ።",
        "Facaasuu dura yaa’a bishaanii ilaali. Yeroo facaasaafi sanyii naannoo keetiif ta’u ogeessa qonnaa gaafadhu. Xaa’oo karoorfachuuf biyyee qorachiisi.",
      ),
    ],
    [
      t("Water management", "የውሃ አጠቃቀም", "Bulchiinsa bishaanii"),
      t(
        "Check soil moisture near the roots. When irrigation is needed, water early and direct water to the soil. Check for pooling after heavy rain.",
        "በሥሩ አጠገብ እርጥበት ይፈትሹ። ውሃ ካስፈለገ በጠዋት አፈሩ ላይ ያጠጡ። ከከባድ ዝናብ በኋላ ውሃ መተኛቱን ይመልከቱ።",
        "Jiidhina biyyee hundee biratti ilaali. Yoo barbaachise ganama biyyee irratti bishaan kenni. Rooba cimaa booda bishaan kuufamuu ilaali.",
      ),
    ],
    [
      t("Storing grain", "የእህል ክምችት", "Kuusaa midhaanii"),
      t(
        "Dry grain on a clean surface. Check safe moisture levels for the crop before bagging. Keep bags off the ground, inspect regularly and separate damaged grain.",
        "እህልን በንጹህ ቦታ ያድርቁ። ከማሸግ በፊት የእርጥበት መጠን ያረጋግጡ። ከረጢቶችን ከመሬት ከፍ ያድርጉ። የተበላሸ እህል ይለዩ።",
        "Midhaan bakka qulqulluu irratti gogsi. Keessa kaa’uu dura jiidhina isaa mirkaneessi. Qalqalloo lafa irraa ol kaa’i. Midhaan miidhame adda baasi.",
      ),
    ],
    [
      t("Selling safely", "የግብይት ደህንነት", "Nageenya daldalaa"),
      t(
        "Agree on quality, quantity, collection and transport costs. Check payment directly with your provider. Never send a PIN, recovery code or setup code in a message.",
        "በጥራት፣ በመጠንና በመጓጓዣ ወጪ ላይ ይስማሙ። ክፍያውን ያረጋግጡ። የግል ኮድ በመልእክት አይላኩ።",
        "Qulqullina, baay’inaa fi baasii geejjibaa irratti walii galaa. Kaffaltii mirkaneessaa. Koodii dhuunfaa ergaadhaan hin erginaa.",
      ),
    ],
  ];
  return (
    '<section class="panel"><h2>' +
    t("EthioFarm Academy", "የእርሻ ትምህርት", "Barnoota qonnaa") +
    "</h2>" +
    tips
      .map(
        ([title, text]) =>
          "<details><summary>" +
          title +
          "</summary><p>" +
          text +
          "</p></details>",
      )
      .join("") +
    "</section>"
  );
}
