const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog");
let am = localStorage.lang === "am",
  page = 0,
  category = 0,
  query = "",
  state = { items: [], offers: [] };
const t = (en, ah, om) =>
  am ? ah : language() === "om" ? om || oromo[en] || en : en;
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name) =>
  name
    ? '<svg aria-hidden="true"><use href="/static/icons.svg#' +
      name +
      '"/></svg>'
    : "";
const btn = (text, action, i = "", style = "") =>
  `<button type="button" class="${style}" onclick="${action}">${icon(i)}${text}</button>`;
const money = (x) =>
  Number(x).toLocaleString("en", { maximumFractionDigits: 2 }) +
  " " +
  t("ETB", "ብር");
const examples = [
  ["White teff", "ነጭ ጤፍ", "Bishoftu", 145, 250, "1F33E", "#f2dfac"],
  ["Fresh tomatoes", "ቲማቲም", "Adama", 48, 120, "1F345", "#f3cec0"],
  ["Yellow maize", "በቆሎ", "Hawassa", 52, 500, "1F33D", "#d5e5ae"],
  ["Teff straw", "የጤፍ ገለባ", "Debre Birhan", 12, 350, "1F33E", "#e5cfaa"],
  ["Potatoes", "ድንች", "Holeta", 38, 150, "1F954", "#efd8ba"],
  ["White teff", "ነጭ ጤፍ", "Addis Ababa", 158, 100, "1F33E", "#e1eac4"],
];
function items() {
  return [
    ...state.items,
    ...examples.map(([en, ah, town, price, kg, pic, bg], i) => ({
      id: -i - 1,
      title: t(en, ah),
      town,
      price,
      kg,
      pic,
      bg,
      kind: i === 3 ? "Feed" : "Crops",
    })),
  ];
}
async function load() {
  try {
    let r = await fetch("/api");
    if (!r.ok) throw Error();
    state = await r.json();
    render();
    if (state.me) flushQueue();
  } catch {
    state = { items: [], offers: [] };
    render();
    notice(
      t("Offline. Only examples are available.", "ግንኙነት የለም። ምሳሌዎች ብቻ ይታያሉ።"),
    );
  }
}
function notice(msg) {
  let a = $("aside");
  a.textContent = msg;
  a.hidden = false;
  setTimeout(() => (a.hidden = true), 4500);
}
function go(n) {
  page = n;
  dialog.close();
  window.scrollTo(0, 0);
  load();
}
function render() {
  $("#owners").textContent = t("Owners and administrators", "ባለቤቶችና አስተዳዳሪዎች", "Abbootii fi bulchitoota marsariitii");
  document.documentElement.lang = language();
  const labels = [
    t("Market", "ገበያ"),
    t("Crop doctor", "ሰብል"),
    t("Weather", "አየር ሁኔታ"),
    t("Profit", "ትርፍ"),
    t("Offers", "ቅናሾች"),
  ];
  $("header").innerHTML =
    `<div class="bar"><div class="logo" onclick="go(0)">${icon("sprout")}EthioFarm</div><nav>${labels.map((l, i) => btn(l, "go(" + i + ")", ["store", "scan-line", "cloud-sun", "calculator", "inbox"][i], i === page ? "active" : "")).join("")}</nav><div class="actions">${btn(language().toUpperCase(), "languages()", "globe", "plain")}${btn(state.me ? esc(state.me.name) : t("Sign in", "ግባ"), "account()", "user", "primary")}</div></div>`;
  [market, doctor, weather, profit, offers, dashboard, admin][page]();
  if (state.preview)
    main.insertAdjacentHTML(
      "afterbegin",
      '<section class="trial"><b>Test website · Temporary data</b><small>Use fictional details. Switch roles to test both sides.</small><div class="actions">' +
        ["Farmer", "Buyer", "Admin", "Feed trader"]
          .map((name, i) =>
            btn(
              name,
              "switchSample(" + (i + 1) + ")",
              "",
              state.me?.id === i + 1 ? "primary" : "",
            ),
          )
          .join("") +
        "</div></section>",
    );
}
function market() {
  main.innerHTML = `<section class="hero"><div class="tag">${icon("leaf")}${t("ETHIOPIAN FARM MARKET", "የኢትዮጵያ የግብርና ገበያ")}</div><h1>${t("Farm to market.", "ከእርሻ ወደ ገበያ")}</h1><p>${t("Buy and sell crops and animal feed directly with farmers across Ethiopia.", "ሰብልና የእንስሳት መኖ ከአርሶ አደሮች ጋር በቀጥታ ይገበያዩ።")}</p><div class="actions">${btn(t("Sell produce", "ምርት ይሽጡ"), "sell()", "plus", "primary")}${btn(t("Compare prices", "ዋጋ ያነጻጽሩ"), "go(3)", "calculator")}</div></section>
<div class="row tools"><h2>${t("Marketplace", "ገበያ")}</h2><div class="search">${icon("search")}<input type="search" value="${esc(query)}" placeholder="${t("Search crops or locations", "ሰብል ወይም ቦታ ይፈልጉ")}" oninput="query=this.value;cards()"></div></div>
<div class="chips">${[t("All listings", "ሁሉም"), t("Crops", "ሰብል"), t("Animal feed", "መኖ")].map((l, i) => btn(l, "category=" + i + ";market()", ["", "wheat", "leaf"][i], category === i ? "primary" : "")).join("")}</div><details class="filters"><summary>${t("Filter by region and price", "በቦታና በዋጋ አጣራ", "Naannoo fi gatii")}</summary><div class="row"><input id="area" placeholder="Region / woreda" oninput="cards()"><input type="number" min="0" id="maximum" placeholder="Max ETB/kg" oninput="cards()"></div></details><div class="grid"></div>`;
  cards();
}
function cards() {
  $(".grid").innerHTML =
    items()
      .filter(
        (x) =>
          x.town.toLowerCase().includes($("#area").value.toLowerCase()) &&
          (!$("#maximum").value || x.price <= Number($("#maximum").value)) &&
          (!category || x.kind === ["", "Crops", "Feed"][category]) &&
          (x.title + " " + x.town)
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
      )
      .map(
        (x) =>
          `<article onclick="detail(${x.id})"><div class="art" style="--bg:${x.bg || "#deebce"}"><img loading="lazy" alt="" class="${x.image ? "" : "icon"}" src="${x.image ? "/photos/" + x.image : "/static/" + (x.pic || "1F33E") + ".svg"}"><b class="badge">${x.id < 0 ? t("Example", "ምሳሌ") : x.kind === "Feed" ? t("Feed", "መኖ") : t("Crop", "ሰብል")}</b></div><div class="body"><h3>${esc(x.title)}</h3><p>${icon("map-pin")}${esc(x.town)} · ${x.kg} kg</p><div class="row"><span><strong>${money(x.price)}</strong> / kg</span><button aria-label="View ${esc(x.title)}">${icon("arrow-right")}</button></div></div></article>`,
      )
      .join("") || t("No matches", "አልተገኘም");
}
function modal(title, body) {
  dialog.onclose = () => {
    if (!dialog.open) dialog.replaceChildren();
  };
  dialog.innerHTML = `<div class="row"><h2>${title}</h2>${btn("", "dialog.close()", "x", "plain")}</div>${body}`;
  if (!dialog.open) dialog.showModal();
}
const field = (name, label, type = "text", extra = "") =>
  `<label>${label}<input name="${name}" type="${type}" required ${type === "number" ? 'min=".01" step=".01" max="1000000000"' : type === "text" ? 'maxlength="60"' : ""} ${extra}></label>`;
const price = () =>
  field("price", t("Price per kg (ETB)", "በኪሎ ዋጋ (ብር)"), "number");
const photo = (required) =>
  `<label>${t("Photo", "ፎቶ")}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" ${required ? "required" : ""}></label>`;
const form = (action, content, label, id = "") =>
  `<form onsubmit="submitForm(event,'${action}')"><input type="hidden" name="id" value="${id}">${content}<button class="primary">${label}</button><output class="error"></output></form>`;
async function submitForm(e, action) {
  e.preventDefault();
  let f = e.target,
    data = new FormData(f),
    out = f.querySelector("output"),
    submit = f.querySelector("button");
  submit.disabled = true;
  out.textContent = "…";
  try {
    let file = data.get("photo");
    if (file?.size) {
      let img = await createImageBitmap(file),
        canvas = document.createElement("canvas"),
        ratio = Math.min(1, 1000 / Math.max(img.width, img.height));
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      data.set(
        "photo",
        await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.82),
        ),
        "crop.jpg",
      );
    }
    data.set("lang", language());
    if (["sell", "scan"].includes(action)) {
      data.set("ref", crypto.randomUUID());
      if (!navigator.onLine) {
        await queueAction(action, data);
        out.textContent = "Saved on this device until reconnected.";
        return;
      }
    }
    let r = await fetch("/api/" + action, {
      method: "POST",
      headers: { "X-EthioFarm": "1" },
      body: data,
    });
    if (!r.ok) {
      out.textContent =
        r.headers.get("Content-Type")?.includes("text/html") &&
        r.status !== 409 &&
        r.status !== 503 &&
        r.status !== 401
          ? t("Check your input or refresh.", "መረጃውን ያረጋግጡ።")
          : (await r.text()).slice(0, 150);
      return;
    }
    if (action === "otp") {
      let x = await r.json();
      return verifyScreen(x.purpose, x.phone);
    }
    if (action === "assist" || action === "review") {
      out.textContent =
        action === "assist"
          ? "SMS sent. Use Lost SIM on the member’s device."
          : "Review requested.";
      return;
    }
    if (action === "scan") {
      out.className = "";
      out.textContent = (await r.json()).result;
      return;
    }
    dialog.close();
    if (action === "sell") {
      query = "";
      category = 0;
    }
    go(
      action === "offer"
        ? 4
        : action === "logout"
          ? 0
          : ["verify", "login", "message"].includes(action)
            ? 5
            : page,
    );
  } catch {
    if (!navigator.onLine && data.has("ref")) {
      await queueAction(action, data);
      out.textContent = "Queued on this device.";
      return;
    }
    out.textContent = t(
      "Check the connection or image format.",
      "ግንኙነት ወይም ፎቶ ያረጋግጡ።",
    );
  } finally {
    submit.disabled = false;
  }
}
function sell() {
  if (!state.me) return account();
  if (!state.me.approved || state.me.role === "buyer")
    return modal(
      t("Sell produce", "ምርት ይሽጡ"),
      "Only approved farmers and feed traders can post.",
    );
  modal(
    t("Sell produce", "ምርት ይሽጡ"),
    form(
      "sell",
      field("title", t("Product", "ምርት")) +
        `<select name="kind"><option value="Crops" ${state.me.role === "feed_trader" ? "disabled" : ""}>${t("Crops", "ሰብል")}</option><option value="Feed">${t("Animal feed / straw", "መኖ / ገለባ")}</option></select>` +
        field("town", t("Town", "ከተማ")) +
        field("kg", t("Quantity (kg)", "ክብደት (ኪሎ)"), "number") +
        price() +
        photo(false) +
        '<textarea name="notes" maxlength="400" placeholder="' +
        t("Optional details", "ተጨማሪ መረጃ") +
        '"></textarea>',
      t("Publish listing", "ያትሙ"),
    ),
  );
}
const contact = (name) =>
  field(name, t("Contact shared with trading partner", "ለገበያ አጋር የሚሰጥ ስልክ"));
function detail(id) {
  let x = items().find((y) => y.id === id);
  let body = `<p>${esc(x.town)} · ${x.kg} kg × ${money(x.price)} = ${money(x.price * x.kg)}</p>`;
  if (id < 0)
    return modal(
      esc(x.title),
      body +
        t(
          "Example only. No seller or verified market price.",
          "ምሳሌ ብቻ። የተረጋገጠ ዋጋ አይደለም።",
        ),
    );
  body += "<p>" + esc(x.name) + " · " + esc(x.notes) + "</p>";
  if (!state.me) body += btn(t("Sign in to offer", "ግባ"), "account()");
  else {
    if (x.owner !== state.me.id)
      body +=
        btn(
          t("Messages", "መልዕክቶች"),
          "message(" + id + "," + x.owner + ")",
          "inbox",
        ) +
        form(
          "offer",
          price() + contact("contact"),
          t("Offer for full quantity", "ዋጋ ያቅርቡ"),
          id,
        );
    if (x.owner === state.me.id || state.me.admin)
      body += form(
        "remove",
        '<label><input type="checkbox" required>' +
          t("Delete listing and all offers", "ምርትና ቅናሾችን ያስወግዱ") +
          "</label>",
        t("Delete", "ሰርዝ"),
        id,
      );
  }
  modal(esc(x.title), body);
}
function offers() {
  main.innerHTML =
    '<section class="panel row"><h2>' +
    t("My offers", "የእኔ ቅናሾች") +
    "</h2>" +
    btn(t("Refresh", "አድስ"), "load()", "refresh-cw") +
    "</section>";
  if (!state.me)
    return (main.innerHTML += btn(t("Sign in", "ግባ"), "account()"));
  main.innerHTML +=
    state.offers
      .map((x) => {
        let seller = state.me.id === x.owner,
          turn = x.turn === state.me.id && x.status === "Pending";
        let controls = turn
          ? form(
              "accept",
              seller ? contact("response") : "",
              t("Accept", "ተቀበል"),
              x.id,
            ) +
            form(
              "counter",
              price() + (seller ? contact("response") : ""),
              t("Counteroffer", "ሌላ ዋጋ አቅርብ"),
              x.id,
            ) +
            form("decline", "", t("Decline", "ውድቅ አድርግ"), x.id)
          : "";
        return `<section class="panel"><h3>${esc(x.title)} · ${seller ? t("Received", "የደረሰ") : t("Sent", "የተላከ")}</h3><strong>${money(x.price)} / kg × ${x.kg} kg</strong><p>${esc(seller ? x.buyerName + " · " + x.contact : x.response)}</p>${t(x.status, { Accepted: "ተቀባይነት አግኝቷል", Pending: "በመጠባበቅ ላይ", Declined: "ውድቅ ተደርጓል" }[x.status])}${controls}</section>`;
      })
      .join("") ||
    '<section class="panel">' + t("No offers yet.", "ቅናሽ የለም።") + "</section>";
}
function doctor() {
  main.innerHTML = `<section class="panel"><h2>${t("Crop doctor", "የሰብል ጤና")}</h2><p>${t("Use a clear daylight photo of one affected leaf. AI can be wrong. Confirm with a local agricultural adviser.", "የተጎዳውን ቅጠል በብርሃን ፎቶ ያንሱ። ውጤቱን ከግብርና ባለሙያ ጋር ያረጋግጡ።")}</p>${!state.ai ? t("AI is unavailable. Use the guide below.", "AI አይገኝም። የታችኛውን ምክር ይመልከቱ።") : !state.me ? btn(t("Sign in", "ግባ"), "account()") : form("scan", optional("crop", t("Primary crop", "ዋና ሰብል")) + photo(true) + t("The photo is sent to OpenAI. Avoid faces or personal details.", "ፎቶው ለOpenAI ይላካል። የግል መረጃ አያካትቱ።"), t("Analyze photo", "ፎቶ መርምር"))}</section>
<section class="panel"><h2>${t("Field guide", "የእርሻ ምክር")}</h2>
<p>${t("Leaf spots · Avoid wetting leaves when watering. Clean tools between plants and ask an extension worker about spreading spots.", "የቅጠል ነጠብጣብ · ውሃ ሲያጠጡ ቅጠሉን አያርጥቡ። መሳሪያዎችን ያጽዱ። ባለሙያ ያማክሩ።")}</p>
<p>${t("Yellow leaves · Check for waterlogged soil and inspect leaf undersides for pests before applying fertilizer.", "ቢጫ ቅጠል · ማዳበሪያ ከመጠቀም በፊት የውሃ መተኛትና በቅጠል ስር ተባይ መኖሩን ያረጋግጡ።")}</p>
<p>${t("Feed · Store dry straw off the ground. Never feed moldy or pesticide-contaminated residues.", "መኖ · ደረቅ ገለባን ከመሬት ከፍ አድርገው ያከማቹ። የሻገተ ወይም በኬሚካል የተበከለ መኖ አይጠቀሙ።")}</p></section>`;
}
const towns = {
  "Addis Ababa": [9.03, 38.74],
  Adama: [8.54, 39.27],
  Hawassa: [7.05, 38.48],
  "Bahir Dar": [11.6, 37.39],
  Mekelle: [13.5, 39.47],
  Jimma: [7.67, 36.83],
  Gondar: [12.6, 37.47],
  Jijiga: [9.35, 42.8],
  Bishoftu: [8.75, 38.98],
  Harar: [9.31, 42.12],
  "Dire Dawa": [9.6, 41.86],
  ArbaMinch: [6.03, 37.55],
};
function weather() {
  main.innerHTML = `<section class="panel"><h2>${t("5-day forecast", "የ5 ቀን ትንበያ")}</h2><select onchange="forecast(this.value)">${Object.keys(
    towns,
  )
    .map((k) => "<option>" + k + "</option>")
    .join(
      "",
    )}</select><div id="forecast"></div><p>Open-Meteo · °C · ${t("Rain probability", "የዝናብ እድል")}</p></section>`;
  forecast("Addis Ababa");
}
async function forecast(city) {
  let box = $("#forecast"),
    [lat, lon] = towns[city];
  box.textContent = "…";
  try {
    let key = "forecast-" + city,
      cache = JSON.parse(localStorage.getItem(key) || "null"),
      d = cache?.daily;
    if (!d || Date.now() - cache.saved > 7200000) {
      let r = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=" +
          lat +
          "&longitude=" +
          lon +
          "&timezone=Africa%2FAddis_Ababa&forecast_days=5&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        { signal: AbortSignal.timeout(10000) },
      );
      d = (await r.json()).daily;
      localStorage.setItem(
        key,
        JSON.stringify({ daily: d, saved: Date.now() }),
      );
    }
    if ($("main select")?.value !== city) return;
    box.innerHTML =
      d.time
        .map(
          (day, i) =>
            `<p class="row">${esc(day)} <b>${Number(d.temperature_2m_min[i])}° – ${Number(d.temperature_2m_max[i])}°</b> ${esc(d.precipitation_probability_max[i] ?? "—")}%</p>`,
        )
        .join("") +
      (d.precipitation_probability_max[0] >= 60
        ? t(
            "Rain likely today. Cover harvested grain.",
            "ዝናብ ሊዘንብ ይችላል። የተሰበሰበውን እህል ይሸፍኑ።",
          )
        : t(
            "Check soil moisture before watering.",
            "ከማጠጣትዎ በፊት የአፈር እርጥበት ይፈትሹ።",
          ));
  } catch {
    if ($("main select")?.value === city)
      box.textContent = t(
        "Forecast unavailable. Check your connection and try again.",
        "ትንበያ አይገኝም። ግንኙነት ያረጋግጡ።",
      );
  }
}
function profit() {
  main.innerHTML = `<section class="panel"><h2>${t("Profit calculator", "የትርፍ ማስያ")}</h2><form onsubmit="event.preventDefault();calculate()" oninput="calculate()">${price() + field("kg", t("Quantity (kg)", "ክብደት (ኪሎ)"), "number")}${[t("Production costs", "የምርት ወጪ"), t("Transport costs", "የመጓጓዣ ወጪ"), t("Other costs", "ሌሎች ወጪዎች")].map((l, i) => "<label>" + l + ' (ETB)<input type="number" min="0" step=".01" required name="cost' + i + '" value="0"></label>').join("")}<strong id="result"></strong></form></section><section class="panel"><h2>${t("Compare asking prices", "ዋጋ ያነጻጽሩ")}</h2>${snapshots()}<p>${t("Choose a price to use it above. Examples are illustrative.", "ዋጋ ይምረጡ። ምሳሌዎች ለማሳያ ብቻ ናቸው።")}</p>${items()
    .sort((a, b) => a.title.localeCompare(b.title) || a.price - b.price)
    .map(
      (x) =>
        `<p class="row"><span>${esc(x.title)} · ${esc(x.town)} ${x.id < 0 ? t("(example)", "(ምሳሌ)") : ""}</span>${btn(money(x.price) + "/kg", "usePrice(" + x.price + "," + x.kg + ")")}</p>`,
    )
    .join("")}</section>`;
}
function usePrice(p, k) {
  let f = $("main form");
  f.price.value = p;
  f.kg.value = k;
  calculate();
  window.scrollTo(0, 0);
}
function calculate() {
  let f = $("main form");
  $("#result").textContent = f.checkValidity()
    ? t("Revenue", "ገቢ") +
      " " +
      money(f.kg.value * f.price.value) +
      " · " +
      t("Expected profit ", "የሚጠበቅ ትርፍ ") +
      money(
        f.kg.value * f.price.value -
          f.cost0.value -
          f.cost1.value -
          f.cost2.value,
      )
    : "";
}
load();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
