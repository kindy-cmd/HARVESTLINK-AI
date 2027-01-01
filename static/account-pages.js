const initials = (name) =>
  esc(
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0])
      .join("")
      .toUpperCase(),
  );
const adminTitle = () => t("Admin panel", "የአስተዳዳሪ ገጽ", "Fuula bulchaa");
const browse = () => btn(t("Browse market", "ገበያ ይመልከቱ", "Gabaa ilaali"), "go(0)", "store");
const roleName = (u) =>
  ({
    farmer: t("Farmer", "ገበሬ"),
    buyer: t("Buyer", "ገዢ"),
    feed_trader: t("Feed trader", "የመኖ ነጋዴ"),
  })[u.role] || esc(u.role);
const count = (n) => `<span class="number">${n}</span>`;
const pendingLabel = () => t("Pending", "በመጠባበቅ ላይ", "Eegamaa jira");
const approvedLabel = () => t("Approved", "ጸድቋል", "Hayyamame");
const badge = (text, tone = "") => `<span class="status ${tone}">${text}</span>`;

function privatePage(title, symbol, text) {
  const action = state.me
    ? btn(t("Profile", "መገለጫ", "Eenyummaa"), "go(5)", "user")
    : state.offline
      ? refreshButton()
      : btn(t("Sign in", "ግባ"), "account()", "user", "primary");
  main.innerHTML =
    pageHeading(title) + `<section class="sheet private">${emptySection(symbol, text, action)}</section>`;
}

// Filters operate on the offers already visible to this account.
function offers() {
  const title = t("My offers", "የእኔ ቅናሾች", "Dhiyeessa koo");
  if (!state.me)
    return privatePage(
      title,
      "inbox",
      t(
        "Sign in to review offers and negotiate with buyers and sellers.",
        "ቅናሾችን ለማየትና ለመደራደር ይግቡ።",
        "Dhiyeessa ilaaluufi mari’achuuf seeni.",
      ),
    );
  const all = state.offers;
  const me = state.me.id;
  const needReply = (x) => x.status === "Pending" && x.turn === me;
  const groups = [
    [t("All offers", "ሁሉም ቅናሾች", "Hunda"), all],
    [t("Needs reply", "ምላሽ የሚፈልጉ", "Deebii barbaada"), all.filter(needReply)],
    [t("Received", "የደረሰ", "Fudhatame"), all.filter((x) => x.owner === me)],
    [t("Sent", "የተላከ", "Ergame"), all.filter((x) => x.buyer === me)],
  ];
  main.innerHTML =
    pageHeading(title, refreshButton()) +
    `
    <div class="tabstrip">${groups.map(([label, rows]) => `<button type="button">${label}${count(rows.length)}</button>`).join("")}</div>
    <div class="stack" id="deals"></div>`;
  const buttons = main.querySelectorAll(".tabstrip button");
  function show(i) {
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    const rows = groups[i][1];
    $("#deals").innerHTML = rows.length
      ? rows.map((x) => offerCard(x, needReply(x))).join("")
      : `<section class="sheet private">${emptySection(
          "inbox",
          all.length
            ? t("No offers in this view.", "በዚህ ምድብ ቅናሽ የለም።", "Asitti dhiyeessi hin jiru.")
            : t(
                "No offers yet. Choose a listing to make your first offer.",
                "ቅናሽ የለም። ዋጋ ለማቅረብ ምርት ይምረጡ።",
                "Dhiyeessi hin jiru. Gatii dhiyeessuuf oomisha filadhu.",
              ),
          browse(),
        )}</section>`;
  }
  buttons.forEach((b, i) => (b.onclick = () => show(i)));
  show(0);
}

function thumbnail(x) {
  const lite = document.documentElement.classList.contains("lite");
  if (!lite && x.image) return `<img loading="lazy" class="thumb" src="/photos/${esc(x.image)}" alt="">`;
  const art = !lite && cropArt(x);
  return art
    ? `<span class="thumb produce ${art}" title="${t("Sample photo", "የምሳሌ ፎቶ", "Suuraa fakkeenyaa")}"></span>`
    : `<span class="thumb medallion">${icon(x.kind === "Feed" ? "leaf" : "wheat")}</span>`;
}

function offerCard(x, reply) {
  const seller = state.me.id === x.owner;
  const party = seller ? [x.buyerName, x.contact].filter(Boolean).join(" · ") : x.response;
  const status =
    x.status === "Accepted"
      ? badge(t("Accepted", "ተቀባይነት አግኝቷል", "Fudhatame"), "positive")
      : x.status === "Declined"
        ? badge(t("Declined", "ውድቅ ተደርጓል", "Didame"))
        : badge(reply ? t("Needs reply", "ምላሽ የሚፈልጉ", "Deebii barbaada") : pendingLabel(), "waiting");
  const counter = t("Counteroffer", "ሌላ ዋጋ አቅርብ", "Gatii biraa dhiyeessi");
  const response = seller ? contact("response") : "";
  const listing = state.items.find((i) => i.id === x.item);
  return `<article class="sheet deal">
    <div class="deal-head">
      ${thumbnail(listing || x)}
      <div><small>${seller ? t("Received", "የደረሰ", "Fudhatame") : t("Sent", "የተላከ", "Ergame")} · #${Number(x.id)}</small>
      <h2>${esc(x.title)}</h2></div>
      ${status}
    </div>
    <div class="deal-data">
      <span><small>${t("Quantity", "መጠን", "Baay’ina")}</small>${Number(x.kg).toLocaleString("en")} kg</span>
      <span><small>${t("Price per kg", "የኪሎ ዋጋ", "Gatii kiiloo")}</small>${money(x.price)}</span>
      <span><small>${t("Total offer", "ጠቅላላ ቅናሽ", "Dhiyeessa waliigalaa")}</small><strong>${money(x.price * x.kg)}</strong></span>
    </div>
    ${party ? `<div class="contact-line">${icon("user")}${esc(party)}</div>` : ""}
    ${
      reply
        ? `<div class="reply-actions">
      ${form("accept", response, t("Accept", "ተቀበል", "Fudhadhu"), x.id)}
      ${btn(counter, "counterOffer(" + Number(x.id) + ")")}
      ${form("decline", "", t("Decline", "ውድቅ አድርግ", "Didi"), x.id)}
    </div>`
        : ""
    }
  </article>`;
}

function counterOffer(id) {
  const x = state.offers.find((o) => o.id === id);
  modal(
    t("Counteroffer", "ሌላ ዋጋ አቅርብ", "Gatii biraa dhiyeessi"),
    `<p>${esc(x.title)} · ${money(x.price)}/kg × ${Number(x.kg)} kg</p>` +
      form(
        "counter",
        price() + (state.me.id === x.owner ? contact("response") : ""),
        t("Send counteroffer", "ሌላ ዋጋ ላክ", "Gatii biraa ergi"),
        id,
      ),
  );
}

function profileListings(title, symbol, rows, emptyText, action) {
  return `<section class="sheet">
    <h2>${icon(symbol)}${title}${count(rows.length)}</h2>
    ${
      rows.length
        ? rows
            .map(
              (x) => `<button type="button" class="item-link" onclick="detail(${Number(x.id)})">
      ${thumbnail(x)}<span>${esc(x.title)}<small>${esc(x.town)} · ${money(x.price)}/kg</small></span>${icon("arrow-right")}</button>`,
            )
            .join("")
        : emptySection(symbol, emptyText, action)
    }
  </section>`;
}

function dashboard() {
  const u = state.me;
  if (!u)
    return privatePage(
      t("Profile", "መገለጫ", "Eenyummaa"),
      "user",
      t("Sign in to see your profile.", "መገለጫዎን ለማየት ይግቡ።", "Eenyummaa kee ilaaluuf seeni."),
    );
  const mine = state.items.filter((x) => x.owner === u.id);
  const saved = state.items.filter((x) => state.saved.includes(x.id));
  const canSell = u.approved && u.role !== "buyer";
  const status = u.admin
    ? t("Administrator", "አስተዳዳሪ", "Bulchaa")
    : u.approved
      ? approvedLabel()
      : t("Pending approval", "ፈቃድ በመጠባበቅ ላይ", "Hayyama eeggachaa jira");
  main.innerHTML = `
    <section class="banner profile-banner">
      <span class="avatar">${initials(u.name)}</span>
      <div>
        <h1>${esc(u.name)}</h1>
        <div class="profile-meta">${roleName(u)}
          ${u.district ? `<span>${icon("map-pin")}${esc(u.district)}</span>` : ""}
          <span>${icon(u.approved ? "shield" : "clock")}${status}</span>
        </div>
      </div>
      ${u.admin ? btn(adminTitle(), "go(6)", "shield", "sell") : canSell ? btn(t("Sell produce", "ምርት ይሽጡ"), "sell()", "plus", "sell") : ""}
    </section>
    <div class="shortcuts row">
      <div class="actions">
        ${btn(t("Offers", "ቅናሾች") + count(state.offers.length), "go(4)", "inbox")}
        ${btn(t("Profit", "ትርፍ"), "go(3)", "calculator")}
      </div>
      <div class="actions">
        ${btn(t("Preferences", "ምርጫ", "Filannoo"), "options()", "sliders")}
        ${refreshButton()}
      </div>
    </div>
    <div class="page-grid profile-grid">
      <div class="stack">
        ${profileListings(
          t("My listings", "የእኔ ምርቶች", "Beeksisa koo"),
          "store",
          mine,
          t("No active listings.", "ንቁ ምርት የለም።", "Beeksisni hin jiru."),
          canSell ? btn(t("Sell produce", "ምርት ይሽጡ"), "sell()", "plus", "primary") : "",
        )}
        ${profileListings(
          t("Saved listings", "የተቀመጡ ምርቶች", "Beeksisa kuufame"),
          "bookmark",
          saved,
          t("Save a listing to find it here.", "እዚህ ለማየት ምርት ያስቀምጡ።", "Asitti arguuf beeksisa kuusi."),
          browse(),
        )}
      </div>
      <div class="stack">
        <section class="sheet">
          <h2>${icon("message")}${t("Messages", "መልዕክቶች")}${count(state.messages.length)}</h2>
          ${
            state.messages
              .map(
                (x) => `<article class="record">
            <b>${esc(x.name)} · ${esc(x.title)}</b><small>${date(x.stamp)}</small><p>${esc(x.body)}</p>
            ${x.sender !== u.id ? btn(t("Reply", "መልስ", "Deebisi"), `message(${Number(x.item)},${Number(x.sender)})`, "message") : ""}
          </article>`,
              )
              .join("") ||
            emptySection(
              "message",
              t("Your conversations will appear here.", "መልዕክቶችዎ እዚህ ይታያሉ።", "Ergaawwan kee asitti mul’atu."),
            )
          }
        </section>
        <section class="sheet">
          <h2>${icon("scan-line")}${t("Diagnosis history", "የምርመራ ታሪክ", "Seenaa qorannoo")}${count(state.history.length)}</h2>
          ${state.history.map((x) => `<details><summary>${date(x.stamp)}${icon("down")}</summary><p class="advice-text">${esc(x.result)}</p></details>`).join("")}
          ${
            state.history.length
              ? form(
                  "eraseHistory",
                  '<label class="check"><input type="checkbox" required>' +
                    t("Confirm deletion", "መሰረዙን ያረጋግጡ", "Haqamuu mirkaneessi") +
                    "</label>",
                  t("Erase history", "ታሪክ አጥፋ", "Seenaa haqi"),
                )
              : emptySection(
                  "leaf",
                  t("No leaf checks yet.", "ገና ምርመራ የለም።", "Baalli hin qoratamne."),
                  btn(t("Crop doctor", "ሰብል"), "go(1)", "scan-line"),
                )
          }
        </section>
      </div>
    </div>
    <section class="sheet signout row">${privacy()}${form("logout", "", icon("logout") + t("Sign out", "ውጣ"))}</section>`;
}

// Keep the selected admin section when a write reloads the account data.
let adminSection = "accounts";
function admin() {
  if (!state.me?.admin)
    return privatePage(
      adminTitle(),
      "shield",
      t("Administrator access is required.", "የአስተዳዳሪ ፈቃድ ያስፈልጋል።", "Hayyamni bulchaa barbaachisa."),
    );
  const pending = state.members.filter((x) => !x.approved).length;
  const metrics = [
    ["users", t("Members", "አባላት", "Miseensota"), state.members.length, "accounts"],
    ["clock", pendingLabel(), pending, "pending"],
    ["store", t("Active listings", "ንቁ ምርቶች", "Beeksisa hojii irra jiru"), state.items.length, "listings"],
    ["flag", t("Listing reports", "የምርት ሪፖርቶች", "Gabaasa beeksisaa"), state.flags.length, "reports"],
  ];
  const tabs = [
    ["accounts", t("Accounts", "መለያዎች", "Herregoota")],
    ["listings", t("Listings", "ምርቶች", "Beeksisa")],
    ["reports", t("Reports", "ሪፖርቶች", "Gabaasa")],
    ["prices", t("Market prices", "የገበያ ዋጋ", "Gatii gabaa")],
    ["audit", t("Audit log", "የተግባር ታሪክ", "Galmee hojii")],
  ];
  main.innerHTML =
    pageHeading(adminTitle(), btn(t("Profile", "መገለጫ", "Eenyummaa"), "go(5)", "user") + refreshButton()) +
    `
    <div class="metrics">${metrics
      .map(
        ([symbol, label, n, key]) => `
      <button type="button" onclick="selectAdmin('${key}')"><span class="medallion">${icon(symbol)}</span>
        <span><b>${n}</b>${label}</span></button>`,
      )
      .join("")}</div>
    <div class="tabstrip">${tabs.map(([key, label]) => `<button type="button" data-section="${key}" onclick="selectAdmin('${key}')">${label}</button>`).join("")}</div>
    <div id="management"></div>`;
  selectAdmin(adminSection);
}

function selectAdmin(key) {
  adminSection = key;
  const active = key === "pending" ? "accounts" : key;
  for (const button of main.querySelectorAll("[data-section]"))
    button.setAttribute("aria-pressed", button.dataset.section === active);
  const box = $("#management");
  if (active === "accounts") {
    const hint = t("Name, phone or woreda", "ስም፣ ስልክ ወይም ወረዳ", "Maqaa, bilbila ykn aanaa");
    box.innerHTML = `<section class="sheet">
      <div class="account-search row">
        <label>${icon("search")}<input id="find-member" type="search" aria-label="${hint}" placeholder="${hint}" oninput="members()"></label>
        <select id="member-status" aria-label="${t("Status", "ሁኔታ", "Haala")}" onchange="members()">
          <option value="all">${t("All accounts", "ሁሉም መለያዎች", "Herrega hunda")}</option>
          <option value="pending">${pendingLabel()}</option>
          <option value="approved">${approvedLabel()}</option>
        </select>
      </div>
      <div id="members"></div>
    </section>`;
    if (key === "pending") $("#member-status").value = "pending";
    members();
  } else if (key === "prices") {
    box.innerHTML = `<div class="page-grid">
      <section class="sheet"><h2>${icon("chart")}${t("Record market price", "የገበያ ዋጋ ይመዝግቡ", "Gatii gabaa galmeessi")}</h2>
      ${form(
        "price",
        field("crop", t("Crop", "ሰብል", "Midhaan")) +
          field("region", t("Region", "ክልል", "Naannoo")) +
          price() +
          field("source", t("Source", "ምንጭ", "Madda")),
        t("Save price", "ዋጋ አስቀምጥ", "Gatii kuusi"),
      )}</section>
      <section class="sheet"><h2>${t("Recorded prices", "የተመዘገቡ ዋጋዎች", "Gatii galmaa’e")}</h2>
        ${state.prices.map((x) => priceRow(x, true)).join("") || emptySection("chart", t("No prices recorded.", "ዋጋ አልተመዘገበም።", "Gatiin hin galmoofne."))}
      </section></div>`;
  } else if (key === "listings") {
    box.innerHTML = profileListings(
      t("Active listings", "ንቁ ምርቶች", "Beeksisa hojii irra jiru"),
      "store",
      state.items,
      t("No active listings.", "ንቁ ምርት የለም።", "Beeksisni hin jiru."),
      "",
    );
  } else if (key === "reports") {
    box.innerHTML = `<section class="sheet">${
      state.flags
        .map(
          (f) => `
      <article class="record">
        <b>${esc(f.title)} · #${Number(f.item)}</b><small>${date(f.stamp)}</small><p>${esc(f.reason)}</p>
        <div class="actions">
          ${state.items.some((x) => x.id === f.item) ? btn(t("Review listing", "ምርት ይመልከቱ", "Beeksisa ilaali"), "detail(" + Number(f.item) + ")") : ""}
          ${form("dismiss", "", t("Dismiss all reports for this listing", "ለዚህ ምርት ሁሉንም ሪፖርቶች ዝጋ", "Gabaasa beeksisa kanaa hunda cufi"), f.item)}
        </div>
      </article>`,
        )
        .join("") || emptySection("shield", t("No open reports.", "ሪፖርት የለም።", "Gabaasni hin jiru."))
    }</section>`;
  } else if (key === "audit") {
    box.innerHTML = `<section class="sheet">${
      state.audit
        .map(
          (x) => `
      <div class="record row"><b>${esc(x.action)} · #${esc(x.target)}</b>
        <span>${x.actor ? "#" + esc(x.actor) : t("Self service", "ራስ አገልግሎት", "Ofiin")}</span><small>${date(x.stamp)}</small></div>`,
        )
        .join("") || emptySection("clock", t("No activity yet.", "ምንም ድርጊት የለም።", "Hojiin hin jiru."))
    }</section>`;
  }
}

function members() {
  const q = $("#find-member").value.trim().toLowerCase();
  const status = $("#member-status").value;
  adminSection = status === "pending" ? "pending" : "accounts";
  const matches = state.members
    .filter((x) => status === "all" || (status === "approved") === Boolean(x.approved))
    .filter((x) => [x.name, x.phone, x.district].join(" ").toLowerCase().includes(q))
    .sort((a, b) => a.approved - b.approved || b.id - a.id);
  $("#members").innerHTML =
    matches
      .map((x) => {
        const role = x.admin ? t("Administrator", "አስተዳዳሪ", "Bulchaa") : roleName(x);
        return `<article class="member">
      <div class="identity"><span class="avatar">${initials(x.name)}</span>
        <div><b>${esc(x.name)}</b><small>#${Number(x.id)} · ${role}</small></div>
      </div>
      <div class="location">${esc(x.district || "")}<small>${esc(x.phone || "")}</small></div>
      ${x.approved ? badge(approvedLabel(), "positive") : badge(pendingLabel(), "waiting")}
      <div class="member-controls">${
        x.admin
          ? icon("shield")
          : !x.approved
            ? form("approve", "", icon("check") + t("Approve", "አጽድቅ", "Hayyami"), x.id)
            : btn(t("Manage", "አስተዳድር", "Bulchi"), "manageMember(" + Number(x.id) + ")", "sliders")
      }
      </div>
      ${x.available ? `<small>${t("Review after", "ከዚህ በኋላ ይከልሱ", "Booda ilaali")} ${date(x.available)}</small>` : ""}
      ${
        x.admin || state.passwordAccounts || state.preview
          ? ""
          : `<details><summary>${t("Lost SIM", "የጠፋ ሲም", "SIM bade")}${icon("down")}</summary>
         ${form("assist", '<label class="check"><input type="checkbox" required> I verified identity in person. Send a code to the new number.</label>' + phone(), "Authorize replacement SIM", x.id)}</details>`
      }
    </article>`;
      })
      .join("") ||
    emptySection("users", t("No matching accounts.", "ምንም መለያ አልተገኘም።", "Herregni hin argamne."));
}

function manageMember(id) {
  const x = state.members.find((u) => u.id === id);
  if (!x || x.admin || !x.approved) return;
  modal(
    esc(x.name),
    `<p>#${id} · ${roleName(x)}</p>` +
      form(
        "revoke",
        '<label class="check"><input type="checkbox" required>' +
          t(
            "I want to remove this account’s posting access.",
            "የዚህን መለያ የማተም ፈቃድ ማንሳት እፈልጋለሁ።",
            "Hayyama maxxansuu herrega kanaa haquu barbaada.",
          ) +
          "</label>",
        t("Revoke posting approval", "ፈቃድ አንሳ", "Hayyama haqi"),
        id,
      ),
  );
}
