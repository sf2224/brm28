// Порівняння двох періодів на реальних даних.
import { $, $$, h, esc, I, D, current, prevPeriod, period, periods, samePeriodLastYear, catName, sideName, regionName, casesFor, pctChange, ICON, copyText, toast, shareURL, state } from "./core.js";
import { openDialog } from "./ui.js";

export function openCompare(param) {
  let [a, b] = (param || "").split("~");
  const cur = current();
  if (!period(b)) b = cur.id;
  if (!period(a)) a = (prevPeriod(period(b)) || period(b)).id;
  const t = I.t.compareT;
  const opts = (sel) => periods().slice().reverse().map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(I.periodLabel(p))}</option>`).join("");
  const body = h("div");
  body.innerHTML = `<div class="cmp-pick">
      <div class="field"><label for="cmp-a">${esc(t.a)}</label><span class="select"><select id="cmp-a">${opts(a)}</select>${ICON.chevD}</span></div>
      <span aria-hidden="true" style="padding-bottom:12px;font-size:20px">↔</span>
      <div class="field"><label for="cmp-b">${esc(t.b)}</label><span class="select"><select id="cmp-b">${opts(b)}</select>${ICON.chevD}</span></div>
      <button type="button" class="btn" id="cmp-prev">${esc(I.lang === "uk" ? "Попередній місяць" : "Previous month")}</button>
      <button type="button" class="btn" id="cmp-ly">${esc(t.sameLastYear)}</button>
      <button type="button" class="btn" id="cmp-link" aria-label="${esc(I.t.period.share)}">${ICON.link}</button></div>
    <div id="cmp-out" aria-live="polite"></div>`;
  openDialog(t.title, body, { wide: true });
  const draw = () => render($("#cmp-a").value, $("#cmp-b").value);
  $("#cmp-a").addEventListener("change", draw);
  $("#cmp-b").addEventListener("change", draw);
  $("#cmp-prev").addEventListener("click", () => { const pb = period($("#cmp-b").value), pa = prevPeriod(pb); if (pa) { $("#cmp-a").value = pa.id; draw(); } });
  $("#cmp-ly").addEventListener("click", () => { const pb = period($("#cmp-b").value), pa = samePeriodLastYear(pb); if (pa) { $("#cmp-a").value = pa.id; draw(); } });
  $("#cmp-link").addEventListener("click", async () => { if (await copyText(shareURL({ ...(state.lang !== "uk" ? { lang: state.lang } : {}), compare: `${$("#cmp-a").value}~${$("#cmp-b").value}` }))) toast(I.t.period.copied); });
  draw();
}

function render(ia, ib) {
  const t = I.t.compareT, A = period(ia), B = period(ib);
  const delta = (x, y) => {
    const d = y - x, pc = pctChange(x, y);
    return `<span class="d"><b>${d > 0 ? "+" : d < 0 ? "−" : "±"}${I.n(Math.abs(d))}</b> · ${pc === null ? esc(t.noPct) : `${pc > 0 ? "+" : pc < 0 ? "−" : ""}${I.pct(Math.abs(pc))}%`}</span>`;
  };
  const cell = (label, key, cls) => `<div class="${cls}"><p class="k">${esc(label)}</p><span class="num">${I.n(A[key])} → ${I.n(B[key])}</span>${delta(A[key], B[key])}</div>`;
  let html = `<div class="cmp-cards">${cell(t.total, "total", "")}${cell(sideName("ru"), "ru", "ru")}${cell(sideName("ua"), "ua", "ua")}</div>`;
  if (A.completeness !== "full" || B.completeness !== "full") {
    html += `<p class="cmp-warn">${esc(t.warn)}</p>`;
  } else {
    const keys = [...new Set([...Object.keys(A.counts), ...Object.keys(B.counts)])];
    const rows = keys.map((k) => ({ k, a: A.counts[k] || 0, b: B.counts[k] || 0 })).map((r) => ({ ...r, d: r.b - r.a })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d) || y.b - x.b);
    const big = rows.filter((r) => r.d !== 0).slice(0, 3);
    html += `<div class="cmp-sec"><h3>${esc(t.biggest)}</h3><ul class="cmp-big">${big.map((r) => `<li><b>${r.d > 0 ? "+" : "−"}${I.n(Math.abs(r.d))}</b>${esc(catName(r.k))}<br><span class="note">${esc(sideName(D.data.categories[r.k].side))}: ${I.n(r.a)} → ${I.n(r.b)}</span></li>`).join("") || `<li>${I.lang === "uk" ? "Змін немає" : "No changes"}</li>`}</ul></div>`;
    html += `<div class="cmp-sec"><h3>${esc(t.cats)}</h3><div class="tbl-wrap"><table class="t"><thead><tr><th>${esc(I.t.table.cat)}</th><th>${esc(I.t.table.side)}</th><th class="n">${esc(I.periodLabel(A))}</th><th class="n">${esc(I.periodLabel(B))}</th><th class="n">${esc(t.diff)}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(catName(r.k))}</td><td>${esc(sideName(D.data.categories[r.k].side))}</td><td class="n">${r.a}</td><td class="n">${r.b}</td><td class="n">${r.d > 0 ? "+" : r.d < 0 ? "−" : ""}${Math.abs(r.d)}</td></tr>`).join("")}</tbody></table></div></div>`;
    const reg = (id) => casesFor([id]).reduce((o, c) => { if (c.side !== "cr" && c.region && c.region !== "Росія") o[c.region] = (o[c.region] || 0) + 1; return o; }, {});
    const ra = reg(A.id), rb = reg(B.id);
    const rk = [...new Set([...Object.keys(ra), ...Object.keys(rb)])].map((k) => ({ k, a: ra[k] || 0, b: rb[k] || 0 })).sort((x, y) => y.b + y.a - (x.b + x.a));
    html += `<div class="cmp-sec"><h3>${esc(t.geo)}</h3><div class="tbl-wrap"><table class="t"><thead><tr><th>${esc(I.t.table.region)}</th><th class="n">${esc(I.periodLabel(A))}</th><th class="n">${esc(I.periodLabel(B))}</th><th class="n">${esc(t.diff)}</th></tr></thead><tbody>${rk.map((r) => `<tr><td>${esc(regionName(r.k))}</td><td class="n">${r.a}</td><td class="n">${r.b}</td><td class="n">${r.b - r.a > 0 ? "+" : r.b - r.a < 0 ? "−" : ""}${Math.abs(r.b - r.a)}</td></tr>`).join("")}</tbody></table></div></div>`;
  }
  html += `<p class="note" style="margin-top:16px">${esc(t.method)} ${esc(I.t.diffNote)}</p>`;
  if (A.year !== B.year) { const d = D.data.discrepancies.find((x) => x.id === "2025-sum"); if ([A.year, B.year].includes(2025)) html += `<p class="note" style="margin-top:6px">${esc(I.lang === "en" ? d.en : d.uk)}</p>`; }
  $("#cmp-out").innerHTML = html;
}
