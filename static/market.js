// Sample listings are confined to local, demo and offline views.
const examples = [
  ["White teff", "ነጭ ጤፍ", "Xaafii adii", "Bishoftu", 145, 250, "teff"],
  ["Fresh tomatoes", "ቲማቲም", "Timaatima", "Adama", 48, 120, "tomato"],
  ["Yellow maize", "በቆሎ", "Boqqolloo", "Hawassa", 52, 500, "maize"],
  ["Teff straw", "የጤፍ ገለባ", "Cidii xaafii", "Debre Birhan", 12, 350, "straw"],
  ["Potatoes", "ድንች", "Dinichaa", "Holeta", 38, 150, "potato"],
  ["White teff", "ነጭ ጤፍ", "Xaafii adii", "Addis Ababa", 158, 100, "teff"],
];

function items() {
  if (state.shared) return [...state.items];
  return [
    ...state.items,
    ...examples.map(([en, ah, om, town, price, kg, pic], i) => ({
      id: -i - 1, title: t(en, ah, om), town, price, kg, pic,
      kind: pic === "straw" ? "Feed" : "Crops",
    })),
  ];
}

let sorting = "new";
const filters = { category: "", query: "", area: "", maximum: "" };

function clearMarketFilters() {
  for (const key of Object.keys(filters)) filters[key] = "";
}

function market() {
  const categories = [
    ["", "grid", t("All listings", "ሁሉም")],
    ["Crops", "wheat", t("Crops", "ሰብል")],
    ["Feed", "leaf", t("Animal feed", "መኖ")],
  ];
  const search = t("Search crops or locations", "ሰብል ወይም ቦታ ይፈልጉ", "Midhaan ykn bakka barbaadi");
  const filterLabel = t("Filters", "ማጣሪያ", "Gingilchaa");
  const sortLabel = t("Sort listings", "ምርቶችን ደርድር", "Beeksisa tartiibessi");
  const showFilters = Boolean(filters.area || filters.maximum);
  main.innerHTML = `
    <section class="hero">
      <div class="tag">${t("ETHIOPIAN FARM MARKET", "የኢትዮጵያ የግብርና ገበያ")}</div>
      <h1>${t("Farm to market.", "ከእርሻ ወደ ገበያ")}</h1>
      <p>${t("Buy and sell crops and animal feed directly with farmers across Ethiopia.", "ሰብልና የእንስሳት መኖ ከአርሶ አደሮች ጋር በቀጥታ ይገበያዩ።")}</p>
      <div class="actions">
        ${btn(t("Sell produce", "ምርት ይሽጡ"), "sell()", "plus", "sell")}
        ${btn(t("Compare prices", "ዋጋ ያነጻጽሩ"), "go(3,true)", "chart", "compare")}
      </div>
    </section>
    <section class="market" aria-labelledby="market-title">
      <div class="tools">
        <h2 id="market-title">${t("Marketplace", "ገበያ")}</h2>
        <div class="search">
          ${icon("search")}
          <input type="search" value="${esc(filters.query)}" aria-label="${search}" placeholder="${search}" oninput="filters.query=this.value;cards()">
        </div>
        <button type="button" class="filter-toggle" aria-label="${filterLabel}" aria-controls="filters" aria-expanded="${showFilters}" onclick="toggleFilters(this)">
          ${icon("sliders")}<span>${filterLabel}</span>
        </button>
        <div class="chips">
          ${categories.map(([id, symbol, text]) => `<button type="button" data-category="${id}" onclick="filters.category=this.dataset.category;cards()">${icon(symbol)}${text}</button>`).join("")}
        </div>
        <label class="sort">
          ${icon("sort")}
          <select aria-label="${sortLabel}" onchange="sorting=this.value;cards()">
            <option value="new">${t("Newest", "አዲስ", "Haaraa")}</option>
            <option value="low">${t("Lowest price", "ዝቅተኛ ዋጋ", "Gatii xiqqaa")}</option>
            <option value="high">${t("Highest price", "ከፍተኛ ዋጋ", "Gatii guddaa")}</option>
          </select>
          ${icon("down")}
        </label>
      </div>
      <div id="filters" ${showFilters ? "" : "hidden"}>
        <label>${t("Town or woreda", "ከተማ ወይም ወረዳ", "Magaalaa ykn aanaa")}
          <input id="area" value="${esc(filters.area)}" oninput="filters.area=this.value;cards()">
        </label>
        <label>${t("Max price", "ከፍተኛ ዋጋ", "Gatii olaanaa")} (${t("ETB", "ብር")}/kg)
          <input id="maximum" value="${esc(filters.maximum)}" type="number" inputmode="decimal" min="0" step="0.01" oninput="filters.maximum=this.value;cards()">
        </label>
        ${btn(t("Clear filters", "ማጣሪያ አጽዳ", "Gingilchaa haqi"), "resetMarket()", "x", "plain")}
      </div>
      <div class="grid"></div>
    </section>`;
  $(".sort select").value = sorting;
  cards();
}

function toggleFilters(button) {
  const panel = $("#filters");
  panel.hidden = !panel.hidden;
  button.setAttribute("aria-expanded", String(!panel.hidden));
  if (!panel.hidden) $("#area").focus();
}

function resetMarket() {
  clearMarketFilters();
  market();
  $(".search input").focus({ preventScroll: true });
}

function cards() {
  const area = filters.area.toLowerCase().trim();
  const query = filters.query.toLowerCase().trim();
  const matches = items().filter((x) =>
    x.town.toLowerCase().includes(area) &&
    (!filters.maximum || x.price <= Number(filters.maximum)) &&
    (!filters.category || filters.category === x.kind) &&
    (x.title + " " + x.town).toLowerCase().includes(query),
  );
  if (sorting !== "new")
    matches.sort((a, b) => sorting === "low" ? a.price - b.price : b.price - a.price);
  for (const button of document.querySelectorAll(".chips button"))
    button.setAttribute("aria-pressed", String(button.dataset.category === filters.category));
  $(".filter-toggle").classList.toggle("filtered", Boolean(area || filters.maximum));
  $(".grid").innerHTML = matches.length ? matches.map(listingCard).join("") : emptyMarket();
}

// Use a labelled illustration only for recognizable products with no seller image.
function cropArt(x) {
  if (x.pic) return x.pic;
  if (/\b(straw|hay|cidii)\b|ገለባ|ድርቆሽ/i.test(x.title)) return "straw";
  if (x.kind === "Feed") return "";
  if (/\b(maize|corn|boqqolloo)\b|በቆሎ/i.test(x.title)) return "maize";
  if (/\b(tomato(es)?|timaatima)\b|ቲማቲም/i.test(x.title)) return "tomato";
  if (/\b(potato(es)?|dinichaa?)\b|ድንች/i.test(x.title)) return "potato";
  if (/\b(teff|xaafii)\b|ጤፍ/i.test(x.title)) return "teff";
  if (/\bcoffee cherries\b|የቡና ፍሬ/i.test(x.title)) return "coffee";
  return "";
}

function listingCard(x) {
  const lite = document.documentElement.classList.contains("lite");
  const pic = !lite && !x.image ? cropArt(x) : "";
  const badge = x.id < 0 ? t("Example", "ምሳሌ") :
    pic ? t("Sample photo", "የምሳሌ ፎቶ", "Suuraa fakkeenyaa") :
    x.kind === "Feed" ? t("Animal feed", "መኖ") : t("Crops", "ሰብል");
  const art = x.image
    ? `<img loading="lazy" alt="" src="/photos/${esc(x.image)}">`
    : pic ? `<span class="produce ${pic}"></span>` : icon(x.kind === "Feed" ? "leaf" : "wheat");
  const bookmark = x.id > 0 && !state.preview
    ? `<button type="button" class="bookmark" aria-pressed="${Boolean(state.saved?.includes(x.id))}"
         aria-label="${t("Save listing", "ምርት አስቀምጥ", "Beeksisa olkaa’i")} · ${esc(x.title)}" onclick="saveListing(this,${x.id})">${icon("bookmark")}</button>`
    : "";
  return `<article class="listing">
    ${lite ? "" : `<div class="art">${art}</div>`}
    <span class="badge">${badge}</span>
    ${bookmark}
    <div class="body">
      <h3><button class="view" type="button" onclick="detail(${x.id})">${esc(x.title)}</button></h3>
      <div class="meta"><span>${icon("map-pin")}${esc(x.town)}</span><span>${icon("weight")}${Number(x.kg).toLocaleString("en")} kg</span></div>
      <div class="price"><strong>${money(x.price)}</strong> / kg ${icon("arrow-right")}</div>
    </div>
  </article>`;
}

async function saveListing(button, id) {
  if (!state.me) return account();
  const saved = state.saved;
  const remove = saved.includes(id);
  button.disabled = true;
  try {
    const response = await fetch(remove ? "/api/unsave" : "/api/save", {
      method: "POST",
      headers: { "X-EthioFarm": "1" },
      body: new URLSearchParams({ id }),
    });
    if (!response.ok) throw Error();
    if (remove) saved.splice(saved.indexOf(id), 1);
    else saved.push(id);
    button.setAttribute("aria-pressed", String(!remove));
  } catch {
    notice(t("Could not update saved listings. Refresh and retry.", "እንደገና ይሞክሩ።", "Haaromsiitii irra deebi’i."));
  } finally {
    button.disabled = false;
  }
}

function emptyMarket() {
  if (state.shared && !state.items.length) {
    return `<div class="empty-market">
      <div>
        <h3>${t("No active listings yet", "ምርት ገና አልተለጠፈም", "Beeksisni hin jiru")}</h3>
        <p>${t("New crops and animal feed will appear here when farmers post them.", "አርሶ አደሮች የሚያቀርቧቸው ሰብሎችና መኖዎች እዚህ ይታያሉ።", "Midhaanii fi nyaanni beeyladaa qonnaan bultoonni galchan asitti mul’atu.")}</p>
        ${btn(t("Refresh", "አድስ", "Haaromsi"), "load()", "refresh-cw")}
      </div>
      <div class="harvest" aria-hidden="true"><span class="produce teff"></span><span class="produce tomato"></span><span class="produce maize"></span></div>
    </div>`;
  }
  return `<div class="no-matches" role="status">${icon("search")}
    <h3>${t("No matching listings", "ተዛማጅ ምርት አልተገኘም", "Beeksisni walsimu hin jiru")}</h3>
    ${btn(t("Clear filters", "ማጣሪያ አጽዳ", "Gingilchaa haqi"), "resetMarket()")}
  </div>`;
}
