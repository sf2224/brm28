// «Машина часу»: окрема сторінка історії Барометра.
// Адреса: archive/?year=2003, archive/?year=2026&month=10, також &lang=en.
// Спершу завантажується лише покажчик років (data/history/index.json); дані року — коли рік обрано, з кешем.
import { $, $$, esc, I, D, state, readURL, setState, onChange, loadData, ICON, pageURL, BASE, setURLExtras, REDUCED } from "./core.js";
import { LOGO, renderFooter } from "./shell.js";

const S = {
  uk: {
    name: "Машина часу", back: "До Барометра", title: "Машина часу", lead: "Історія свободи слова в Україні крізь архіви Інституту масової інформації",
    loading: "Завантаження архіву…", error: "Не вдалося завантажити архів. Оновіть сторінку.",
    prev: "Попередній рік", next: "Наступний рік", latest: "Останній опублікований звіт", pick: "Обрати рік", ruler: "Шкала років моніторингу",
    decade: (d) => `${d}-ті`,
    legend: { verified: "звіти з перевіреною загальною кількістю", partial: "звіти з числами за розділами", text: "звіти лише текстом", none: "звітів в онлайн-архіві немає" },
    ms: { start: "1998 · початок моніторингу", first: "2003 · перший звіт онлайн" },
    yearline: {
      none: "Моніторинг уже тривав, але звітів за цей рік в онлайн-архіві немає",
      text: (n) => `${n} ${pl(n, ["звіт", "звіти", "звітів"])} в архіві, здебільшого текстом без загальної кількості`,
      partial: (n) => `${n} ${pl(n, ["звіт", "звіти", "звітів"])} в архіві, з числами за розділами`,
      verified: (n) => `${n} ${pl(n, ["звіт", "звіти", "звітів"])} в архіві з перевіреною загальною кількістю`
    },
    year: "Рік", annualOfficial: "Річний підсумок ІМІ", annualLater: "Річне число ІМІ з пізнішого звіту", noAnnual: "Річного підсумку за цей рік в архіві немає",
    monthlySum: (n) => `Сума ${n} ${pl(n, ["місячного звіту", "місячних звітів", "місячних звітів"])}`, sumDiffers: "Сума місячних звітів відрізняється від річного підсумку; обидва числа подано як є.",
    partialYear: (n) => `За ${n} ${pl(n, ["опублікований місяць", "опубліковані місяці", "опублікованих місяців"])}; рік ще триває`,
    violations: ["порушення свободи слова", "порушення свободи слова", "порушень свободи слова"],
    reports: "Звітів в архіві", withTotal: "із загальною кількістю", withSections: "лише з числами за розділами", textOnly: "лише текстом", unavailable: "сторінка недоступна", missing: "звіту немає",
    ru: "Злочини, вчинені Росією", ua: "Порушення з боку українських громадян та інституцій", sidesNote: "За місячними звітами", sidesNa: "До 2022 року ІМІ не ділив порушення за відповідальною стороною.",
    source: "Джерело", openReport: "Відкрити звіт на imi.org.ua", en: "Англійська версія",
    none1998: "Звітів за 1998 — липень 2003 року в онлайн-архіві ІМІ немає. Відсутність звітів не означає відсутності порушень: моніторинг тривав, але його матеріали не оцифровано.",
    earliest: (t) => `Найраніший звіт онлайн — «${t}»`,
    dyn: "Динаміка за місяцями", dynNote: "Висота стовпця — загальна кількість за звітом ІМІ. Порожнє місце означає, що загальної кількості в архіві немає, а не нуль.",
    dynLater: "світлий стовпець — число з пізнішого звіту ІМІ", noReport: "немає звіту", noTotalShort: "без підсумку", notYet: "ще не вийшов",
    cats: "Категорії", catsNote: "Сума за повністю перевіреними місячними звітами. Назви — як у звітах ІМІ; з роками вони змінювалися.",
    geo: "Регіони", geoNote: "За описами випадків у звітах ІМІ. Випадки в окупованому Криму ІМІ подає окремо, поза підсумком.",
    cal: "Календар року", calLead: "Дванадцять місяців і стан кожного звіту. Відсутність звіту не означає відсутності порушень.",
    st: { verified_full: "перевірено", verified_totals: "є загальна кількість", partial: "лише розділи", text_only: "лише текст", inaccessible: "сторінка недоступна", not_found: "звіту немає", not_published_yet: "ще не вийшов", before: "до першого звіту" },
    later: "з пізнішого звіту ІМІ", calc: (n) => `Сума чисел у розділах звіту — ${n}. Це наш розрахунок: тоді ІМІ не наводив загальної кількості, а частина розділів описувала оновлення старих справ.`,
    noTotal: "Загальної кількості в цьому звіті немає", published: "Опубліковано", updated: "оновлено", sections: "Розділи звіту", separate: "Окремо, поза підсумком",
    corrLabel: "Примітка ІМІ", fileGone: "Повний текст цього звіту був у вкладеному файлі, який зараз не відкривається.", copies: "Цей звіт опубліковано двічі:",
    monthMissing: (m, y) => `Звіту за ${m} ${y} року в онлайн-архіві немає.`, laterNum: (v) => `У пізнішому звіті ІМІ назвав за цей місяць ${v} ${pl(v, ["випадок", "випадки", "випадків"])}.`,
    monthNotYet: "Звіт за цей місяць ще не опубліковано.", monthBefore: "Найраніший звіт в онлайн-архіві — за серпень 2003 року.",
    docs: "Документи епохи", docsLead: "Оригінальні звіти й інфографіка ІМІ за обраний рік. Інфографіку показано без змін; натисніть, щоб відкрити на весь екран.",
    docsNoImg: "Інфографіки до звітів ІМІ почав додавати з 2017 року. За цей рік збереглися тексти звітів.", docsNone: "Документів за цей рік в онлайн-архіві немає. Нижче — сторінка ІМІ про історію моніторингу й найраніший звіт, що зберігся.",
    allReports: "Звіти року", method: "Методологія моніторингу свободи слова", methodDate: "сторінка ІМІ, дата публікації 02.09.2013",
    showMore: (n) => `Показати ще ${n}`, credit: "Інфографіка: Інститут масової інформації",
    hist: "У цей місяць в історії", histLead: "Один календарний місяць у різні роки. Методологія змінювалася, тож числа різних періодів не завжди можна порівнювати напряму.",
    histNo: "звіту в архіві немає", histCaveat: { early: "До травня 2017 року звіти не наводили загальної кількості за місяць.", war: "З 2022 року ІМІ окремо рахує злочини Росії й порушення з боку української сторони." },
    changed: "Як змінювався Барометр", changedLead: "Підтверджені зміни структури звітів і методології. Кожен пункт спирається на звіт або сторінку ІМІ.",
    chron: "Хроніка року", chronCases: "Окремі випадки з описів у звітах ІМІ. Дата ліворуч — день події.", chronReports: "Окремі випадки за цей рік ще не перенесено в базу, тому хроніку складено з оригінальних звітів у порядку публікації.",
    inReport: "у звіті за", reportFor: "Звіт за", close: "Закрити", fullscreen: "Відкрити на весь екран", toTop: "До шкали років"
  },
  en: {
    name: "Time machine", back: "Back to the Barometer", title: "Time machine", lead: "The history of press freedom in Ukraine through the archives of the Institute of Mass Information",
    loading: "Loading the archive…", error: "Could not load the archive. Please reload the page.",
    prev: "Previous year", next: "Next year", latest: "Latest published report", pick: "Choose a year", ruler: "Monitoring years scale",
    decade: (d) => `${d}s`,
    legend: { verified: "reports with a verified total", partial: "reports with counts by section", text: "text-only reports", none: "no reports in the online archive" },
    ms: { start: "1998 · monitoring begins", first: "2003 · first report online" },
    yearline: {
      none: "Monitoring was under way, but no reports for this year are in the online archive",
      text: (n) => `${n} ${n === 1 ? "report" : "reports"} in the archive, mostly text without a total`,
      partial: (n) => `${n} ${n === 1 ? "report" : "reports"} in the archive, with counts by section`,
      verified: (n) => `${n} ${n === 1 ? "report" : "reports"} in the archive with a verified total`
    },
    year: "Year", annualOfficial: "IMI annual total", annualLater: "IMI annual figure from a later report", noAnnual: "No annual total for this year in the archive",
    monthlySum: (n) => `Sum of ${n} monthly ${n === 1 ? "report" : "reports"}`, sumDiffers: "The sum of monthly reports differs from the annual total; both figures are shown as published.",
    partialYear: (n) => `For ${n} published ${n === 1 ? "month" : "months"}; the year is not over`,
    violations: ["violation of freedom of speech", "violations of freedom of speech"],
    reports: "Reports in the archive", withTotal: "with a total", withSections: "with counts by section only", textOnly: "text only", unavailable: "page unavailable", missing: "missing",
    ru: "Crimes committed by Russia", ua: "Violations by Ukrainian citizens and institutions", sidesNote: "From monthly reports", sidesNa: "Before 2022 IMI did not split violations by responsible side.",
    source: "Source", openReport: "Open the report on imi.org.ua", en: "English version",
    none1998: "Reports for 1998 – July 2003 are not in IMI's online archive. Missing reports do not mean there were no violations: monitoring went on, but its materials were not digitised.",
    earliest: (t) => `Earliest report online: “${t}”`,
    dyn: "Month by month", dynNote: "Bar height is the total from IMI's report. An empty slot means no total is in the archive, not zero.",
    dynLater: "light bar: figure from a later IMI report", noReport: "no report", noTotalShort: "no total", notYet: "not yet",
    cats: "Categories", catsNote: "Sum over fully verified monthly reports. Names as in IMI reports; they changed over the years.",
    geo: "Regions", geoNote: "From case descriptions in IMI reports. IMI lists cases in occupied Crimea separately, outside the total.",
    cal: "The year's calendar", calLead: "Twelve months and the state of each report. A missing report does not mean there were no violations.",
    st: { verified_full: "verified", verified_totals: "total available", partial: "sections only", text_only: "text only", inaccessible: "page unavailable", not_found: "no report", not_published_yet: "not yet out", before: "before first report" },
    later: "from a later IMI report", calc: (n) => `Section counts in the report add up to ${n}. This is our calculation: IMI gave no monthly total then, and some sections covered updates on older cases.`,
    noTotal: "This report gives no total", published: "Published", updated: "updated", sections: "Report sections", separate: "Listed separately, outside the total",
    corrLabel: "IMI note", fileGone: "The full text of this report was in an attachment that no longer opens.", copies: "This report was published twice:",
    monthMissing: (m, y) => `No report for ${m} ${y} is in the online archive.`, laterNum: (v) => `A later IMI report gives ${v} ${v === 1 ? "case" : "cases"} for this month.`,
    monthNotYet: "The report for this month has not been published yet.", monthBefore: "The earliest report in the online archive is for August 2003.",
    docs: "Documents of the era", docsLead: "IMI's original reports and infographics for the selected year. Infographics are shown unaltered; select one to view full screen.",
    docsNoImg: "IMI began adding infographics to reports in 2017. For this year the report texts survive.", docsNone: "No documents for this year are in the online archive. Below are IMI's page on the monitoring's history and the earliest surviving report.",
    allReports: "Reports of the year", method: "Methodology of press freedom monitoring", methodDate: "IMI page, published 02.09.2013",
    showMore: (n) => `Show ${n} more`, credit: "Infographic: Institute of Mass Information",
    hist: "This month in history", histLead: "One calendar month across the years. The methodology changed, so figures from different periods cannot always be compared directly.",
    histNo: "no report in the archive", histCaveat: { early: "Until May 2017 reports gave no monthly total.", war: "Since 2022 IMI counts crimes by Russia and violations by the Ukrainian side separately." },
    changed: "How the Barometer changed", changedLead: "Confirmed changes in report structure and methodology. Each item rests on an IMI report or page.",
    chron: "Chronicle of the year", chronCases: "Individual cases from descriptions in IMI reports. The date on the left is the day of the event.", chronReports: "Individual cases for this year are not yet in the database, so the chronicle lists the original reports in order of publication.",
    inReport: "in the report for", reportFor: "Report for", close: "Close", fullscreen: "View full screen", toTop: "Back to the years scale"
  }
};
const tx = () => S[I.lang] || S.uk;
const uk = () => I.lang === "uk";
function pl(n, f) { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return f[2]; if (b > 1 && b < 5) return f[1]; if (b === 1) return f[0]; return f[2]; }
const vio = (n) => (uk() ? pl(n, tx().violations) : tx().violations[n === 1 ? 0 : 1]);
const MN = () => (uk() ? ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"] : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]);
const MG = () => (uk() ? ["січень", "лютий", "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень", "листопад", "грудень"] : MN());
const fmtDate = (iso) => (iso ? new Intl.DateTimeFormat(uk() ? "uk-UA" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z")) : "");
const img = (p) => BASE + p;

const H = { index: null, cache: new Map(), year: null, month: null, histMonth: null, c: 0 };

/* ---------- дані ---------- */
async function getYear(y) {
  if (!H.cache.has(y)) H.cache.set(y, fetch(BASE + `data/history/${y}.json`).then((r) => { if (!r.ok) throw new Error(y); return r.json(); }));
  return H.cache.get(y);
}
const yInfo = (y) => H.index.years.find((x) => x.y === y);
const YEARS = () => H.index.years.map((x) => x.y);

/* ---------- адреса ---------- */
function writeURL() {
  const u = new URLSearchParams();
  if (state.lang !== "uk") u.set("lang", state.lang);
  u.set("year", H.year);
  if (H.month) u.set("month", H.month);
  history.replaceState(null, "", location.pathname + "?" + u.toString() + location.hash);
}

/* ---------- каркас сторінки ---------- */
function shell() {
  const t = tx();
  $("#brand").innerHTML = LOGO(I.t.publisher); $("#brand").setAttribute("aria-label", I.t.publisher);
  $("#brand").href = pageURL("", state.lang !== "uk" ? { lang: state.lang } : {});
  $("#tm-back").href = pageURL("", state.lang !== "uk" ? { lang: state.lang } : {});
  $("#tm-back").innerHTML = `${ICON.chevL}<span>${esc(t.back)}</span>`;
  $("#tm-name").textContent = t.name;
  $$("#tm-lang [data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I.lang)));
  $(".skip").textContent = uk() ? "До основного змісту" : "Skip to content";
  document.documentElement.lang = uk() ? "uk" : "en";
  document.title = `${t.title} — ${I.t.project} — ${I.t.publisher}`;
  const ys = YEARS(), A = ys[0], Z = ys[ys.length - 1], span = Z - A;
  const pct = (y) => ((y - A) / span) * 100;
  const ticks = ys.map((y) => `<span class="tm-tick ${y % 10 === 0 || y === A ? "dec" : ""}" style="left:${pct(y)}%"></span>${y % 10 === 0 || y === A || y === Z ? `<span class="tm-lab ${y === A ? "first" : ""}" style="left:${pct(y)}%">${y}</span>` : ""}`).join("");
  const marks = H.index.years.filter((x) => x.kind !== "none").map((x) => `<i class="tm-mark ${x.kind}" style="left:${pct(x.y)}%"></i>`).join("");
  const decs = [...new Set(ys.map((y) => Math.floor(y / 10) * 10))];
  $("#tm-main").innerHTML = `
  <section class="tm-hero" aria-labelledby="tm-h1">
    <div class="tm-wrap"><h1 id="tm-h1">${esc(t.title)}</h1><p class="tm-lead">${esc(t.lead)}</p></div>
    <div class="tm-years" id="tm-years" aria-hidden="true">${ys.map((y, i) => `<button type="button" class="tm-y" data-i="${i}" tabindex="-1">${y}</button>`).join("")}</div>
    <div class="tm-wrap">
      <p class="tm-yearline" id="tm-yearline" aria-live="polite"></p>
      <div class="tm-nav">
        <div class="tm-ruler" id="tm-ruler" role="slider" tabindex="0" aria-label="${esc(t.ruler)}" aria-valuemin="${A}" aria-valuemax="${Z}">
          <span class="base"></span>${ticks}${marks}
          <span class="tm-milestone" style="left:${pct(1998)}%;transform:none">${esc(t.ms.start)}</span><span class="tm-milestone" style="left:${pct(2003)}%;transform:none">${esc(t.ms.first)}</span>
          <span class="tm-cursor" id="tm-cursor"></span>
        </div>
        <div class="tm-ctl">
          <div class="grp"><button type="button" class="tm-btn" id="tm-prev" aria-label="${esc(t.prev)}">${ICON.chevL}</button><button type="button" class="tm-btn" id="tm-next" aria-label="${esc(t.next)}">${ICON.chevR}</button>
            ${decs.map((d) => `<button type="button" class="tm-dec" data-dec="${d}">${esc(t.decade(d))}</button>`).join("")}</div>
          <div class="grp"><label class="tm-sel"><span class="tm-sr">${esc(t.pick)}</span><select id="tm-pick">${ys.map((y) => `<option value="${y}">${y}</option>`).join("")}</select>${ICON.chevD}</label>
            <button type="button" class="tm-btn solid" id="tm-latest">${esc(t.latest)}</button></div>
        </div>
        <p class="tm-legend">${["verified", "partial", "text"].map((k) => `<span><i class="tm-mark ${k}"></i>${esc(t.legend[k])}</span>`).join("")}<span><i class="tm-tick" style="height:12px;top:0;position:static;display:inline-block"></i>${esc(t.legend.none)}</span></p>
      </div>
    </div>
  </section>
  <div id="tm-year"></div>
  <section class="tm-sec tm-wrap" id="tm-hist" aria-labelledby="tm-hist-h"></section>
  <section class="tm-sec tm-wrap" id="tm-changed" aria-labelledby="tm-changed-h"></section>
  <section class="tm-sec tm-wrap" id="tm-chron-sec" aria-labelledby="tm-chron-h"></section>`;
  bindNav();
  layoutYears(true);
}

/* ---------- карусель років: позиції обчислюються, змінюється лише transform ---------- */
let WA = 0, GAP = 0;
const NS = 0.42;
function measure() { const el = $(".tm-y"); if (!el) return; const prev = el.style.transform; el.style.transform = "none"; WA = el.getBoundingClientRect().width; el.style.transform = prev; GAP = WA * 0.16; }
function placeAt(c, snap) {
  const near = Math.round(c);
  $$(".tm-y").forEach((el, i) => {
    const d = i - c, a = Math.abs(d), s = a >= 1 ? NS : 1 - (1 - NS) * a;
    const first = WA / 2 + GAP + (WA * NS) / 2, step = WA * NS + GAP * 0.9;
    const x = Math.sign(d) * (a <= 1 ? a * first : first + (a - 1) * step);
    el.style.transform = `translate(calc(${x.toFixed(1)}px - 50%), -50%) scale(${s.toFixed(3)})`;
    el.classList.toggle("on", i === near && snap);
    el.classList.toggle("near", Math.abs(i - near) === 1 || (i === near && !snap));
    el.style.visibility = a > 6 ? "hidden" : "";
  });
  const ys = YEARS(), A = ys[0], Z = ys[ys.length - 1];
  $("#tm-cursor").style.left = ((ys[0] + c - A) / (Z - A)) * 100 + "%";
}
function layoutYears(first) {
  measure();
  H.c = YEARS().indexOf(H.year);
  if (first) $$(".tm-y").forEach((e) => { e.style.transition = "none"; });
  placeAt(H.c, true);
  if (first) requestAnimationFrame(() => $$(".tm-y").forEach((e) => { e.style.transition = ""; }));
}

function bindNav() {
  const ys = YEARS();
  $("#tm-prev").addEventListener("click", () => go(H.year - 1));
  $("#tm-next").addEventListener("click", () => go(H.year + 1));
  $$("[data-dec]").forEach((b) => b.addEventListener("click", () => { const d = +b.dataset.dec; go(Math.max(ys[0], d === 1990 ? 1998 : d)); }));
  $("#tm-pick").addEventListener("change", (e) => go(+e.target.value));
  $("#tm-latest").addEventListener("click", () => { const p = H.index.milestones.latestReport.period; go(+p.slice(0, 4), +p.slice(5, 7), true); });
  $$(".tm-y").forEach((b) => b.addEventListener("click", () => { if (!dragged) go(ys[+b.dataset.i]); }));
  // перетягування років (миша й дотик); вертикальна прокрутка сторінки лишається вільною
  const box = $("#tm-years");
  let sx = 0, c0 = 0, active = false, dragged = false, pid = null;
  box.addEventListener("pointerdown", (e) => { active = true; dragged = false; sx = e.clientX; c0 = H.c; pid = e.pointerId; });
  box.addEventListener("pointermove", (e) => {
    if (!active) return;
    const dx = e.clientX - sx;
    if (!dragged && Math.abs(dx) > 6) { dragged = true; box.classList.add("drag"); box.setPointerCapture(pid); }
    if (dragged) { H.c = Math.max(0, Math.min(ys.length - 1, c0 - dx / (WA * NS + GAP))); placeAt(H.c, false); }
  });
  const end = () => { if (!active) return; active = false; box.classList.remove("drag"); if (dragged) { go(ys[Math.round(H.c)]); setTimeout(() => { dragged = false; }, 0); } };
  box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
  // лінійка: клік, перетягування, клавіатура
  const ruler = $("#tm-ruler");
  const yAt = (x) => { const r = ruler.getBoundingClientRect(); return Math.round(ys[0] + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (ys[ys.length - 1] - ys[0])); };
  let rd = false;
  ruler.addEventListener("pointerdown", (e) => { rd = true; ruler.setPointerCapture(e.pointerId); ruler.classList.add("drag"); const y = yAt(e.clientX); H.c = ys.indexOf(y); placeAt(H.c, false); });
  ruler.addEventListener("pointermove", (e) => { if (!rd) return; const r = ruler.getBoundingClientRect(); H.c = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (ys.length - 1); placeAt(H.c, false); });
  const rend = (e) => { if (!rd) return; rd = false; ruler.classList.remove("drag"); go(yAt(e.clientX)); };
  ruler.addEventListener("pointerup", rend); ruler.addEventListener("pointercancel", () => { rd = false; ruler.classList.remove("drag"); placeAt(H.c = ys.indexOf(H.year), true); });
  ruler.addEventListener("keydown", (e) => {
    const k = e.key; let y = H.year;
    if (k === "ArrowLeft" || k === "ArrowDown") y--; else if (k === "ArrowRight" || k === "ArrowUp") y++;
    else if (k === "PageUp") y = Math.floor(y / 10) * 10 - 10; else if (k === "PageDown") y = Math.floor(y / 10) * 10 + 10;
    else if (k === "Home") y = ys[0]; else if (k === "End") y = ys[ys.length - 1]; else return;
    e.preventDefault(); go(Math.max(ys[0], Math.min(ys[ys.length - 1], y)));
  });
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { measure(); placeAt(H.c, true); }, 120); });
}

/* ---------- вибір року ---------- */
async function go(y, m = null, scroll = false) {
  const ys = YEARS();
  y = Math.max(ys[0], Math.min(ys[ys.length - 1], y));
  const changed = y !== H.year;
  H.year = y; H.month = m && m >= 1 && m <= 12 ? m : null;
  H.c = ys.indexOf(y); placeAt(H.c, true);
  updateNav();
  writeURL();
  if (changed || !$("#tm-year").dataset.y || $("#tm-year").dataset.y !== String(y)) await renderYear();
  else renderMonth(await getYear(y));
  if (scroll && H.month) $("#tm-cal")?.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
}
function updateNav() {
  const t = tx(), x = yInfo(H.year), ys = YEARS();
  $("#tm-yearline").innerHTML = `<b>${H.year}</b> · ${esc(x.kind === "none" ? t.yearline.none : t.yearline[x.kind](x.reports))}`;
  const r = $("#tm-ruler"); r.setAttribute("aria-valuenow", H.year); r.setAttribute("aria-valuetext", `${H.year}: ${$("#tm-yearline").textContent.replace(/^\d+ · /, "")}`);
  $("#tm-pick").value = H.year;
  $("#tm-prev").disabled = H.year <= ys[0]; $("#tm-next").disabled = H.year >= ys[ys.length - 1];
  $$("[data-dec]").forEach((b) => b.setAttribute("aria-current", String(Math.floor(H.year / 10) * 10 === +b.dataset.dec)));
}

/* ---------- огляд року ---------- */
function bigNumber(Y) {
  const t = tx(), a = Y.annual, ms = Y.monthlySum, y = Y.year;
  const pub = Y.months.filter((e) => e.status !== "not_published_yet" && e.status !== "before").length;
  if (a) {
    const cap = a.kind === "official" ? t.annualOfficial : t.annualLater;
    return `<p class="tm-big">${I.n(a.v)}</p><p class="tm-big-cap">${esc(vio(a.v))}. ${esc(cap)}${a.note ? `. ${esc(a.note)}` : ""}</p><a class="tm-src tm-link" href="${esc(a.src)}" target="_blank" rel="noopener">${esc(a.title || t.source)}</a>`;
  }
  if (ms) return `<p class="tm-big">${I.n(ms.v)}</p><p class="tm-big-cap">${esc(vio(ms.v))}. ${esc(pub < 12 ? t.partialYear(ms.months) : t.monthlySum(ms.months))}</p>`;
  if (Y.kind === "none") return `<p class="tm-quote">${esc(t.none1998)}</p><a class="tm-src tm-link" href="${esc(H.index.milestones.earliestAvailable.url)}" target="_blank" rel="noopener">${esc(t.earliest(H.index.milestones.earliestAvailable.title))}</a>`;
  return `<p class="tm-big light">—</p><p class="tm-big-cap">${esc(t.noAnnual)}</p>`;
}
function facts(Y) {
  const t = tx(), c = (s) => Y.months.filter((e) => e.status === s).length;
  const tot = Y.months.filter((e) => e.url).length, pub = Y.months.filter((e) => !["not_published_yet", "before"].includes(e.status)).length;
  const rows = [];
  if (Y.kind !== "none") {
    rows.push([t.reports, `${tot} <small>${uk() ? "з" : "of"} ${pub}</small>`]);
    const parts = [[c("verified_full") + c("verified_totals"), t.withTotal], [c("partial"), t.withSections], [c("text_only"), t.textOnly], [c("inaccessible"), t.unavailable], [c("not_found"), t.missing]].filter(([n]) => n);
    parts.forEach(([n, l]) => rows.push([l, String(n)]));
  }
  const a = Y.annual, ms = Y.monthlySum;
  if (a && ms && a.v !== ms.v) rows.push([t.monthlySum(ms.months), `${I.n(ms.v)}<small>${esc(t.sumDiffers)}</small>`]);
  const sides = [];
  if (Y.year >= 2022) {
    const ru = a?.ru?.v ?? ms?.ru, ua = a?.ua?.v ?? ms?.ua;
    const note = a?.ru?.v != null ? (a.kind === "official" ? t.annualOfficial : t.annualLater) : t.sidesNote;
    if (ru != null) sides.push(`<div class="tm-fact ru"><dt>${esc(t.ru)}</dt><dd>${I.n(ru)}<small>${esc(note)}</small></dd></div>`);
    if (ua != null) sides.push(`<div class="tm-fact ua"><dt>${esc(t.ua)}</dt><dd>${I.n(ua)}<small>${esc(note)}</small></dd></div>`);
  }
  if (!rows.length && !sides.length) return "";
  if (Y.year >= 2022 && a?.ru?.v != null) {
    const mr = Y.months.reduce((s, e) => s + (e.ru && e.ru.v != null ? e.ru.v : 0), 0), mu = Y.months.reduce((s, e) => s + (e.ua && e.ua.v != null ? e.ua.v : 0), 0);
    if (mr && mr !== a.ru.v) rows.unshift([`${t.ru}: ${uk() ? "сума місячних звітів" : "sum of monthly reports"}`, `${I.n(mr)}<small>${esc(t.sumDiffers)}</small>`]);
    if (mu && a.ua?.v != null && mu !== a.ua.v && Y.months.every((e) => !e.url || (e.ua && e.ua.v != null))) rows.unshift([`${t.ua}: ${uk() ? "сума місячних звітів" : "sum of monthly reports"}`, `${I.n(mu)}<small>${esc(t.sumDiffers)}</small>`]);
  }
  return `<dl class="tm-facts">${sides.join("")}${rows.map(([k, v]) => `<div class="tm-fact"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>${Y.year < 2022 && Y.kind !== "none" ? `<p class="tm-note" style="margin-top:14px">${esc(t.sidesNa)}</p>` : ""}`;
}
function eraBlock(Y) {
  const e = Y.eras.map((i) => H.index.eras[i]).pop();
  if (!e) return "";
  return `<div class="tm-era"><h3>${esc(uk() ? e.uk : e.en)}</h3><p>${esc(uk() ? e.text_uk : e.text_en)}</p>${e.src ? `<a class="tm-src tm-link" href="${esc(e.src)}" target="_blank" rel="noopener">${esc(tx().source)}</a>` : ""}</div>`;
}
function chart(Y) {
  const t = tx(), W = 1200, Hh = 300, top = 34, bot = 44, ch = Hh - top - bot;
  const vals = Y.months.map((e) => {
    const st = e.total && e.total.st === "stated" ? e.total.v : null;
    return { e, v: st ?? e.later?.v ?? null, later: st == null && e.later?.v != null, ru: e.ru?.st === "stated" || e.ru?.st === "calc" ? e.ru.v : null, ua: e.ua?.st === "stated" || e.ua?.st === "calc" ? e.ua.v : null };
  });
  const max = Math.max(...vals.map((x) => x.v || 0), 1), cw = W / 12, bw = Math.min(44, cw * 0.42);
  const sy = (v) => (v / max) * ch;
  const bars = vals.map((x, i) => {
    const cx = i * cw + cw / 2, base = top + ch;
    let g = `<text class="ax" x="${cx}" y="${Hh - 14}" text-anchor="middle">${esc(MN()[i].slice(0, 3))}</text>`;
    if (x.v == null) {
      const lbl = x.e.status === "not_published_yet" ? t.notYet : x.e.status === "before" ? "" : x.e.url ? t.noTotalShort : t.noReport;
      return g + `<line x1="${cx - bw / 2}" x2="${cx + bw / 2}" y1="${base}" y2="${base}" stroke="#C5CDD8" stroke-dasharray="2 3"/>${lbl ? `<text class="gap" x="${cx}" y="${base - 10}" text-anchor="middle">${esc(lbl)}</text>` : ""}`;
    }
    const h = sy(x.v), stacked = Y.year >= 2022 && x.ru != null && x.ua != null && x.ru + x.ua === x.v;
    if (stacked) {
      const hr = sy(x.ru), hu = sy(x.ua);
      g += `<rect x="${cx - bw / 2}" y="${base - hr}" width="${bw}" height="${hr}" fill="#D94343"/><rect x="${cx - bw / 2}" y="${base - hr - hu}" width="${bw}" height="${hu}" fill="#FFBF0B"/>`;
    } else g += `<rect x="${cx - bw / 2}" y="${base - h}" width="${bw}" height="${h}" fill="${x.later ? "#C9D8EE" : "#0B3563"}"/>`;
    return g + `<text class="vl" x="${cx}" y="${base - h - 10}" text-anchor="middle">${x.v}</text>`;
  }).join("");
  const any = vals.some((x) => x.v != null);
  if (!any) return "";
  const later = vals.some((x) => x.later);
  const alt = vals.map((x, i) => `${MN()[i]}: ${x.v == null ? (x.e.status === "not_published_yet" ? t.notYet : "—") : x.v}`).join("; ");
  return `<div class="tm-dyn"><h3>${esc(t.dyn)}</h3><p class="tm-note" style="margin-top:8px">${esc(t.dynNote)}${later ? ` ${esc(t.dynLater)}.` : ""}</p>
    <figure class="tm-chart"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(t.dyn)}. ${esc(alt)}"><line x1="0" x2="${W}" y1="${top + ch}" y2="${top + ch}" stroke="#101828"/>${bars}</svg></figure>
    ${Y.year >= 2022 ? `<p class="tm-legend" style="justify-content:flex-start"><span><i style="width:10px;height:10px;border-radius:2px;background:#D94343"></i>${esc(t.ru)}</span><span><i style="width:10px;height:10px;border-radius:2px;background:#FFBF0B"></i>${esc(t.ua)}</span></p>` : ""}</div>`;
}
function rowsHTML(list, max) {
  return `<div class="tm-rows">${list.map((c) => `<div class="tm-row"><span>${esc(c.name)}</span><b>${I.n(c.n)}</b><i class="${c.side || ""}" style="transform:scaleX(${Math.max(0.02, c.n / max).toFixed(3)})"></i></div>`).join("")}</div>`;
}
function catsGeo(Y) {
  const t = tx(), out = [];
  if (Y.categories?.length) { const list = Y.categories.filter((c) => c.n > 0).slice(0, 12); out.push(`<div class="tm-cats"><h3>${esc(t.cats)}</h3><p class="tm-note" style="margin-top:8px">${esc(t.catsNote)}</p>${rowsHTML(list, list[0].n)}</div>`); }
  if (Y.cases?.length) {
    const cnt = {}; Y.cases.forEach((c) => { if (c.region && c.side !== "cr") cnt[c.region] = (cnt[c.region] || 0) + 1; });
    const list = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, n]) => ({ name: name === "Київ" ? (uk() ? "м. Київ" : "Kyiv city") : name, n }));
    if (list.length) out.push(`<div class="tm-geo"><h3>${esc(t.geo)}</h3><p class="tm-note" style="margin-top:8px">${esc(t.geoNote)}</p>${rowsHTML(list, list[0].n)}</div>`);
  }
  return out.length ? `<div class="tm-two">${out.join("")}</div>` : "";
}

async function renderYear() {
  const root = $("#tm-year");
  let Y;
  try { Y = await getYear(H.year); } catch { root.innerHTML = `<p class="tm-wrap tm-note">${esc(tx().error)}</p>`; return; }
  if (Y.year !== H.year) return;
  const t = tx();
  root.dataset.y = String(Y.year);
  const hasCal = Y.kind !== "none";
  root.innerHTML = `
  <section class="tm-sec tm-wrap" aria-labelledby="tm-y-h">
    <p class="tm-kicker">${esc(t.year)}</p><h2 class="tm-h2" id="tm-y-h">${Y.year}</h2>
    <div class="tm-year-head" style="margin-top:40px"><div>${bigNumber(Y)}${eraBlock(Y)}</div><div>${facts(Y)}</div></div>
    ${chart(Y)}${catsGeo(Y)}
  </section>
  ${hasCal ? `<section class="tm-sec tm-wrap" aria-labelledby="tm-cal-h" id="tm-cal"><h2 class="tm-h2" id="tm-cal-h">${esc(t.cal)} ${Y.year}</h2><p class="tm-lead">${esc(t.calLead)}</p><div class="tm-cal" role="group" aria-label="${esc(t.cal)}">${calendar(Y)}</div><div class="tm-month" id="tm-month" aria-live="polite"></div></section>` : ""}
  <section class="tm-sec tm-wrap" aria-labelledby="tm-docs-h">${docs(Y)}</section>`;
  bindYear(Y);
  renderMonth(Y);
  renderHist();
  renderChanged(Y);
  renderChron(Y);
}

/* ---------- календар ---------- */
function calendar(Y) {
  const t = tx();
  return Y.months.map((e) => {
    const sv = e.total?.st === "stated" ? e.total.v : null, lv = sv == null ? e.later?.v : null;
    const off = e.status === "before";
    const num = sv != null ? `<span class="mv">${sv}</span>` : lv != null ? `<span class="mv" title="${esc(t.later)}">${lv}<sup>*</sup></span>` : `<span class="mv na">—</span>`;
    const label = `${MN()[e.m - 1]} ${Y.year}: ${sv ?? lv ?? "—"}, ${t.st[e.status] || ""}`;
    return `<button type="button" class="tm-m ${off ? "off" : ""}" data-m="${e.m}" aria-pressed="${H.month === e.m}" aria-label="${esc(label)}" ${off ? "disabled" : ""}><span class="mn">${esc(MN()[e.m - 1])}</span>${num}<span class="ms">${esc(lv != null ? t.later : sv == null && e.url && /^verified/.test(e.status) ? t.noTotalShort : t.st[e.status] || "")}</span>${e.infographics ? `<i class="mi" aria-hidden="true"></i>` : ""}</button>`;
  }).join("");
}
function num(f, cls, label) {
  if (!f) return "";
  if (f.v == null) return "";
  return `<div><b class="${cls}">${I.n(f.v)}</b><span>${esc(label)}${f.st === "calc" ? ` · ${uk() ? "обчислено з додатка звіту" : "computed from the report's appendix"}` : f.st === "later" ? ` · ${esc(tx().later)}` : ""}</span></div>`;
}
function renderMonth(Y) {
  const box = $("#tm-month"); if (!box) return;
  $$(".tm-m").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.m === H.month)));
  if (!H.month) { box.innerHTML = ""; box.style.minHeight = "0"; return; }
  box.style.minHeight = "";
  const t = tx(), e = Y.months[H.month - 1], mname = MN()[e.m - 1];
  if (!e.url) {
    const msg = e.status === "not_published_yet" ? t.monthNotYet : e.status === "before" ? t.monthBefore : t.monthMissing(MG()[e.m - 1], Y.year);
    box.innerHTML = `<div><p class="tm-kicker">${esc(mname)} ${Y.year}</p><h3 style="margin-top:12px">${esc(msg)}</h3>${e.later ? `<p class="tm-lead">${esc(t.laterNum(e.later.v))} <a class="tm-link" href="${esc(e.later.src)}" target="_blank" rel="noopener">${esc(t.source)}</a></p>` : ""}</div><div></div>`;
    return;
  }
  const nums = [];
  if (e.total?.v != null) nums.push(num(e.total, "", vio(e.total.v)));
  else nums.push(`<div><b class="na">—</b><span>${esc(t.noTotal)}</span></div>`);
  if (e.ru?.v != null) nums.push(num(e.ru, "ru", t.ru));
  if (e.ua?.v != null) nums.push(num(e.ua, "ua", t.ua));
  const cats = (e.cats || []).filter((c) => c.n > 0);
  const inf = e.infographics?.[0];
  box.innerHTML = `<div>
      <p class="tm-kicker">${esc(mname)} ${Y.year} · ${esc(t.st[e.status] || "")}</p>
      <h3 style="margin-top:12px">${esc(e.title)}</h3>
      <p class="meta">${esc(t.published)} ${esc(fmtDate(e.published))}${e.updated ? ` · ${esc(t.updated)} ${esc(fmtDate(e.updated))}` : ""}</p>
      <div class="nums">${nums.join("")}</div>
      ${e.total?.calc != null ? `<p class="tm-note" style="margin-top:14px">${esc(t.calc(e.total.calc))}</p>` : ""}
      ${cats.length ? `<p class="tm-kicker" style="margin-top:32px">${esc(t.sections)}</p>${rowsHTML(cats.map((c) => ({ ...c, name: c.name })), Math.max(...cats.map((c) => c.n)))}` : ""}
      ${e.separate?.length ? `<p class="tm-note" style="margin-top:16px">${esc(t.separate)}: ${e.separate.map((s) => `${esc(s.name)} — ${s.n}`).join("; ")}</p>` : ""}
      ${e.correction ? `<p class="corr"><b>${esc(t.corrLabel)}${e.correction.label ? ` (${esc(e.correction.label)})` : ""}.</b> ${e.correction.notes.map(esc).join(" ")}</p>` : ""}
      ${e.fileGone ? `<p class="corr">${esc(t.fileGone)}</p>` : ""}
      ${e.copies ? `<p class="corr">${esc(t.copies)} ${e.copies.map((c) => `<a class="tm-link" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(fmtDate(c.published))}</a>`).join(", ")}</p>` : ""}
      <div class="acts"><a class="tm-btn solid" href="${esc(e.url)}" target="_blank" rel="noopener">${ICON.ext}${esc(t.openReport)}</a>${e.en && !uk() ? `<a class="tm-btn" href="${esc(e.en)}" target="_blank" rel="noopener">${esc(t.en)}</a>` : ""}</div>
    </div>
    <div>${inf ? figure(inf, `${mname} ${Y.year}`) : ""}</div>`;
  bindFigures(box);
}

/* ---------- документи епохи ---------- */
function figure(f, fallback, cls = "") {
  const cap = f.caption || fallback;
  return `<figure class="tm-fig ${cls}"><button type="button" class="tm-img" data-full="${esc(img(f.img.l))}" data-cap="${esc(cap)}" data-page="${esc(f.page || "")}" aria-label="${esc(tx().fullscreen)}: ${esc(cap)}"><img src="${esc(img(f.img.s))}" width="${f.img.w}" height="${f.img.h}" loading="lazy" decoding="async" alt="${esc(cap)}"></button>
    <figcaption><b>${esc(cap)}</b>${esc(tx().credit)}${f.page ? ` · <a class="tm-link" href="${esc(f.page)}" target="_blank" rel="noopener">imi.org.ua</a>` : ""}</figcaption></figure>`;
}
const DOCS_SHOWN = 6;
function docs(Y) {
  const t = tx();
  const figs = [];
  Y.months.forEach((e) => (e.infographics || []).forEach((f) => figs.push({ f, cap: `${MN()[e.m - 1]} ${Y.year}`, m: e.m })));
  (Y.yearInfographics || []).forEach((f) => figs.push({ f, cap: (Y.documents || []).find((d) => d.url === f.page)?.title || `${Y.year}` }));
  const order = figs.slice().reverse();
  const cls = ["d1", "d2", "d3", "d4", "d5", "d6"];
  const reps = Y.months.filter((e) => e.url).slice().reverse();
  const other = (Y.documents || []).slice().reverse();
  const docItems = [
    ...other.map((d) => `<a class="tm-doc" href="${esc(d.url)}" target="_blank" rel="noopener"><span class="dt">${esc(fmtDate(d.published))}</span><span class="tt">${esc(d.title)}</span></a>`),
    ...reps.map((e) => `<a class="tm-doc" href="${esc(e.url)}" target="_blank" rel="noopener"><span class="dt">${esc(fmtDate(e.published))}</span><span class="tt">${esc(e.title)}</span><span class="ds">${esc(t.st[e.status] || "")}</span></a>`),
  ];
  if (Y.year >= 2013) docItems.push(`<a class="tm-doc" href="${esc(H.index.sources.methodology)}" target="_blank" rel="noopener"><span class="dt">${esc(t.methodDate)}</span><span class="tt">${esc(t.method)}</span></a>`);
  if (Y.kind === "none") docItems.push(`<a class="tm-doc" href="${esc(H.index.sources.about)}" target="_blank" rel="noopener"><span class="dt">imi.org.ua</span><span class="tt">${uk() ? "Хто ми: про Інститут масової інформації" : "About the Institute of Mass Information"}</span></a>`, `<a class="tm-doc" href="${esc(H.index.milestones.earliestAvailable.url)}" target="_blank" rel="noopener"><span class="dt">${esc(fmtDate(H.index.milestones.earliestAvailable.published))}</span><span class="tt">${esc(H.index.milestones.earliestAvailable.title)}</span></a>`);
  return `<h2 class="tm-h2" id="tm-docs-h">${esc(t.docs)}</h2><p class="tm-lead">${esc(figs.length ? t.docsLead : Y.kind === "none" ? t.docsNone : t.docsNoImg)}</p>
    <div class="tm-docs" id="tm-docs">${order.map((x, i) => `<div class="${cls[i % 6]}" ${i >= DOCS_SHOWN ? "hidden" : ""}>${figure(x.f, x.cap)}</div>`).join("")}
      <div class="tm-doclist">${docItems.join("")}</div></div>
    ${order.length > DOCS_SHOWN ? `<div class="tm-more"><button type="button" class="tm-btn" id="tm-docs-more">${esc(t.showMore(order.length - DOCS_SHOWN))}</button></div>` : ""}`;
}

/* ---------- перегляд на весь екран (без кнопки завантаження) ---------- */
let dlg = null;
function openViewer(src, cap, page) {
  const t = tx();
  if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "tm-dlg"; document.body.append(dlg); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); }
  dlg.setAttribute("aria-label", cap);
  dlg.innerHTML = `<div class="din"><div class="dtop"><p>${esc(cap)}</p><button type="button" class="tm-x" aria-label="${esc(t.close)}">${ICON.close}</button></div>
    <div class="dstage"><img src="${esc(src)}" alt="${esc(cap)}"></div><p class="dbot">${esc(t.credit)}${page ? ` · <a class="tm-link" href="${esc(page)}" target="_blank" rel="noopener">${esc(t.openReport)}</a>` : ""}</p></div>`;
  dlg.querySelector(".tm-x").addEventListener("click", () => dlg.close());
  const opener = document.activeElement;
  dlg.addEventListener("close", () => opener?.focus?.(), { once: true });
  dlg.showModal();
}
function bindFigures(root) { $$(".tm-img", root).forEach((b) => b.addEventListener("click", () => openViewer(b.dataset.full, b.dataset.cap, b.dataset.page))); }

function bindYear(Y) {
  $$(".tm-m:not(.off)").forEach((b) => b.addEventListener("click", () => { const m = +b.dataset.m; H.month = H.month === m ? null : m; if (H.month) H.histMonth = H.month; writeURL(); renderMonth(Y); renderHist(); b.focus(); }));
  bindFigures($("#tm-docs"));
  $("#tm-docs-more")?.addEventListener("click", (e) => { $$("#tm-docs > [hidden]").forEach((x) => x.removeAttribute("hidden")); e.target.closest(".tm-more").remove(); });
}

/* ---------- у цей місяць в історії ---------- */
function renderHist() {
  const t = tx(), m = H.histMonth || H.month || +H.index.milestones.latestReport.period.slice(5, 7);
  H.histMonth = m;
  const rows = H.index.years.filter((x) => x.y >= 2003).map((x) => {
    const e = x.months[m - 1];
    if (e.s === "before") return "";
    if (e.s === "not_published_yet") return "";
    if (!e.u) return `<div class="tm-h none"><a class="hy" href="?year=${x.y}&month=${m}" data-go="${x.y}">${x.y}</a><p>${esc(t.histNo)}${e.v != null ? ` · ${esc(t.laterNum(e.v))}` : ""}</p></div>`;
    const cav = x.y < 2017 || (x.y === 2017 && m < 5) ? t.histCaveat.early : x.y >= 2022 ? t.histCaveat.war : "";
    const n = e.v != null ? `<b>${e.v}</b>${esc(vio(e.v))}${e.lt ? ` · ${esc(t.later)}` : ""}` : `<b style="color:#C5CDD8;font-weight:300">—</b>${esc(/^verified/.test(e.s) ? (e.ru != null ? `${t.noTotalShort}; ${t.ru.toLowerCase()}: ${e.ru}` : t.noTotalShort) : t.st[e.s] || "")}`;
    const sides = e.ru != null && e.ua != null ? `<p class="hm">${esc(t.ru)}: ${e.ru} · ${esc(t.ua)}: ${e.ua}</p>` : "";
    return `<div class="tm-h"><a class="hy" href="?year=${x.y}&month=${m}" data-go="${x.y}">${x.y}</a>
      <div><p class="hn">${n}</p>${sides}${e.c ? `<p class="hc">${e.c.map(([c, v]) => `${esc(c)} — ${v}`).join(" · ")}</p>` : ""}${cav ? `<p class="hm">${esc(cav)}</p>` : ""}<p class="hlink"><a class="tm-link" href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)}</a></p></div>
      <div>${e.i ? `<a href="?year=${x.y}&month=${m}" data-go="${x.y}" class="thumb" aria-label="${esc(`${MN()[m - 1]} ${x.y}`)}"><img src="${esc(img(e.i))}" alt="" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;background:#F7F9FC"></a>` : ""}</div></div>`;
  }).join("");
  $("#tm-hist").innerHTML = `<h2 class="tm-h2" id="tm-hist-h">${esc(t.hist)}: ${esc(MG()[m - 1])}</h2><p class="tm-lead">${esc(t.histLead)}</p>
    <div class="tm-mpick" role="group" aria-label="${esc(t.hist)}">${MN().map((n, i) => `<button type="button" data-hm="${i + 1}" aria-pressed="${i + 1 === m}">${esc(n)}</button>`).join("")}</div>
    <div class="tm-hist">${rows}</div>`;
  $$("[data-hm]").forEach((b) => b.addEventListener("click", () => { H.histMonth = +b.dataset.hm; renderHist(); $(`[data-hm="${H.histMonth}"]`).focus(); }));
  $$("#tm-hist [data-go]").forEach((a) => a.addEventListener("click", (ev) => { ev.preventDefault(); go(+a.dataset.go, H.histMonth).then(() => $("#tm-cal")?.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" })); }));
}

/* ---------- як змінювався Барометр ---------- */
function renderChanged(Y) {
  const t = tx();
  $("#tm-changed").innerHTML = `<h2 class="tm-h2" id="tm-changed-h">${esc(t.changed)}</h2><p class="tm-lead">${esc(t.changedLead)}</p>
    <div class="tm-eras">${H.index.eras.map((e, i) => `<div class="tm-e ${Y.eras.includes(i) ? "cur" : ""}"><p class="ey">${e.from === e.to ? e.from : `${e.from}–${e.to}`}</p><div><h3>${esc(uk() ? e.uk : e.en)}</h3><p>${esc(uk() ? e.text_uk : e.text_en)}</p>${e.src ? `<a class="tm-link" href="${esc(e.src)}" target="_blank" rel="noopener">${esc(t.source)}</a>` : ""}</div></div>`).join("")}</div>`;
}

/* ---------- хроніка року ---------- */
let chronObs = null;
function renderChron(Y) {
  const t = tx(), sec = $("#tm-chron-sec");
  chronObs?.disconnect();
  let body = "", lead = "";
  if (Y.cases?.length) {
    lead = t.chronCases;
    const sorted = Y.cases.slice().sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.id.localeCompare(b.id));
    const groups = []; sorted.forEach((c) => { const m = +c.eventDate.slice(5, 7), g = groups[groups.length - 1]; if (g && g.m === m) g.items.push(c); else groups.push({ m, items: [c] }); });
    const cat = (k) => Y.catNames?.[k] ? (uk() ? Y.catNames[k].uk : Y.catNames[k].en) : k;
    const side = (s) => s === "ru" ? t.ru : s === "ua" ? t.ua : (uk() ? "Окупований Крим" : "Occupied Crimea");
    body = groups.map((g) => `<section class="tm-cg" data-cm="${g.m}"><h3>${esc(MN()[g.m - 1])} ${Y.year}</h3><ol class="tm-cl">${g.items.map((c) => {
      const other = c.period !== c.eventDate.slice(0, 7);
      return `<li class="tm-ce ${c.side}"><p class="cd"><time datetime="${c.eventDate}">${esc(fmtDate(c.eventDate).replace(/\s?\d{4}(\s?р\.)?$/, ""))}</time>${other ? `<small>${esc(t.inReport)} ${esc(MG()[+c.period.slice(5, 7) - 1])}</small>` : ""}</p><span class="cm" aria-hidden="true"></span>
        <div class="cc"><h4>${esc(c.media || cat(c.cat))}</h4><p>${esc(c.text)}</p><p class="cx">${esc(side(c.side))} · ${esc(cat(c.cat))}${c.place || c.region ? ` · ${esc([c.place, c.region].filter(Boolean).join(", "))}` : ""} · <a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(t.reportFor)} ${esc(MG()[+c.period.slice(5, 7) - 1])}</a></p></div></li>`;
    }).join("")}</ol></section>`).join("");
  } else {
    const items = [];
    Y.months.filter((e) => e.url).forEach((e) => items.push({ d: e.published, m: e.m, title: e.title, url: e.url, sub: `${t.reportFor} ${MG()[e.m - 1]} · ${t.st[e.status]}` }));
    (Y.documents || []).forEach((d) => items.push({ d: d.published, title: d.title, url: d.url, sub: d.v != null ? `${I.n(d.v)}` : "" }));
    if (!items.length) { sec.innerHTML = ""; return; }
    lead = t.chronReports;
    items.sort((a, b) => (a.d || "").localeCompare(b.d || ""));
    body = `<section class="tm-cg"><ol class="tm-cl">${items.map((x) => `<li class="tm-ce"><p class="cd">${esc(fmtDate(x.d))}</p><span class="cm" aria-hidden="true"></span><div class="cc"><h4><a href="${esc(x.url)}" target="_blank" rel="noopener" style="text-decoration:none">${esc(x.title)}</a></h4>${x.sub ? `<p class="cx">${esc(x.sub)}</p>` : ""}</div></li>`).join("")}</ol></section>`;
  }
  sec.innerHTML = `<h2 class="tm-h2" id="tm-chron-h">${esc(t.chron)} ${Y.year}</h2><p class="tm-lead">${esc(lead)}</p><div class="tm-chron">${Y.cases?.length ? `<p class="tm-chm" id="tm-chm" aria-hidden="true"></p>` : ""}${body}</div>`;
  if (Y.cases?.length) {
    const ind = $("#tm-chm");
    chronObs = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) ind.textContent = `${MN()[+en.target.dataset.cm - 1]} ${Y.year}`; }), { rootMargin: "-20% 0px -70% 0px" });
    $$(".tm-cg[data-cm]", sec).forEach((g) => chronObs.observe(g));
    ind.textContent = `${MN()[groupsFirst(sec) - 1]} ${Y.year}`;
  }
}
const groupsFirst = (sec) => +($(".tm-cg[data-cm]", sec)?.dataset.cm || 1);

/* ---------- запуск ---------- */
async function boot() {
  const u = readURL();
  try {
    const [idx] = await Promise.all([fetch(BASE + "data/history/index.json").then((r) => { if (!r.ok) throw new Error("index"); return r.json(); }), loadData()]);
    H.index = idx;
  } catch { $("#tm-main").innerHTML = `<p class="tm-loading">${esc(tx().error)}</p>`; return; }
  const ys = YEARS(), latest = H.index.milestones.latestReport.period;
  const qy = +u.get("year"), qm = +u.get("month");
  H.year = ys.includes(qy) ? qy : +latest.slice(0, 4);
  H.month = qm >= 1 && qm <= 12 ? qm : null;
  H.histMonth = H.month;
  setURLExtras(() => ({ year: H.year, ...(H.month ? { month: H.month } : {}) }));
  shell(); renderFooter();
  $$("#tm-lang [data-lang]").forEach((b) => b.addEventListener("click", () => setState({ lang: b.dataset.lang })));
  updateNav(); writeURL();
  await renderYear();
  if (H.month && u.get("month")) $("#tm-cal")?.scrollIntoView({ block: "start" });
}
onChange((ch) => { if (ch.includes("lang")) { const y = H.year; shell(); renderFooter(); H.year = y; layoutYears(true); updateNav(); $("#tm-year").dataset.y = ""; renderYear(); writeURL(); } });
boot();
