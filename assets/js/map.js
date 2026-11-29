// Синоптична карта: художній режим (ізобари, інтерполяція між центрами областей) і точний режим
// (заливка кожної області за кількістю зафіксованих випадків), рейтинг регіонів поруч.
import { $, $$, esc, I, D, state, setState, scopePeriods, scopeLabel, casesFor, regionName, sideName, REDUCED } from "./core.js";
import { scopeControl, bindScope, partialEmpty } from "./structure.js";

const RAMP = [[232, 238, 255], [190, 211, 247], [140, 178, 236], [72, 134, 220], [22, 108, 201], [11, 53, 99]];
export const ramp = (t) => { const x = Math.max(0, Math.min(1, t)) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(x)), f = x - i, a = RAMP[i], b = RAMP[i + 1]; return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(",")})`; };
const ZERO_FILL = "#f3f5f9";
let hoverReg = null, mapAll = false;

// Ручні поправки точок підписів, щоб числа й назви не налазили на кордони, Київ і узбережжя.
const LABEL_FIX = { "Запорізька": [765, 428], "Київська": [500, 224], "Херсонська": [622, 470], "Дніпропетровська": [670, 362], "Миколаївська": [560, 418], "Одеська": [432, 448] };

export function regionData(ps, mode = state.mmode) {
  const reg = {}, out = { unplaced: 0, russia: 0, crimea: 0 };
  casesFor(ps.map((p) => p.id)).forEach((c) => {
    if (c.side === "cr") { out.crimea++; return; }
    if (mode !== "all" && c.side !== mode) return;
    if (!c.region) { out.unplaced++; return; }
    if (c.region === "Росія") { out.russia++; return; }
    const r = reg[c.region] || (reg[c.region] = { ru: 0, ua: 0, t: 0 });
    r[c.side]++; r.t++;
  });
  out.reg = reg; return out;
}
const pt = (n) => (n === "Київ" ? D.map.kyiv : LABEL_FIX[n] || D.map.regions[n].l || D.map.regions[n].c);
const pill = (x, y, text) => { const w = text.length * 7.6 + 22; return `<g class="mpill" transform="translate(${(x - w / 2).toFixed(1)} ${y})" pointer-events="none"><rect width="${w.toFixed(0)}" height="24" rx="12" fill="#101828"/><text x="${(w / 2).toFixed(1)}" y="16.5" text-anchor="middle" font-family="Overpass, sans-serif" font-weight="600" font-size="12.5" fill="#fff">${esc(text)}</text></g>`; };

/**
 * SVG карти (сайт, порівняння, брифінг).
 * view: "iso" — ізобари (художній режим), "fill" — точна заливка за областями.
 * max: спільна верхня межа шкали (для синхронізованих карт), інакше — максимум цієї карти.
 */
export function mapSVG(d, { view = "iso", sel = "", ids = "m", labels = true, max = null, names: showNames = true, flow = false } = {}) {
  const flows = [];
  const M = D.map, names = Object.keys(M.regions), vals = Object.values(d.reg).map((r) => r.t), top = Math.max(1, max ?? 0, ...vals);
  const o = [`<svg viewBox="0 0 ${M.w} ${M.h}" role="group" aria-label="${esc(I.t.map.legend)}"><defs><clipPath id="${ids}-clip">${names.map((n) => `<path d="${M.regions[n].d}"/>`).join("")}</clipPath><pattern id="${ids}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#eef1f5"/><line x1="0" y1="0" x2="0" y2="7" stroke="#b9c3cf" stroke-width="2.2"/></pattern></defs>`];
  o.push(`<g clip-path="url(#${ids}-clip)"><rect width="${M.w}" height="${M.h}" fill="${view === "fill" ? ZERO_FILL : "#eef2fb"}"/>`);
  if (view === "iso" && window.d3 && vals.length) {
    const cell = 4, gw = Math.ceil(M.w / cell), gh = Math.ceil(M.h / cell), field = new Float64Array(gw * gh), s2 = 2 * 56 * 56;
    const pts = Object.keys(d.reg).map((n) => [...pt(n), d.reg[n].t]);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = i * cell, y = j * cell; let v = 0; for (const p of pts) { const dx = x - p[0], dy = y - p[1], dd = dx * dx + dy * dy; if (dd < 9 * s2) v += p[2] * Math.exp(-dd / s2); } field[j * gw + i] = v; }
    let fm = 0; for (const v of field) fm = Math.max(fm, v);
    const levels = Array.from({ length: 9 }, (_, i) => fm * Math.pow((i + 1) / 9, 1.3) * 0.97);
    const cs = window.d3.contours().size([gw, gh]).thresholds(levels)(field);
    const ring = (mp) => mp.coordinates.map((poly) => poly.map((r) => "M" + r.map((p) => `${(p[0] * cell).toFixed(1)} ${(p[1] * cell).toFixed(1)}`).join("L") + "Z").join("")).join("");
    const dds = cs.map(ring);
    dds.forEach((dd, i) => { if (dd) o.push(`<path class="band-f" style="--i:${i}" d="${dd}" fill="${ramp((i + 1) / 9)}"/><path class="iso" d="${dd}"/>`); });
    // хвилі: кільце між сусідніми ізобарами (evenodd) спалахує по черзі від найтемнішого центру до світлого краю
    if (flow) dds.forEach((dd, i) => { if (dd) flows.push(`<path class="mwave" fill-rule="evenodd" style="--k:${dds.length - 1 - i}" d="${dd}${dds[i + 1] || ""}"/>`); });
  } else if (view === "fill") {
    names.forEach((n) => { const v = d.reg[n]?.t || 0; if (n !== "Крим" && v) o.push(`<path d="${M.regions[n].d}" fill="${ramp(0.15 + 0.85 * (v / top))}"/>`); });
  }
  o.push(`</g>`);
  names.forEach((n) => {
    const v = d.reg[n]?.t || 0;
    o.push(`<path class="rg ${sel === n ? "sel" : ""}" data-r="${esc(n)}" d="${M.regions[n].d}" ${n === "Крим" ? `style="fill:url(#${ids}-hatch)"` : ""} tabindex="0" role="button" aria-pressed="${sel === n}" aria-label="${esc(n === "Крим" ? I.t.map.crimea(d.crimea) : `${regionName(n)}: ${v}`)}"/>`);
  });
  const li = o.length;
  if (labels) {
    const L = Object.keys(d.reg).filter((n) => n !== "Київ").map((n) => ({ n, v: d.reg[n].t, p: pt(n).slice() })).sort((a, b) => b.v - a.v);
    const top3 = L.slice(0, 3).map((x) => x.n);
    L.forEach((l) => {
      const dark = l.v / top > 0.55;
      o.push(`<text class="rv" x="${l.p[0]}" y="${l.p[1]}" text-anchor="middle" dominant-baseline="central" font-size="${l.v / top > 0.5 ? 30 : 22}" fill="${dark ? "#fff" : "#101828"}" ${dark ? "" : 'stroke="rgba(255,255,255,.85)" stroke-width="4" paint-order="stroke"'}>${I.n(l.v)}</text>`);
      if (showNames && top3.includes(l.n)) o.push(pill(l.p[0], l.p[1] + 20, regionName(l.n, true)));
    });
    // Точний режим: нуль показано явно, щоб його не плутали з відсутністю даних
    if (view === "fill") names.forEach((n) => { if (n !== "Крим" && !d.reg[n]) { const p = pt(n); o.push(`<text class="rz" x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="central" font-family="Overpass, sans-serif" font-size="14" fill="#98a2b3" pointer-events="none">0</text>`); } });
    const K = M.kyiv, kv = d.reg["Київ"]?.t || 0;
    o.push(`<g pointer-events="none"><circle cx="${K[0]}" cy="${K[1]}" r="${kv ? 21 : 7}" fill="${kv ? "#101828" : "#fff"}" stroke="#fff" stroke-width="3"/>${kv ? `<text class="rv" x="${K[0]}" y="${K[1] + 1}" text-anchor="middle" dominant-baseline="central" font-size="20" fill="#fff">${I.n(kv)}</text>` : ""}</g>`);
    // назва Києва — такою самою темною плашкою, як підписи інших областей, праворуч від кружка
    if (showNames) { const kn = regionName("Київ"), kw = kn.length * 7.6 + 22; o.push(pill(K[0] + (kv ? 27 : 13) + kw / 2, K[1] - 12, kn)); }
    o.push(`<circle class="rg ${sel === "Київ" ? "sel" : ""}" data-r="Київ" cx="${K[0]}" cy="${K[1]}" r="24" style="fill:transparent;stroke:none" tabindex="0" role="button" aria-pressed="${sel === "Київ"}" aria-label="${esc(regionName("Київ"))}: ${kv}"/>`);
    const S = M.sev, cr = M.regions["Крим"].l;
    o.push(`<g class="mcr" pointer-events="none"><circle cx="${S[0]}" cy="${S[1]}" r="4" fill="#5b6577"/><text x="${S[0] - 9}" y="${S[1]}" text-anchor="end" dominant-baseline="central" font-family="Overpass, sans-serif" font-size="12.5" fill="#475467" stroke="#eef1f5" stroke-width="4" paint-order="stroke">${I.lang === "uk" ? "Севастополь" : "Sevastopol"}</text>`);
    o.push(`<text x="${cr[0] + 4}" y="${cr[1] - 4}" text-anchor="middle" dominant-baseline="central" font-family="Overpass, sans-serif" font-weight="600" font-size="13" fill="#475467" stroke="#eef1f5" stroke-width="4" paint-order="stroke">${esc(regionName("Крим"))}${d.crimea ? `: ${d.crimea}` : ""}</text></g>`);
  }
  o.push("</svg>");
  // хвилі — окремий легкий шар поверх карти: його перемальовування не зачіпає саму карту.
  // Підписи й кнопка Києва переїжджають у верхній шар над хвилями, щоб хвилі їх не висвітлювали
  if (flows.length) {
    const labs = o.splice(li, o.length - li - 1);
    o.push(`<svg class="map-flow" viewBox="0 0 ${M.w} ${M.h}" aria-hidden="true" focusable="false"><defs><clipPath id="${ids}-fclip">${names.map((n) => `<path d="${M.regions[n].d}"/>`).join("")}</clipPath></defs><g clip-path="url(#${ids}-fclip)">${flows.join("")}</g></svg>`);
    o.push(`<svg class="map-labs" viewBox="0 0 ${M.w} ${M.h}">${labs.join("")}</svg>`);
  }
  return o.join("");
}

/** Легенда шкали: однакова для звичайної карти й синхронізованих карт порівняння */
export function mapLegend(max, view) {
  const t = I.t.map, uk = I.lang === "uk";
  return `<div class="map-legend"><span>${I.n(view === "fill" ? 1 : 0)}</span><span class="scale" aria-hidden="true"></span><span>${I.n(max)} ${esc(I.caseWord(max))}</span>${view === "fill" ? `<span class="z"><i></i>${esc(t.zero)}</span>` : ""}<span class="z"><i class="h"></i>${esc(uk ? "АР Крим і Севастополь: ІМІ подає окремо" : "Crimea and Sevastopol: listed separately by IMI")}</span></div>`;
}

export function renderMap() {
  const t = I.t.map, ps = scopePeriods(), uk = I.lang === "uk", view = state.mview === "fill" ? "fill" : "iso";
  const views = { iso: uk ? "Синоптичні контури" : "Synoptic contours", fill: uk ? "Точно за областями" : "Exact by region" };
  const head = `<div class="sec-head"><div><div class="tags"><span class="tag">${uk ? "Синоптична карта" : "Synoptic map"}</span><span class="tag out">${esc(scopeLabel())}</span></div><h2 class="h2" id="map-title">${uk ? `Де <span class="hl">тиск</span> найвищий` : `Where the <span class="hl">pressure</span> is highest`}</h2><p class="lead">${esc(uk ? "Як на карті погоди: що темніший синій, то більше зафіксованих випадків. Числа — кількість випадків в області." : "Like a weather chart: the darker the blue, the more recorded cases. Numbers show cases per region.")}</p></div></div>
    <div class="controls map-ctl"><div class="ctl-g"><span class="ctl-l" aria-hidden="true">${esc(uk ? "Період" : "Period")}</span>${scopeControl()}</div><div class="ctl-g"><span class="ctl-l" aria-hidden="true">${esc(uk ? "Відповідальна сторона" : "Responsible side")}</span><div class="toggle" role="group" aria-label="${esc(uk ? "Відповідальна сторона" : "Responsible side")}">${Object.entries(t.modes).map(([k, v]) => `<button type="button" data-mmode="${k}" aria-pressed="${state.mmode === k}">${esc(v)}</button>`).join("")}</div></div><div class="ctl-g"><span class="ctl-l" aria-hidden="true">${esc(uk ? "Вигляд карти" : "Map view")}</span><div class="toggle" role="group" aria-label="${esc(uk ? "Вигляд карти" : "Map view")}">${Object.entries(views).map(([k, v]) => `<button type="button" data-mview="${k}" aria-pressed="${view === k}">${esc(v)}</button>`).join("")}</div></div></div>`;
  if (!ps.length) { $("#map").innerHTML = head + partialEmpty(); bind(); return; }
  const d = regionData(ps), max = Math.max(1, ...Object.values(d.reg).map((r) => r.t));
  const rows = Object.entries(d.reg).map(([n, r]) => ({ n, ...r })).sort((a, b) => b.t - a.t || regionName(a.n).localeCompare(regionName(b.n), I.loc));
  const lim = mapAll ? rows.length : 8;
  $("#map").innerHTML = head + `<div class="map-grid"><figure class="map-fig"><div class="map-box" id="map-box">${mapSVG(d, { view, sel: state.reg, flow: true })}<div class="map-tip" id="map-tip" aria-hidden="true"></div></div>
      <figcaption>${mapLegend(max, view)}
      <p class="note map-expl">${esc(uk ? "Карта показує кількість зареєстрованих випадків в області, без поправки на населення. Це не індекс тиску чи безпеки." : "The map shows the number of recorded cases per region, not adjusted for population. It is not an index of pressure or safety.")}${view === "iso" ? " " + esc(uk ? "Контури умовні: значення інтерпольовано між центрами областей для наочності, вони не показують меж поширення порушень. Точні числа — у режимі «Точно за областями» і в списку." : "Contours are illustrative: values are interpolated between region centres and do not mark where violations spread. Exact figures are in the “Exact by region” mode and in the list.") : " " + esc(uk ? "Світла область — 0 зафіксованих випадків за обраний період." : "A light region means 0 recorded cases in the selected period.")}</p>
      <div class="map-notes">${d.unplaced ? `<p>${esc(t.unplaced(d.unplaced))}</p>` : ""}${d.russia ? `<p>${esc(t.russia(d.russia))}</p>` : ""}<p>${esc(t.crimea(d.crimea))}</p></div></figcaption></figure>
    <div class="rank"><h3>${esc(t.rankTitle)}</h3>${rows.length ? `<ol>${rows.slice(0, lim).map((r) => `<li><button type="button" data-r="${esc(r.n)}" aria-pressed="${state.reg === r.n}">
        <span class="rn">${esc(regionName(r.n, true))}</span><span class="rv num">${I.n(r.t)}</span>
        <span class="rb" aria-hidden="true">${r.ru ? `<i class="r" style="width:${(r.ru / max) * 100}%"></i>` : ""}${r.ua ? `<i class="u" style="width:${(r.ua / max) * 100}%"></i>` : ""}</span><span class="sr">${esc(sideName("ru"))}: ${r.ru}; ${esc(sideName("ua"))}: ${r.ua}</span></button></li>`).join("")}</ol>
      <p class="rank-key"><span><i class="r"></i>${esc(sideName("ru"))}</span><span><i class="u"></i>${esc(sideName("ua"))}</span></p>
      ${rows.length > 8 ? `<p class="more"><button type="button" class="linkbtn" id="map-all">${mapAll ? (uk ? "Згорнути" : "Show fewer") : (uk ? `Усі регіони (${rows.length})` : `All regions (${rows.length})`)}</button></p>` : ""}` : `<p class="note">${esc(t.empty)}</p>`}</div></div>`;
  bind(d);
}

function bind(d) {
  const root = $("#map");
  bindScope(root);
  $$("[data-mmode]", root).forEach((b) => b.addEventListener("click", () => setState({ mmode: b.dataset.mmode })));
  $$("[data-mview]", root).forEach((b) => b.addEventListener("click", () => setState({ mview: b.dataset.mview })));
  $("#map-all")?.addEventListener("click", () => { mapAll = !mapAll; renderMap(); });
  if (!d) return;
  const box = $("#map-box"), tip = $("#map-tip");
  animate(box);
  const pick = (n) => { if (n === "Крим") return; setState({ reg: state.reg === n ? "" : n, cat: "", side: "" }); if (state.reg) document.getElementById("cases").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); };
  const hl = (n, on) => $$(`[data-r="${CSS.escape(n)}"]`, root).forEach((el) => el.classList.toggle("hl", on));
  $$(".rg", box).forEach((el) => {
    const n = el.dataset.r;
    el.addEventListener("pointermove", (e) => {
      const r = d.reg[n], b = box.getBoundingClientRect();
      tip.innerHTML = n === "Крим" ? `${esc(regionName("Крим"))}<span>${esc(I.t.map.crimea(d.crimea))}</span>` : `${esc(regionName(n))}<span>${r ? `${r.t} ${esc(I.caseWord(r.t))}<br>${esc(sideName("ru"))}: ${r.ru}<br>${esc(sideName("ua"))}: ${r.ua}` : esc(I.t.map.zero)}</span>`;
      tip.style.left = e.clientX - b.left + "px"; tip.style.top = e.clientY - b.top + "px"; tip.classList.add("on");
      if (hoverReg !== n) { if (hoverReg) hl(hoverReg, false); hoverReg = n; hl(n, true); }
    });
    el.addEventListener("pointerleave", () => { tip.classList.remove("on"); if (hoverReg) hl(hoverReg, false); hoverReg = null; });
    el.addEventListener("click", () => pick(n));
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(n); } });
  });
  $$(".rank button[data-r]", root).forEach((b) => {
    const n = b.dataset.r;
    ["pointerenter", "focus"].forEach((ev) => b.addEventListener(ev, () => hl(n, true)));
    ["pointerleave", "blur"].forEach((ev) => b.addEventListener(ev, () => hl(n, false)));
    b.addEventListener("click", () => pick(n));
  });
}

/** Легкий рух синоптичної карти: зони тиску проявляються від слабшої до найсильнішої, коли карта вперше
 *  з'являється на екрані, а від найтемніших центрів до світлих країв повільно розходяться світлі хвилі, лише поки карта видна. Без JS-анімації на кадр:
 *  лише CSS, клас .run вмикається й вимикається спостерігачем. */
let mapIO = null, entered = false;
function animate(box) {
  if (!box || REDUCED || document.documentElement.classList.contains("lowfx") || !("IntersectionObserver" in window)) return;
  if (!entered) box.classList.add("enter");
  mapIO?.disconnect();
  mapIO = new IntersectionObserver(([e]) => {
    box.classList.toggle("run", e.isIntersecting && !document.hidden);
    if (e.isIntersecting && !entered) { entered = true; box.classList.add("in"); }
  }, { threshold: 0.2 });
  mapIO.observe(box);
}
document.addEventListener("visibilitychange", () => { const b = $("#map-box"); if (b && document.hidden) b.classList.remove("run"); });

