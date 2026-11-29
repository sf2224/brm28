// Кабінет дослідника: окрема широка сторінка з фільтрами й таблицею випадків.
// Адреса: explore/?from=2026-01&to=2026-10&side=ru,ua&cat=threats&reg=Київ&q=…&med=…&sort=date&dir=-1&open=ID
// Дані ті самі, що на головній; вивантаження файлів немає.
import { $, $$, esc, I, D, state, readURL, onChange, loadData, period, catName, sideName, regionName, ICON, copyText, toast, dataUpdatedText, pageURL } from "./core.js";
import { applyShellI18n, initShell, renderFooter, updateSubpageLinks, shellOnError } from "./shell.js";

const S = {
  uk: {
    title: "Кабінет дослідника", lead: "Описи випадків зі щомісячних звітів ІМІ з фільтрами за періодом, стороною, категорією, регіоном і медіа. Кожен рядок веде до звіту, з якого його взято.",
    from: "Від", to: "До", period: "Період", side: "Відповідальна сторона", cats: "Категорії", catsNote: "нічого не обрано — усі", reg: "Регіон", allRegs: "Усі регіони",
    q: "Пошук в описах", qPh: "Слово, місце, подія", med: "Медіа або журналіст", medPh: "Назва медіа чи ім'я", reset: "Скинути фільтри",
    found: (n) => `${n === 1 ? "випадок" : I.pl(n, ["випадок", "випадки", "випадків"])} у вибірці`, of: (n) => `з ${n} у базі за ці місяці`,
    copyStat: "Скопіювати висновок", copyLink: "Скопіювати посилання з фільтрами", copied: "Скопійовано",
    date: "Дата події", place: "Місце", report: "Звіт", details: "Докладніше", open: "Відкрити на головній", copyCase: "Посилання на випадок",
    sourceReport: (l) => `Звіт ІМІ за ${l.toLowerCase()}`, inReport: "У звіті за", more: (n) => `Показати ще ${n}`, none: "За цими фільтрами випадків немає. Спробуйте розширити період або скинути фільтри.",
    note: "Описи випадків є в базі з січня 2026 року; для давніших місяців доступні лише підсумки, їх можна переглянути на головній і в порівнянні періодів. Випадки в окупованому Криму ІМІ подає окремо, поза місячними підсумками.",
    split: "Розподіл вибірки за сторонами", stat: (n, a, b) => `За даними моніторингу «Барометр свободи слова» ІМІ, за період ${a} — ${b} у вибірці ${n}.`,
    tableCap: "Випадки у вибірці", sortBy: "Сортувати",
    crimea: (n) => `З них ${n} — в окупованому Криму. ІМІ наводить такі випадки у звітах окремим блоком і не додає до місячних підсумків.`,
    crimeaSum: (n) => `Без них — ${n}, як у місячних підсумках Барометра за ці місяці.`,
    filters: "Фільтри", active: "Активні фільтри", none0: "усі випадки", remove: (l) => `Прибрати фільтр: ${l}`, chosen: (n) => `обрано ${n}`, resetAll: "Скинути всі"
  },
  en: {
    title: "Research desk", lead: "Case descriptions from IMI's monthly reports, filtered by period, side, category, region and media. Every row links to the report it comes from.",
    from: "From", to: "To", period: "Period", side: "Responsible side", cats: "Categories", catsNote: "none selected means all", reg: "Region", allRegs: "All regions",
    q: "Search descriptions", qPh: "Word, place, event", med: "Media outlet or journalist", medPh: "Outlet or name", reset: "Reset filters",
    found: (n) => (n === 1 ? "case selected" : "cases selected"), of: (n) => `of ${n} in the database for these months`,
    copyStat: "Copy statement", copyLink: "Copy link with filters", copied: "Copied",
    date: "Date of event", place: "Place", report: "Report", details: "Details", open: "Open on the main page", copyCase: "Link to this case",
    sourceReport: (l) => `IMI report for ${l}`, inReport: "In the report for", more: (n) => `Show ${n} more`, none: "No cases match these filters. Try a longer period or reset the filters.",
    note: "Case descriptions are available from January 2026; for earlier months only totals exist, shown on the main page and in the period comparison. IMI lists cases in occupied Crimea separately, outside monthly totals.",
    split: "Selection by side", stat: (n, a, b) => `According to IMI's Freedom of Speech Barometer, the selection for ${a} — ${b} contains ${n}.`,
    tableCap: "Cases in the selection", sortBy: "Sort by",
    crimea: (n) => `${n} of them are in occupied Crimea. IMI lists such cases in a separate block of its reports and does not add them to monthly totals.`,
    crimeaSum: (n) => `Without them, ${n}, matching the Barometer's monthly totals for these months.`,
    filters: "Filters", active: "Active filters", none0: "all cases", remove: (l) => `Remove filter: ${l}`, chosen: (n) => `${n} selected`, resetAll: "Reset all"
  }
};
const tx = () => S[I.lang] || S.uk;
const SIDES = ["ru", "ua", "cr"];
const PAGE = 40;
const X = { from: "", to: "", sides: [...SIDES], cats: [], reg: "", q: "", med: "", sort: "date", dir: -1, open: "", shown: PAGE };

const NARROW = matchMedia("(max-width: 960px)");
/** Перелік застосованих фільтрів для рядка над результатами; кожен можна прибрати окремо */
function activeList() {
  const ps = casePeriods().map((p) => p.id), out = [], uk = I.lang === "uk";
  if (X.from !== ps[0]) out.push({ k: "from", l: `${uk ? "від" : "from"} ${label(X.from)}` });
  if (X.to !== ps[ps.length - 1]) out.push({ k: "to", l: `${uk ? "до" : "to"} ${label(X.to)}` });
  if (X.sides.length !== SIDES.length) X.sides.forEach((s) => out.push({ k: "side", v: s, l: sideName(s) }));
  // однакові назви категорій у двох сторін («Погрози») розрізняє кольорова позначка й назва сторони для читачів екрана
  X.cats.forEach((c) => { const sd = D.data.categories[c].side; out.push({ k: "cat", v: c, sd, l: catName(c), a: `${catName(c)} (${sideName(sd)})` }); });
  if (X.reg) out.push({ k: "reg", l: regionName(X.reg) });
  if (X.q) out.push({ k: "q", l: `«${X.q}»` });
  if (X.med) out.push({ k: "med", l: `${uk ? "медіа" : "media"}: ${X.med}` });
  return out;
}
function unset(a) {
  const ps = casePeriods().map((p) => p.id);
  if (a.k === "from") X.from = ps[0]; else if (a.k === "to") X.to = ps[ps.length - 1];
  else if (a.k === "side") { X.sides = X.sides.filter((s) => s !== a.v); if (!X.sides.length) X.sides = [...SIDES]; }
  else if (a.k === "cat") X.cats = X.cats.filter((c) => c !== a.v);
  else X[a.k] = "";
  X.shown = PAGE; X.open = "";
}
const casePeriods = () => [...new Set(D.data.cases.map((c) => c.period))].sort().map(period).filter(Boolean);
const label = (id) => I.periodLabel(period(id));
const lower = (s) => String(s || "").toLowerCase();

function readParams(u) {
  const ps = casePeriods().map((p) => p.id);
  X.from = ps.includes(u.get("from")) ? u.get("from") : ps[0];
  X.to = ps.includes(u.get("to")) ? u.get("to") : ps[ps.length - 1];
  if (X.from > X.to) [X.from, X.to] = [X.to, X.from];
  const sides = (u.get("side") || "").split(",").filter((s) => SIDES.includes(s));
  X.sides = sides.length ? sides : [...SIDES];
  X.cats = (u.get("cat") || "").split(",").filter((k) => D.data.categories[k]);
  X.reg = u.get("reg") || ""; X.q = u.get("q") || ""; X.med = u.get("med") || "";
  X.sort = ["date", "side", "cat", "region", "media"].includes(u.get("sort")) ? u.get("sort") : "date";
  X.dir = u.get("dir") === "1" ? 1 : -1;
  X.open = u.get("open") || "";
}
function params() {
  const ps = casePeriods().map((p) => p.id), o = {};
  if (state.lang !== "uk") o.lang = state.lang;
  if (X.from !== ps[0]) o.from = X.from;
  if (X.to !== ps[ps.length - 1]) o.to = X.to;
  if (X.sides.length !== SIDES.length) o.side = X.sides.join(",");
  if (X.cats.length) o.cat = X.cats.join(",");
  if (X.reg) o.reg = X.reg;
  if (X.q) o.q = X.q;
  if (X.med) o.med = X.med;
  if (X.sort !== "date") o.sort = X.sort;
  if (X.dir !== -1) o.dir = "1";
  if (X.open) o.open = X.open;
  return o;
}
function writeNow() { const s = new URLSearchParams(params()).toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "")); }

function rows() {
  const q = lower(X.q), m = lower(X.med);
  const key = { date: (c) => c.eventDate + c.id, cat: (c) => catName(c.cat), side: (c) => c.side, region: (c) => regionName(c.region) || "", media: (c) => c.media || "" };
  return D.data.cases.filter((c) => c.period >= X.from && c.period <= X.to && X.sides.includes(c.side) && (!X.cats.length || X.cats.includes(c.cat)) && (!X.reg || c.region === X.reg)
      && (!q || [c.media, c.text, c.place, regionName(c.region)].map(lower).join(" ").includes(q)) && (!m || lower(c.media).includes(m)))
    .sort((a, b) => { const x = key[X.sort](a), y = key[X.sort](b); return (x < y ? -1 : x > y ? 1 : 0) * X.dir || a.id.localeCompare(b.id); });
}
function statement(list) {
  const t = tx(), n = list.length, a = period(X.from), b = period(X.to), uk = I.lang === "uk";
  const lbl = (p) => (uk ? `${I.monthNom(p.month).toLowerCase()} ${p.year}` : `${I.monthNom(p.month)} ${p.year}`);
  const parts = X.sides.map((s) => [s, list.filter((c) => c.side === s).length]).filter(([, v]) => v).map(([s, v]) => `${sideName(s)}: ${v}`).join("; ");
  return `${t.stat(`${n} ${I.caseWord(n)}`, lbl(a), lbl(b)).replace(/\.$/, "")}${parts ? ` (${parts})` : ""}${X.cats.length ? `. ${t.cats}: ${X.cats.map(catName).join(", ")}` : ""}. ${uk ? "Дані станом на" : "Data as of"} ${dataUpdatedText()}. ${D.data.meta.source}`;
}

function filtersHTML() {
  const t = tx(), ps = casePeriods();
  const opt = (sel) => ps.map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(I.periodLabel(p))}</option>`).join("");
  const regs = [...new Set(D.data.cases.map((c) => c.region).filter(Boolean))].sort((a, b) => regionName(a).localeCompare(regionName(b), I.loc));
  const catGroup = (side) => Object.entries(D.data.categories).filter(([, c]) => c.side === side).map(([k]) => `<label><input type="checkbox" name="x-cat" value="${k}" ${X.cats.includes(k) ? "checked" : ""}><i style="background:var(--color-${side})" aria-hidden="true"></i>${esc(catName(k))}</label>`).join("");
  const nAct = activeList().length;
  return `<details class="ex-panel" id="ex-panel"${(X.panel ?? !NARROW.matches) ? " open" : ""}><summary class="ex-ps"><span>${esc(t.filters)}</span><span class="ex-pn" id="ex-pn">${nAct ? nAct : ""}</span>${ICON.chevD}</summary>
  <form class="ex-filters" id="ex-f" role="search" aria-label="${esc(t.title)}" onsubmit="return false">
    <fieldset><legend>${esc(t.period)}</legend><div class="ex-range">
      <div class="field"><label for="x-from">${esc(t.from)}</label><span class="select"><select id="x-from">${opt(X.from)}</select>${ICON.chevD}</span></div>
      <div class="field"><label for="x-to">${esc(t.to)}</label><span class="select"><select id="x-to">${opt(X.to)}</select>${ICON.chevD}</span></div></div></fieldset>
    <div class="wide"><label class="lb" for="x-q">${esc(t.q)}</label><input id="x-q" type="search" value="${esc(X.q)}" placeholder="${esc(t.qPh)}" autocomplete="off"></div>
    <div><label class="lb" for="x-med">${esc(t.med)}</label><input id="x-med" type="search" value="${esc(X.med)}" placeholder="${esc(t.medPh)}" autocomplete="off"></div>
    <div><label class="lb" for="x-reg">${esc(t.reg)}</label><span class="select"><select id="x-reg"><option value="">${esc(t.allRegs)}</option>${regs.map((r) => `<option value="${esc(r)}" ${X.reg === r ? "selected" : ""}>${esc(regionName(r))}</option>`).join("")}</select>${ICON.chevD}</span></div>
    <fieldset class="wide"><legend>${esc(t.side)}</legend><div class="ex-checks">${SIDES.map((s) => `<label><input type="checkbox" name="x-side" value="${s}" ${X.sides.includes(s) ? "checked" : ""}><i style="background:var(--color-${s === "cr" ? "ink-3" : s})" aria-hidden="true"></i>${esc(sideName(s))}</label>`).join("")}</div></fieldset>
    <fieldset class="wide"><legend>${esc(t.cats)} <span class="note">(${esc(t.catsNote)})</span></legend>
      ${["ru", "ua"].map((sd) => { const n = X.cats.filter((k) => D.data.categories[k].side === sd).length;
        return `<details class="ex-cgd"${n ? " open" : ""}><summary><i style="background:var(--color-${sd})" aria-hidden="true"></i>${esc(sideName(sd))}<span class="ex-cn">${n ? esc(t.chosen(n)) : ""}</span>${ICON.chevD}</summary><div class="ex-checks">${catGroup(sd)}</div></details>`; }).join("")}</fieldset>
    <button type="button" class="btn ex-reset" id="x-reset">${ICON.close}${esc(t.reset)}</button>
  </form></details>`;
}

function render() {
  const t = tx();
  $("#page").innerHTML = `<header class="page-head"><div class="tags"><span class="tag">${esc(I.lang === "uk" ? "Дані" : "Data")}</span><span class="tag out">${esc(label(X.from))} — ${esc(label(X.to))}</span></div>
      <h1 class="h2" id="page-title">${esc(t.title)}</h1><p class="lead">${esc(t.lead)}</p></header>
    <div class="ex-layout">${filtersHTML()}<section class="ex-res" aria-labelledby="ex-cnt"><div id="ex-out"></div><p class="note ex-note">${esc(t.note)}</p></section></div>`;
  document.title = `${t.title} — ${I.t.project} — ${I.t.publisher}`;
  bindFilters();
  draw();
}

function draw() {
  const t = tx(), tt = I.t.table, list = rows();
  const inRange = D.data.cases.filter((c) => c.period >= X.from && c.period <= X.to).length;
  const by = (s) => list.filter((c) => c.side === s).length;
  const th = (k, l) => `<th scope="col" aria-sort="${X.sort === k ? (X.dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-xsort="${k}" aria-label="${esc(t.sortBy)}: ${esc(l)}">${esc(l)}</button></th>`;
  const shown = list.slice(0, Math.max(X.shown, X.open ? list.findIndex((c) => c.id === X.open) + 1 : 0));
  const row = (c) => {
    const open = c.id === X.open, other = c.period !== c.eventDate.slice(0, 7);
    return `<tr class="case-row${open ? " open" : ""}" id="x-${esc(c.id)}"><td class="nw"><time datetime="${c.eventDate}">${esc(I.dateShort(c.eventDate))}</time></td><td><span class="sidep ${c.side}">${esc(sideName(c.side))}</span></td><td>${esc(catName(c.cat))}</td><td>${esc(regionName(c.region) || "—")}</td>
      <td><button type="button" class="exp-btn" data-x="${esc(c.id)}" aria-expanded="${open}" aria-controls="xd-${esc(c.id)}">${esc(c.media || catName(c.cat))}${ICON.chevD}</button></td></tr>
      ${open ? `<tr class="detail" id="xd-${esc(c.id)}"><td colspan="5"><div class="ex-det"><div><p>${esc(c.text)}</p><p class="links"><a href="${esc(c.source)}" target="_blank" rel="noopener">${ICON.ext}${esc(t.sourceReport(label(c.period)))}</a><a href="${esc(pageURL("", { ...(state.lang !== "uk" ? { lang: state.lang } : {}), m: c.period, case: c.id }))}#case-${esc(c.id)}">${ICON.arrow}${esc(t.open)}</a><button type="button" data-xcopy="${esc(c.id)}">${ICON.link}${esc(t.copyCase)}</button></p></div>
        <dl><dt>${esc(t.date)}</dt><dd>${esc(I.date(c.eventDate))}</dd>${other ? `<dt>${esc(t.inReport)}</dt><dd>${esc(label(c.period))}</dd>` : ""}<dt>${esc(t.place)}</dt><dd>${esc([c.place, regionName(c.region)].filter(Boolean).join(", ") || "—")}</dd><dt>${esc(t.report)}</dt><dd>${esc(label(c.period))}</dd></dl></div></td></tr>` : ""}`;
  };
  const crN = by("cr"), act = activeList();
  const sumTot = D.data.periods.filter((p) => p.id >= X.from && p.id <= X.to).reduce((a, p) => a + (p.total || 0), 0);
  const plain = !act.some((a) => a.k !== "from" && a.k !== "to");
  const crNote = crN ? `<p class="ex-cr">${esc(t.crimea(I.n(crN)))}${plain && list.length - crN === sumTot ? " " + esc(t.crimeaSum(I.n(sumTot))) : ""}</p>` : "";
  const chips = act.length ? `<div class="ex-act" aria-label="${esc(t.active)}"><span class="ex-al">${esc(t.active)}:</span>${act.map((a, i) => `<button type="button" class="ex-chip" data-unset="${i}" aria-label="${esc(t.remove(a.a || a.l))}">${a.sd ? `<i class="${a.sd}" aria-hidden="true"></i>` : ""}${esc(a.l)}${ICON.close}</button>`).join("")}<button type="button" class="ex-clear" id="x-clear">${esc(t.resetAll)}</button></div>` : "";
  const pn = $("#ex-pn"); if (pn) pn.textContent = act.length || "";
  $("#ex-out").innerHTML = `${chips}<div class="ex-sum"><p class="cnt" id="ex-cnt" tabindex="-1" aria-live="polite"><b>${I.n(list.length)}</b>${esc(t.found(list.length))} <span>${esc(t.of(I.n(inRange)))}</span></p>${crNote}
      <div class="acts"><button type="button" class="btn" id="x-stat">${ICON.copy}<span>${esc(t.copyStat)}</span></button><button type="button" class="btn" id="x-link">${ICON.link}<span>${esc(t.copyLink)}</span></button></div></div>
    ${list.length ? `<div class="ex-split" role="img" aria-label="${esc(t.split)}: ${X.sides.map((s) => `${sideName(s)} ${by(s)}`).join(", ")}">${["ru", "ua", "cr"].map((s) => by(s) ? `<i class="${s === "ru" ? "r" : s === "ua" ? "u" : "c"}" style="flex:${by(s)}"></i>` : "").join("")}</div>
      <p class="ex-legend">${SIDES.filter(by).map((s) => `<span><i class="${s === "ru" ? "r" : s === "ua" ? "u" : "c"}"></i>${esc(sideName(s))} <b>${by(s)}</b></span>`).join("")}</p>
      <div class="ex-tbl" tabindex="0" role="region" aria-label="${esc(t.tableCap)}"><table class="t"><caption class="sr">${esc(t.tableCap)}</caption><thead><tr>${th("date", tt.date)}${th("side", tt.side)}${th("cat", tt.cat)}${th("region", tt.region)}${th("media", tt.media)}</tr></thead><tbody>${shown.map(row).join("")}</tbody></table></div>
      ${list.length > shown.length ? `<div class="ex-more"><button type="button" class="btn" id="x-more">${esc(t.more(Math.min(PAGE, list.length - shown.length)))}</button></div>` : ""}` : `<p class="empty">${esc(t.none)}</p>`}`;
  bindTable(list);
}

function bindFilters() {
  $("#ex-panel").addEventListener("toggle", (e) => { X.panel = e.target.open; });
  // на широкому екрані панель фільтрів завжди розгорнута
  NARROW.onchange = () => { if (!NARROW.matches) { $("#ex-panel").open = true; X.panel = undefined; } };
  const upd = () => {
    X.from = $("#x-from").value; X.to = $("#x-to").value;
    if (X.from > X.to) { [X.from, X.to] = [X.to, X.from]; $("#x-from").value = X.from; $("#x-to").value = X.to; }
    X.reg = $("#x-reg").value; X.q = $("#x-q").value.trim(); X.med = $("#x-med").value.trim();
    X.sides = $$("input[name=x-side]:checked").map((x) => x.value);
    X.cats = $$("input[name=x-cat]:checked").map((x) => x.value);
    X.shown = PAGE; X.open = "";
    $(".page-head .tag.out").textContent = `${label(X.from)} — ${label(X.to)}`;
    writeNow(); draw();
  };
  ["#x-from", "#x-to", "#x-reg"].forEach((s) => $(s).addEventListener("change", upd));
  let qt; ["#x-q", "#x-med"].forEach((s) => $(s).addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(upd, 200); }));
  $$("input[name=x-side], input[name=x-cat]").forEach((x) => x.addEventListener("change", upd));
  $("#x-reset").addEventListener("click", () => { readParams(new URLSearchParams(state.lang !== "uk" ? { lang: state.lang } : {})); writeNow(); render(); $("#x-reset").focus(); });
}
function bindTable(list) {
  const t = tx();
  $$("[data-unset]").forEach((b) => b.addEventListener("click", () => {
    unset(activeList()[+b.dataset.unset]); writeNow(); render();
    ($("#ex-out [data-unset]") || $("#ex-cnt"))?.focus?.();
  }));
  $("#x-clear")?.addEventListener("click", () => { $("#x-reset").click(); });
  $("#x-stat")?.addEventListener("click", async () => { if (await copyText(statement(list))) toast(t.copied); });
  $("#x-link")?.addEventListener("click", async () => { if (await copyText(location.href)) toast(t.copied); });
  $("#x-more")?.addEventListener("click", () => { X.shown += PAGE; draw(); $(`#ex-out tbody tr:nth-child(${X.shown - PAGE + 1}) .exp-btn`)?.focus(); });
  $$("[data-xsort]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.xsort; X.dir = X.sort === k ? -X.dir : (k === "date" ? -1 : 1); X.sort = k; writeNow(); draw(); $(`[data-xsort="${k}"]`).focus(); }));
  $$("[data-x]").forEach((b) => b.addEventListener("click", () => { const id = b.dataset.x; X.open = X.open === id ? "" : id; writeNow(); draw(); $(`[data-x="${CSS.escape(id)}"]`)?.focus(); }));
  $$("[data-xcopy]").forEach((b) => b.addEventListener("click", async () => {
    const u = new URL(location.href); u.search = new URLSearchParams({ ...params(), open: b.dataset.xcopy }).toString();
    if (await copyText(u.toString())) toast(t.copied);
  }));
}

async function boot() {
  const u = readURL();
  try { await loadData(); } catch { $("#page").innerHTML = `<p class="empty" role="alert">${esc(I.t.error)}</p>`; shellOnError({ subpage: true }); return; }
  readParams(u);
  applyShellI18n(); initShell({ subpage: true }); renderFooter();
  render(); writeNow();
  if (X.open) $(`#x-${CSS.escape(X.open)}`)?.scrollIntoView({ block: "center" });
}
onChange((ch) => { if (ch.includes("lang")) { applyShellI18n(); updateSubpageLinks(); renderFooter(); render(); writeNow(); } });
boot();
