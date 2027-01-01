const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog");
const routes = ["market", "crop-doctor", "weather", "profit", "offers", "profile", "admin"];
const currentPage = () => Math.max(0, routes.indexOf(new URLSearchParams(location.search).get("page")));
let am = localStorage.lang === "am",
  page = currentPage(),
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
    ? '<svg aria-hidden="true"><use href="/static/icons.svg?v=12#' +
      name +
      '"/></svg>'
    : "";
const btn = (text, action, i = "", style = "") =>
  `<button type="button" class="${style}" onclick="${action}">${icon(i)}${text}</button>`;
const money = (x) =>
  Number(x).toLocaleString("en", { maximumFractionDigits: 2 }) +
  " " +
  t("ETB", "ብር");
async function load() {
  try {
    let r = await fetch("/api");
    if (!r.ok) throw Error();
    state = await r.json();
    render();
    if (state.me) flushQueue();
  } catch {
    state = { items: [], offers: [], offline: true };
    render();
    notice(
      t(
        "Market unavailable. Showing examples only.",
        "ግንኙነት የለም። ምሳሌዎች ብቻ ይታያሉ።",
        "Gabaan hin argamu. Fakkeenya qofa.",
      ),
    );
  }
}
function notice(msg) {
  let a = $("aside");
  a.textContent = msg;
  a.hidden = false;
  setTimeout(() => (a.hidden = true), 4500);
}
async function go(n, comparePrices = false) {
  const url = new URL(location.href);
  if (n) url.searchParams.set("page", routes[n]);
  else url.searchParams.delete("page");
  if (n !== page) history.pushState(null, "", url);
  page = n;
  dialog.close();
  window.scrollTo(0, 0);
  await load();
  if (comparePrices) $("#compare")?.scrollIntoView();
}
window.addEventListener("popstate", () => {
  page = currentPage();
  dialog.close();
  load();
});
function render() {
  document.documentElement.classList.toggle(
    "night",
    localStorage.night === "1",
  );
  document.querySelector("#preferences").textContent = t(
    "Preferences",
    "ምርጫ",
    "Filannoo",
  );
  $("#owners").textContent = t(
    "Owners and administrators",
    "ባለቤቶችና አስተዳዳሪዎች",
    "Abbootii fi bulchitoota marsariitii",
  );
  document.documentElement.lang = language();
  document.documentElement.classList.toggle("lite", !!state.offline || localStorage.lite === "1");
  const waiting = state.offers.filter(
    (x) => x.status === "Pending" && x.turn === state.me?.id,
  ).length;
  const labels = [
    t("Market", "ገበያ"),
    t("Crop doctor", "ሰብል"),
    t("Weather", "አየር ሁኔታ"),
    t("Profit", "ትርፍ"),
    t("Offers", "ቅናሾች"),
  ];
  if (waiting) labels[4] += " (" + waiting + ")";
  const sections = ["store", "scan-line", "cloud-sun", "calculator", "inbox"];
  const title = labels[page] || (page === 5 ? t("Profile", "መገለጫ", "Eenyummaa") : adminTitle());
  document.title = title + " | EthioFarm";
  const profile = state.me
    ? `<button type="button" class="profile" onclick="account()" aria-label="${esc(state.me.name)}">
         <span class="avatar" aria-hidden="true">${initials(state.me.name)}</span>
         <span class="profile-name">${esc(state.me.name)}</span>${icon("down")}
       </button>`
    : btn(t("Sign in", "ግባ"), "account()", "user", "primary");
  $("header").innerHTML = `
    <div class="bar">
      <button class="logo" type="button" onclick="go(0)"><img src="/static/brand.svg" width="42" height="42" alt="">EthioFarm</button>
      <nav>${labels.map((text, i) =>
        `<button type="button" onclick="go(${i})" ${i === page ? 'aria-current="page"' : ""}>
           ${icon(sections[i])}<span>${text}</span>
         </button>`
      ).join("")}</nav>
      <div class="actions">
        ${btn(language().toUpperCase() + icon("down"), "languages()", "globe", "language")}
        ${profile}
      </div>
    </div>`;
  [market, doctor, weather, profit, offers, dashboard, admin][page]();
  if (state.offline)
    main.insertAdjacentHTML(
      "afterbegin",
      '<p class="panel">' +
        t(
          "Live data unavailable. Examples only.",
          "ምሳሌዎች ብቻ ይታያሉ።",
          "Fakkeenya qofa.",
        ) +
        "</p>",
    );
  if (state.preview)
    main.insertAdjacentHTML(
      "afterbegin",
      '<section class="trial"><b>Test market · Temporary data only</b><div class="actions">' +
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
function modal(title, body) {
  dialog.onclose = () => {
    if (!dialog.open) dialog.replaceChildren();
  };
  dialog.innerHTML = `<div class="row">
    <h2>${title}</h2>
    <button type="button" class="plain" aria-label="${t("Close", "ዝጋ", "Cufi")}" onclick="dialog.close()">${icon("x")}</button>
  </div>${body}`;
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
  const leaf = action === "diagnose";
  if (leaf) {
    out.className = "error";
    out.textContent = t(
      "Checking leaf…",
      "ቅጠሉ እየተመረመረ ነው…",
      "Baalli sakatta'amaa jira…",
    );
    f.querySelectorAll("input,select").forEach((el) => (el.disabled = true));
  }
  try {
    let file = data.get("photo");
    if (file?.size) {
      let img = await createImageBitmap(file),
        canvas = document.createElement("canvas"),
        ratio = Math.min(
          1,
          (leaf ? 512 : 1000) / Math.max(img.width, img.height),
        );
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      img.close();
      data.set(
        "photo",
        await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.82),
        ),
        "crop.jpg",
      );
    }
    if (action === "sell")
      data.set("kg", String(Number(data.get("kg")) * Number(data.get("unit"))));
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
    if (leaf) {
      const reply = await r.json();
      f.reset();
      if (!reply.matched) f.elements.crop.value = data.get("crop");
      resetLeafResult(f);
      previewLeaf(f.elements.photo);
      out.className = reply.matched ? "leaf-result" : "leaf-retry";
      if (reply.matched) {
        const [title, ...steps] = reply.result.split("\n\n");
        const heading = document.createElement("strong");
        heading.textContent = title;
        out.replaceChildren(heading, "\n\n" + steps.join("\n\n"));
      } else {
        const [message, guide, ...tips] = reply.result.split("\n\n");
        out.textContent = message;
        if (guide) {
          const comparison = document.createElement("span");
          comparison.className = "leaf-guide";
          const title = document.createElement("b");
          title.textContent = guide;
          comparison.append(title);
          for (const text of tips) {
            const tip = document.createElement("span");
            tip.textContent = text;
            comparison.append(tip);
          }
          out.append(comparison);
        }
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = t(
          "Try another photo",
          "ሌላ ፎቶ ይሞክሩ",
          "Suuraa biraa yaali",
        );
        retry.onclick = () => f.elements.photo.click();
        out.append(retry);
      }
      out.scrollIntoView({ block: "nearest" });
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
    if (action === "join" || action === "restore")
      return recoveryNotice((await r.json()).recovery);
    if (action === "scan" || action === "ask") {
      out.className = "";
      out.textContent = (await r.json()).result;
      if (action === "scan") state = await (await fetch("/api")).json();
      return;
    }
    dialog.close();
    if (action === "sell" || action === "logout") clearMarketFilters();
    if (action === "offer") return go(4);
    if (action === "logout") return go(0);
    const signedIn = ["verify", "login", "signin"].includes(action);
    if (action === "message" || (signedIn && ![1, 4, 6].includes(page))) return go(5);
    go(page);
  } catch {
    if (!navigator.onLine && data.has("ref")) {
      await queueAction(action, data);
      out.textContent = "Queued on this device.";
      return;
    }
    out.textContent = t(
      "Check the connection or image format.",
      "ግንኙነት ወይም ፎቶ ያረጋግጡ።",
      "Intarneetii yookaan gosa suuraa mirkaneessi.",
    );
  } finally {
    if (leaf)
      f.querySelectorAll("input,select").forEach((el) => (el.disabled = false));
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
        quantityInput() +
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
  if (x.image && localStorage.lite !== "1")
    body +=
      '<img class="detailPhoto" alt="" src="/photos/' + esc(x.image) + '">';
  body += "<p>" + esc(x.name) + (x.notes ? " · " + esc(x.notes) : "") + "</p>";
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
    body += listingMenu(x);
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
  "Arba Minch": [6.03, 37.55],
};
function quantityInput() {
  return (
    '<div class="weight">' +
    field("kg", t("Quantity", "መጠን", "Baay’ina"), "number") +
    "<label>" +
    t("Unit", "መለኪያ", "Safartuu") +
    '<select name="unit"><option value="1">kg</option><option value="100">' +
    t("Quintal", "ኩንታል", "Kuntaala") +
    ' (100 kg)</option><option value="1000">' +
    t("Tonne", "ቶን", "Toonii") +
    " (1,000 kg)</option></select></label></div>"
  );
}

load();
if ("serviceWorker" in navigator) {
  // A new version of this script should update the offline copy immediately.
  const version = new URL(document.currentScript.src).search;
  navigator.serviceWorker.register("/sw.js" + version).catch(() => {
    // The online site still works when offline storage is unavailable.
  });
}
