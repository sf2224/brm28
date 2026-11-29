// Сторінка порівняння двох періодів: місяці, роки, однакові діапазони місяців.
// Адреса: compare/?a=2026-09&b=2026-10 (також a=2025, a=2025-01..2025-10).
// Числа беруться з даних; відсотки не обчислюються, якщо база дорівнює нулю.
import { $, $$, esc, I, D, state, readURL, onChange, loadData, period, periods, latestFull, prevPeriod, catName, sideName, regionName, ICON, copyText, toast, setURLExtras } from "./core.js";
import { applyShellI18n, initShell, renderFooter, updateSubpageLinks, shellOnError } from "./shell.js";
import { mapSVG, regionData, mapLegend } from "./map.js";

const S = {
  uk: {
    title: "Порівняння періодів", lead: "Два періоди моніторингу поруч: підсумки, відповідальні сторони, категорії й регіони.",
    src: "Місячні й річні числа — зі звітів ІМІ. Суми за кілька місяців ми обчислюємо з опублікованих чисел; місяці, де загальну кількість теж обчислено, позначено нижче.",
    tableShow: "Показати таблицю з усіма числами",
    a: "Період A", b: "Період B", swap: "Поміняти періоди місцями", copy: "Скопіювати посилання", copied: "Посилання скопійовано",
    presets: "Швидкий вибір", prevMonth: "Попередній місяць", lastYear: "Той самий місяць торік", ytd: "З початку року проти торішнього", yoy: "Рік до року",
    months: "Місяці", years: "Роки", ranges: "Однакові діапазони місяців",
    change: "Зміна", cases: ["випадок", "випадки", "випадків"], noPct: "відсоток не обчислюється: у періоді A 0 випадків", same: "без змін",
    slope: "Хто відповідає", slopeLead: "Злочини Росії й порушення з боку української сторони на спільній шкалі.",
    structure: "Структура за сторонами", structureLead: "Частка кожної сторони в загальній кількості випадків.",
    cats: "Категорії", catsLead: "Порожнє коло — період A, заповнене — період B. Шкала спільна для всіх категорій.",
    maps: "Регіони", mapsLead: "Обидві карти мають однакову шкалу, тож кольори можна порівнювати напряму.",
    table: "Дані таблицею", region: "Регіон", category: "Категорія", side: "Сторона", diff: "Різниця",
    yearLabel: (y) => `${y} рік`, range: (a, b, y) => `${a}–${b.toLowerCase()} ${y}`,
    warnLen: (a, b) => `Періоди різної тривалості: ${a} і ${b} міс. Порівнюйте з обережністю або оберіть однакові діапазони.`,
    warnMissing: (l, list) => `${l}: немає звітів за ${list}. Сума охоплює лише опубліковані місяці.`,
    warnTotals: "Для частини місяців у базі є лише загальні підсумки, тому категорії й регіони для цього порівняння недоступні.",
    warnMethod: "До 2022 року ІМІ не ділив порушення за відповідальною стороною, тому частки сторін для цього періоду не порівнюються.",
    interpret: "Зміна кількості зафіксованих випадків сама по собі не означає покращення чи погіршення ситуації зі свободою слова: на неї впливають доступ до інформації, повідомлення від журналістів і методологія моніторингу.",
    method: "Обидва періоди підраховано за методологією ІМІ з поділом на відповідальні сторони; перелік категорій міг змінюватися. Випадки в окупованому Криму ІМІ подає окремо й не додає до підсумку.",
    none: "У жодному з періодів немає випадків цих категорій.", unplaced: (a, b) => `Без географічної прив'язки: ${a} і ${b}`, crimea: (a, b) => `АР Крим і Севастополь: ${a} і ${b}, ІМІ подає окремо, поза підсумком`,
    annual: (y, ann, sum) => `Річний підсумок ІМІ за ${y} рік — ${ann}, а сума щомісячних звітів — ${sum}. Тут показано суму місячних звітів, бо лише її можна розкласти за сторонами.`
  },
  en: {
    title: "Compare periods", lead: "Two monitoring periods side by side: totals, responsible sides, categories and regions.",
    src: "Monthly and annual figures come from IMI reports. Totals over several months are our sums of published figures; months where the total itself is calculated are flagged below.",
    tableShow: "Show the table with all figures",
    a: "Period A", b: "Period B", swap: "Swap periods", copy: "Copy link", copied: "Link copied",
    presets: "Quick pick", prevMonth: "Previous month", lastYear: "Same month a year earlier", ytd: "Year to date vs last year", yoy: "Year on year",
    months: "Months", years: "Years", ranges: "Matching month ranges",
    change: "Change", cases: ["case", "cases"], noPct: "no percentage: period A has 0 cases", same: "no change",
    slope: "Who is responsible", slopeLead: "Crimes by Russia and violations by Ukrainian actors on a shared scale.",
    structure: "Split by side", structureLead: "Each side's share of all recorded cases.",
    cats: "Categories", catsLead: "Open circle — period A, filled — period B. One scale for all categories.",
    maps: "Regions", mapsLead: "Both maps use the same scale, so colours can be compared directly.",
    table: "Data as a table", region: "Region", category: "Category", side: "Side", diff: "Difference",
    yearLabel: (y) => `${y}`, range: (a, b, y) => `${a}–${b} ${y}`,
    warnLen: (a, b) => `The periods differ in length: ${a} and ${b} months. Compare with care or pick matching ranges.`,
    warnMissing: (l, list) => `${l}: no reports for ${list}. The sum covers published months only.`,
    warnTotals: "Some months hold totals only, so categories and regions are not available for this comparison.",
    warnMethod: "Before 2022 IMI did not split violations by responsible side, so side shares are not compared for this period.",
    interpret: "A change in the number of recorded cases does not by itself mean that press freedom improved or worsened: it also depends on access to information, reports from journalists and the monitoring methodology.",
    method: "Both periods are counted with IMI's methodology that splits violations by responsible side; the list of categories may have changed. IMI lists cases in occupied Crimea separately and does not add them to totals.",
    none: "Neither period has cases in these categories.", unplaced: (a, b) => `No location: ${a} and ${b}`, crimea: (a, b) => `Crimea and Sevastopol: ${a} and ${b}, listed separately by IMI, outside totals`,
    annual: (y, ann, sum) => `IMI\'s annual summary for ${y} gives ${ann}, while the monthly reports add up to ${sum}. The monthly sum is shown because only it can be split by side.`
  }
};
const tx = () => S[I.lang] || S.uk;
const pad = (m) => String(m).padStart(2, "0");
const sign = (d) => (d > 0 ? "+" : d < 0 ? "−" : "±");
const pct1 = (a, b) => (a === 0 ? null : ((b - a) / a) * 100);
const fmt1 = (x) => new Intl.NumberFormat(I.loc, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(Math.abs(x));
let A = "", B = "";

/* ---------- Опис періоду ---------- */
function parse(spec) {
  let m;
  if ((m = /^(\d{4})-(\d{2})$/.exec(spec || ""))) return { kind: "month", from: spec, to: spec };
  if ((m = /^(\d{4})$/.exec(spec || ""))) return { kind: "year", from: `${m[1]}-01`, to: `${m[1]}-12`, year: +m[1] };
  if ((m = /^(\d{4}-\d{2})\.\.(\d{4}-\d{2})$/.exec(spec || "")) && m[1] <= m[2]) return { kind: "range", from: m[1], to: m[2] };
  return null;
}
function expand(from, to) {
  const out = []; let [y, mo] = from.split("-").map(Number); const [y2, m2] = to.split("-").map(Number);
  while (y < y2 || (y === y2 && mo <= m2)) { out.push(`${y}-${pad(mo)}`); mo++; if (mo > 12) { mo = 1; y++; } }
  return out;
}
function resolve(spec) {
  const p = parse(spec); if (!p) return null;
  const ids = expand(p.from, p.to), ps = ids.map(period).filter(Boolean);
  if (!ps.length) return null;
  const last = latestFull(), future = ids.filter((id) => id > periods()[periods().length - 1].id);
  const missing = ids.filter((id) => !period(id) && !future.includes(id));
  const [fy, fm] = p.from.split("-").map(Number), [ty, tm] = p.to.split("-").map(Number);
  let label;
  if (p.kind === "month") label = I.periodLabel(ps[0]);
  else if (p.kind === "year") label = tx().yearLabel(p.year) + (future.length ? ` (${I.monthNom(1).toLowerCase()}–${I.monthNom(ps[ps.length - 1].month).toLowerCase()})` : "");
  else label = fy === ty ? tx().range(I.monthNom(fm), I.monthNom(tm), fy) : `${I.periodLabel({ month: fm, year: fy })} – ${I.periodLabel({ month: tm, year: ty })}`;
  const sum = (k) => ps.reduce((a, x) => a + (x[k] || 0), 0);
  const full = ps.every((x) => x.completeness === "full");
  const counts = {}; if (full) ps.forEach((x) => Object.entries(x.counts || {}).forEach(([k, v]) => { counts[k] = (counts[k] || 0) + v; }));
  return { spec, kind: p.kind, label, ps, ids, missing, future, months: ps.length, total: sum("total"), ru: sum("ru"), ua: sum("ua"), full, counts, preSplit: ps.some((x) => x.ru == null || x.ua == null), lastFull: last };
}

/* ---------- Варіанти вибору ---------- */
function options(sel) {
  const t = tx(), ps = periods(), years = [...new Set(ps.map((p) => p.year))].sort((a, b) => b - a);
  const latest = ps[ps.length - 1], lm = latest.month;
  const o = (v, l) => `<option value="${v}" ${v === sel ? "selected" : ""}>${esc(l)}</option>`;
  let html = years.map((y) => `<optgroup label="${esc(t.months)} ${y}">${ps.filter((p) => p.year === y).reverse().map((p) => o(p.id, I.periodLabel(p))).join("")}</optgroup>`).join("");
  html += `<optgroup label="${esc(t.years)}">${years.map((y) => o(String(y), tx().yearLabel(y) + (y === latest.year && lm < 12 ? ` (${I.monthNom(1).toLowerCase()}–${I.monthNom(lm).toLowerCase()})` : ""))).join("")}</optgroup>`;
  if (lm < 12) html += `<optgroup label="${esc(t.ranges)}">${years.map((y) => o(`${y}-01..${y}-${pad(lm)}`, t.range(I.monthNom(1), I.monthNom(lm), y))).join("")}</optgroup>`;
  if (sel && !/^\d{4}(-\d{2})?$/.test(sel) && !html.includes(`value="${sel}"`)) { const r = resolve(sel); if (r) html += o(sel, r.label); }
  return html;
}

/* ---------- Візуалізації ---------- */
function headline(a, b) {
  const t = tx(), d = b.total - a.total, pc = pct1(a.total, b.total);
  const word = I.pl(Math.abs(d), t.cases);
  // зміна стоїть між двома числами, нейтральним кольором: менше зафіксованих випадків не означає «краще»
  return `<section class="cmp-head open" aria-label="${esc(t.change)}">
    <div class="cmp-p"><p class="cmp-l">${esc(a.label)}</p><p class="cmp-n num">${I.n(a.total)}</p><p class="cmp-s">${esc(I.viol(a.total))}</p></div>
    <div class="cmp-d"><p class="cmp-l">${esc(t.change)}</p><p class="cmp-dn num">${d === 0 ? "0" : sign(d) + I.n(Math.abs(d))}</p><p class="cmp-ds">${d === 0 ? esc(t.same) : esc(word)}${pc === null ? `<br><span class="note">${esc(t.noPct)}</span>` : `<b class="cmp-pc">${pc === 0 ? "0" : sign(pc) + fmt1(pc)}%</b>`}</p><span class="cmp-ln" aria-hidden="true"></span></div>
    <div class="cmp-p"><p class="cmp-l">${esc(b.label)}</p><p class="cmp-n num">${I.n(b.total)}</p><p class="cmp-s">${esc(I.viol(b.total))}</p></div>
  </section>`;
}

function slope(a, b) {
  // на вузькому екрані SVG зменшується вдвічі, тож назви сторін ідуть другим рядком під числом і правий стовпчик зсунуто ліворуч,
  // щоб підписи лишалися читабельними й не виходили за картку
  const narrow = innerWidth <= 760, W = 680, H = 380, x0 = narrow ? 160 : 190, x1 = narrow ? 400 : 470, yT = 56, yB = 330;
  const max = Math.max(1, a.ru, a.ua, b.ru, b.ua), nice = Math.ceil(max / 5) * 5 || 5;
  const y = (v) => yB - (v / nice) * (yB - yT);
  const lines = [["ru", "#A81D30", "#8A1727"], ["ua", "#F8C828", "#8a6400"]];
  // розводимо підписи, якщо значення близькі
  const spread = (vals, gap) => { const s = vals.map((v, i) => ({ i, y: y(v) })).sort((p, q) => p.y - q.y); for (let k = 1; k < s.length; k++) if (s[k].y - s[k - 1].y < gap) s[k].y = s[k - 1].y + gap; const out = []; s.forEach((p) => { out[p.i] = p.y; }); return out; };
  const ly0 = spread([a.ru, a.ua], narrow ? 44 : 24), ly1 = spread([b.ru, b.ua], narrow ? 70 : 24);
  const o = [`<svg viewBox="0 0 ${W} ${H}" class="slope" role="img" aria-label="${esc(`${sideName("ru")}: ${a.ru} → ${b.ru}. ${sideName("ua")}: ${a.ua} → ${b.ua}.`)}">`];
  for (let v = 0; v <= nice; v += nice / 5) o.push(`<line x1="56" x2="${x1 + 20}" y1="${y(v)}" y2="${y(v)}" stroke="#e4e9f0" ${v ? 'stroke-dasharray="2 4"' : ""}/><text x="44" y="${y(v)}" text-anchor="end" dominant-baseline="central" class="ax">${I.n(v)}</text>`);
  o.push(`<text x="${x0}" y="24" text-anchor="middle" class="cl">${esc(a.label)}</text><text x="${x1}" y="24" text-anchor="middle" class="cl">${esc(b.label)}</text>`);
  o.push(`<line x1="${x0}" x2="${x0}" y1="${yT - 14}" y2="${yB}" stroke="#c3ccd8"/><line x1="${x1}" x2="${x1}" y1="${yT - 14}" y2="${yB}" stroke="#c3ccd8"/>`);
  lines.forEach(([k, c, ink], i) => {
    // жовта лінія на білому має темнішу облямівку (3 : 1 для графічних елементів)
    if (k === "ua") o.push(`<line x1="${x0}" y1="${y(a[k])}" x2="${x1}" y2="${y(b[k])}" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`);
    o.push(`<line x1="${x0}" y1="${y(a[k])}" x2="${x1}" y2="${y(b[k])}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`);
    o.push(`<circle cx="${x0}" cy="${y(a[k])}" r="8" fill="${c}" stroke="${k === "ua" ? ink : "#fff"}" stroke-width="${k === "ua" ? 2 : 3}"/><circle cx="${x1}" cy="${y(b[k])}" r="8" fill="${c}" stroke="${k === "ua" ? ink : "#fff"}" stroke-width="${k === "ua" ? 2 : 3}"/>`);
    o.push(`<text x="${x0 - 16}" y="${ly0[i]}" text-anchor="end" dominant-baseline="central" class="sv" fill="${ink}">${I.n(a[k])}</text>`);
    o.push(narrow
      ? `<text x="${x1 + 16}" y="${ly1[i]}" dominant-baseline="central" class="sv" fill="${ink}">${I.n(b[k])}</text><text x="${x1 + 16}" y="${ly1[i] + 34}" dominant-baseline="central" class="sl" fill="${ink}">${esc(sideName(k))}</text>`
      : `<text x="${x1 + 16}" y="${ly1[i]}" dominant-baseline="central" class="sv" fill="${ink}">${I.n(b[k])}<tspan class="sl" dx="8">${esc(sideName(k))}</tspan></text>`);
  });
  o.push("</svg>");
  return o.join("");
}

function structure(a, b) {
  const row = (r) => {
    const t = r.total || 1, pr = (r.ru / t) * 100, pu = (r.ua / t) * 100;
    return `<div class="sb-row"><p class="sb-l"><b>${esc(r.label)}</b><span>${I.n(r.total)}</span></p><div class="sb-bar" role="img" aria-label="${esc(`${r.label}: ${sideName("ru")} ${r.ru} (${Math.round(pr)}%), ${sideName("ua")} ${r.ua} (${Math.round(pu)}%)`)}">${r.ru ? `<i class="r" style="width:${pr}%"><span>${I.n(r.ru)} <small>${I.pct(Math.round(pr))}%</small></span></i>` : ""}${r.ua ? `<i class="u" style="width:${pu}%"><span>${I.n(r.ua)} <small>${I.pct(Math.round(pu))}%</small></span></i>` : ""}</div></div>`;
  };
  return `<div class="sb">${row(a)}${row(b)}<p class="rank-key"><span><i class="r"></i>${esc(sideName("ru"))}</span><span><i class="u"></i>${esc(sideName("ua"))}</span></p></div>`;
}

function dumbbells(a, b) {
  const t = tx(), keys = Object.keys(D.data.categories).filter((k) => D.data.categories[k].side !== "cr" && ((a.counts[k] || 0) + (b.counts[k] || 0)) > 0);
  if (!keys.length) return `<p class="note">${esc(t.none)}</p>`;
  const max = Math.max(1, ...keys.map((k) => Math.max(a.counts[k] || 0, b.counts[k] || 0)));
  const groups = ["ru", "ua"].map((s) => [s, keys.filter((k) => D.data.categories[k].side === s).sort((p, q) => (b.counts[q] || 0) + (a.counts[q] || 0) - (b.counts[p] || 0) - (a.counts[p] || 0))]).filter(([, ks]) => ks.length);
  const ticks = [0, Math.round(max / 2), max].filter((v, i, arr) => arr.indexOf(v) === i);
  return `<div class="db" role="list">${groups.map(([s, ks]) => `<p class="db-g ${s}">${esc(sideName(s, true))}</p>${ks.map((k) => {
    const va = a.counts[k] || 0, vb = b.counts[k] || 0, pa = (va / max) * 100, pb = (vb / max) * 100, d = vb - va;
    return `<div class="db-r" role="listitem"><span class="db-n">${esc(catName(k))}</span><span class="db-t" aria-hidden="true"><i class="db-line ${s}" style="left:${Math.min(pa, pb)}%;width:${Math.abs(pb - pa)}%"></i><i class="db-a" style="left:${pa}%"></i><i class="db-b ${s}" style="left:${pb}%"></i></span><span class="db-v num">${I.n(va)} → ${I.n(vb)} <small>${d === 0 ? "±0" : sign(d) + I.n(Math.abs(d))}</small></span><span class="sr">${esc(catName(k))}: ${va} → ${vb}</span></div>`;
  }).join("")}`).join("")}<div class="db-r db-axis" aria-hidden="true"><span></span><span class="db-t">${ticks.map((v) => `<b style="left:${(v / max) * 100}%">${I.n(v)}</b>`).join("")}</span><span></span></div></div>`;
}

function maps(a, b) {
  const t = tx(), ra = regionData(a.ps, "all"), rb = regionData(b.ps, "all");
  const max = Math.max(1, ...Object.values(ra.reg).map((r) => r.t), ...Object.values(rb.reg).map((r) => r.t));
  const names = [...new Set([...Object.keys(ra.reg), ...Object.keys(rb.reg)])].sort((p, q) => ((rb.reg[q]?.t || 0) + (ra.reg[q]?.t || 0)) - ((rb.reg[p]?.t || 0) + (ra.reg[p]?.t || 0)) || regionName(p).localeCompare(regionName(q), I.loc));
  const fig = (r, d, ids) => `<figure class="cm-fig"><figcaption class="cl-h">${esc(r.label)}</figcaption><div class="map-box cm-box" data-side="${ids}">${mapSVG(d, { view: "fill", ids, max, names: false })}</div></figure>`;
  return `<div class="cm-grid">${fig(a, ra, "ca")}${fig(b, rb, "cb")}<div class="map-tip" id="cm-tip" aria-hidden="true"></div></div>${mapLegend(max, "fill")}
    <p class="note" style="margin-top:8px">${esc(t.unplaced(ra.unplaced, rb.unplaced))}. ${esc(t.crimea(ra.crimea, rb.crimea))}.</p>
    <details class="data-table"><summary>${esc(t.table)}: ${esc(t.maps.toLowerCase())}</summary>${ariaTable(`<div class="tbl-wrap stack" style="--cols:3"><table class="t"><thead><tr><th>${esc(t.region)}</th><th class="n">${esc(a.label)}</th><th class="n">${esc(b.label)}</th><th class="n">${esc(t.diff)}</th></tr></thead><tbody>${names.map((n) => { const va = ra.reg[n]?.t || 0, vb = rb.reg[n]?.t || 0; return `<tr><td>${esc(regionName(n))}</td><td class="n">${va}</td><td class="n">${vb}</td><td class="n">${vb - va === 0 ? "0" : sign(vb - va) + Math.abs(vb - va)}</td></tr>`; }).join("")}</tbody></table></div>`)}</details>`;
}

/* ---------- Сторінка ---------- */
function controls() {
  const t = tx();
  return `<div class="cmp-ctl">
      <div class="field"><label for="cmp-a">${esc(t.a)}</label><span class="select"><select id="cmp-a">${options(A)}</select>${ICON.chevD}</span></div>
      <button type="button" class="round cmp-swap" id="cmp-swap" aria-label="${esc(t.swap)}" title="${esc(t.swap)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h12l-4-4M17 17H5l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <div class="field"><label for="cmp-b">${esc(t.b)}</label><span class="select"><select id="cmp-b">${options(B)}</select>${ICON.chevD}</span></div>
    </div>
    <div class="cmp-pre" role="group" aria-label="${esc(t.presets)}"><span class="note">${esc(t.presets)}:</span>
      <button type="button" class="chip" data-pre="prev">${esc(t.prevMonth)}</button><button type="button" class="chip" data-pre="ly">${esc(t.lastYear)}</button><button type="button" class="chip" data-pre="ytd">${esc(t.ytd)}</button><button type="button" class="chip" data-pre="yoy">${esc(t.yoy)}</button></div>`;
}

function render() {
  const t = tx(), a = resolve(A), b = resolve(B);
  document.title = `${t.title} — ${I.t.project} — ${I.t.publisher}`;
  const warns = [];
  if (a.months !== b.months) warns.push(t.warnLen(a.months, b.months));
  [a, b].forEach((r) => { if (r.missing.length) warns.push(t.warnMissing(r.label, r.missing.map((id) => I.periodLabel(period(id) || { month: +id.slice(5), year: +id.slice(0, 4) })).join(", "))); });
  [a, b].forEach((r) => { if (r.kind !== "year" || r.future.length) return; const y = D.data.years.find((x) => x.year === +r.spec); if (y && y.total !== r.total) warns.push(t.annual(r.spec, y.total, r.total)); });
  const detail = a.full && b.full;
  if (!detail) warns.push(t.warnTotals);
  if (a.preSplit || b.preSplit) warns.push(t.warnMethod);
  { const odd = [...a.ps, ...b.ps].filter((x, i, arr) => ["calc", "sum2", "later"].includes(x.totalKind) && arr.indexOf(x) === i);
    if (odd.length) warns.push((I.lang === "uk" ? "Загальна кількість для цих місяців не з самого звіту: " : "For these months the total is not stated in the report itself: ") + odd.map((x) => `${I.periodLabel(x)} (${x.totalKind === "later" ? (I.lang === "uk" ? "число з пізнішого звіту ІМІ" : "figure from a later IMI report") : (I.lang === "uk" ? "наша сума чисел ІМІ" : "our sum of IMI figures")})`).join(", ") + "."); }
  $("#page").innerHTML = `<header class="page-head"><p class="tags"><span class="tag">${esc(I.t.project)}</span></p><h1 class="h2" id="page-title">${esc(t.title)}</h1><p class="lead">${esc(t.lead)}</p>${controls()}</header>
    ${headline(a, b)}
    <div class="cmp-after"><p class="note cmp-src">${esc(t.src)}</p><button type="button" class="btn" id="cmp-link">${ICON.link}${esc(t.copy)}</button></div>
    ${warns.length ? `<div class="cmp-warns">${warns.map((w) => `<p>${esc(w)}</p>`).join("")}</div>` : ""}
    <p class="cmp-interp">${esc(t.interpret)}</p>
    ${a.preSplit || b.preSplit ? "" : `<div class="cmp-two">
      <section class="blk" aria-labelledby="h-slope"><h2 class="h3" id="h-slope">${esc(t.slope)}</h2><p class="note">${esc(t.slopeLead)}</p>${slope(a, b)}</section>
      <section class="blk" aria-labelledby="h-str"><h2 class="h3" id="h-str">${esc(t.structure)}</h2><p class="note">${esc(t.structureLead)}</p>${structure(a, b)}</section>
    </div>`}
    ${detail ? `<section class="blk" aria-labelledby="h-cats"><h2 class="h3" id="h-cats">${esc(t.cats)}</h2><p class="note">${esc(t.catsLead)}</p><p class="db-key"><span><i class="db-a"></i>${esc(a.label)}</span><span><i class="db-b"></i>${esc(b.label)}</span></p>${dumbbells(a, b)}</section>
    <section class="blk" aria-labelledby="h-maps"><h2 class="h3" id="h-maps">${esc(t.maps)}</h2><p class="note">${esc(t.mapsLead)}</p>${maps(a, b)}</section>` : ""}
    <section class="blk" aria-labelledby="h-tab"><h2 class="h3" id="h-tab">${esc(t.table)}</h2><details class="cmp-tbl"><summary>${esc(t.tableShow)}${ICON.chevD}</summary>${table(a, b, detail)}</details><p class="note" style="margin-top:16px">${esc(t.method)}</p></section>`;
  bind(a, b);
}

// 3.5: явні ролі таблиці — на телефоні рядки перебудовано сіткою (CSS), а читачі екрана й далі чують таблицю
const ariaTable = (h) => h.replace('<table class="t">', '<table class="t" role="table">').replace(/<(thead|tbody)>/g, '<$1 role="rowgroup">').replace(/<tr>/g, '<tr role="row">')
  .replace(/<th( class="n")?>/g, (m, c) => `<th${c || ""} role="columnheader">`).replace(/<tr role="row"><td>/g, '<tr role="row"><td role="rowheader">').replace(/<td class="n">/g, '<td class="n" role="cell">');
function table(a, b) {
  const t = tx(), row = (l, va, vb) => { const d = vb - va, pc = pct1(va, vb); return `<tr><td>${esc(l)}</td><td class="n">${va}</td><td class="n">${vb}</td><td class="n">${d === 0 ? "0" : sign(d) + Math.abs(d)}</td><td class="n">${pc === null ? "—" : (pc === 0 ? "0" : sign(pc) + fmt1(pc)) + "%"}</td></tr>`; };
  const keys = a.full && b.full ? Object.keys(D.data.categories).filter((k) => D.data.categories[k].side !== "cr" && ((a.counts[k] || 0) + (b.counts[k] || 0)) > 0) : [];
  return ariaTable(`<div class="tbl-wrap stack"><table class="t"><caption class="sr">${esc(t.title)}</caption><thead><tr><th></th><th class="n">${esc(a.label)}</th><th class="n">${esc(b.label)}</th><th class="n">${esc(t.diff)}</th><th class="n">%</th></tr></thead><tbody>
    ${row(I.t.compareT.total, a.total, b.total)}${a.preSplit || b.preSplit ? `<tr><td>${esc(sideName("ru"))}</td><td class="n">${a.preSplit ? "—" : a.ru}</td><td class="n">${b.preSplit ? "—" : b.ru}</td><td class="n">—</td><td class="n">—</td></tr><tr><td>${esc(sideName("ua"))}</td><td class="n">${a.preSplit ? "—" : a.ua}</td><td class="n">${b.preSplit ? "—" : b.ua}</td><td class="n">—</td><td class="n">—</td></tr>` : row(sideName("ru"), a.ru, b.ru) + row(sideName("ua"), a.ua, b.ua)}
    ${keys.map((k) => row(`${catName(k)} (${sideName(D.data.categories[k].side)})`, a.counts[k] || 0, b.counts[k] || 0)).join("")}</tbody></table></div>`);
}

function setAB(a, b) { A = a; B = b; writeNow(true); render(); }
// вибір нової пари періодів — окремий крок історії: «Назад» повертає попереднє порівняння
function writeNow(push) {
  const u = new URLSearchParams(); u.set("a", A); u.set("b", B); if (state.lang !== "uk") u.set("lang", state.lang);
  const url = location.pathname + "?" + u.toString();
  if (push && url !== location.pathname + location.search) history.pushState(null, "", url); else history.replaceState(null, "", url);
}
addEventListener("popstate", () => {
  const u = new URLSearchParams(location.search);
  if (resolve(u.get("a")) && resolve(u.get("b")) && (u.get("a") !== A || u.get("b") !== B)) { A = u.get("a"); B = u.get("b"); render(); }
});

function bind(a, b) {
  const t = tx();
  $("#cmp-a").addEventListener("change", (e) => setAB(e.target.value, B));
  $("#cmp-b").addEventListener("change", (e) => setAB(A, e.target.value));
  $("#cmp-swap").addEventListener("click", () => { setAB(B, A); $("#cmp-swap").focus(); });
  $("#cmp-link").addEventListener("click", async () => { if (await copyText(location.href)) toast(t.copied); });
  $$("[data-pre]").forEach((btn) => btn.addEventListener("click", () => {
    const last = periods()[periods().length - 1], bp = parse(B)?.kind === "month" ? period(B) : last;
    const k = btn.dataset.pre;
    if (k === "prev") { const p = prevPeriod(bp); if (p) setAB(p.id, bp.id); }
    if (k === "ly") { const id = `${bp.year - 1}-${pad(bp.month)}`; if (period(id)) setAB(id, bp.id); else toast(I.lang === "uk" ? "Для цього місяця немає даних за попередній рік" : "No data for this month a year earlier"); }
    if (k === "ytd") { const y = last.year, m = pad(last.month); if (period(`${y - 1}-01`)) setAB(`${y - 1}-01..${y - 1}-${m}`, `${y}-01..${y}-${m}`); }
    if (k === "yoy") { const y = last.year; if (period(`${y - 1}-01`)) setAB(String(y - 1), String(y)); }
  }));
  // синхронізація двох карт: наведення на область підсвічує її на обох і показує обидва значення
  const grid = $(".cm-grid"); if (!grid) return;
  const tip = $("#cm-tip"), ra = regionData(a.ps, "all"), rb = regionData(b.ps, "all");
  const hl = (n, on) => $$(`.cm-grid [data-r="${CSS.escape(n)}"]`).forEach((el) => el.classList.toggle("hl", on));
  let cur = null;
  $$(".cm-grid .rg").forEach((el) => {
    const n = el.dataset.r;
    const show = (x, y) => {
      const g = grid.getBoundingClientRect();
      tip.innerHTML = n === "Крим" ? `${esc(regionName("Крим"))}<span>${esc(I.t.map.crimea(ra.crimea))} / ${rb.crimea}</span>` : `${esc(regionName(n))}<span>${esc(a.label)}: ${ra.reg[n]?.t || 0}</span><span>${esc(b.label)}: ${rb.reg[n]?.t || 0}</span>`;
      tip.style.left = x - g.left + "px"; tip.style.top = y - g.top + "px"; tip.classList.add("on");
      if (cur !== n) { if (cur) hl(cur, false); cur = n; hl(n, true); }
    };
    el.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
    el.addEventListener("focus", () => { const r = el.getBoundingClientRect(); show(r.left + r.width / 2, r.top + r.height / 2); });
    const hide = () => { tip.classList.remove("on"); if (cur) hl(cur, false); cur = null; };
    el.addEventListener("pointerleave", hide); el.addEventListener("blur", hide);
  });
}

async function boot() {
  const u = readURL();
  try { await loadData(); } catch { $("#page").innerHTML = `<p class="empty" role="alert">${esc(I.t.error)}</p>`; shellOnError({ subpage: true }); return; }
  const last = latestFull();
  A = resolve(u.get("a")) ? u.get("a") : (prevPeriod(last) || last).id;
  B = resolve(u.get("b")) ? u.get("b") : last.id;
  setURLExtras(() => ({ a: A, b: B }));
  applyShellI18n(); initShell({ subpage: true }); renderFooter();
  render(); writeNow();
}
onChange((ch) => { if (ch.includes("lang")) { applyShellI18n(); updateSubpageLinks(); renderFooter(); render(); writeNow(); } });
boot();
