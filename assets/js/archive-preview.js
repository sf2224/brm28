// Машина часу: стрічка років 1998–2026 і картка обраного року з чесним станом повноти даних.
import { $, $$, esc, I, D, state, setState, period, periods, currentYear, latestFull, ICON, REDUCED, pageURL } from "./core.js";

let sel = null;
const st = (y) => D.archive.years[y]?.status || "missing";

function yearTotal(y) {
  const ps = periods().filter((p) => p.year === y);
  const yr = D.data.years.find((x) => x.year === y);
  if (yr) return { total: yr.total, ru: yr.ru, ua: yr.ua, partial: !!(yr.note && yr.note !== "за рік"), note: yr.note };
  if (ps.length) return { total: ps.reduce((a, p) => a + p.total, 0), ru: ps.reduce((a, p) => a + p.ru, 0), ua: ps.reduce((a, p) => a + p.ua, 0) };
  return null;
}

export function renderArchive() {
  const A = D.archive, t = I.t.archive, uk = I.lang === "uk";
  if (sel == null) sel = currentYear();
  const years = []; for (let y = A.from; y <= A.to; y++) years.push(y);
  const maxT = Math.max(...years.map((y) => yearTotal(y)?.total || 0), 1);
  const bars = years.map((y) => {
    const s = st(y), tt = yearTotal(y);
    const hgt = tt ? 30 + (tt.total / maxT) * 120 : s === "text" ? 46 : 10;
    return `<button type="button" class="yr ${s} ${tt ? "has" : ""} ${y % 10 === 0 || y === A.from ? "dec" : ""}" data-y="${y}" ${y % 10 === 0 || y === A.from ? `data-dec="${Math.floor(y / 10) * 10}${uk ? "-ті" : "s"}"` : ""} aria-pressed="${y === sel}" aria-label="${y}: ${esc(t.status[s])}${tt ? `, ${tt.total}` : ""}"><span class="t">${tt ? tt.total : ""}</span><span class="bar" style="height:${hgt.toFixed(0)}px"></span><span class="y">${y}</span></button>`;
  }).join("");
  const decs = [...new Set(years.map((y) => Math.floor(y / 10) * 10))];
  $("#archive").innerHTML = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(t.tag)}</span></div><h2 class="h2" id="archive-title">${uk ? `Моніторинг <span class="hl">з 1998 року</span>` : `Monitoring <span class="hl">since 1998</span>`}</h2><p class="lead">${esc(t.lead)}</p></div></div>
    <div class="tape" id="tape"><div class="tape-scroll" id="tape-scroll"><div class="tape-in" role="group" aria-label="${uk ? "Роки моніторингу" : "Monitoring years"}">${bars}</div></div>
      <div class="tape-ctl"><div class="decs">${decs.map((d) => `<button type="button" class="d" data-dec="${d}">${d}${uk ? "-ті" : "s"}</button>`).join("")}</div>
      <div class="arrows"><button type="button" data-step="-1" aria-label="${uk ? "Попередній рік" : "Previous year"}">${ICON.chevL}</button><button type="button" data-step="1" aria-label="${uk ? "Наступний рік" : "Next year"}">${ICON.chevR}</button></div></div></div>
    <div class="arch-legend">${["full", "partial", "summary", "text", "missing"].map((s) => `<span><i class="${s}"></i>${esc(t.status[s])}</span>`).join("")}</div>
    <div class="ycard" id="ycard" aria-live="polite"></div>`;
  const pick = (y, focus) => { sel = Math.max(A.from, Math.min(A.to, y)); $$("#archive .yr").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.y === sel))); card(); const b = $(`#archive .yr[data-y="${sel}"]`); b?.scrollIntoView({ inline: "center", block: "nearest", behavior: REDUCED ? "auto" : "smooth" }); if (focus) b?.focus({ preventScroll: true }); };
  $$("#archive .yr").forEach((b) => b.addEventListener("click", () => pick(+b.dataset.y)));
  $$("#archive [data-dec]").forEach((b) => { if (b.classList.contains("d")) b.addEventListener("click", () => pick(Math.max(A.from, +b.dataset.dec))); });
  $$("#archive [data-step]").forEach((b) => b.addEventListener("click", () => pick(sel + +b.dataset.step)));
  $("#tape").addEventListener("keydown", (e) => {
    const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (m) { e.preventDefault(); pick(sel + m, true); }
    if (e.key === "Home") { e.preventDefault(); pick(A.from, true); } if (e.key === "End") { e.preventDefault(); pick(A.to, true); }
  });
  card();
  requestAnimationFrame(() => { const sc = $("#tape-scroll"), b = $(`#archive .yr[data-y="${sel}"]`); if (sc && b) sc.scrollLeft = b.offsetLeft - sc.clientWidth / 2; });
}

function card() {
  const A = D.archive, t = I.t.archive, uk = I.lang === "uk", y = sel, info = A.years[y] || { status: "missing", reports: [] }, s = info.status, tt = yearTotal(y);
  const ps = periods().filter((p) => p.year === y);
  const mx = Math.max(1, ...ps.map((p) => p.total));
  const months = Array.from({ length: 12 }, (_, i) => {
    const id = `${y}-${String(i + 1).padStart(2, "0")}`, p = period(id), rep = info.reports.find((r) => r.period === id);
    const lab = I.monthShort(i + 1);
    if (p) return `<button type="button" class="mo" data-open="${id}" aria-label="${esc(I.periodLabel(p))}: ${p.total}. ${esc(t.toBarometer)}"><span class="v">${p.total}</span><span class="stk" style="height:${(8 + (p.total / mx) * 110).toFixed(0)}px"><i class="r" style="flex:${p.ru}"></i><i class="u" style="flex:${p.ua}"></i></span><span>${esc(lab)}</span></button>`;
    if (rep) return `<a class="mo" href="${esc(rep.url)}" target="_blank" rel="noopener" aria-label="${esc(I.monthNom(i + 1))} ${y}: ${esc(t.status.text)}"><span class="doc" aria-hidden="true"></span><span>${esc(lab)}</span></a>`;
    return `<span class="mo"><span class="na"></span><span>${esc(lab)}</span></span>`;
  }).join("");
  const desc = info.note ? (uk ? info.note.uk : info.note.en) : t.missingText;
  const infos = Object.entries(A.infographics || {}).filter(([id]) => id.startsWith(String(y))).sort((a, b) => b[0].localeCompare(a[0]));
  const thumbs = infos.map(([id, arr]) => { const im = arr.find((x) => x.lang === I.lang) || arr[0]; return `<a href="${esc(im.src)}" target="_blank" rel="noopener" title="${esc(I.periodLabel(period(id)))}"><img src="${esc(im.src)}" alt="${esc(t.infographic)}: ${esc(I.periodLabel(period(id)))}" loading="lazy" width="300" height="400"></a>`; }).join("");
  const lastP = ps.filter((p) => p.completeness === "full").pop() || ps[ps.length - 1];
  const yr = D.data.years.find((x) => x.year === y);
  $("#ycard").innerHTML = `<div class="main"><div class="yy"><span class="num">${y}</span><span class="st ${s}">${esc(t.status[s])}</span></div>
      <p class="desc">${esc(desc)}</p>
      ${tt ? `<div class="tot"><span><b class="num">${I.n(tt.total)}</b>${esc(I.violShort(tt.total))}${yr && yr.note && yr.note !== "за рік" ? ` · ${esc(uk ? yr.note : "Jan–Oct")}` : ""}</span><span><i style="background:var(--color-ru)"></i>${esc(uk ? "Росія" : "Russia")} ${tt.ru}</span><span><i style="background:var(--color-ua)"></i>${esc(uk ? "Українська сторона" : "Ukrainian actors")} ${tt.ua}</span></div>` : ""}
      <div class="months" aria-label="${uk ? "Місяці" : "Months"}">${months}</div>
      <div class="acts">${lastP ? `<button type="button" class="btn blue" data-open="${lastP.id}">${esc(t.toBarometer)}</button>` : ""}${lastP && y !== currentYear() ? `<button type="button" class="btn" data-cmp="${lastP.id}">${uk ? `Порівняти з ${currentYear()}` : `Compare with ${currentYear()}`}</button>` : ""}<a class="btn" href="${esc(D.data.meta.source)}" target="_blank" rel="noopener">${ICON.ext}${esc(t.archiveLink)}</a></div></div>
    <aside class="side"><h4>${esc(t.infographic)}</h4>${thumbs ? `<div class="${infos.length > 1 ? "thumbs" : ""}">${thumbs}</div>` : `<p>${uk ? "Оригінальну інфографіку за цей рік ще не додано." : "No original infographic added for this year yet."}</p>`}
      <h4>${esc(t.original)}</h4>${info.reports.length ? info.reports.slice().reverse().slice(0, 6).map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${ICON.ext}${esc(r.type === "annual" ? (uk ? `Річний підсумок ${y}` : `Annual summary ${y}`) : period(r.period) ? I.periodLabel(period(r.period)) : r.period.replace("-", " · "))}</a>`).join("") : `<p>${esc(t.missingText)}</p>`}</aside>`;
  $$("#ycard [data-open]").forEach((b) => b.addEventListener("click", () => { setState({ m: b.dataset.open }); document.getElementById("barometer").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); }));
  $$("#ycard [data-cmp]").forEach((b) => b.addEventListener("click", () => { const p = period(b.dataset.cmp); const same = period(`${currentYear()}-${String(p.month).padStart(2, "0")}`) || latestFull(); location.href = pageURL("compare/", { a: p.id, b: same.id, ...(state.lang !== "uk" ? { lang: state.lang } : {}) }); }));
}
