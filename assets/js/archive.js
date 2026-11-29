// «Архів Барометра»: роки моніторингу на одному екрані.
// Огляд: мозаїка років, панель обраного року, «Тоді й зараз», епохи.
// Рік: archive/?year=2019 (вкладки: огляд, місяці, документи, хроніка), archive/?year=2019&tab=months&month=6, також &lang=en.
// Спершу завантажується лише покажчик (data/history/index.json); дані року — коли рік відкрито, з кешем.
import { $, $$, esc, I, D, state, readURL, onChange, loadData, ICON, pageURL, BASE, setURLExtras, REDUCED } from "./core.js";
import { applyShellI18n, initShell, renderFooter, updateSubpageLinks, shellOnError } from "./shell.js";
import { ERAS, eraOf } from "./eras.js";

const S = {
  uk: {
    title: "Архів Барометра", lead: () => "Моніторинг свободи слова з 1998 року. Найраніший звіт, доступний онлайн, — за серпень 2003 року; загальну кількість за місяць ІМІ наводить з травня 2017 року. Оберіть рік, щоб побачити головне число, місяці й оригінальні звіти ІМІ.",
    description: "Історія моніторингу свободи слова в Україні. Щомісячні звіти, річні підсумки та оригінальні матеріали ІМІ.",
    pickHint: "Роки моніторингу", loading: "Завантаження архіву…", error: "Не вдалося завантажити архів. Оновіть сторінку.",
    annualOfficial: "річний підсумок ІМІ", annualLater: "річне число ІМІ з пізнішого звіту", monthlySum: (n) => `сума ${n} ${pl(n, ["місячного звіту", "місячних звітів", "місячних звітів"])}`,
    partialYear: (n) => `за ${n} ${pl(n, ["місяць", "місяці", "місяців"])}, рік триває`, noReports: "звітів в онлайн-архіві немає", noAnnual: "річного підсумку немає",
    tileNone: "без звітів", tileText: "лише звіти",
    tileOpen: (n) => `за ${n} ${pl(n, ["місяць", "місяці", "місяців"])}`, tileSum: "сума звітів", tileLater: "пізніше число",
    reportsN: (n) => `${n} ${pl(n, ["звіт", "звіти", "звітів"])} в архіві`, openYear: "Відкрити рік", compareNow: "Порівняти з сьогоденням", firstOnline: "Перший звіт онлайн",
    violations: ["порушення", "порушення", "порушень"], ru: "Злочини Росії", ua: "Українська сторона", ruLong: "Злочини, вчинені Росією", uaLong: "Порушення з боку українських громадян та інституцій", byMonths: "Розподіл за сторонами: сума місячних звітів",
    tn: "Тоді й зараз", tnQ: (m, y) => `Яким був ${m} ${y} року і яким він є зараз`, tnLead: "Один місяць у двох епохах. Методологія ІМІ змінювалася, тож числа різних періодів не завжди можна порівнювати напряму.",
    year: "Рік", month: "Місяць", then: "Тоді", now: "Зараз", noReport: (m, y) => `Звіту за ${m} ${y} року в онлайн-архіві немає.`, laterNum: (v) => `У пізнішому звіті ІМІ назвав за цей місяць ${v} ${pl(v, ["випадок", "випадки", "випадків"])}.`,
    noTotal: "загальної кількості в звіті немає", openReport: "Звіт ІМІ", topCats: "Найчастіше", sections: "Розділи звіту",
    caveat: { early: "До травня 2017 року ІМІ не наводив загальної кількості за місяць.", war: "З 2022 року ІМІ окремо рахує злочини Росії." },
    eras: "Як змінювався Барометр", erasLead: "П'ять епох моніторингу. Кожну зміну підтверджено звітом або сторінкою ІМІ.", source: "Джерело",
    all: "Усі роки", prev: "Попередній рік", next: "Наступний рік", tabs: { overview: "Огляд", months: "Місяці", docs: "Документи", chron: "Хроніка" },
    reports: "Звітів в архіві", of: "з", withTotal: "з загальною кількістю", sectionsOnly: "лише з числами розділів", textOnly: "лише текст", unavailable: "сторінка недоступна", missing: "звіту немає",
    sumDiffers: "Сума місячних звітів відрізняється від річного підсумку ІМІ; обидва числа подано як є.", sidesNa: "До 2022 року ІМІ не ділив порушення за відповідальною стороною.",
    dyn: "Місяць за місяцем", dynNote: "Порожнє місце означає, що загальної кількості в архіві немає, а не нуль.", dynLater: "Світлі стовпці показують числа з пізніших звітів ІМІ.", later: "з пізнішого звіту", noTotalShort: "без підсумку", notYet: "ще не вийшов", noRep: "немає звіту",
    cats: "Категорії", catsNote: "Сума за повністю перевіреними звітами року, назви як у звітах ІМІ.", geo: "Регіони", geoNote: "За описами випадків; Крим ІМІ подає окремо.", kyiv: "м. Київ",
    st: { verified_full: "перевірено", verified_totals: "є загальна кількість", partial: "лише розділи", text_only: "лише текст", inaccessible: "недоступний", not_found: "звіту немає", not_published_yet: "ще не вийшов", before: "до першого звіту" },
    calc: (n) => `Сума чисел у розділах звіту становить ${n}. Це наш розрахунок: тоді ІМІ не наводив загальної кількості.`, calcShort: "обчислено з додатка звіту", published: "Опубліковано", updated: "оновлено", separate: "Окремо, поза підсумком",
    corr: "Примітка ІМІ", fileGone: "Повний текст був у вкладеному файлі, який зараз не відкривається.", copies: "Звіт опубліковано двічі:", monthNotYet: "Звіт за цей місяць ще не вийшов.", monthBefore: "Найраніший звіт онлайн охоплює серпень 2003 року.",
    pickMonth: "Оберіть місяць, щоб побачити звіт", docsLead: "Оригінальна інфографіка й звіти ІМІ. Інфографіку показано без змін; натисніть, щоб відкрити на весь екран.", docsNoImg: "Інфографіку ІМІ додає до звітів з 2017 року; за цей рік збереглися тексти звітів.", docsNone: "Документів за цей рік в онлайн-архіві немає.",
    method: "Методологія моніторингу свободи слова", credit: "Інфографіка: Інститут масової інформації", close: "Закрити", full: "Відкрити на весь екран",
    chronCases: "Окремі випадки з описів у звітах ІМІ. Ліворуч дата події.", chronReports: "Окремі випадки за цей рік ще не перенесено в базу, тож тут оригінальні звіти в порядку публікації.", inReport: "у звіті за", crimea: "Окупований Крим",
    none1998: "Звітів за 1998 — липень 2003 року в онлайн-архіві ІМІ немає. Моніторинг тривав, але матеріали не оцифровано; відсутність звітів не означає відсутності порушень."
  },
  en: {
    title: "Barometer Archive", lead: () => "Press freedom monitoring since 1998. The earliest report available online covers August 2003; IMI has given a monthly total since May 2017. Pick a year to see the key figure, the months and IMI's original reports.",
    description: "The history of press freedom monitoring in Ukraine: monthly reports, annual totals and IMI's original materials.",
    pickHint: "Years of monitoring", loading: "Loading the archive…", error: "Could not load the archive. Please reload the page.",
    annualOfficial: "IMI annual total", annualLater: "IMI annual figure from a later report", monthlySum: (n) => `sum of ${n} monthly ${n === 1 ? "report" : "reports"}`,
    partialYear: (n) => `for ${n} ${n === 1 ? "month" : "months"}, year in progress`, noReports: "no reports in the online archive", noAnnual: "no annual total",
    tileNone: "no reports", tileText: "reports only",
    tileOpen: (n) => `${n} ${n === 1 ? "month" : "months"} so far`, tileSum: "sum of reports", tileLater: "later figure",
    reportsN: (n) => `${n} ${n === 1 ? "report" : "reports"} in the archive`, openYear: "Open the year", compareNow: "Compare with today", firstOnline: "First report online",
    violations: ["violation", "violations"], ru: "Crimes by Russia", ua: "Ukrainian side", ruLong: "Crimes committed by Russia", uaLong: "Violations by Ukrainian citizens and institutions", byMonths: "Split by side: sum of monthly reports",
    tn: "Then and now", tnQ: (m, y) => `What ${m} ${y} looked like, and what it looks like now`, tnLead: "One month in two eras. IMI's methodology changed, so figures from different periods cannot always be compared directly.",
    year: "Year", month: "Month", then: "Then", now: "Now", noReport: (m, y) => `No report for ${m} ${y} is in the online archive.`, laterNum: (v) => `A later IMI report gives ${v} ${v === 1 ? "case" : "cases"} for this month.`,
    noTotal: "the report gives no total", openReport: "IMI report", topCats: "Most frequent", sections: "Report sections",
    caveat: { early: "Until May 2017 IMI gave no monthly total.", war: "Since 2022 IMI counts crimes by Russia separately." },
    eras: "How the Barometer changed", erasLead: "Five eras of monitoring. Each change rests on an IMI report or page.", source: "Source",
    all: "All years", prev: "Previous year", next: "Next year", tabs: { overview: "Overview", months: "Months", docs: "Documents", chron: "Chronicle" },
    reports: "Reports in the archive", of: "of", withTotal: "with a total", sectionsOnly: "section counts only", textOnly: "text only", unavailable: "page unavailable", missing: "missing",
    sumDiffers: "The sum of monthly reports differs from IMI's annual total; both are shown as published.", sidesNa: "Before 2022 IMI did not split violations by responsible side.",
    dyn: "Month by month", dynNote: "An empty slot means no total is in the archive, not zero.", dynLater: "Light bars show figures from later IMI reports.", later: "from a later report", noTotalShort: "no total", notYet: "not yet", noRep: "no report",
    cats: "Categories", catsNote: "Sum over fully verified reports of the year; names as in IMI reports.", geo: "Regions", geoNote: "From case descriptions; IMI lists Crimea separately.", kyiv: "Kyiv city",
    st: { verified_full: "verified", verified_totals: "total available", partial: "sections only", text_only: "text only", inaccessible: "unavailable", not_found: "no report", not_published_yet: "not yet out", before: "before first report" },
    calc: (n) => `Section counts add up to ${n}. This is our calculation: IMI gave no monthly total then.`, calcShort: "computed from the report appendix", published: "Published", updated: "updated", separate: "Listed separately, outside the total",
    corr: "IMI note", fileGone: "The full text was in an attachment that no longer opens.", copies: "Published twice:", monthNotYet: "This month's report is not out yet.", monthBefore: "The earliest report online covers August 2003.",
    pickMonth: "Pick a month to see its report", docsLead: "IMI's original infographics and reports. Infographics are shown unaltered; select one to view full screen.", docsNoImg: "IMI added infographics to reports from 2017; for this year the report texts survive.", docsNone: "No documents for this year are in the online archive.",
    method: "Methodology of press freedom monitoring", credit: "Infographic: Institute of Mass Information", close: "Close", full: "View full screen",
    chronCases: "Individual cases from IMI report descriptions. The date on the left is the day of the event.", chronReports: "Individual cases for this year are not in the database yet, so the original reports are listed in order of publication.", inReport: "in the report for", crimea: "Occupied Crimea",
    none1998: "Reports for 1998 – July 2003 are not in IMI's online archive. Monitoring went on, but materials were not digitised; missing reports do not mean there were no violations."
  }
};
const tx = () => S[I.lang] || S.uk;
const uk = () => I.lang === "uk";
function pl(n, f) { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return f[2]; if (b > 1 && b < 5) return f[1]; if (b === 1) return f[0]; return f[2]; }
const vio = (n) => (uk() ? pl(n, tx().violations) : tx().violations[n === 1 ? 0 : 1]);
const MN = () => (uk() ? ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"] : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]);
const MG = () => (uk() ? ["січень", "лютий", "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень", "листопад", "грудень"] : MN());
const MS = () => (uk() ? ["С", "Л", "Б", "К", "Т", "Ч", "Л", "С", "В", "Ж", "Л", "Г"] : ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]);
const fmtDate = (iso) => (iso ? new Intl.DateTimeFormat(uk() ? "uk-UA" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z")) : "");
const img = (p) => BASE + p;
const langQ = () => (state.lang !== "uk" ? { lang: state.lang } : {});

const H = { index: null, cache: new Map(), sel: null, year: null, tab: "overview", month: null, tnYear: null, tnMonth: null };
function getYear(y) {
  if (!H.cache.has(y)) H.cache.set(y, fetch(BASE + `data/history/${y}.json`).then((r) => { if (!r.ok) throw new Error(String(y)); return r.json(); }));
  return H.cache.get(y);
}
const yInfo = (y) => H.index.years.find((x) => x.y === y);
const YEARS = () => H.index.years.map((x) => x.y);
const latestP = () => H.index.milestones.latestReport.period;
const eraLabel = (e) => (uk() ? e.uk : e.en);
const eraSpan = (e) => `${e.from}–${Math.min(e.to, H.index.to)}`;

/* ---------- адреса й історія браузера ---------- */
function params() {
  const o = langQ();
  if (H.year) { o.year = H.year; if (H.tab !== "overview") o.tab = H.tab; if (H.month) o.month = H.month; }
  return o;
}
function writeURL(push) {
  const s = new URLSearchParams(params()).toString(), url = location.pathname + (s ? "?" + s : "");
  if (url === location.pathname + location.search) return;
  if (push) history.pushState(null, "", url); else history.replaceState(null, "", url);
}
function readParams() {
  const u = new URLSearchParams(location.search), y = +u.get("year");
  H.year = YEARS().includes(y) && yInfo(y).kind !== "none" ? y : null;
  H.tab = ["overview", "months", "docs", "chron"].includes(u.get("tab")) ? u.get("tab") : "overview";
  const m = +u.get("month"); H.month = H.year && m >= 1 && m <= 12 ? m : null;
  if (H.month && !u.get("tab")) H.tab = "months";
  H.sel = H.year || H.sel || +latestP().slice(0, 4);
}

/* ---------- числа року ---------- */
function headline(x) {
  const t = tx();
  if (x.annual) return { v: x.annual.v, cap: x.annual.kind === "official" ? t.annualOfficial : t.annualLater, tile: x.annual.kind === "official" ? "" : t.tileLater };
  // охоплення рахуємо з даних: скільки місяців року вже мають звіт; рік без річного підсумку не видаємо за повний
  if (x.monthlySum) { const open = x.months.some((m) => m.s === "not_published_yet") || x.monthlySum.months < 12; return { v: x.monthlySum.v, open, cap: open ? t.partialYear(x.monthlySum.months) : t.monthlySum(x.monthlySum.months), tile: open ? t.tileOpen(x.monthlySum.months) : t.tileSum }; }
  return { v: null, cap: x.kind === "none" ? t.noReports : t.noAnnual };
}
/** Сторони за рік: спершу річні числа ІМІ, інакше сума місячних звітів (з позначкою) */
function sides(x) {
  if (x.y < 2022) return null;
  const yr = (D.data.years || []).find((z) => z.year === x.y);
  if (yr && yr.ru != null && yr.ua != null && yr.total === headline(x).v) return { ru: yr.ru, ua: yr.ua, monthly: false };
  if (x.monthlySum?.ru != null && x.monthlySum?.ua != null) return { ru: x.monthlySum.ru, ua: x.monthlySum.ua, monthly: x.monthlySum.v !== headline(x).v || !!x.annual };
  return null;
}

/* ---------- огляд ---------- */
function renderOverview() {
  const t = tx();
  document.title = `${t.title} · ${I.t.project}`.replace(" · ", " — ");
  $('meta[name="description"]')?.setAttribute("content", t.description);
  $("#main").innerHTML = `
  <section class="tm-board" aria-labelledby="tm-h1">
    <div class="tm-intro">
      <h1 id="tm-h1" class="tm-h1">${esc(t.title)}</h1>
      <p class="tm-lead">${esc(t.lead(H.index.years.length))}</p>
      <ul class="tm-key">${ERAS.map((e) => `<li style="--bg:${e.bg}" class="${e.id}"><b>${eraSpan(e)}</b><span>${esc(eraLabel(e))}</span></li>`).join("")}</ul>
    </div>
    <div class="tm-mosaic" role="listbox" aria-label="${esc(t.pickHint)}" id="tm-mosaic">${H.index.years.map((x) => {
      const e = eraOf(x.y), h = headline(x), sel = x.y === H.sel;
      // три сталі рядки: рік, значення (або тире, якщо числа немає), статус даних у зарезервованому місці
      const val = h.v != null ? I.n(h.v) : "—", st = h.v != null ? h.tile || "" : x.kind === "none" ? t.tileNone : t.tileText;
      return `<button type="button" class="tm-tile ${e.id}${h.v == null ? " muted" : ""}" role="option" id="tile-${x.y}" data-y="${x.y}" aria-selected="${sel}" tabindex="${sel ? 0 : -1}" style="--bg:${e.bg};--ink:${e.ink}" aria-label="${x.y}: ${esc(h.v != null ? `${h.v} ${vio(h.v)}, ${h.cap}` : h.cap)}"><b class="ty">${x.y}</b><span class="tv">${esc(val)}</span><span class="ts">${esc(st)}</span></button>`;
    }).join("")}</div>
  </section>
  <section class="tm-sheet" id="tm-sheet" aria-live="polite" aria-label="${esc(t.pickHint)}"></section>
  <section class="tm-sec" id="tm-tn" aria-labelledby="tm-tn-h"></section>
  <section class="tm-sec" id="tm-eras" aria-labelledby="tm-eras-h"></section>`;
  renderSheet();
  bindMosaic();
  renderThenNow();
  renderEras();
}
function renderSheet() {
  const t = tx(), x = yInfo(H.sel), e = eraOf(x.y), h = headline(x), el = $("#tm-sheet"), sd = sides(x);
  el.className = `tm-sheet ${e.id}`; el.style.setProperty("--bg", e.bg); el.style.setProperty("--ink", e.ink);
  const max = Math.max(1, ...x.months.map((m) => m.v || 0));
  const bars = x.months.map((m, i) => {
    const has = m.v != null;
    // місяць зі звітом — посилання на оригінальний звіт ІМІ; число над стовпчиком
    const cls = `mb${has ? "" : " na"}${m.lt ? " lt" : ""}${m.s === "before" || m.s === "not_published_yet" ? " off" : ""}`;
    const inner = `<em aria-hidden="true">${has ? m.v : ""}</em><i style="--h:${has ? Math.max(0.06, m.v / max).toFixed(3) : 0}"></i><small aria-hidden="true">${MS()[i]}</small>`;
    return m.u ? `<a class="${cls}" href="${esc(m.u)}" target="_blank" rel="noopener" aria-label="${esc(`${MN()[i]} ${x.y}: ${has ? m.v : t.st[m.s] || "—"}. ${t.openReport}`)}">${inner}</a>`
      : `<span class="${cls}"><span class="sr">${esc(`${MN()[i]}: ${has ? m.v : t.st[m.s] || "—"}`)}</span>${inner}</span>`;
  }).join("");
  const alt = x.months.map((m, i) => `${MN()[i]}: ${m.v != null ? m.v : t.st[m.s] || "—"}`).join("; ");
  el.innerHTML = `<div class="sh-cap"><p class="sh-y">${x.y}</p><p class="sh-era">${esc(eraLabel(e))}</p></div>
    <div class="sh-key">${h.v != null ? `<p class="sh-n">${I.n(h.v)}</p><p class="sh-cap-t">${esc(vio(h.v))}, ${esc(h.cap)}</p>` : `<p class="sh-none">${esc(x.kind === "none" ? t.none1998 : t.noAnnual)}</p>`}
      ${sd ? `<p class="sh-sides"><span class="r">${esc(t.ru)} <b>${I.n(sd.ru)}</b></span><span class="u">${esc(t.ua)} <b>${I.n(sd.ua)}</b></span></p>${sd.monthly ? `<p class="sh-fine">${esc(t.byMonths)}</p>` : ""}` : ""}</div>
    ${x.kind !== "none" ? `<div class="sh-chart"><div class="sh-months" role="group" aria-label="${esc(alt)}">${bars}</div><p class="sh-rep">${esc(t.reportsN(x.reports))}</p></div>` : `<div class="sh-chart empty"></div>`}
    <div class="sh-acts">${x.kind !== "none"
      ? `<a class="sh-go" href="?${new URLSearchParams({ ...langQ(), year: x.y })}" data-open="${x.y}"><span>${esc(t.openYear)}</span>${ICON.chevR}</a>`
      : `<a class="sh-go" href="${esc(H.index.milestones.earliestAvailable.url)}" target="_blank" rel="noopener"><span>${esc(t.firstOnline)}</span>${ICON.ext}</a>`}
      ${x.y < +latestP().slice(0, 4) && x.y >= 2003 ? `<button type="button" class="sh-alt" data-tn="${x.y}">${esc(t.compareNow)}</button>` : ""}</div>`;
  $("[data-open]", el)?.addEventListener("click", (ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); openYear(x.y); });
  $("[data-tn]", el)?.addEventListener("click", () => {
    H.tnYear = x.y; renderThenNow();
    $("#tm-tn").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
  });
}
function bindMosaic() {
  const box = $("#tm-mosaic"), tiles = $$(".tm-tile", box);
  const pick = (y, focus) => {
    H.sel = y;
    tiles.forEach((b) => { const on = +b.dataset.y === y; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    renderSheet();
    if (focus) $(`#tile-${y}`).focus();
    if (!focus) $("#tm-sheet").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "nearest" });
  };
  tiles.forEach((b) => {
    b.addEventListener("click", () => pick(+b.dataset.y, false));
    b.addEventListener("keydown", (e) => {
      const ys = YEARS(), i = ys.indexOf(+b.dataset.y), cols = getComputedStyle(box).gridTemplateColumns.split(" ").length;
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      if (step != null) { e.preventDefault(); pick(ys[Math.max(0, Math.min(ys.length - 1, i + step))], true); }
      else if (e.key === "Home") { e.preventDefault(); pick(ys[0], true); }
      else if (e.key === "End") { e.preventDefault(); pick(ys[ys.length - 1], true); }
      else if (e.key === "Enter" && yInfo(+b.dataset.y).kind !== "none") { e.preventDefault(); openYear(+b.dataset.y); }
    });
  });
}

/* ---------- тоді й зараз ---------- */
function nowYearFor(m) { const lp = latestP(), ly = +lp.slice(0, 4), lm = +lp.slice(5, 7); return m <= lm ? ly : ly - 1; }
function tnBlock(y, m, role) {
  const t = tx(), x = yInfo(y), e = x.months[m - 1], era = eraOf(y);
  // колір картки — колір епохи цього року і для «тоді», і для «зараз»: епохи мають одне значення в усьому архіві
  const bg = era.bg, ink = era.ink, mname = `${MN()[m - 1]} ${y}`;
  let body;
  if (!e.u) body = `<p class="tn-msg">${esc(t.noReport(MG()[m - 1], y))}</p>${e.v != null ? `<p class="tn-note">${esc(t.laterNum(e.v))}</p>` : ""}`;
  else {
    const num = e.v != null ? `<p class="tn-n">${I.n(e.v)}</p><p class="tn-cap-t">${esc(vio(e.v))}${e.lt ? `, ${esc(t.later)}` : ""}</p>` : `<p class="tn-msg">${esc(t.noTotal)}</p>`;
    const sd = e.ru != null && e.ua != null ? `<div class="tn-sides"><span class="r">${esc(t.ru)} <b>${e.ru}</b></span><span class="u">${esc(t.ua)} <b>${e.ua}</b></span></div>` : "";
    const cats = e.c?.length ? `<p class="tn-k">${esc(e.v != null && !e.lt ? t.topCats : t.sections)}</p><ul class="tn-cats">${e.c.map(([c, v]) => `<li><span>${esc(c)}</span><b>${v}</b></li>`).join("")}</ul>` : "";
    const cav = y < 2017 || (y === 2017 && m < 5) ? t.caveat.early : y >= 2022 ? t.caveat.war : "";
    body = `${num}${sd}${cats}${cav ? `<p class="tn-note">${esc(cav)}</p>` : ""}
      <div class="tn-foot"><a class="tn-link" href="${esc(e.u)}" target="_blank" rel="noopener">${ICON.ext}<span>${esc(t.openReport)}</span></a>${e.i ? `<button type="button" class="tn-img" data-full="${esc(img(e.i.replace(/-s\.webp$/, "-l.webp")))}" data-cap="${esc(mname)}" data-page="${esc(e.u)}" aria-label="${esc(t.full)}: ${esc(mname)}"><img src="${esc(img(e.i))}" alt="" loading="lazy" decoding="async"></button>` : ""}</div>`;
  }
  return `<article class="tn-b"><header class="tn-cap" style="--bg:${bg};--ink:${ink}"><p class="tn-role">${esc(role === "now" ? t.now : t.then)}</p><p class="tn-y">${esc(mname)}</p></header><div class="tn-body">${body}</div></article>`;
}
function renderThenNow() {
  const t = tx(), m = H.tnMonth || +latestP().slice(5, 7), ny = nowYearFor(m);
  const ys = YEARS().filter((y) => y >= 2003 && y < ny);
  // за замовчуванням найраніший рік, де за цей місяць є звіт із числами
  const rich = ys.find((z) => { const e = yInfo(z).months[m - 1]; return e.u && (e.v != null || e.c?.length); }) ?? ys[0];
  let y = H.tnYear && ys.includes(H.tnYear) ? H.tnYear : rich;
  H.tnMonth = m; H.tnYear = y;
  const focusId = document.activeElement?.closest?.("#tm-tn .select")?.querySelector("select")?.id;
  $("#tm-tn").innerHTML = `<div class="tn-head"><div class="tn-ttl"><p class="tm-kicker">${esc(t.tn)}</p><h2 class="tm-h2" id="tm-tn-h">${esc(t.tnQ(MG()[m - 1], y))}</h2><p class="tm-lead">${esc(t.tnLead)}</p></div>
      <div class="tn-ctl"><div class="field"><label for="tn-m">${esc(t.month)}</label><span class="select"><select id="tn-m">${MN().map((n, i) => `<option value="${i + 1}"${i + 1 === m ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>${ICON.chevD}</span></div>
        <div class="field"><label for="tn-y">${esc(t.then)}</label><span class="select"><select id="tn-y">${ys.map((z) => `<option value="${z}"${z === y ? " selected" : ""}>${z}</option>`).join("")}</select>${ICON.chevD}</span></div></div></div>
    <div class="tn-two">${tnBlock(y, m, "then")}${tnBlock(ny, m, "now")}</div>`;
  $("#tn-y").addEventListener("change", (e) => { H.tnYear = +e.target.value; renderThenNow(); });
  $("#tn-m").addEventListener("change", (e) => { H.tnMonth = +e.target.value; renderThenNow(); });
  if (focusId) requestAnimationFrame(() => { const s = $("#" + focusId); (s?.parentElement.querySelector(".dd-btn") || s)?.focus(); });
  bindFigures($("#tm-tn"));
}

/* ---------- епохи ---------- */
function renderEras() {
  const t = tx(), list = H.index.eras, last = H.index.to;
  const eraFor = (x) => eraOf(x.from === 2003 && x.to === 2003 ? 2003 : x.from);
  $("#tm-eras").innerHTML = `<p class="tm-kicker">${esc(t.eras)}</p><h2 class="tm-h2" id="tm-eras-h">${esc(uk() ? "П'ять епох моніторингу" : "Five eras of monitoring")}</h2><p class="tm-lead">${esc(t.erasLead)}</p>
    <ol class="er-strip">${ERAS.map((e) => `<li class="${e.id}" style="--bg:${e.bg};--ink:${e.ink};flex:${Math.min(e.to, last) - e.from + 1}"><b>${eraSpan(e)}</b><span>${esc(eraLabel(e))}</span></li>`).join("")}</ol>
    <div class="er-acc">${ERAS.map((e) => { const items = list.filter((x) => eraFor(x).id === e.id); return `<details class="${e.id}" style="--bg:${e.bg};--ink:${e.ink}"><summary><span class="er-a-y">${eraSpan(e)}</span><span class="er-a-l">${esc(eraLabel(e))}</span><span class="er-a-n">${esc(uk() ? `${items.length} ${pl(items.length, ["зміна", "зміни", "змін"])}` : `${items.length} ${items.length === 1 ? "change" : "changes"}`)}</span>${ICON.chevD}</summary>
      <ol>${items.map((x) => `<li><p class="er-t"><b>${x.from === x.to ? x.from : `${x.from}–${x.to}`} · ${esc(uk() ? x.uk : x.en)}</b></p><p>${esc(uk() ? x.text_uk : x.text_en)}</p>${x.src ? `<a href="${esc(x.src)}" target="_blank" rel="noopener">${esc(t.source)}${ICON.ext}</a>` : ""}</li>`).join("")}</ol></details>`; }).join("")}</div>
    <ol class="er-list">${list.map((x) => { const e = eraFor(x); return `<li style="--bg:${e.bg};--ink:${e.ink}"><p class="er-t"><span class="er-span ${e.id}">${x.from === x.to ? x.from : `${x.from}–${x.to}`}</span><b>${esc(uk() ? x.uk : x.en)}</b></p><p>${esc(uk() ? x.text_uk : x.text_en)}</p>${x.src ? `<a href="${esc(x.src)}" target="_blank" rel="noopener">${esc(t.source)}${ICON.ext}</a>` : ""}</li>`; }).join("")}</ol>`;
}

/* ---------- рік ---------- */
async function openYear(y, tab = "overview", m = null) {
  H.year = y; H.sel = y; H.tab = tab; H.month = m;
  writeURL(true);
  window.scrollTo({ top: 0, behavior: "auto" });
  await renderYear();
}
async function renderYear() {
  const t = tx(), x = yInfo(H.year), e = eraOf(H.year), ys = YEARS().filter((z) => yInfo(z).kind !== "none");
  const i = ys.indexOf(H.year), prev = ys[i - 1], next = ys[i + 1], h = headline(x), sd = sides(x);
  document.title = `${H.year} — ${t.title} — ${I.t.project}`;
  const capTxt = h.cap.charAt(0).toUpperCase() + h.cap.slice(1);
  $("#main").innerHTML = `<section class="yv-head ${e.id}" style="--bg:${e.bg};--ink:${e.ink}" aria-labelledby="yv-h">
      <button type="button" class="yv-all" id="yv-all" aria-label="${esc(t.all)}">${ICON.chevL}<span aria-hidden="true">${esc(t.all)}</span></button>
      <div class="yv-step">${prev ? `<button type="button" class="yv-p" data-go="${prev}" aria-label="${esc(t.prev)}: ${prev}">${ICON.chevL}<span>${prev}</span></button>` : `<span class="yv-ph" aria-hidden="true"></span>`}
        <span class="select dark"><select id="yv-pick" aria-label="${esc(t.year)}">${ys.map((z) => `<option value="${z}"${z === H.year ? " selected" : ""}>${z}</option>`).join("")}</select>${ICON.chevD}</span>
        ${next ? `<button type="button" class="yv-p" data-go="${next}" aria-label="${esc(t.next)}: ${next}"><span>${next}</span>${ICON.chevR}</button>` : `<span class="yv-ph" aria-hidden="true"></span>`}</div>
      <div class="yv-title"><h1 class="yv-y" id="yv-h">${H.year}</h1><p class="yv-era">${esc(eraLabel(e))}</p></div>
      <div class="yv-k">${h.v != null
        ? `<p class="yv-kk">${esc(capTxt)}</p><p class="yv-n">${I.n(h.v)}<span>${esc(vio(h.v))}</span></p>`
        : `<p class="yv-kk">${esc(capTxt)}</p><p class="yv-n">${x.reports}<span>${esc(uk() ? pl(x.reports, ["звіт в архіві", "звіти в архіві", "звітів в архіві"]) : x.reports === 1 ? "report in the archive" : "reports in the archive")}</span></p><p class="yv-kn">${esc(x.y < 2017 ? t.caveat.early : t.noAnnual)}</p>`}
        ${sd ? `<p class="yv-sides"><span class="r">${esc(t.ru)} <b>${I.n(sd.ru)}</b></span><span class="u">${esc(t.ua)} <b>${I.n(sd.ua)}</b></span></p>` : ""}</div>
      <div class="yv-tabs" role="tablist" aria-label="${H.year}">${Object.entries(t.tabs).map(([k, v]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="yv-panel" aria-selected="${H.tab === k}" tabindex="${H.tab === k ? 0 : -1}" data-tab="${k}">${esc(v)}</button>`).join("")}</div>
    </section>
    <section class="yv-panel" id="yv-panel" role="tabpanel" aria-labelledby="tab-${H.tab}" tabindex="0"><p class="tm-loading">${esc(t.loading)}</p></section>`;
  $("#yv-all").addEventListener("click", () => { H.year = null; H.month = null; H.tab = "overview"; writeURL(true); renderOverview(); window.scrollTo({ top: 0 }); $(`#tile-${H.sel}`)?.focus({ preventScroll: true }); });
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => openYear(+b.dataset.go, H.tab)));
  $("#yv-pick").addEventListener("change", (ev) => openYear(+ev.target.value, H.tab));
  const tabs = $$("[data-tab]");
  tabs.forEach((b, j) => {
    b.addEventListener("click", () => setTab(b.dataset.tab));
    b.addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      if (d) { ev.preventDefault(); const nb = tabs[(j + d + tabs.length) % tabs.length]; setTab(nb.dataset.tab); nb.focus(); }
    });
  });
  const want = H.year;
  let Y; try { Y = await getYear(want); } catch { $("#yv-panel").innerHTML = `<p class="tm-note">${esc(t.error)}</p>`; return; }
  if (want !== H.year) return;
  renderPanel(Y);
}
function setTab(k, keepMonth) {
  H.tab = k; if (k !== "months" || !keepMonth) H.month = null;
  $$("[data-tab]").forEach((b) => { const on = b.dataset.tab === k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
  $("#yv-panel").setAttribute("aria-labelledby", `tab-${k}`);
  writeURL(true);
  getYear(H.year).then(renderPanel);
}
function renderPanel(Y) {
  const p = $("#yv-panel");
  if (!p || Y.year !== H.year) return;
  p.innerHTML = H.tab === "months" ? monthsHTML(Y) : H.tab === "docs" ? docsHTML(Y) : H.tab === "chron" ? chronHTML(Y) : overviewHTML(Y);
  bindPanel(Y);
}

/* огляд року */
function overviewHTML(Y) {
  const t = tx(), c = (s) => Y.months.filter((e) => e.status === s).length;
  const tot = Y.months.filter((e) => e.url).length, pub = Y.months.filter((e) => !["not_published_yet", "before"].includes(e.status)).length;
  const facts = [[t.reports, `${tot}<small> ${esc(t.of)} ${pub}</small>`]];
  [[c("verified_full") + c("verified_totals"), t.withTotal], [c("partial"), t.sectionsOnly], [c("text_only"), t.textOnly], [c("inaccessible"), t.unavailable], [c("not_found"), t.missing]].filter(([n]) => n).forEach(([n, l]) => facts.push([l, String(n)]));
  const a = Y.annual, ms = Y.monthlySum, notes = [];
  if (a && ms && a.v !== ms.v) { facts.push([t.monthlySum(ms.months), I.n(ms.v)]); notes.push(t.sumDiffers); }
  if (Y.year < 2022) notes.push(t.sidesNa);
  const era = (Y.eras || []).map((i) => H.index.eras[i]).pop();
  // без опису епохи показники повноти архіву стоять одним компактним рядком, а не окремими великими картками
  const factsHTML = `<dl class="ov-facts${era ? (facts.length > 3 ? " many" : "") : " line"}">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  return `<div class="ov-top${era ? "" : " solo"}">
      ${era ? `<div class="ov-era"><p class="tm-kicker">${esc(t.eras)}</p><h3>${esc(uk() ? era.uk : era.en)}</h3><p>${esc(uk() ? era.text_uk : era.text_en)}</p>${era.src ? `<a href="${esc(era.src)}" target="_blank" rel="noopener">${esc(t.source)}${ICON.ext}</a>` : ""}</div>` : ""}
      ${factsHTML}</div>
    ${notes.length ? `<p class="tm-note">${notes.map(esc).join(" ")}</p>` : ""}
    ${chartHTML(Y) || monthsTeaser(Y)}${catsGeoHTML(Y)}`;
}
/** Для років без загальної кількості: стан звіту за кожен місяць замість порожнього графіка */
function monthsTeaser(Y) {
  const t = tx();
  return `<div class="ov-blk"><h3>${esc(t.dyn)}</h3><p class="tm-note">${esc(uk() ? "Загальної кількості за місяць у звітах цього року немає. Оберіть місяць, щоб відкрити звіт і числа за розділами." : "Reports of this year give no monthly total. Pick a month to open its report and section counts.")}</p>
    <div class="mo-grid ov-mo">${Y.months.map((e) => `<button type="button" class="mo ${e.url ? "doc" : "no"}" data-goto-m="${e.m}"${e.url ? "" : " disabled"}><span class="mn">${esc(MN()[e.m - 1])}</span><span class="ms">${esc(t.st[e.status] || "")}</span></button>`).join("")}</div></div>`;
}
function chartHTML(Y) {
  const t = tx();
  const vals = Y.months.map((e) => {
    const st = e.total && e.total.st === "stated" ? e.total.v : null;
    return { e, v: st ?? e.later?.v ?? null, later: st == null && e.later?.v != null, ru: ["stated", "calc"].includes(e.ru?.st) ? e.ru.v : null, ua: ["stated", "calc"].includes(e.ua?.st) ? e.ua.v : null };
  });
  if (!vals.some((x) => x.v != null)) return "";
  const max = Math.max(...vals.map((x) => x.v || 0), 1);
  // дві геометрії: широка (1200 одиниць) і компактна під ширину телефона (320 одиниць ≈ 1 : 1 на 390 px),
  // щоб підписи на телефоні були справжніх 12–13 px, а не зменшеним у чотири рази десктопним SVG
  const svg = (G) => {
    const { W, Hh, top, bot, r, ml } = G, ch = Hh - top - bot, cw = W / 12, bw = Math.min(G.bmax, cw * G.bk), sy = (v) => (v / max) * ch;
    const bars = vals.map((x, i) => {
      const cx = i * cw + cw / 2, base = top + ch, x0 = cx - bw / 2;
      let g = `<text class="ax" x="${cx}" y="${Hh - G.axy}" text-anchor="middle">${esc(ml(i))}</text>`;
      if (x.v == null) {
        const lbl = G.gaps ? (x.e.status === "not_published_yet" ? t.notYet : x.e.status === "before" ? "" : x.e.url ? t.noTotalShort : t.noRep) : "";
        return g + `<rect x="${x0}" y="${base - 6}" width="${bw}" height="6" rx="3" fill="none" stroke="#9A8F84" stroke-dasharray="3 3"/>${lbl ? `<text class="gap" x="${cx}" y="${base - 16}" text-anchor="middle">${esc(lbl)}</text>` : ""}`;
      }
      const h = sy(x.v);
      if (Y.year >= 2022 && x.ru != null && x.ua != null && x.ru + x.ua === x.v) {
        const hr = sy(x.ru), hu = sy(x.ua);
        g += hu > 0 ? `<path d="${topRound(x0, base - h, bw, hu, r)}" fill="#F8C828"/><rect x="${x0}" y="${base - hr}" width="${bw}" height="${hr}" fill="#A81D30"/>` : `<path d="${topRound(x0, base - hr, bw, hr, r)}" fill="#A81D30"/>`;
      } else g += `<path d="${topRound(x0, base - h, bw, h, r)}" fill="${x.later ? "#C3CCFF" : "#405BFF"}"/>`;
      return g + `<text class="vl" x="${cx}" y="${base - h - G.vly}" text-anchor="middle">${x.v}</text>`;
    }).join("");
    return `<svg class="${G.cls}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true">${bars}<line x1="0" x2="${W}" y1="${top + ch}" y2="${top + ch}" stroke="#222" stroke-width="1"/></svg>`;
  };
  const wide = svg({ cls: "w", W: 1200, Hh: 280, top: 34, bot: 44, r: 12, bmax: 56, bk: 0.56, axy: 14, vly: 10, gaps: true, ml: (i) => MN()[i].slice(0, 3) });
  const compact = svg({ cls: "c", W: 320, Hh: 200, top: 22, bot: 26, r: 5, bmax: 18, bk: 0.66, axy: 8, vly: 6, gaps: false, ml: (i) => MS()[i] });
  const alt = vals.map((x, i) => `${MN()[i]}: ${x.v == null ? "—" : x.v}`).join("; ");
  const stacked = Y.year >= 2022 && vals.some((x) => x.ru != null && x.ua != null);
  return `<div class="ov-blk"><h3>${esc(t.dyn)}</h3><p class="tm-note">${esc(t.dynNote)}${vals.some((x) => x.later) ? ` ${esc(t.dynLater)}` : ""}</p>
    <figure class="ov-chart" role="img" aria-label="${esc(t.dyn)}. ${esc(alt)}">${wide}${compact}</figure>
    ${stacked ? `<p class="ov-key"><span class="r">${esc(t.ru)}</span><span class="u">${esc(t.ua)}</span></p>` : ""}</div>`;
}
function topRound(x, y, w, h, r) { r = Math.min(r, w / 2, h); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`; }
function rowsHTML(list, max, cls = "") { return `<div class="rows">${list.map((c) => `<div class="row"><span>${esc(c.name)}</span><b>${I.n(c.n)}</b><i class="${c.side || cls}" style="--w:${Math.max(0.03, c.n / max).toFixed(3)}"></i></div>`).join("")}</div>`; }
function catsGeoHTML(Y) {
  const t = tx(), out = [];
  if (Y.categories?.length) { const l = Y.categories.filter((c) => c.n > 0).slice(0, 10); if (l.length) out.push(`<div class="ov-blk"><h3>${esc(t.cats)}</h3><p class="tm-note">${esc(t.catsNote)}</p>${rowsHTML(l, l[0].n)}</div>`); }
  if (Y.cases?.length) {
    const cnt = {}; Y.cases.forEach((c) => { if (c.region && c.side !== "cr") cnt[c.region] = (cnt[c.region] || 0) + 1; });
    const l = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, n]) => ({ name: name === "Київ" ? t.kyiv : uk() ? name : D.data.regions[name] || name, n }));
    if (l.length) out.push(`<div class="ov-blk"><h3>${esc(t.geo)}</h3><p class="tm-note">${esc(t.geoNote)}</p>${rowsHTML(l, l[0].n, "geo")}</div>`);
  }
  return out.length ? `<div class="ov-two">${out.join("")}</div>` : "";
}

/* місяці */
function monthsHTML(Y) {
  const t = tx();
  const cal = Y.months.map((e) => {
    const sv = e.total?.st === "stated" ? e.total.v : null, lv = sv == null ? e.later?.v ?? null : null, off = e.status === "before";
    const st = lv != null ? t.later : sv == null && e.url && /^verified/.test(e.status) ? t.noTotalShort : t.st[e.status] || "";
    const cls = sv != null ? "has" : lv != null ? "lt" : e.url ? "doc" : "no";
    return `<button type="button" class="mo ${cls}" data-m="${e.m}" aria-pressed="${H.month === e.m}"${off ? " disabled" : ""} aria-label="${esc(MN()[e.m - 1])} ${Y.year}: ${sv ?? lv ?? "—"}, ${esc(st)}"><span class="mn">${esc(MN()[e.m - 1])}</span><span class="mv">${sv ?? lv ?? "—"}</span><span class="ms">${esc(st)}</span></button>`;
  }).join("");
  return `<div class="mo-grid" role="group" aria-label="${esc(t.tabs.months)}">${cal}</div><div class="mo-detail" id="mo-detail" aria-live="polite">${monthDetail(Y)}</div>`;
}
function num(f, cls, label) {
  if (!f || f.v == null) return "";
  const t = tx(), note = f.st === "calc" ? ` (${t.calcShort})` : f.st === "later" ? ` (${t.later})` : "";
  return `<div class="${cls}"><b>${I.n(f.v)}</b><span>${esc(label + note)}</span></div>`;
}
function monthDetail(Y) {
  const t = tx();
  if (!H.month) return `<p class="md-hint">${esc(t.pickMonth)}</p>`;
  const e = Y.months[H.month - 1], mname = `${MN()[e.m - 1]} ${Y.year}`;
  if (!e.url) {
    const msg = e.status === "not_published_yet" ? t.monthNotYet : e.status === "before" ? t.monthBefore : t.noReport(MG()[e.m - 1], Y.year);
    return `<div class="md-main"><p class="tm-kicker">${esc(mname)}</p><h3>${esc(msg)}</h3>${e.later ? `<p class="tm-lead">${esc(t.laterNum(e.later.v))}${e.later.src ? ` <a class="tm-link" href="${esc(e.later.src)}" target="_blank" rel="noopener">${esc(t.source)}</a>` : ""}</p>` : ""}</div>`;
  }
  const nums = [e.total?.v != null ? num(e.total, "n", vio(e.total.v)) : e.later ? num({ v: e.later.v, st: "later" }, "n", vio(e.later.v)) : `<div class="n none"><b>—</b><span>${esc(t.noTotal)}</span></div>`, e.ru?.v != null ? num(e.ru, "n r", t.ruLong) : "", e.ua?.v != null ? num(e.ua, "n u", t.uaLong) : ""].join("");
  const cats = (e.cats || []).filter((c) => c.n > 0), inf = e.infographics?.[0];
  return `<div class="md-main"><p class="tm-kicker">${esc(mname)}</p><h3>${esc(e.title)}</h3>
      <p class="md-meta">${esc(t.published)} ${esc(fmtDate(e.published))}${e.updated ? `, ${esc(t.updated)} ${esc(fmtDate(e.updated))}` : ""}</p>
      <div class="md-nums">${nums}</div>
      ${e.total?.calc != null ? `<p class="tm-note">${esc(t.calc(e.total.calc))}</p>` : ""}
      ${cats.length ? `<h4>${esc(t.sections)}</h4>${rowsHTML(cats, Math.max(...cats.map((c) => c.n)))}` : ""}
      ${e.separate?.length ? `<p class="tm-note">${esc(e.total?.st === "none" && e.total?.v == null ? (uk() ? "Окремі числа у звіті" : "Separate figures in the report") : t.separate)}: ${e.separate.map((s) => `${esc(s.name)} ${s.n}`).join(", ")}</p>` : ""}
      ${e.correction && (e.correction.notes?.length || e.correction.label) ? `<p class="md-corr"><b>${esc(t.corr)}${e.correction.label ? ` (${esc(e.correction.label)})` : ""}.</b> ${(e.correction.notes || []).map(esc).join(" ")}</p>` : ""}
      ${e.fileGone ? `<p class="md-corr">${esc(t.fileGone)}</p>` : ""}
      ${e.copies ? `<p class="md-corr">${esc(t.copies)} ${e.copies.map((c) => `<a class="tm-link" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(fmtDate(c.published))}</a>`).join(", ")}</p>` : ""}
      <p class="md-acts"><a class="pill-ink" href="${esc(e.url)}" target="_blank" rel="noopener">${ICON.ext}<span>${esc(t.openReport)}</span></a>${e.en ? `<a class="pill-line" href="${esc(e.en)}" target="_blank" rel="noopener">English</a>` : ""}</p></div>
    ${inf ? `<div class="md-fig">${figure(inf, mname)}</div>` : ""}`;
}

/* документи */
function figure(f, fallback) {
  const cap = f.caption || fallback;
  return `<figure class="fig"><button type="button" class="tn-img big" data-full="${esc(img(f.img.l))}" data-cap="${esc(cap)}" data-page="${esc(f.page || "")}" aria-label="${esc(tx().full)}: ${esc(cap)}"><img src="${esc(img(f.img.s))}" width="${f.img.w}" height="${f.img.h}" loading="lazy" decoding="async" alt="${esc(cap)}"></button><figcaption><b>${esc(cap)}</b><span>${esc(tx().credit)}</span></figcaption></figure>`;
}
function docsHTML(Y) {
  const t = tx(), figs = [];
  Y.months.slice().reverse().forEach((e) => (e.infographics || []).forEach((f) => figs.push(figure(f, `${MN()[e.m - 1]} ${Y.year}`))));
  (Y.yearInfographics || []).forEach((f) => figs.unshift(figure(f, (Y.documents || []).find((d) => d.url === f.page)?.title || String(Y.year))));
  const docs = [...(Y.documents || []).slice().reverse().map((d) => ({ d: d.published, t: d.title, u: d.url, s: "" })), ...Y.months.filter((e) => e.url).reverse().map((e) => ({ d: e.published, t: e.title, u: e.url, s: t.st[e.status] }))];
  if (!docs.length && !figs.length) return `<p class="tm-lead">${esc(t.docsNone)}</p>`;
  if (Y.year >= 2013) docs.push({ d: "2013-09-02", t: t.method, u: H.index.sources.methodology, s: "" });
  return `<p class="tm-lead">${esc(figs.length ? t.docsLead : t.docsNoImg)}</p>${figs.length ? `<div class="doc-grid">${figs.join("")}</div>` : ""}
    <ul class="doc-list">${docs.map((x) => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener"><span class="dd">${esc(fmtDate(x.d))}</span><span class="dt">${esc(x.t)}</span>${x.s ? `<span class="ds">${esc(x.s)}</span>` : ""}${ICON.ext}</a></li>`).join("")}</ul>`;
}

/* хроніка */
function chronHTML(Y) {
  const t = tx();
  if (Y.cases?.length) {
    const sorted = Y.cases.slice().sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.id.localeCompare(b.id));
    const groups = []; sorted.forEach((c) => { const m = +c.eventDate.slice(5, 7), g = groups[groups.length - 1]; if (g && g.m === m) g.items.push(c); else groups.push({ m, items: [c] }); });
    const cat = (k) => (Y.catNames?.[k] ? (uk() ? Y.catNames[k].uk : Y.catNames[k].en) : k);
    const side = (s) => (s === "ru" ? t.ru : s === "ua" ? t.ua : t.crimea);
    const day = (iso) => new Intl.DateTimeFormat(uk() ? "uk-UA" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
    return `<p class="tm-lead">${esc(t.chronCases)}</p><nav class="ch-nav" aria-label="${esc(t.tabs.chron)}">${groups.map((g) => `<a href="#ch-${g.m}">${esc(MN()[g.m - 1])}<b class="chip-n">${g.items.length}</b></a>`).join("")}</nav>
      ${groups.map((g) => `<section class="ch-g" id="ch-${g.m}"><h3>${esc(MN()[g.m - 1])} ${Y.year}</h3><ol class="ch-l">${g.items.map((c) => {
        const other = c.period !== c.eventDate.slice(0, 7);
        return `<li class="ch-e ${c.side}"><p class="ch-d"><time datetime="${c.eventDate}">${esc(day(c.eventDate))}</time>${other ? `<small>${esc(t.inReport)} ${esc(MG()[+c.period.slice(5, 7) - 1])}</small>` : ""}</p>
          <div class="ch-c"><h4>${esc(c.media || cat(c.cat))}</h4><p>${esc(c.text)}</p><p class="ch-x"><span class="side ${c.side}">${esc(side(c.side))}</span><span class="tag-l">${esc(cat(c.cat))}</span>${c.place || c.region ? `<span class="tag-l">${esc([c.place, c.region].filter(Boolean).join(", "))}</span>` : ""}<a href="${esc(c.source)}" target="_blank" rel="noopener">${ICON.ext}<span>${esc(t.openReport)}</span></a></p></div></li>`;
      }).join("")}</ol></section>`).join("")}`;
  }
  const items = [];
  Y.months.filter((e) => e.url).forEach((e) => items.push({ d: e.published, title: e.title, url: e.url, sub: t.st[e.status] }));
  (Y.documents || []).forEach((d) => items.push({ d: d.published, title: d.title, url: d.url, sub: "" }));
  if (!items.length) return `<p class="tm-lead">${esc(t.docsNone)}</p>`;
  items.sort((a, b) => (a.d || "").localeCompare(b.d || ""));
  return `<p class="tm-lead">${esc(t.chronReports)}</p><section class="ch-g"><ol class="ch-l">${items.map((x) => `<li class="ch-e"><p class="ch-d">${esc(fmtDate(x.d))}</p><div class="ch-c"><h4><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></h4>${x.sub ? `<p class="ch-x"><span class="tag-l">${esc(x.sub)}</span></p>` : ""}</div></li>`).join("")}</ol></section>`;
}

/* події панелі */
function bindPanel(Y) {
  const p = $("#yv-panel");
  $$(".mo:not([disabled])", p).forEach((b) => b.addEventListener("click", () => {
    const m = +b.dataset.m; H.month = H.month === m ? null : m;
    $$(".mo", p).forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.m === H.month)));
    $("#mo-detail").innerHTML = monthDetail(Y); bindFigures($("#mo-detail")); writeURL(false);
    if (H.month && innerWidth < 900) $("#mo-detail").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
  }));
  $$("[data-goto-m]", p).forEach((b) => b.addEventListener("click", () => { H.month = +b.dataset.gotoM; setTab("months", true); }));
  bindFigures(p);
}

/* перегляд інфографіки на весь екран (без кнопки завантаження) */
let dlg = null;
function openViewer(src, cap, page) {
  const t = tx();
  if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "tm-dlg"; document.body.append(dlg); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); }
  dlg.setAttribute("aria-label", cap);
  dlg.innerHTML = `<div class="din"><div class="dtop"><p>${esc(cap)}</p><button type="button" class="round" aria-label="${esc(t.close)}">${ICON.close}</button></div><div class="dstage"><img src="${esc(src)}" alt="${esc(cap)}"></div><p class="dbot">${esc(t.credit)}${page ? ` <a href="${esc(page)}" target="_blank" rel="noopener">${esc(t.openReport)}</a>` : ""}</p></div>`;
  $(".round", dlg).addEventListener("click", () => dlg.close());
  const opener = document.activeElement;
  dlg.addEventListener("close", () => opener?.focus?.(), { once: true });
  dlg.showModal();
}
function bindFigures(root) { $$(".tn-img", root).forEach((b) => b.addEventListener("click", () => openViewer(b.dataset.full, b.dataset.cap, b.dataset.page))); }

/* ---------- запуск ---------- */
function render() { if (H.year) renderYear(); else renderOverview(); }
function archiveNav() {
  const a = $('[data-nav="archive"]');
  if (a) { a.href = pageURL("archive/", langQ()); a.setAttribute("aria-current", "page"); }
}
async function boot() {
  readURL();
  try {
    const [idx] = await Promise.all([fetch(BASE + "data/history/index.json").then((r) => { if (!r.ok) throw new Error("index"); return r.json(); }), loadData()]);
    H.index = idx;
  } catch { $("#main").innerHTML = `<p class="tm-loading" role="alert">${esc(tx().error)}</p>`; shellOnError({ subpage: true }); archiveNav(); return; }
  readParams();
  setURLExtras(() => { const o = params(); delete o.lang; return o; });
  applyShellI18n(); initShell({ subpage: true }); archiveNav(); renderFooter({ archive: true });
  writeURL(false);
  render();
}
// зображення (інфографіка ІМІ), що не завантажилося: замість значка «битої» картинки — сіра плашка з поясненням того самого розміру
document.addEventListener("error", (e) => {
  const im = e.target;
  if (im?.tagName !== "IMG" || !im.closest(".tn-img, .dstage") || im.dataset.failed) return;
  im.dataset.failed = "1";
  const s = document.createElement("span");
  s.className = "img-na"; s.textContent = I.lang === "en" ? "Image failed to load" : "Зображення не завантажилося";
  if (im.width && im.height) s.style.aspectRatio = `${im.getAttribute("width") || im.width} / ${im.getAttribute("height") || im.height}`;
  im.replaceWith(s);
}, true);
addEventListener("popstate", () => { if (!H.index) return; readParams(); render(); });
onChange((ch) => { if (ch.includes("lang")) { applyShellI18n(); updateSubpageLinks(); archiveNav(); renderFooter({ archive: true }); render(); } });
boot();
