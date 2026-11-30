// Режим брифінгу: 8 слайдів 16:9 з тих самих даних. Огляд, нотатки доповідача, таймер, вибір місяця, мова, друк.
import { $, $$, h, esc, I, D, setState, onChange, current, prevPeriod, fullYearPeriods, periods, period, catName, sideName, sideCount, regionName, casesFor, pctChange, ICON, writeURL } from "./core.js";
import { createDial } from "./dial.js";
import { mapSVG, regionData } from "./map.js";
import { ICONS, LOGO_BODY, LOGO_VB } from "./icons.js";
import { iconFor } from "./summary.js";
import { place } from "./cases.js";

/* Паперова сітка барографа з дуговими лініями часу — лише для слайда брифінгу (перенесено з barograph.js, 3.4) */
const BG = { W: 1200, H: 560, L: 900, x0: 84, x1: 1120, y0: 78, y1: 500 };
const YMID = (BG.y0 + BG.y1) / 2;
const r1 = (n) => Math.round(n * 10) / 10;
function makePaper(top) {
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

const N = 8;
let idx = 0, root = null, idleT = 0, timer = { t0: 0, iv: 0 }, notesOn = false, overview = false, dials = [];
const LOGO = `<svg viewBox="${LOGO_VB}" aria-hidden="true">${LOGO_BODY}</svg>`;

function drum(p) {
  const y = p.year, ps = Array.from({ length: 12 }, (_, i) => period(`${y}-${String(i + 1).padStart(2, "0")}`));
  const P = makePaper(30), o = [`<svg viewBox="0 0 ${BG.W} ${BG.H}" aria-hidden="true">`, P.grid];
  for (let k = 0; k < 12; k++) { const lp = P.warp(k + 0.5, 30); o.push(`<text class="bg-month" x="${lp[0].toFixed(1)}" y="${BG.y0 - 30}" text-anchor="middle" ${k === p.month - 1 ? 'style="fill:#0b3563;font-weight:700"' : ""}>${esc(I.monthShort(k + 1).toUpperCase())}</text>`); }
  ps.forEach((x, k) => {
    if (!x) return; const tm = k + 0.5;
    if (x.ru) o.push(`<path d="${P.arcLine(tm, 0, Math.min(30, x.ru))}" fill="none" stroke="#A81D30" stroke-width="34"/>`);
    if (x.ua) o.push(`<path d="${P.arcLine(tm, x.ru, Math.min(30, x.total))}" fill="none" stroke="#F8C828" stroke-width="34"/>`);
    const tp = P.warp(tm, Math.min(30, x.total)); o.push(`<text class="bg-n" x="${tp[0].toFixed(1)}" y="${(tp[1] - 14).toFixed(1)}" text-anchor="middle" style="font-size:24px${x.id === p.id ? ";fill:#166cc9" : ""}">${x.total}</text>`);
  });
  o.push("</svg>"); return o.join("");
}

function slides() {
  const p = current(), uk = I.lang === "uk", pv = prevPeriod(p), full = p.completeness === "full", lbl = I.periodLabel(p);
  const head = (i, dark) => `<div class="sl-top ${dark ? "dark" : ""}"><span class="sl-logo">${LOGO}</span><span class="sl-k">${esc(I.t.project)}<b class="sl-pill">${esc(lbl)}</b></span><span class="sl-n">${String(i + 1).padStart(2, "0")} / 0${N}</span></div>`;
  const pr = p.total ? Math.round((p.ru / p.total) * 100) : 0;
  const d = pv ? p.total - pv.total : 0, pc = pv ? pctChange(pv.total, p.total) : null;
  const diff = pv ? I.t.diff(Math.abs(d), I.caseWord(Math.abs(d)), d > 0, I.periodLoc(pv, p.year)) : "";
  const counts = full ? Object.entries(p.counts).sort((a, b) => b[1] - a[1]) : [];
  const maxC = Math.max(1, ...counts.map((c) => c[1]));
  const plate = (side) => { const rows = counts.filter(([k]) => D.data.categories[k].side === side); return `<div class="bp ${side}"><div class="bp-h"><span>${esc(sideName(side, true))}</span><b class="num">${p[side]}</b></div>${rows.map(([k, v]) => `<div class="bp-r"><span class="bp-i">${ICONS[iconFor(k)] || ""}</span><span class="bp-nm">${esc(catName(k))}</span><span class="bp-b"><i style="width:${(v / maxC) * 100}%"></i></span><b class="num">${v}</b></div>`).join("") || `<p class="bp-nm">${esc(I.t.struct.none)}</p>`}</div>`; };
  const cs = full ? casesFor([p.id]).filter((c) => c.side !== "cr") : [];
  const picks = [], seen = new Set();
  counts.forEach(([k]) => { const c = cs.find((x) => x.cat === k && !seen.has(x.id)); if (c && picks.length < 4) { picks.push(c); seen.add(c.id); } });
  const rd = full ? regionData([p], "all") : null;
  const regs = rd ? Object.entries(rd.reg).sort((a, b) => b[1].t - a[1].t).slice(0, 5) : [];
  const ys = fullYearPeriods(), ytd = ys.reduce((a, x) => a + x.total, 0);
  const S = [
    { cls: "blue", notes: uk ? `У ${I.monthLoc(p.month)} ${p.year} року ІМІ зафіксував ${p.total} ${I.violShort(p.total)} свободи слова. ${diff}.` : `In ${I.monthNom(p.month)} ${p.year} IMI recorded ${p.total} press freedom violations. ${diff}.`,
      html: `${head(0, true)}<div class="s1"><div class="s1-l"><span class="sl-tag">${esc(I.t.project)}</span><p class="s1-m">${esc(lbl)}</p><p class="s1-n num">${I.n(p.total)}</p><p class="s1-w">${esc(I.viol(p.total))}</p>${pv ? `<p class="s1-d">${esc(diff)}</p>` : ""}</div><div class="s1-dial"><div class="dial" data-dial="1"></div></div><div class="s1-shade"></div></div>` },
    { cls: "paper", notes: uk ? `Росія відповідальна за ${p.ru} ${I.pl(p.ru, ["випадок", "випадки", "випадків"])} (${pr}%), українська сторона — за ${p.ua} (${100 - pr}%).` : `Russia is responsible for ${p.ru} ${I.w("case", p.ru)} (${pr}%), Ukrainian actors for ${p.ua} (${100 - pr}%).`,
      html: `${head(1)}<div class="s2"><h2 class="sl-h">${esc(I.t.brief.titles[1])}</h2><div class="s2-cards"><div class="s2-c ru" style="flex-grow:${Math.max(p.ru, 2)}"><b class="num">${I.n(p.ru)}</b><span>${esc(sideCount("ru", p.ru))}</span><em>${pr}%</em></div><div class="s2-c ua" style="flex-grow:${Math.max(p.ua, 2)}"><b class="num">${I.n(p.ua)}</b><span>${esc(sideCount("ua", p.ua))}</span><em>${100 - pr}%</em></div></div></div>` },
    { cls: "white", notes: uk ? `З початку ${p.year} року — ${ytd} ${I.violShort(ytd)}. На стрічці барографа кожен місяць — окрема дуга.` : `Since the start of ${p.year}: ${ytd} ${I.w("violation", ytd)}. Each arc on the barograph drum is one month.`,
      html: `${head(2)}<div class="s3"><h2 class="sl-h">${esc(uk ? `${p.year}: ${ytd} ${I.violShort(ytd)} за ${ys.length} ${I.pl(ys.length, ["місяць", "місяці", "місяців"])}` : `${p.year}: ${ytd} ${I.w("violation", ytd)} in ${ys.length} ${ys.length === 1 ? "month" : "months"}`)}</h2><div class="s3-drum">${drum(p)}</div></div>` },
    { cls: "white", notes: full ? (uk ? `Найчастіше: ${catName(counts[0][0]).toLowerCase()} (${counts[0][1]}).` : `Most frequent: ${catName(counts[0][0])} (${counts[0][1]}).`) : I.t.partial,
      html: `${head(3)}<div class="s4"><h2 class="sl-h">${esc(I.t.brief.titles[3])}</h2>${full ? `<div class="s4-g">${plate("ru")}${plate("ua")}</div>` : `<p class="sl-p">${esc(I.t.partial)}</p>`}</div>` },
    { cls: "white", notes: regs.length ? (uk ? `Найбільше випадків: ${regs.slice(0, 3).map(([n, r]) => `${regionName(n)} — ${r.t}`).join(", ")}.` : `Most cases: ${regs.slice(0, 3).map(([n, r]) => `${regionName(n)}: ${r.t}`).join(", ")}.`) : "",
      html: `${head(4)}<div class="s5"><div class="s5-map">${full ? mapSVG(rd, { view: "iso", ids: "bm" }) : ""}</div><div class="s5-r"><h2 class="sl-h">${esc(I.t.brief.titles[4])}</h2>${regs.map(([n, r], i) => `<div class="s5-row"><span class="s5-k">${i + 1}</span><span>${esc(regionName(n, true))}</span><b class="num">${r.t}</b></div>`).join("")}${rd && rd.unplaced ? `<p class="sl-p sm">${esc(I.t.map.unplaced(rd.unplaced))}</p>` : ""}</div></div>` },
    { cls: "paper", notes: uk ? "Кілька задокументованих випадків місяця. Повні описи — у звіті ІМІ." : "Some documented cases of the month. Full descriptions are in IMI's report.",
      html: `${head(5)}<div class="s6"><h2 class="sl-h">${esc(I.t.brief.titles[5])}</h2><div class="s6-g">${picks.map((c) => `<article class="s6-c"><div class="s6-t"><span class="s6-d">${esc(I.dateShort(c.eventDate))}</span><span class="s6-s ${c.side}">${esc(catName(c.cat))}</span></div><h3>${esc(c.media || catName(c.cat))}</h3><p>${esc(c.text)}</p>${place(c) ? `<p class="s6-p">${esc(place(c))}</p>` : ""}</article>`).join("") || `<p class="sl-p">${esc(I.t.partial)}</p>`}</div></div>` },
    { cls: "blue", notes: pv ? `${diff}. ${I.t.diffNote}` : "",
      html: `${head(6, true)}<div class="s7">${pv ? `<h2 class="sl-h">${esc(I.t.brief.titles[6])}</h2><div class="s7-g">${[pv, p].map((x, i) => `<div class="s7-c ${i ? "cur" : ""}"><span class="s7-m">${esc(I.periodLabel(x))}</span><b class="num">${x.total}</b><div class="s7-bar"><i class="r" style="flex-grow:${x.ru}"></i><i class="u" style="flex-grow:${x.ua}"></i></div><span class="s7-s">${esc(sideName("ru"))} ${x.ru}<br>${esc(sideName("ua"))} ${x.ua}</span></div>`).join(`<span class="s7-arrow">→</span>`)}</div><p class="s7-d">${esc(diff)}${pc !== null && d ? ` (${d > 0 ? "+" : "−"}${Math.abs(pc)}%)` : ""}</p><p class="s7-n">${esc(I.t.diffNote)}</p>` : ""}</div>` },
    { cls: "navy", notes: uk ? "Дані — щомісячні звіти Інституту масової інформації. Цитуючи, посилайтеся на ІМІ." : "Data from IMI's monthly reports. Please credit IMI when citing.",
      html: `${head(7, true)}<div class="s8"><h2 class="sl-h">${esc(I.t.brief.titles[7])}</h2><div class="s8-g"><ul><li>${esc(I.t.footer.about)}</li><li>${esc(D.data.discrepancies.find((x) => x.id === "crimea")[uk ? "uk" : "en"])}</li><li>${esc(D.data.discrepancies.find((x) => x.id === "memorial")[uk ? "uk" : "en"])}</li></ul><div class="s8-src"><p>${esc(uk ? "Звіт за місяць" : "Monthly report")}</p><b>${esc((p.url || D.data.meta.source).replace("https://", ""))}</b><p>${esc(I.t.footer.method)}</p><b>${esc(D.data.meta.methodology.replace("https://", ""))}</b><p>${esc(I.t.footer.updated)}: ${esc(I.date(D.data.meta.dataUpdated))}</p></div></div><p class="s8-big">imi.org.ua</p></div>` }
  ];
  return S;
}

function build() {
  const S = slides();
  root.querySelector(".brief-stage").innerHTML = S.map((s, i) => `<section class="slide ${s.cls}" aria-roledescription="${esc(I.t.brief.slide)}" aria-label="${esc(I.t.brief.titles[i])}" data-i="${i}"><div class="sl-in">${s.html}</div></section>`).join("");
  root.querySelector(".brief-notes").innerHTML = S.map((s, i) => `<p data-i="${i}">${esc(s.notes || "")}</p>`).join("");
  dials = $$(".slide [data-dial]", root).map((el, j) => { const d = createDial(el, { prefix: "bd" + j, max: D.data.meta.scaleMax, title: I.lang === "en" ? "FREEDOM OF SPEECH BAROMETER" : "БАРОМЕТР СВОБОДИ СЛОВА" }); return d; });
  $(".brief-month", root).innerHTML = periods().filter((x) => x.ru != null && x.ua != null).slice().reverse().map((x) => `<option value="${x.id}" ${x.id === current().id ? "selected" : ""}>${esc(I.periodLabel(x))}</option>`).join("");
  $$(".brief-lang button", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I.lang)));
  buildOverview();
  show(idx, true);
}
function buildOverview() {
  const ov = $(".brief-ov", root);
  ov.innerHTML = $$(".slide", root).map((s, i) => `<button type="button" class="ov-i" data-go="${i}" aria-label="${esc(I.t.brief.slide)} ${i + 1}: ${esc(I.t.brief.titles[i])}"><span class="ov-s">${s.outerHTML.replace(/ id="[^"]*"/g, "").replace('class="slide', 'class="slide on')}</span><span class="ov-c">${i + 1}. ${esc(I.t.brief.titles[i])}</span></button>`).join("");
  $$(".ov-i .dial", ov).forEach((el, j) => createDial(el, { prefix: "ov" + j, max: D.data.meta.scaleMax }).set(current(), false));
  $$(".ov-i", ov).forEach((b) => b.addEventListener("click", () => { toggleOverview(false); show(+b.dataset.go); }));
}
function show(i, instant) {
  idx = Math.max(0, Math.min(N - 1, i));
  $$(".brief-stage .slide", root).forEach((s, j) => { s.classList.toggle("on", j === idx); s.toggleAttribute("aria-hidden", j !== idx); s.inert = j !== idx; });
  $(".brief-pos", root).textContent = `${idx + 1} / ${N}`;
  $(".brief-prog i", root).style.width = ((idx + 1) / N) * 100 + "%";
  $$(".brief-notes p", root).forEach((p) => (p.hidden = +p.dataset.i !== idx));
  $("#brief-live", root).textContent = `${I.t.brief.slide} ${idx + 1} ${I.t.brief.of} ${N}: ${I.t.brief.titles[idx]}`;
  if (idx === 0 && dials[0]) dials[0].set(current(), !instant);
  writeURL({ briefing: idx + 1 });
}
function toggleOverview(on = !overview) { overview = on; root.classList.toggle("ov", on); $("[data-a=ov]", root).setAttribute("aria-pressed", String(on)); if (on) $$(".ov-i", root)[idx]?.focus(); }
function toggleNotes(on = !notesOn) { notesOn = on; root.classList.toggle("notes", on); $("[data-a=notes]", root).setAttribute("aria-pressed", String(on)); }
function close() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  document.removeEventListener("keydown", onKey, true); clearInterval(timer.iv);
  root?.remove(); root = null; document.body.style.overflow = ""; writeURL();
  $("#open-briefing")?.focus();
}
function onKey(e) {
  if (!root) return;
  if (e.target.closest("select")) return;
  const k = e.key;
  if (["ArrowRight", "PageDown", " "].includes(k)) { e.preventDefault(); show(idx + 1); }
  else if (["ArrowLeft", "PageUp"].includes(k)) { e.preventDefault(); show(idx - 1); }
  else if (k === "Home") show(0); else if (k === "End") show(N - 1);
  else if (k === "Escape") { e.preventDefault(); if (overview) toggleOverview(false); else if (!document.fullscreenElement) close(); }
  else if (k === "f" || k === "F" || k === "а" || k === "А") fs();
  else if (k === "o" || k === "O" || k === "g" || k === "щ") toggleOverview();
  else if (k === "n" || k === "N" || k === "т") toggleNotes();
  wake();
}
function fs() { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.().catch(() => {}); }
function wake() { root?.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => root && !overview && root.classList.add("idle"), 2800); }
function tick() { const s = Math.floor((Date.now() - timer.t0) / 1000); const el = $(".brief-time b", root); if (el) el.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }

export function openBriefing(start = 1) {
  if (root) return;
  // брифінг будується на поділі за сторонами; для місяців без поділу (до 2022 року) відкриваємо останній звіт
  { const c = current(); if (c.ru == null || c.ua == null) setState({ m: [...periods()].reverse().find((x) => x.completeness === "full").id }); }
  idx = Math.max(0, Math.min(N - 1, start - 1));
  const t = I.t.brief, uk = I.lang === "uk";
  root = h("div", { class: "brief", role: "dialog", "aria-modal": "true", "aria-label": I.t.briefing });
  root.innerHTML = `<div class="brief-bar"><span class="bb-logo">${LOGO}</span><span class="bb-t">${esc(I.t.briefing)}</span>
      <label class="select dark"><span class="sr">${esc(I.t.scope.label)}</span><select class="brief-month"></select>${ICON.chevD}</label>
      <div class="brief-lang" role="group" aria-label="${esc(I.t.lang)}"><button type="button" data-lang="uk">UA</button><button type="button" data-lang="en">EN</button></div>
      <span class="brief-time" title="${uk ? "Час виступу" : "Talk time"}">${ICON.clock}<b>00:00</b></span><span class="bb-sp"></span>
      <button type="button" class="bb" data-a="ov" aria-pressed="false" title="O">${ICON.grid}<span>${uk ? "Огляд" : "Overview"}</span></button>
      <button type="button" class="bb" data-a="notes" aria-pressed="false" title="N">${ICON.notes}<span>${uk ? "Нотатки" : "Notes"}</span></button>
      <button type="button" class="bb" data-a="fs" title="F">${ICON.full}<span>${esc(t.full)}</span></button>
      <button type="button" class="bb x" data-a="exit" aria-label="${esc(t.exit)}">${ICON.close}</button></div>
    <div class="brief-stage-wrap"><div class="brief-stage"></div></div>
    <div class="brief-ov" role="list"></div>
    <div class="brief-notes" aria-live="polite"></div>
    <div class="brief-ui"><button type="button" class="nav-b" data-a="prev" aria-label="${esc(t.prev)}">${ICON.chevL}</button><span class="brief-pos"></span><button type="button" class="nav-b" data-a="next" aria-label="${esc(t.next)}">${ICON.chevR}</button></div>
    <div class="brief-prog" aria-hidden="true"><i></i></div><p class="sr" aria-live="polite" id="brief-live"></p>`;
  document.getElementById("overlay-root").append(root);
  document.body.style.overflow = "hidden";
  root.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "prev") show(idx - 1); if (a === "next") show(idx + 1); if (a === "exit") close(); if (a === "fs") fs();
    if (a === "ov") toggleOverview(); if (a === "notes") toggleNotes();
    const lb = e.target.closest(".brief-lang [data-lang]"); if (lb) setState({ lang: lb.dataset.lang });
  });
  $(".brief-month", root).addEventListener("change", (e) => setState({ m: e.target.value }));
  root.addEventListener("pointermove", wake);
  document.addEventListener("keydown", onKey, true);
  timer.t0 = Date.now(); timer.iv = setInterval(tick, 1000);
  build(); wake();
  $("[data-a=next]", root).focus();
}
onChange((ch) => { if (root && (ch.includes("m") || ch.includes("lang"))) build(); });
