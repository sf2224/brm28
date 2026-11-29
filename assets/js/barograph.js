// Барограф: паперова стрічка з дуговими лініями часу. Три режими: наростаючий підсумок (перо), за місяцями, порівняння років.
import { $, $$, h, esc, I, D, state, setState, current, currentYear, yearPeriods, period, catName, sideName, REDUCED } from "./core.js";

export const BG = { W: 1200, H: 560, L: 900, x0: 84, x1: 1120, y0: 78, y1: 500 };
const YMID = (BG.y0 + BG.y1) / 2;
const r1 = (n) => Math.round(n * 10) / 10;
let pen = { len: 0, done: false };

function series(year, f) {
  return Array.from({ length: 12 }, (_, i) => {
    const p = period(`${year}-${String(i + 1).padStart(2, "0")}`);
    if (!p) return null;
    if (f === "all") return { v: p.total, ru: p.ru, ua: p.ua, p };
    if (f === "ru" || f === "ua") return { v: p[f], ru: f === "ru" ? p.ru : 0, ua: f === "ua" ? p.ua : 0, p };
    if (!p.counts) return null;
    const v = p.counts[f] || 0, s = D.data.categories[f].side;
    return { v, ru: s === "ru" ? v : 0, ua: s === "ua" ? v : 0, p };
  });
}
function niceTop(v) { return [10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300].find((x) => x >= v) || Math.ceil(v / 100) * 100; }

export function makePaper(top) {
  const bx = (t) => BG.x0 + ((BG.x1 - BG.x0) * t) / 12;
  const by = (v) => BG.y1 - ((BG.y1 - BG.y0) * v) / top;
  const warp = (t, v) => { const y = by(v), dy = y - YMID; return [bx(t) - (BG.L - Math.sqrt(BG.L * BG.L - dy * dy)), y]; };
  const arcLine = (t, v0 = 0, v1 = top) => { const a = warp(t, v1), b = warp(t, v0); return `M${r1(a[0])} ${r1(a[1])}A${BG.L} ${BG.L} 0 0 0 ${r1(b[0])} ${r1(b[1])}`; };
  const step = top <= 30 ? 5 : top <= 60 ? 10 : 25, minor = top <= 30 ? 1 : top <= 60 ? 5 : 10;
  const o = [];
  for (let v = 0; v <= top; v += minor) {
    const a = warp(0, v), b = warp(12, v), major = v % step === 0;
    o.push(`<line x1="${r1(BG.x0 - 24)}" x2="${r1(b[0] + 30)}" y1="${r1(a[1])}" y2="${r1(b[1])}" stroke="${major ? "#ccd7f3" : "#edf1f9"}" stroke-width="${major ? 1.3 : 1}"/>`);
    if (major) o.push(`<text class="bg-val" x="${BG.x0 - 36}" y="${r1(a[1])}" text-anchor="end" dominant-baseline="central">${v}</text>`);
  }
  for (let w = 0; w <= 48; w++) o.push(`<path d="${arcLine((w * 12) / 48)}" fill="none" stroke="#edf1f9" stroke-width="1"/>`);
  for (let k = 0; k <= 12; k++) o.push(`<path d="${arcLine(k)}" fill="none" stroke="#ccd7f3" stroke-width="1.3"/>`);
  return { bx, by, warp, arcLine, grid: o.join("") };
}

/* ======================================================================
   3.3: барограф — синій «прилад». Лінія наростаючого підсумку обраного року,
   тонкі лінії попередніх років, шкала праворуч, як у барометрі першого екрана.
   makePaper і BG вище лишаються для слайдів брифінгу.
   ====================================================================== */
const MS3 = () => (I.lang === "uk" ? ["Січ", "Лют", "Бер", "Кві", "Тра", "Чер", "Лип", "Сер", "Вер", "Жов", "Лис", "Гру"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
const years = () => [...new Set(D.data.periods.map((p) => p.year))].sort((a, b) => a - b);
const selYear = () => { const ys = years(), v = +state.by; return ys.includes(v) ? v : currentYear(); };
// наростаючий підсумок: якщо дані починаються не з січня, лінія починається з першого місяця з даними; пропуск усередині обриває її
const cumOf = (s) => { let a = 0, started = false, broken = false; return s.map((x) => { if (!x || x.v == null) { if (started) broken = true; return null; } if (broken) return null; started = true; return (a += x.v); }); };
const firstOf = (c) => c.findIndex((v) => v != null);
/** Офіційний річний підсумок ІМІ, якщо він є і відповідає фільтру; інакше сума місячних звітів */
function yearRef(y, f) {
  const yr = D.data.years.find((x) => x.year === y);
  const off = yr ? (f === "all" ? yr.total : f === "ru" ? yr.ru : f === "ua" ? yr.ua : null) : null;
  const s = series(y, f); const full = s.filter((x) => x && x.v != null).length === 12;
  const sum = s.reduce((a, x) => a + (x?.v || 0), 0);
  return off != null ? { v: off, official: true, sum, full } : full ? { v: sum, official: false, sum, full } : null;
}
let drawn = { key: "", done: false };

export function renderDynamics() {
  const y = selYear(), uk = I.lang === "uk", f = state.bf, t = I.t.dyn, ys = years();
  const cur = series(y, f), c1 = cumOf(cur), last = c1.reduce((k, v, i) => (v != null ? i : k), -1);
  const first = firstOf(c1), complete = last === 11 && first === 0;
  // повний рік — річний підсумок ІМІ, якщо він є; лінія лишається сумою місячних звітів (різницю пояснено під графіком)
  const own = complete ? yearRef(y, f) : null, tot = own?.official ? own.v : last >= 0 ? c1[last] : 0;
  const prevRef = yearRef(y - 1, f);
  const lastM = last >= 0 ? (uk ? I.monthNom(last + 1).toLowerCase() : I.monthNom(last + 1)) : "";
  const fM = first >= 0 ? (uk ? I.monthNom(first + 1).toLowerCase() : I.monthNom(first + 1)) : "";
  const per = complete ? (uk ? `за ${y} рік${own?.official ? ", річний підсумок ІМІ" : ""}` : `in ${y}${own?.official ? ", IMI annual total" : ""}`) : last >= 0 ? (uk ? `за ${first === last ? lastM : `${fM}–${lastM}`} ${y} року` : `in ${first === last ? lastM : `${fM}–${lastM}`} ${y}`) : "";
  const title = uk ? (complete ? `Як зростала кількість порушень у ${y} році` : `Як зростає кількість порушень у ${y} році`) : (complete ? `How violations added up in ${y}` : `How violations are adding up in ${y}`);
  const lead = uk ? "Лінія піднімається щомісяця на кількість нових порушень. Шкала праворуч — як у барометрі на першому екрані, тонкі лінії — попередні роки."
    : "The line rises each month by the number of new violations. The scale on the right is the one from the barometer above; thin lines are earlier years.";
  // перевищення торішнього підсумку: у якому місяці
  let overM = -1; if (prevRef) for (let i = 0; i <= last; i++) if (c1[i] > prevRef.v) { overM = i; break; }
  const pct = prevRef && prevRef.v ? Math.round((tot / prevRef.v) * 100) : null;
  const refLbl = prevRef ? (uk ? `весь ${y - 1} рік — ${I.n(prevRef.v)}` : `all of ${y - 1}: ${I.n(prevRef.v)}`) : "";
  let gc = "";
  if (prevRef && last >= 0) {
    if (complete) { const d = Math.round(((tot - prevRef.v) / prevRef.v) * 100); gc = uk ? (d === 0 ? `Стільки ж, скільки в ${y - 1} році` : `На ${Math.abs(d)} % ${d > 0 ? "більше" : "менше"}, ніж у ${y - 1} році`) : (d === 0 ? `Same as in ${y - 1}` : `${Math.abs(d)}% ${d > 0 ? "more" : "fewer"} than in ${y - 1}`); }
    else gc = uk ? `${pct} % від усього ${y - 1} року${overM >= 0 ? `, перейдено у ${I.monthLoc(overM + 1)}` : ""}` : `${pct}% of all of ${y - 1}${overM >= 0 ? `, passed in ${I.monthNom(overM + 1)}` : ""}`;
  }
  const gmax = prevRef ? Math.max(tot, prevRef.v) * 1.18 : 1;
  const gauge = prevRef && last >= 0 ? `<div class="bgauge"><p class="gl"><span>0</span><span class="gm" style="left:${((prevRef.v / gmax) * 100).toFixed(1)}%">${esc(refLbl)}</span></p>
      <div class="gt"><em style="width:${((tot / gmax) * 100).toFixed(1)}%"></em><b style="left:${((prevRef.v / gmax) * 100).toFixed(1)}%"></b></div><p class="gc">${esc(gc)}</p></div>` : "";
  const cats = Object.entries(D.data.categories).filter(([, c]) => c.side !== "cr");
  const opt = (v, l) => `<option value="${v}" ${f === v ? "selected" : ""}>${esc(l)}</option>`;
  $("#dynamics").classList.add("dyn-b");
  $("#dynamics").innerHTML = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(t.tag)}</span><span class="tag out">${uk ? "Динаміка" : "Trends"}</span></div>
      <h2 class="h2" id="dyn-title">${esc(title)}</h2><p class="lead">${esc(lead)}</p></div></div>
    <div class="bctl"><div class="byears" role="group" aria-label="${uk ? "Рік" : "Year"}">${ys.slice().reverse().map((v) => `<button type="button" data-by="${v}" aria-pressed="${v === y}">${v}</button>`).join("")}</div>
      <label class="select dark"><span class="sr">${esc(t.filter)}</span><select id="bfilter">${opt("all", t.all)}${opt("ru", sideName("ru"))}${opt("ua", sideName("ua"))}
        <optgroup label="${esc(sideName("ru"))}">${cats.filter(([, c]) => c.side === "ru").map(([k]) => opt(k, catName(k))).join("")}</optgroup>
        <optgroup label="${esc(sideName("ua"))}">${cats.filter(([, c]) => c.side === "ua").map(([k]) => opt(k, catName(k))).join("")}</optgroup></select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></label></div>
    ${last >= 0 ? `<div class="bstat"><div><p class="bn num" id="dyn-n" data-to="${tot}">${I.n(tot)}</p><p class="bc">${esc(`${uk ? I.pl(tot, ["порушення", "порушення", "порушень"]) : "violations"} ${per}`)}</p></div>${gauge}</div>
    <div class="bchart" id="bchart">${chart(y, f, c1, last, "w")}${chart(y, f, c1, last, "c")}<div class="btip" id="dyn-tip" aria-hidden="true"></div></div>`
    : `<p class="bnone">${esc(f === "ru" || f === "ua"
      ? (uk ? `Поділ на сторони ІМІ веде з березня 2022 року, тож для ${y} року такого графіка немає.` : `IMI splits violations by side from March 2022, so there is no such chart for ${y}.`)
      : (uk ? `Помісячні дані за категоріями є лише для ${years().filter((v) => series(v, f).some(Boolean)).join(", ") || "останнього"} року — з бази випадків.` : `Monthly data by category exist only for ${years().filter((v) => series(v, f).some(Boolean)).join(", ") || "the latest year"}, from the case database.`))}</p>`}
    <div class="bnotes">${notes(y, f, prevRef, first)}</div>
    <details class="data-table"><summary>${esc(t.table)}</summary><div class="tbl-wrap">${table(y, f, cur, c1)}</div></details>`;
  $$("#dynamics [data-by]").forEach((b) => b.addEventListener("click", () => setState({ by: +b.dataset.by === currentYear() ? "" : b.dataset.by })));
  $("#bfilter").addEventListener("change", (e) => setState({ bf: e.target.value }));
  if (last >= 0) bind(y, cur, c1);
  const key = `${y}|${f}|${I.lang}`;
  if (drawn.done && drawn.key !== key) runPen(true); else if (!drawn.done) $("#dynamics").classList.add("pre");
  drawn.key = key;
}

/** Графік у двох геометріях: широка (w) для комп'ютера, компактна (c) для телефона; CSS показує одну */
function chart(y, f, c1, last, g) {
  const W = g === "w" ? 1200 : 354, H = g === "w" ? 420 : 300, L = g === "w" ? 16 : 6, R = g === "w" ? 92 : 50, T = 26, B = g === "w" ? 40 : 30;
  const pw = W - L - R, ph = H - T - B, ms = MS3();
  const others = [y - 1, y - 2, y - 3].map((v) => ({ v, c: cumOf(series(v, f)) })).filter((o) => o.c.some((x) => x != null));
  const prevRef = yearRef(y - 1, f);
  const top = niceTop(Math.max(...c1.filter((v) => v != null), ...others.flatMap((o) => o.c.filter((v) => v != null)), prevRef?.v || 0) * 1.08);
  const x = (i) => L + (pw * i) / 11, yy = (v) => T + ph * (1 - v / top), r = (n) => n.toFixed(1);
  const o = [];
  const step = top <= 60 ? 10 : top <= 150 ? 25 : top <= 300 ? 50 : 100, minor = step / 5;
  for (let v = 0; v <= top + 0.01; v += minor) {
    const major = Math.abs(v / step - Math.round(v / step)) < 1e-6;
    o.push(`<line x1="${W - R + 10}" x2="${W - R + (major ? 26 : 18)}" y1="${r(yy(v))}" y2="${r(yy(v))}" class="${major ? "tk M" : "tk"}"/>`);
    if (major) o.push(`<text x="${W - R + 32}" y="${r(yy(v))}" dominant-baseline="central" class="sv">${v}</text><line x1="${L}" x2="${W - R}" y1="${r(yy(v))}" y2="${r(yy(v))}" class="gr"/>`);
  }
  ms.forEach((m, i) => { if (g === "c" && i % 3) return; o.push(`<text x="${r(x(i))}" y="${H - 10}" text-anchor="middle" class="mv">${m}</text>`); });
  others.forEach((ot, k) => {
    const pts = ot.c.map((v, i) => (v != null ? `${r(x(i))},${r(yy(v))}` : null)).filter(Boolean).join(" ");
    const li = ot.c.reduce((a, v, i) => (v != null ? i : a), -1);
    o.push(`<polyline points="${pts}" class="ol ${k ? "far" : "near"}"/><text x="${r(x(li) - 4)}" y="${r(yy(ot.c[li]) - 9)}" text-anchor="end" class="yl ${k ? "far" : ""}">${ot.v}</text>`);
  });
  const pts = c1.map((v, i) => (v != null ? `${r(x(i))},${r(yy(v))}` : null)).filter(Boolean).join(" ");
  o.push(`<polyline points="${pts}" class="glow" pathLength="1000"/><polyline points="${pts}" class="ln" pathLength="1000"/>`);
  const lx = x(last), ly = yy(c1[last]);
  o.push(`<g class="pen"><line x1="${r(lx)}" x2="${W - R + 10}" y1="${r(ly)}" y2="${r(ly)}" class="pl"/><polygon points="${W - R + 4},${r(ly)} ${W - R + 17},${r(ly - 7)} ${W - R + 17},${r(ly + 7)}" class="ptr"/><circle cx="${r(lx)}" cy="${r(ly)}" r="11" class="pr"/><circle cx="${r(lx)}" cy="${r(ly)}" r="6" class="pd"/></g>`);
  // зони наведення: місяць → підказка, клік відкриває місяць у барометрі
  const cw = pw / 11;
  for (let i = 0; i < 12; i++) if (c1[i] != null) o.push(`<rect class="hit" data-k="${i}" x="${r(x(i) - cw / 2)}" y="${T}" width="${r(cw)}" height="${ph}" tabindex="${g === "w" ? 0 : -1}" role="button" aria-label="${esc(`${I.monthNom(i + 1)} ${y}: ${series(y, f)[i].v}, ${I.lang === "uk" ? "з початку року" : "year to date"} ${c1[i]}`)}"/><circle class="dot" data-k="${i}" cx="${r(x(i))}" cy="${r(yy(c1[i]))}" r="5"/>`);
  return `<svg class="bsvg ${g}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(I.lang === "uk" ? `Наростаючий підсумок ${y} року по місяцях` : `Year-to-date total for ${y} by month`)}">${o.join("")}</svg>`;
}

function notes(y, f, prevRef, first) {
  const uk = I.lang === "uk", o = [], own = yearRef(y, f);
  if (own?.official && own.full && own.sum !== own.v) o.push(uk ? `Річний підсумок ІМІ за ${y} рік — ${own.v}, лінія — сума місячних звітів (${own.sum}).` : `IMI's annual total for ${y} is ${own.v}; the line is the sum of monthly reports (${own.sum}).`);
  if (first > 0) o.push(uk ? `Помісячні дані для цього фільтра є з ${I.monthGen ? I.monthGen(first + 1) : I.monthNom(first + 1).toLowerCase()} ${y} року, тож лінія починається пізніше.` : `Monthly data for this filter start in ${I.monthNom(first + 1)} ${y}, so the line starts later.`);
  if (prevRef?.official && prevRef.full && prevRef.sum !== prevRef.v) o.push(uk ? `Лінії — суми місячних звітів. Річний підсумок ІМІ за ${y - 1} рік — ${prevRef.v}, сума місячних звітів — ${prevRef.sum}; для порівняння взято річний підсумок.` : `Lines are sums of monthly reports. IMI's annual total for ${y - 1} is ${prevRef.v}, the monthly sum ${prevRef.sum}; the comparison uses the annual total.`);
  if (y < 2022 && f !== "all") o.push(uk ? "До 2022 року ІМІ не ділив порушення за сторонами й категоріями." : "Before 2022 IMI did not split violations by side or category.");
  return o.map((x) => `<p>${esc(x)}</p>`).join("");
}
function table(y, f, cur, c1) {
  const uk = I.lang === "uk";
  return `<table class="t"><caption class="sr">${esc(I.t.dyn.table)}</caption><thead><tr><th>${uk ? "Місяць" : "Month"}</th><th class="n">${uk ? "За місяць" : "Month"}</th><th class="n">${uk ? "З початку року" : "Year to date"}</th></tr></thead><tbody>${cur.map((x, i) => `<tr><td>${esc(I.monthNom(i + 1))} ${y}</td><td class="n">${x && x.v != null ? x.v : "—"}</td><td class="n">${c1[i] ?? "—"}</td></tr>`).join("")}</tbody></table>`;
}

function bind(y, cur, c1) {
  const box = $("#bchart"), tip = $("#dyn-tip");
  const show = (k, el) => {
    if (c1[k] == null) return;
    const x = cur[k], uk = I.lang === "uk", rows = [];
    if (x.ru != null && x.ua != null && (x.ru || x.ua)) rows.push(`<div class="row"><span><i class="r"></i>${esc(sideName("ru"))}</span><b>${x.ru}</b></div><div class="row"><span><i class="u"></i>${esc(sideName("ua"))}</span><b>${x.ua}</b></div>`);
    tip.innerHTML = `<b>${esc(I.monthNom(k + 1))} ${y}: ${x.v}</b><div class="row"><span>${uk ? "З початку року" : "Year to date"}</span><b>${c1[k]}</b></div>${rows.join("")}<p class="hint">${esc(I.t.dyn.open)}</p>`;
    const svg = el.ownerSVGElement, vb = svg.viewBox.baseVal, sr = svg.getBoundingClientRect(), br = box.getBoundingClientRect();
    const dot = svg.querySelector(`.dot[data-k="${k}"]`);
    const px = sr.left - br.left + (dot.cx.baseVal.value / vb.width) * sr.width, py = sr.top - br.top + (dot.cy.baseVal.value / vb.height) * sr.height;
    tip.style.left = Math.max(110, Math.min(br.width - 110, px)) + "px"; tip.style.top = py + "px";
    $$("#bchart .dot").forEach((d) => d.classList.toggle("on", +d.dataset.k === k));
    tip.classList.add("on");
  };
  const hide = () => { tip.classList.remove("on"); $$("#bchart .dot").forEach((d) => d.classList.remove("on")); };
  $$("#bchart .hit").forEach((el) => {
    const k = +el.dataset.k;
    el.addEventListener("pointerenter", () => show(k, el)); el.addEventListener("focus", () => show(k, el)); el.addEventListener("blur", hide);
    const open = () => { setState({ m: cur[k].p.id }); document.getElementById("barometer").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); };
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  box.addEventListener("pointerleave", hide);
}

/** Поява: лінія малюється зліва направо, перо з'являється в кінці, число набігає. Один раз на рендер */
export function runPen(again = false) {
  const sec = $("#dynamics"); if (!sec) return;
  drawn.done = true;
  sec.classList.remove("pre");
  if (REDUCED) return;
  sec.classList.remove("draw"); void sec.offsetWidth; sec.classList.add("draw");
  // після появи клас знімаємо: подальші перемальовування (поворот екрана, зміна розміру) показують готову лінію
  clearTimeout(runPen.t); runPen.t = setTimeout(() => sec.classList.remove("draw"), 1800);
  const n = $("#dyn-n");
  if (n) { const to = +n.dataset.to, node = n.firstChild, t0 = performance.now(); const st = (t) => { const k = Math.min(1, (t - t0) / 1300), v = I.n(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (node.nodeValue !== v) node.nodeValue = v; if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
}
