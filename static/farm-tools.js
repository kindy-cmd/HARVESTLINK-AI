// Layout helpers shared by the tools and account pages.
function pageHeading(title, actions = "") {
  return `<div class="page-heading"><h1>${title}</h1><div class="actions">${actions}</div></div>`;
}

function refreshButton(action = "load()") {
  const text = t("Refresh", "አድስ", "Haaromsi");
  return `<button type="button" class="refresh" aria-label="${text}" onclick="${action}">${icon("refresh-cw")}<span>${text}</span></button>`;
}

function emptySection(symbol, text, action = "") {
  return `<div class="no-data"><div class="medallion">${icon(symbol)}</div><p>${text}</p>${action}</div>`;
}

function doctor() {
  const tips = [
    [
      "leaf",
      t(
        "Leaf spots · Avoid wetting leaves when watering. Clean tools between plants and ask an extension worker about spreading spots.",
        "የቅጠል ነጠብጣብ · ውሃ ሲያጠጡ ቅጠሉን አያርጥቡ። መሳሪያዎችን ያጽዱ። ባለሙያ ያማክሩ።",
      ),
    ],
    [
      "sprout",
      t(
        "Yellow leaves · Check for waterlogged soil and inspect leaf undersides for pests before applying fertilizer.",
        "ቢጫ ቅጠል · ማዳበሪያ ከመጠቀም በፊት የውሃ መተኛትና በቅጠል ስር ተባይ መኖሩን ያረጋግጡ።",
      ),
    ],
    [
      "wheat",
      t(
        "Feed · Store dry straw off the ground. Never feed moldy or pesticide-contaminated residues.",
        "መኖ · ደረቅ ገለባን ከመሬት ከፍ አድርገው ያከማቹ። የሻገተ ወይም በኬሚካል የተበከለ መኖ አይጠቀሙ።",
      ),
    ],
  ];
  main.innerHTML = `
    <section class="banner canopy">
      <div class="tag">${t("Plant health", "የዕፅዋት ጤና", "Fayyaa biqiltootaa")}</div>
      <h1>${t("Crop doctor", "የሰብል ጤና")}</h1>
      <p>${t("Check a leaf for signs of disease and find out what to do next.", "የበሽታ ምልክቶችን በቅጠሉ ላይ ይፈትሹ፣ ቀጣዩን እርምጃም ይወቁ።", "Mallattoo dhibee baala irratti ilaali, tarkaanfii itti aanu bari.")}</p>
    </section>
    <div class="page-grid">
      <section class="sheet diagnosis">
        <h2>${icon("scan-line")}${t("AI leaf check", "የቅጠል ምርመራ በ AI", "Sakatta'iinsa baalaa AI")}</h2>
        ${state.ai === "CropGuard" ? "" : `<p>${t("Use a clear daylight photo of one affected leaf. AI can be wrong. Confirm with a local agricultural adviser.", "የተጎዳውን ቅጠል በብርሃን ፎቶ ያንሱ። ውጤቱን ከግብርና ባለሙያ ጋር ያረጋግጡ።")}</p>`}
        ${aiForm()}
      </section>
      <div class="stack">
        <section class="sheet guide">
          <h2>${t("Field guide", "የእርሻ ምክር")}</h2>
          ${tips
            .map(([symbol, tip]) => {
              const [title, advice] = tip.split(" · ");
              return `<div class="entry"><span class="medallion">${icon(symbol)}</span>
              <div><h3>${title}</h3><p>${advice}</p></div></div>`;
            })
            .join("")}
        </section>
        ${academy()}
      </div>
    </div>`;
}

function weather() {
  const city = Object.hasOwn(towns, localStorage.weatherCity) ? localStorage.weatherCity : "Addis Ababa";
  const selector = `<label class="town-select">${icon("map-pin")}
    <select id="town" aria-label="${t("Town", "ከተማ")}" onchange="forecast(this.value)">
      ${Object.keys(towns)
        .map((k) => `<option>${k}</option>`)
        .join("")}
    </select></label>`;
  main.innerHTML =
    pageHeading(
      t("Weather", "አየር ሁኔታ"),
      selector + refreshButton("forecast(document.getElementById('town').value,true)"),
    ) + '<div id="forecast" aria-live="polite"></div>';
  $("#town").value = city;
  forecast(city);
}

function skyCondition(code) {
  if (code === 0) return ["sun", t("Clear sky", "ጥርት ያለ ሰማይ", "Samii qulqulluu")];
  if (code === 1 || code === 2) return ["cloud-sun", t("Partly cloudy", "በከፊል ደመናማ", "Gartokkoon duumessa")];
  if (code === 3) return ["cloud", t("Cloudy", "ደመናማ", "Duumessa")];
  if ([45, 48].includes(code)) return ["cloud", t("Fog", "ጭጋግ", "Awwaara bishaanii")];
  if (code >= 95) return ["storm", t("Thunderstorms", "ነጎድጓድ", "Bakka bu'aa")];
  if ((code >= 71 && code <= 77) || [85, 86].includes(code)) return ["cloud", t("Snow", "በረዶ", "Cabbii")];
  if (code >= 51 && code <= 82) return ["rain", t("Rain", "ዝናብ", "Rooba")];
  return ["", ""];
}

const dailyFields = [
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_probability_max",
  "precipitation_sum",
  "weather_code",
];
function validForecast(daily) {
  return (
    Array.isArray(daily?.time) &&
    daily.time.length === 7 &&
    daily.time.every((day) => /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day))) &&
    dailyFields.slice(0, 4).every((k) => Array.isArray(daily[k]) && daily[k].length === 7)
  );
}
let weatherRequest;
async function forecast(city, refresh = false) {
  weatherRequest?.abort();
  const request = (weatherRequest = new AbortController());
  const box = $("#forecast");
  const key = "forecast7-" + city;
  const today = new Date(Date.now() + 10800000).toISOString().slice(0, 10);
  let data;
  try {
    localStorage.weatherCity = city;
    data = JSON.parse(localStorage.getItem(key));
  } catch {
    /* Storage is optional. */
  }
  const cached = validForecast(data?.daily) && Number.isFinite(data.saved) && data.daily.time[0] === today;
  const timeout = setTimeout(() => request.abort(), 10000);
  let stale = false;
  box.innerHTML = `<div class="banner sky loading">${icon("cloud-sun")} ${t("Loading forecast…", "ትንበያ በመጫን ላይ…", "Raaga fe’aa jira…")}</div>`;
  try {
    if (refresh || !cached || Date.now() - data.saved > 7200000 || !data.daily.weather_code) {
      const [latitude, longitude] = towns[city];
      const params = new URLSearchParams({
        latitude,
        longitude,
        timezone: "Africa/Addis_Ababa",
        forecast_days: 7,
        daily: dailyFields.join(","),
      });
      const r = await fetch("https://api.open-meteo.com/v1/forecast?" + params, { signal: request.signal });
      if (!r.ok) throw Error();
      const { daily } = await r.json();
      if (!validForecast(daily)) throw Error();
      data = { daily, saved: Date.now() };
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        /* Show the forecast anyway. */
      }
    }
  } catch {
    if (request !== weatherRequest || !box.isConnected) return;
    if (!cached) {
      box.innerHTML = `<div class="sheet">${emptySection(
        "cloud-sun",
        t("Forecast unavailable. Check your connection and try again.", "ትንበያ አይገኝም። ግንኙነት ያረጋግጡ።"),
        refreshButton("forecast(document.getElementById('town').value,true)"),
      )}</div>`;
      return;
    }
    stale = true;
  } finally {
    clearTimeout(timeout);
  }
  if (request !== weatherRequest || !box.isConnected) return;
  showWeek(box, city, data, today, stale);
}

function showWeek(box, city, { daily: d, saved }, today, stale) {
  const locale = language() === "en" ? "en-GB" : language() + "-ET";
  const unit = (value, suffix) => (Number.isFinite(value) ? value + suffix : "—");
  const days = d.time.map((day, i) => {
    const dt = new Date(day + "T12:00:00+03:00");
    const format = (opts) => dt.toLocaleDateString(locale, { timeZone: "Africa/Addis_Ababa", ...opts });
    const [symbol, label] = skyCondition(d.weather_code?.[i]);
    return {
      name: day === today ? t("Today", "ዛሬ", "Har’a") : format({ weekday: "short" }),
      date: format({ month: "short", day: "numeric" }),
      high: unit(d.temperature_2m_max[i], "°"),
      low: unit(d.temperature_2m_min[i], "°"),
      chance: unit(d.precipitation_probability_max[i], "%"),
      rain: unit(d.precipitation_sum[i], " mm"),
      sky: `<span class="weather-icon ${symbol}">${icon(symbol)}</span>`,
      label,
    };
  });
  box.innerHTML = `<section class="banner sky"></section>
    <div class="week-title row"><h2>${t("7-day forecast", "የ7 ቀን ትንበያ", "Raaga guyyaa torbaa")}</h2>
      <small>${stale ? t("Saved forecast", "የተቀመጠ ትንበያ", "Raaga kuufame") : t("Updated", "ተዘምኗል", "Haaromfame")} · ${new Date(saved).toLocaleString(locale, { timeZone: "Africa/Addis_Ababa", hour: "2-digit", minute: "2-digit" })} EAT</small>
    </div>
    <div class="week">${days
      .map(
        (x) => `
      <button type="button" class="day">
        <span class="day-name">${x.name}<small>${x.date}</small></span>
        <span title="${x.label}">${x.sky}</span>
        <span class="temps">${x.high} <span>${x.low}</span></span>
        <span class="chance">${icon("drop")} ${x.chance}</span>
        <small>${x.rain}</small>
      </button>`,
      )
      .join("")}
    </div>
    <div class="weather-advice"></div>
    <small class="credit"><a href="https://open-meteo.com/" rel="noreferrer">Open-Meteo</a> · °C · ${t("Rain probability", "የዝናብ እድል")}</small>`;
  const buttons = box.querySelectorAll(".day");
  function selectDay(i) {
    const x = days[i];
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", i === n));
    box.querySelector(".sky").innerHTML = `
      <div class="tag">${x.name} · ${x.date}</div><h2>${esc(city)}</h2>
      <div class="outlook">${x.sky} <b aria-label="${t("High", "ከፍተኛ", "Olaanaa")} ${x.high}">${x.high}</b><span>${x.label}<small>${t("Low", "ዝቅተኛ", "Gadi aanaa")} ${x.low}</small></span></div>
      <div class="rainline">${icon("drop")} ${t("Rain probability", "የዝናብ እድል")} ${x.chance} <span>${x.rain}</span></div>`;
    const advice =
      d.precipitation_probability_max[i] >= 60
        ? t(
            "Rain is likely. Cover harvested grain and check drainage.",
            "ዝናብ ሊዘንብ ይችላል። የተሰበሰበውን እህል ይሸፍኑ፣ ፍሳሹንም ይፈትሹ።",
            "Roobni ni eegama. Midhaan sassaabame haguugi, yaa’a bishaanii ilaali.",
          )
        : t("Check soil moisture before watering.", "ከማጠጣትዎ በፊት የአፈር እርጥበት ይፈትሹ።");
    box.querySelector(".weather-advice").innerHTML =
      `${icon("sprout")}<b>${x.name}</b><span>${advice}</span>`;
  }
  buttons.forEach((b, i) => (b.onclick = () => selectDay(i)));
  selectDay(0);
}

// Keep posted asking prices separate from recorded market observations.
function priceRow(x, manage = false) {
  const listing = x.title !== undefined;
  const meta = listing
    ? esc(x.town) +
      " · " +
      Number(x.kg).toLocaleString("en") +
      " kg" +
      (x.id < 0 ? " · " + t("Example", "ምሳሌ") : "")
    : esc(x.region) + " · " + esc(x.source) + " · " + date(x.stamp);
  const amount = money(x.price) + "/kg";
  const action = manage
    ? form("unprice", "", t("Remove price", "ዋጋ አስወግድ", "Gatii haqi"), x.id)
    : btn(amount + icon("arrow-right"), `usePrice(${Number(x.price)},${listing ? Number(x.kg) : "null"})`);
  return `<div class="quote row">
    <div><b>${esc(listing ? x.title : x.crop)}${manage ? " · " + amount : ""}</b><small>${meta}</small></div>
    ${action}</div>`;
}

function profit() {
  const listed = items().sort((a, b) => a.title.localeCompare(b.title) || a.price - b.price);
  const rates = state.prices || [];
  const costs = [
    t("Production", "ምርት", "Oomisha"),
    t("Transport", "መጓጓዣ", "Geejjiba"),
    t("Other costs", "ሌሎች ወጪዎች"),
  ];
  main.innerHTML =
    pageHeading(
      t("Profit calculator", "የትርፍ ማስያ"),
      btn(t("Reset", "እንደገና ጀምር", "Haaromsi"), "resetProfit()", "refresh-cw"),
    ) +
    `
    <div class="page-grid calculator-grid">
      <section class="sheet inputs">
        <h2>${icon("basket")}${t("Sale details", "የሽያጭ ዝርዝር", "Odeeffannoo gurgurtaa")}</h2>
        <form id="calculator" onsubmit="event.preventDefault();calculate()" oninput="calculate()">
          ${quantityInput()}${price()}
          <h2>${icon("wallet")}${t("Expenses", "ወጪዎች", "Baasii")} <small>${t("ETB", "ብር")}</small></h2>
          <div class="costs">${costs.map((l, i) => `<label>${l}<input type="number" min="0" step=".01" required name="cost${i}" value="0"></label>`).join("")}</div>
        </form>
      </section>
      <section id="result" aria-live="polite" aria-atomic="true"></section>
    </div>
    <section class="sheet comparison" id="compare">
      <h2>${icon("chart")}${t("Compare prices", "ዋጋ ያነጻጽሩ")}</h2>
      ${listed.length || rates.length ? `<p>${t("Select a price to use it in the calculator. Listings also fill in the quantity.", "ዋጋ ይምረጡ። ከምርት ዝርዝር ሲመርጡ መጠኑም ይሞላል።", "Gatii shallaggiif filadhu. Beeksisa yoo filatte baay’innis ni guutama.")}</p>` : emptySection("chart", t("No prices to compare yet.", "የሚነጻጸር ዋጋ የለም።", "Gatiin wal bira qabamu hin jiru."))}
      <div class="quote-grid">
        ${listed.length ? `<div><h3>${t("Asking prices", "የመሸጫ ዋጋዎች", "Gatii gaafatame")}</h3>${listed.map((x) => priceRow(x)).join("")}</div>` : ""}
        ${rates.length ? `<div><h3>${t("Recorded prices", "የተመዘገቡ ዋጋዎች", "Gatii galmaa’e")}</h3>${rates.map((x) => priceRow(x)).join("")}</div>` : ""}
      </div>
    </section>`;
  calculate();
}

function resetProfit() {
  $("#calculator").reset();
  calculate();
}

function usePrice(p, k) {
  const f = $("#calculator").elements;
  f.price.value = p;
  if (k !== null) {
    f.unit.value = "1";
    f.kg.value = k;
  }
  calculate();
  window.scrollTo(0, 0);
}

function calculate() {
  const form = $("#calculator");
  const f = form.elements;
  const valid = form.checkValidity();
  const kg = Number(f.kg.value) * Number(f.unit.value);
  const sales = Math.round(kg * Number(f.price.value) * 100);
  const costs = [f.cost0, f.cost1, f.cost2].reduce(
    (sum, input) => sum + Math.round(Number(input.value) * 100),
    0,
  );
  const net = sales - costs;
  const amount = (cents) => (valid ? money(cents / 100) : "—");
  const row = (label, value) => `<div class="row"><span>${label}</span><b>${value}</b></div>`;
  const margin = valid && sales ? ((100 * net) / sales).toFixed(1) + "%" : "—";
  $("#result").innerHTML = `
    <div class="tag">${t("Expected profit ", "የሚጠበቅ ትርፍ ")}</div>
    <div class="profit-total">${amount(net)}</div>
    <div class="profit-note">${
      valid
        ? t("Profit margin", "የትርፍ መጠን", "Bu’aa dhibbeentaan") + " <b>" + margin + "</b>"
        : t(
            "Enter your quantity, sale price and costs to see your estimate.",
            "የምርት መጠን፣ የሽያጭ ዋጋ እና ወጪ ያስገቡ።",
            "Baay’ina, gatii gurgurtaafi baasii galchi.",
          )
    }</div>
    <div class="breakdown">
      ${row(t("Revenue", "ገቢ"), amount(sales))}
      ${row(t("Total costs", "ጠቅላላ ወጪ", "Baasii waliigalaa"), amount(costs))}
      ${row(t("Break-even price", "ወጪ የሚሸፍን ዋጋ", "Gatii baasii uwwisu"), valid ? money(Math.ceil(costs / kg - 1e-8) / 100) + "/kg" : "—")}
    </div>`;
}
