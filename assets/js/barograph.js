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

export function renderDynamics() {
  const y = currentYear(), t = I.t.dyn, uk = I.lang === "uk";
  const cur = series(y, state.bf), pub = cur.filter(Boolean), last = pub[pub.length - 1];
  const tot = yearPeriods(y).reduce((a, p) => a + p.total, 0);
  const yr = D.data.years.find((x) => x.year === y - 1);
  const same = yearPeriods(y - 1).filter((p) => p.month <= (last?.p.month || 12)).reduce((a, p) => a + p.total, 0);
  const lastM = last ? (uk ? I.monthNom(last.p.month).toLowerCase() : I.monthNom(last.p.month)) : "";
  const over = yr && tot > yr.total;
  const title = uk ? (over ? `Порушень уже <span class="hl">більше</span>, ніж за весь ${y - 1}-й` : `Як змінювалася <span class="hl">кількість</span> порушень`) : (over ? `Already <span class="hl">more</span> than in all of ${y - 1}` : `How the <span class="hl">count</span> changed`);
  const lead = uk ? `Барограф записує тиск на паперовій стрічці. Тут перо записує порушення: за січень–${lastM} ${y} року — ${I.n(tot)}, за весь ${y - 1} рік — ${I.n(yr?.total ?? 0)}, за ті самі місяці ${y - 1}-го — ${I.n(same)}.`
    : `A barograph records pressure on a paper drum. Here the pen records violations: ${I.n(tot)} in January–${lastM} ${y}, ${I.n(yr?.total ?? 0)} in all of ${y - 1}, ${I.n(same)} in the same months of ${y - 1}.`;
  const cats = Object.entries(D.data.categories).filter(([, c]) => c.side !== "cr");
  $("#dynamics").innerHTML = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(t.tag)} ${y}</span><span class="tag out">${uk ? "Динаміка" : "Trends"}</span></div><h2 class="h2" id="dyn-title">${title}</h2><p class="lead">${esc(lead)}</p></div>
      <div class="controls"><div class="toggle" role="group" aria-label="${esc(t.tag)}">${Object.entries(t.modes).map(([k, v]) => `<button type="button" data-bmode="${k}" aria-pressed="${state.bmode === k}">${esc(v)}</button>`).join("")}</div>
      <label class="select"><span class="sr">${esc(t.filter)}</span><select id="bfilter"><option value="all" ${state.bf === "all" ? "selected" : ""}>${esc(t.all)}</option><option value="ru" ${state.bf === "ru" ? "selected" : ""}>${esc(sideName("ru"))}</option><option value="ua" ${state.bf === "ua" ? "selected" : ""}>${esc(sideName("ua"))}</option>
        <optgroup label="${esc(sideName("ru"))}">${cats.filter(([, c]) => c.side === "ru").map(([k]) => `<option value="${k}" ${state.bf === k ? "selected" : ""}>${esc(catName(k))}</option>`).join("")}</optgroup>
        <optgroup label="${esc(sideName("ua"))}">${cats.filter(([, c]) => c.side === "ua").map(([k]) => `<option value="${k}" ${state.bf === k ? "selected" : ""}>${esc(catName(k))}</option>`).join("")}</optgroup></select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></label></div></div>
    <div class="drum" id="drum"><div class="paper" id="paper"></div><div class="tip" id="dyn-tip" aria-hidden="true"></div></div><p class="drum-hint" id="drum-hint">${I.lang === "uk" ? "Стрічку можна гортати вбік: ранні місяці ліворуч" : "Scroll the tape sideways: earlier months are on the left"}</p>
    <div class="drum-legend" id="dyn-legend"></div><div class="dyn-notes" id="dyn-notes"></div>
    <details class="data-table"><summary>${esc(t.table)}</summary><div class="tbl-wrap" id="dyn-table"></div></details>`;
  $$("#dynamics [data-bmode]").forEach((b) => b.addEventListener("click", () => setState({ bmode: b.dataset.bmode })));
  $("#bfilter").addEventListener("change", (e) => setState({ bf: e.target.value }));
  draw(y);
}

function draw(y) {
  const t = I.t.dyn, uk = I.lang === "uk", f = state.bf, mode = state.bmode;
  const cur = series(y, f), prev = series(y - 1, f), hasPrev = prev.some(Boolean);
  const yr = D.data.years.find((x) => x.year === y - 1);
  const ref = mode === "cumulative" ? (f === "all" ? yr?.total : f === "ru" ? yr?.ru : f === "ua" ? yr?.ua : null) : null;
  const cum = (s) => { let a = 0; return s.map((x) => (x ? (a += x.v) : null)); };
  const c1 = cum(cur), c0 = cum(prev);
  let top;
  if (mode === "cumulative") top = niceTop(Math.max(...c1.filter((v) => v != null), ...(hasPrev ? c0.filter((v) => v != null) : [0]), ref || 0) * 1.1);
  else top = niceTop(Math.max(...cur.map((x) => x?.v || 0), ...(hasPrev ? prev.map((x) => x?.v || 0) : [0])) * 1.12);
  const P = makePaper(top), o = [], ov = [], st = [];
  const selM = current().year === y ? current().month - 1 : -1;
  const colPath = (k) => { const a = P.warp(k, top), b = P.warp(k, 0), c = P.warp(k + 1, 0), d = P.warp(k + 1, top); return `M${r1(a[0])} ${r1(a[1])}A${BG.L} ${BG.L} 0 0 0 ${r1(b[0])} ${r1(b[1])}L${r1(c[0])} ${r1(c[1])}A${BG.L} ${BG.L} 0 0 1 ${r1(d[0])} ${r1(d[1])}Z`; };
  o.push(`<svg viewBox="0 0 ${BG.W} ${BG.H}" role="group" aria-label="${esc(t.tag)}">`);
  for (let k = 0; k < 12; k++) o.push(`<path class="col-hl ${k === selM ? "on" : ""}" id="chl-${k}" d="${colPath(k)}"/>`);
  o.push(P.grid);
  for (let k = 0; k < 12; k++) { const lp = P.warp(k + 0.5, top); o.push(`<text class="bg-month" x="${r1(lp[0])}" y="${BG.y0 - 30}" text-anchor="middle" ${k === selM ? 'style="fill:#0b3563"' : ""}>${esc(I.monthShort(k + 1))}</text>`); }
  const legend = [];
  if (mode === "cumulative") {
    if (ref) { const a = P.warp(0, ref), b = P.warp(12, ref); o.push(`<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0] + 30)}" y2="${r1(b[1])}" stroke="#A81D30" stroke-width="2.6" stroke-dasharray="2 5"/><text class="bg-note" x="${r1(a[0] + 10)}" y="${r1(a[1] - 12)}" style="fill:#b93131">${esc(t.annual(y - 1, I.n(ref)))}</text>`); }
    const path = (arr) => { const xs = arr.map((v, i) => (v == null ? null : [i, v])).filter(Boolean); if (!xs.length) return ""; let d = `M${P.warp(0, 0).map(r1).join(" ")}`; let prevT = 0, prevV = 0; xs.forEach(([i, v]) => { for (let s = 1; s <= 12; s++) { const tt = prevT + ((i + 1 - prevT) * s) / 12, vv = prevV + ((v - prevV) * s) / 12; d += "L" + P.warp(tt, vv).map(r1).join(" "); } prevT = i + 1; prevV = v; }); return d; };
    if (hasPrev) { o.push(`<path d="${path(c0)}" fill="none" stroke="#8d96a8" stroke-width="3" stroke-dasharray="6 7" stroke-linecap="round"/>`); const lv = c0.filter((v) => v != null).pop(); const e = P.warp(c0.length, lv); o.push(`<text class="bg-note" x="${r1(e[0] - 6)}" y="${r1(e[1] + 24)}" text-anchor="end">${y - 1}: ${I.n(lv)}</text>`); }
    ov.push(`<path id="ink" d="${path(c1)}" fill="none" stroke="#2438c9" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`);
    const idx = c1.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
    idx.forEach((i) => { const p = P.warp(i + 1, c1[i]); ov.push(`<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="4.5" fill="#fff" stroke="#2438c9" stroke-width="2" class="ink-dot" style="opacity:0"/>`); });
    if (ref) {
      const ci = c1.findIndex((v) => v != null && v > ref);
      if (ci >= 0) {
        const cp = P.warp(ci + 1, c1[ci]);
        st.push(`<g transform="translate(${r1(cp[0] - 290)} ${r1(cp[1] - 126)}) rotate(-6)"><g filter="url(#stampf)"><rect width="246" height="100" rx="16" fill="rgba(168,29,48,.06)" stroke="#A81D30" stroke-width="3.5"/><text x="123" y="34" text-anchor="middle" font-family="Overpass" font-weight="600" font-size="14" letter-spacing="2" fill="#A81D30">${esc(I.monthNom(ci + 1).toUpperCase())} ${y}</text><text x="123" y="76" text-anchor="middle" font-family="KyivType Sans" font-weight="700" font-size="34" fill="#A81D30">${c1[ci]} &gt; ${ref}</text></g></g>`); ov.push(`<circle id="crossdot" cx="${r1(cp[0])}" cy="${r1(cp[1])}" r="9" fill="#fff" stroke="#A81D30" stroke-width="3" style="opacity:0;transition:opacity 400ms"/>`);
      }
    }
    const lv = c1.filter((v) => v != null).pop(), li = c1.lastIndexOf(lv), e = P.warp(li + 1, lv);
    ov.push(`<g id="endlab" style="opacity:0;transition:opacity 500ms"><rect x="${r1(e[0] - 170)}" y="${r1(e[1] - 64)}" width="158" height="40" rx="20" fill="#101828"/><text class="bg-lab" x="${r1(e[0] - 91)}" y="${r1(e[1] - 37)}" text-anchor="middle">${esc(I.monthShort(li + 1))}  <tspan font-weight="700">${lv}</tspan></text></g>`);
    ov.push(`<g id="pen"><line id="armsh" stroke="rgba(13,19,34,.16)" stroke-width="10" stroke-linecap="round"/><line id="arm" stroke="#7c8799" stroke-width="8" stroke-linecap="round"/><line id="arm2" stroke="#e9edf3" stroke-width="2.5" stroke-linecap="round"/><path id="nibh" fill="#101828"/><circle id="nib" r="6" fill="#2438c9" stroke="#fff" stroke-width="2.5"/></g>`);
    legend.push(`<span><i style="border-color:#2438c9"></i>${y}, ${uk ? "наростаючий підсумок (чорнило)" : "cumulative (ink)"}</span>`);
    if (hasPrev) legend.push(`<span><i style="border-color:#9aa2b3;border-top-style:dashed"></i>${y - 1} (${uk ? "олівець" : "pencil"})</span>`);
    if (ref) legend.push(`<span><i style="border-color:#A81D30;border-top-style:dotted"></i>${esc(t.annual(y - 1, I.n(ref)))}</span>`);
  } else if (mode === "monthly") {
    cur.forEach((x, k) => {
      const tm = k + 0.5;
      if (!x) { const b = P.warp(tm, 0); o.push(`<circle cx="${r1(b[0])}" cy="${r1(b[1])}" r="4" fill="#c3ccd8"/>`); return; }
      if (x.ru) o.push(`<path d="${P.arcLine(tm, 0, x.ru)}" fill="none" stroke="#A81D30" stroke-width="30"/>`);
      if (x.ua) o.push(`<path d="${P.arcLine(tm, x.ru, x.ru + x.ua)}" fill="none" stroke="#F8C828" stroke-width="30"/>`);
      const tp = P.warp(tm, x.v); o.push(`<text class="bg-n" x="${r1(tp[0])}" y="${r1(tp[1] - 12)}" text-anchor="middle">${x.v}</text>`);
      const pv = prev[k];
      if (hasPrev && pv) { const a = P.warp(tm - 0.3, pv.v), b = P.warp(tm + 0.3, pv.v); o.push(`<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="#101828" stroke-width="2.4" stroke-dasharray="4 3"/>`); }
    });
    const fe = cur.findIndex((x) => !x);
    if (fe >= 0) { const p = P.warp(fe + 0.1, 2); o.push(`<text class="bg-note" x="${r1(p[0])}" y="${r1(p[1] - 6)}">${esc(t.notPublished)}</text>`); }
    if (f === "all" || f === "ru" || f === "ua") { if (f !== "ua") legend.push(`<span><i class="sq" style="background:#A81D30"></i>${esc(sideName("ru"))}</span>`); if (f !== "ru") legend.push(`<span><i class="sq" style="background:#F8C828"></i>${esc(sideName("ua"))}</span>`); }
    else legend.push(`<span><i class="sq" style="background:${D.data.categories[f].side === "ru" ? "#A81D30" : "#F8C828"}"></i>${esc(catName(f))}</span>`);
    if (hasPrev) legend.push(`<span><i style="border-color:#101828;border-top-style:dashed"></i>${y - 1}, ${uk ? "той самий місяць" : "same month"}</span>`);
  } else {
    const line = (arr, col, w, dash) => { const pts = arr.map((x, k) => (x ? P.warp(k + 0.5, x.v) : null)).filter(Boolean); if (!pts.length) return ""; return `<polyline points="${pts.map((p) => p.map(r1).join(",")).join(" ")}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>` + pts.map((p) => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${w + 2}" fill="#fff" stroke="${col}" stroke-width="2.4"/>`).join(""); };
    if (hasPrev) o.push(line(prev, "#8d96a8", 3.2, "7 7"));
    o.push(line(cur, "#2438c9", 4.6));
    cur.forEach((x, k) => { if (!x) return; const p = P.warp(k + 0.5, x.v); o.push(`<text class="bg-n" x="${r1(p[0])}" y="${r1(p[1] - 16)}" text-anchor="middle" style="fill:#2438c9">${x.v}</text>`); });
    legend.push(`<span><i style="border-color:#2438c9"></i>${y}</span>`);
    if (hasPrev) legend.push(`<span><i style="border-color:#9aa2b3;border-top-style:dashed"></i>${y - 1}</span>`);
  }
  for (let k = 0; k < 12; k++) {
    const x = cur[k], lab = `${I.monthNom(k + 1)} ${y}: ${x ? x.v : t.notPublished}`;
    o.push(`<path class="col-hit" data-k="${k}" d="${colPath(k)}" ${x ? `tabindex="0" role="button" aria-label="${esc(lab)}. ${esc(t.open)}"` : 'aria-hidden="true"'}/>`);
  }
  o.push("</svg>");
  // Шари: нерухомий папір (сітка, фільтр штампа) малюється один раз; перо й чорнило — в окремому шарі,
  // тож анімація пера не перемальовує весь графік під час прокрутки
  const vb = `viewBox="0 0 ${BG.W} ${BG.H}" aria-hidden="true" focusable="false"`;
  if (st.length) o.push(`<svg class="pg-layer pg-stamp" id="stampg" ${vb}><defs><filter id="stampf"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></defs>${st.join("")}</svg>`);
  if (ov.length) o.push(`<svg class="pg-layer pg-pen" ${vb}>${ov.join("")}</svg>`);
  $("#paper").innerHTML = o.join("");
  requestAnimationFrame(edges);
  $("#dyn-legend").innerHTML = legend.join("");
  const notes = [];
  if (hasPrev && f === "all") notes.push(D.data.discrepancies.find((d) => d.id === "2025-sum"));
  D.data.discrepancies.filter((d) => d.period && d.period.startsWith(String(y))).forEach((d) => notes.push(d));
  $("#dyn-notes").innerHTML = notes.map((n) => `<p class="note">${esc(I.lang === "en" ? n.en : n.uk)}</p>`).join("");
  $("#dyn-table").innerHTML = `<table class="t"><thead><tr><th>${esc(I.t.table.month)}</th><th class="n">${y}</th><th class="n">${uk ? "Наростаючим" : "Cumulative"}</th>${hasPrev ? `<th class="n">${y - 1}</th>` : ""}</tr></thead><tbody>${cur.map((x, i) => `<tr><td>${esc(I.monthNom(i + 1))}</td><td class="n">${x ? I.n(x.v) : "—"}</td><td class="n">${c1[i] != null ? I.n(c1[i]) : "—"}</td>${hasPrev ? `<td class="n">${prev[i] ? I.n(prev[i].v) : "—"}</td>` : ""}</tr>`).join("")}</tbody></table>`;
  bind(cur, prev, y, P, top);
  if (mode === "cumulative") { const ink = $("#ink"); pen.len = ink.getTotalLength(); pen.P = P; ink.style.strokeDasharray = pen.len; if (pen.done || REDUCED) finishPen(); else placePen(0); }
}

function placePen(len) {
  const ink = $("#ink"); if (!ink) return;
  const p = ink.getPointAtLength(Math.max(0.01, len)), dy = p.y - YMID, px = p.x + Math.sqrt(BG.L * BG.L - dy * dy);
  const dx = px - p.x, dd = Math.hypot(dx, dy), ux = dx / dd, uy = -dy / dd, ex = p.x + ux * 460, ey = p.y + uy * 460;
  ["arm", "arm2"].forEach((id) => { const a = $("#" + id); a.setAttribute("x1", r1(p.x + ux * 26)); a.setAttribute("y1", r1(p.y + uy * 26)); a.setAttribute("x2", r1(ex)); a.setAttribute("y2", r1(ey)); });
  const sh = $("#armsh"); sh.setAttribute("x1", r1(p.x + ux * 26 + 6)); sh.setAttribute("y1", r1(p.y + uy * 26 + 10)); sh.setAttribute("x2", r1(ex + 6)); sh.setAttribute("y2", r1(ey + 10));
  const nx = -uy, ny = ux;
  $("#nibh").setAttribute("d", `M${r1(p.x + ux * 4)} ${r1(p.y + uy * 4)}L${r1(p.x + ux * 30 + nx * 9)} ${r1(p.y + uy * 30 + ny * 9)}L${r1(p.x + ux * 30 - nx * 9)} ${r1(p.y + uy * 30 - ny * 9)}Z`);
  $("#nib").setAttribute("cx", r1(p.x)); $("#nib").setAttribute("cy", r1(p.y));
  ink.style.strokeDashoffset = pen.len - len;
  const pp = $("#paper"); if (pen.scroll) pp.scrollLeft = Math.max(0, (p.x * pp.scrollWidth) / BG.W - pp.clientWidth * 0.84);
}
/** Тіні по краях стрічки показують, що вона гортається і в який бік ще є місяці */
function edges() {
  const pp = $("#paper"), d = $("#drum"); if (!pp || !d) return;
  const can = pp.scrollWidth > pp.clientWidth + 4;
  d.classList.toggle("sx", can);
  d.classList.toggle("sx-l", can && pp.scrollLeft > 4);
  d.classList.toggle("sx-r", can && pp.scrollLeft < pp.scrollWidth - pp.clientWidth - 4);
  if (!pp.dataset.edges) { pp.dataset.edges = 1; pp.addEventListener("scroll", () => requestAnimationFrame(edges), { passive: true }); }
}
/** Після запису стрічка стає так, щоб були видні і перо, і штамп (якщо обидва вміщаються) */
function frame() {
  const pp = $("#paper"), st = $("#stampg"), nib = $("#nib"); if (!pp || pp.scrollWidth <= pp.clientWidth + 4 || !st || !nib) return;
  const pr = pp.getBoundingClientRect(), sr = st.getBoundingClientRect(), nr = nib.getBoundingClientRect();
  const need = pr.left + 12 - sr.left, room = pr.right - 24 - nr.right;
  if (need > 0) pp.scrollLeft -= Math.min(need, Math.max(0, room));
}
function finishPen() { const pp = $("#paper"); requestAnimationFrame(() => { frame(); edges(); }); if (pp) pen.scroll = pp.scrollWidth > pp.clientWidth + 4; placePen(pen.len); ["stampg", "crossdot", "endlab"].forEach((id) => { const e = $("#" + id); if (e) e.style.opacity = 1; }); $$(".ink-dot").forEach((d) => (d.style.opacity = 1)); }
export function runPen() {
  if (pen.done || !$("#ink")) { pen.done = true; return; }
  pen.done = true;
  if (REDUCED) { finishPen(); return; }
  const pp = $("#paper"); pen.scroll = pp.scrollWidth > pp.clientWidth + 4;
  const t0 = performance.now(), Dur = 3200; let st = false;
  const step = (t) => {
    if (!$("#ink")) return;
    const k = Math.min(1, (t - t0) / Dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    placePen(pen.len * e);
    if (!st && e > 0.75) { st = true; ["stampg", "crossdot"].forEach((id) => { const x = $("#" + id); if (x) x.style.opacity = 1; }); }
    if (k < 1) requestAnimationFrame(step); else finishPen();
  };
  requestAnimationFrame(step);
}

function bind(cur, prev, y, P, top) {
  const box = $("#drum"), tip = $("#dyn-tip"), svg = $("#paper svg");
  const show = (k) => {
    const x = cur[k]; if (!x) return hide();
    $$("#paper .col-hl").forEach((c, i) => c.classList.toggle("on", i === k || (current().year === y && current().month - 1 === i)));
    const rows = [];
    if (x.ru) rows.push(`<div class="row"><span><i style="background:#A81D30"></i>${esc(sideName("ru"))}</span><b>${x.ru}</b></div>`);
    if (x.ua) rows.push(`<div class="row"><span><i style="background:#F8C828"></i>${esc(sideName("ua"))}</span><b>${x.ua}</b></div>`);
    if (prev[k]) rows.push(`<div class="row"><span>${y - 1}</span><span>${prev[k].v}</span></div>`);
    tip.innerHTML = `<b>${esc(I.monthNom(k + 1))} ${y}: ${x.v}</b>${rows.join("")}<p class="hint">${esc(I.t.dyn.open)}</p>`;
    const r = svg.getBoundingClientRect(), br = box.getBoundingClientRect(), p = P.warp(k + 0.5, top);
    tip.style.left = Math.max(120, Math.min(br.width - 120, r.left - br.left + (p[0] * r.width) / BG.W)) + "px";
    tip.style.top = r.top - br.top + (BG.y0 * r.height) / BG.H + "px";
    tip.classList.add("on");
  };
  const hide = () => { tip.classList.remove("on"); $$("#paper .col-hl").forEach((c, i) => c.classList.toggle("on", current().year === y && current().month - 1 === i)); };
  $$("#paper .col-hit").forEach((el) => {
    const k = +el.dataset.k;
    el.addEventListener("pointerenter", () => show(k)); el.addEventListener("focus", () => show(k)); el.addEventListener("blur", hide);
    const open = () => { if (!cur[k]) return; setState({ m: cur[k].p.id }); document.getElementById("barometer").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); };
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  svg.addEventListener("pointerleave", hide);
}
