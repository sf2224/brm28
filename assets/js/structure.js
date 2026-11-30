// Структура порушень: дві кольорові плашки (Росія / українська сторона) з горизонтальними смугами.
import { $, $$, esc, I, D, state, setState, current, currentYear, scopePeriods, scopeLabel, countsFor, sumBy, catName, sideName, casesFor, REDUCED } from "./core.js";

export function scopeControl() {
  return `<div class="toggle" role="group" aria-label="${esc(I.t.scope.label)}"><button type="button" data-scope="month" aria-pressed="${state.scope === "month"}">${esc(I.periodLabel(current()))}</button><button type="button" data-scope="year" aria-pressed="${state.scope === "year"}">${esc(I.t.scope.year(currentYear()))}</button></div>`;
}
export function bindScope(root) { $$("[data-scope]", root).forEach((b) => b.addEventListener("click", () => setState({ scope: b.dataset.scope }))); }
export function partialEmpty() {
  const p = current(), uk = I.lang === "uk";
  // для місяців з архіву (2017–2024) у базі лише загальні числа; деталі — в оригінальному звіті
  const msg = p.era === "history"
    ? (uk ? "Для цього місяця в базі є лише загальна кількість. Категорії, регіони й описи випадків є в оригінальному звіті ІМІ." : "For this month the database holds the total only. Categories, regions and case descriptions are in IMI's original report.")
    : I.t.partial;
  const rep = p.era === "history" && p.url ? ` <a href="${esc(p.url)}" target="_blank" rel="noopener">${uk ? "Відкрити звіт" : "Open the report"}</a>` : "";
  return `<div class="empty">${esc(msg)}${rep}<br><button type="button" class="btn" data-scope="year">${esc(I.t.scope.year(currentYear()))}</button></div>`;
}

export function renderStructure() {
  const t = I.t.struct, ps = scopePeriods(), uk = I.lang === "uk";
  const head = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(I.t.nav.structure)}</span><span class="tag out">${esc(scopeLabel())}</span></div><h2 class="h2" id="struct-title">${uk ? `Структура <span class="hl">порушень</span>` : `Structure of <span class="hl">violations</span>`}</h2><p class="lead">${esc(t.filterHint)}.</p></div>
    <div class="controls">${scopeControl()}<div class="toggle" role="group" aria-label="${esc(t.count)} / ${esc(t.share)}"><button type="button" data-smode="count" aria-pressed="${state.smode === "count"}">${esc(t.count)}</button><button type="button" data-smode="share" aria-pressed="${state.smode === "share"}">${esc(t.share)}</button></div></div></div>`;
  if (!ps.length) { $("#structure").innerHTML = head + partialEmpty(); bind(); return; }
  const counts = countsFor(ps), total = sumBy(ps, "total"), max = Math.max(1, ...Object.values(counts));
  const crimea = casesFor(ps.map((p) => p.id)).filter((c) => c.side === "cr").length;
  const plate = (side) => {
    const keys = Object.keys(counts).filter((k) => D.data.categories[k].side === side && counts[k] > 0).sort((a, b) => counts[b] - counts[a] || catName(a).localeCompare(catName(b), I.loc));
    const sum = sumBy(ps, side);
    const rows = keys.map((k) => {
      // довжина смуги в обох режимах — кількість випадків в одній шкалі для обох сторін; режим змінює лише підпис
      const v = counts[k], share = total ? (v / total) * 100 : 0, w = (v / max) * 100;
      return `<li><button type="button" class="st-row" data-cat="${k}" aria-pressed="${state.cat === k}" aria-label="${esc(catName(k))}: ${v} (${I.pct(share)}%). ${esc(I.t.openCases)}">
        <span class="nm">${esc(catName(k))}</span><span class="vl num">${state.smode === "share" ? I.pct(share) + "%" : I.n(v)}</span>
        <span class="br" aria-hidden="true"><i data-w="${w.toFixed(1)}"></i></span><span class="sb">${state.smode === "share" ? `${I.n(v)} ${esc(I.caseWord(v))}` : `${I.pct(share)}% ${uk ? `від усіх ${I.n(total)}` : `of all ${I.n(total)}`}`}</span></button></li>`;
    }).join("");
    return `<div class="st-plate ${side}"><header><h3>${esc(sideName(side, true))}</h3><span class="num">${I.n(sum)}</span></header><ul>${rows || `<li class="st-none">${esc(t.none)}</li>`}</ul></div>`;
  };
  $("#structure").innerHTML = head + `<p class="scope-line">${esc(I.t.scope.label)}: <b class="sc-pill">${esc(scopeLabel())}</b><span class="sc-pill light">${I.n(total)} ${esc(I.violShort(total))}</span></p><div class="st-grid light">${plate("ru")}${plate("ua")}</div>
    <p class="st-scale">${esc(uk
      ? `Відсотки — частка від усіх ${I.n(total)} ${I.w("violationGen", total)} за ${scopeLabel().toLowerCase()}. Довжина смуги — кількість випадків, шкала спільна для обох сторін.`
      : `Percentages are shares of all ${I.n(total)} ${I.w("violation", total)} in ${scopeLabel()}. Bar length is the number of cases, on one scale for both sides.`)}</p>
    <div class="st-foot">${crimea ? `<p class="note">${esc(uk ? `Окупований Крим: ${crimea} ${I.caseWord(crimea)}. ІМІ подає їх окремо й не додає до підсумку.` : `Occupied Crimea: ${crimea} ${I.caseWord(crimea)}, listed separately by IMI.`)}</p>` : ""}<p class="note">${esc(uk ? "Назви категорій — як у звітах ІМІ." : "Category names follow IMI's reports.")}</p></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$("#structure .br i").forEach((i) => { i.style.clipPath = `inset(0 ${(100 - +i.dataset.w).toFixed(1)}% 0 0 round 5px)`; })));
  bind();
}
function bind() {
  const root = $("#structure");
  bindScope(root);
  $$("[data-smode]", root).forEach((b) => b.addEventListener("click", () => setState({ smode: b.dataset.smode })));
  $$(".st-row", root).forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.cat;
    setState({ cat: state.cat === k ? "" : k, side: "", reg: "" });
    if (state.cat) document.getElementById("cases").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
  }));
}
