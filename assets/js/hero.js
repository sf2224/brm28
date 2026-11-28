// Перший екран: розділений. Ліворуч число й картки сторін, праворуч хромований барометр.
import { $, $$, h, esc, I, D, state, setState, current, latestFull, prevPeriod, nextPeriod, periods, period, sideName, tween, REDUCED, ICON, copyText, toast, shareURL } from "./core.js";
import { createDial } from "./dial.js";

let dial = null;

function renderPeriod() {
  const p = current(), t = I.t.period, latest = latestFull();
  const prev = prevPeriod(p), next = nextPeriod(p);
  const root = $("#period"); root.innerHTML = "";
  const sw = h("div", { class: "mswitch" });
  sw.append(
    h("button", { type: "button", class: "arr", "aria-label": t.prev + (prev ? ": " + I.periodLabel(prev) : ""), disabled: !prev, onclick: () => prev && go(prev.id) }, ICON.chevL),
    h("button", { type: "button", class: "pm", id: "pmonth", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-label": `${t.choose}. ${I.periodLabel(p)}`, onclick: toggleCal }, `<span>${esc(I.periodLabel(p))}</span>${ICON.cal}`),
    h("button", { type: "button", class: "arr", "aria-label": t.next + (next ? ": " + I.periodLabel(next) : ""), disabled: !next, onclick: () => next && go(next.id) }, ICON.chevR)
  );
  const aux = h("div", { class: "paux" });
  if (p.id !== latest.id) aux.append(h("button", { type: "button", onclick: () => go(latest.id) }, esc(t.latest)));
  aux.append(
    h("button", { type: "button", onclick: () => import("./compare.js").then((m) => m.openCompare()) }, `${ICON.compare}<span>${esc(t.compare)}</span>`),
    h("button", { type: "button", class: "icon", "aria-label": t.share, title: t.share, onclick: async () => { if (await copyText(shareURL({ m: p.id, ...(state.lang !== "uk" ? { lang: state.lang } : {}) }))) toast(t.copied); } }, ICON.link)
  );
  root.append(sw, aux);
}
function go(id) { closeCal(); setState({ m: id }); }

let calYear = null;
function toggleCal() { $("#cal") ? closeCal(true) : openCal(); }
function closeCal(focus) { const c = $("#cal"); if (!c) return; c.remove(); $("#pmonth")?.setAttribute("aria-expanded", "false"); if (focus) $("#pmonth")?.focus(); document.removeEventListener("pointerdown", outside, true); }
function outside(e) { if (!e.target.closest("#cal, #pmonth")) closeCal(); }
function openCal() {
  calYear = current().year;
  const cal = h("div", { class: "cal", id: "cal", role: "dialog", "aria-label": I.t.period.choose });
  $("#period").append(cal); $("#pmonth").setAttribute("aria-expanded", "true");
  drawCal(true);
  document.addEventListener("pointerdown", outside, true);
  cal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.stopPropagation(); closeCal(true); return; }
    const btns = $$(".cal-g button", cal), i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    const mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
    if (mv) { e.preventDefault(); e.stopPropagation(); let j = i + mv; while (btns[j] && btns[j].disabled) j += mv; btns[j]?.focus(); }
  });
}
function drawCal(focusCurrent) {
  const cal = $("#cal"), years = [...new Set(periods().map((x) => x.year))], cur = current(), yi = years.indexOf(calYear);
  cal.innerHTML = "";
  const head = h("div", { class: "cal-y" });
  head.append(
    h("button", { type: "button", "aria-label": String(years[yi - 1] ?? ""), disabled: yi <= 0, onclick: () => { calYear = years[yi - 1]; drawCal(); $(".cal-y button", cal).focus(); } }, ICON.chevL),
    h("b", {}, String(calYear)),
    h("button", { type: "button", "aria-label": String(years[yi + 1] ?? ""), disabled: yi >= years.length - 1, onclick: () => { calYear = years[yi + 1]; drawCal(); $$(".cal-y button", cal)[1].focus(); } }, ICON.chevR)
  );
  const g = h("div", { class: "cal-g" });
  for (let m = 1; m <= 12; m++) {
    const id = `${calYear}-${String(m).padStart(2, "0")}`, x = period(id);
    g.append(h("button", { type: "button", disabled: !x, "aria-current": x && x.id === cur.id ? "true" : false, onclick: () => go(id) },
      `${esc(I.monthNom(m))}<small>${x ? I.n(x.total) + " " + esc(I.violShort(x.total)) : esc(I.t.dyn.notPublished)}</small>`));
  }
  cal.append(head, g, h("p", { class: "cal-note" }, esc(I.lang === "uk" ? "←/→ на першому екрані перемикають місяці" : "←/→ on the first screen switch months")));
  if (focusCurrent) ($(".cal-g button[aria-current=true]", cal) || $(".cal-g button:not(:disabled)", cal))?.focus();
}

function openCases(side) {
  setState({ scope: "month", side, cat: "", reg: "", q: "", med: "" });
  document.getElementById("cases").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
}

export function renderHero(full) {
  const p = current();
  if (full || !dial) dial = createDial($("#dial"), { prefix: "hd", max: D.data.meta.scaleMax, title: I.lang === "en" ? "FREEDOM OF SPEECH BAROMETER" : "БАРОМЕТР СВОБОДИ СЛОВА" });
  $("#hero-tag").textContent = I.t.project;
  renderPeriod();
  tween($("#hero-total"), p.total, 700);
  $("#hero-word").textContent = I.viol(p.total);
  $("#hero-when").textContent = I.t.recordedIn(I.lang === "uk" ? I.monthLoc(p.month) : I.monthNom(p.month), p.year);
  const pv = prevPeriod(p);
  if (pv) {
    const d = p.total - pv.total;
    $("#hero-diff").innerHTML = `<i aria-hidden="true">${d > 0 ? "↑" : d < 0 ? "↓" : "="}</i>${esc(I.t.diff(Math.abs(d), I.caseWord(Math.abs(d)), d > 0, I.periodLoc(pv, p.year)))}`;
  } else $("#hero-diff").innerHTML = "";
  const can = p.completeness === "full";
  const card = (side) => {
    const v = p[side], pc = p.total ? Math.round((v / p.total) * 100) : 0;
    const inner = `<span class="v num">${I.n(v)}</span><span class="l">${esc(sideName(side, true))}</span><span class="p">${esc(I.t.share(I.pct(pc)))}</span>${can && v ? `<span class="gi" aria-hidden="true">${ICON.arrow}</span>` : ""}`;
    return can && v ? `<button type="button" class="scard ${side}" data-side="${side}" style="flex-grow:${Math.max(v, 1)}" aria-label="${esc(sideName(side, true))}: ${v}. ${esc(I.t.openCases)}">${inner}</button>` : `<div class="scard ${side}" style="flex-grow:${Math.max(v, 1)}">${inner}</div>`;
  };
  $("#sides").innerHTML = card("ru") + card("ua");
  $$("#sides [data-side]").forEach((b) => b.addEventListener("click", () => openCases(b.dataset.side)));
  $("#hero-note").textContent = (can ? "" : I.t.partial + " ") + I.t.scaleNote(D.data.meta.scaleMax);
  $("#dial").setAttribute("aria-label", `${I.periodLabel(p)}: ${p.total} ${I.viol(p.total)}. ${sideName("ru")}: ${p.ru}, ${sideName("ua")}: ${p.ua}. ${I.t.scaleNote(D.data.meta.scaleMax)}`);
  dial.set(p, true);
}

export function initHeroKeys() {
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest("input, select, textarea, dialog, .brief, [contenteditable], .tape, .cal")) return;
    if ($("#barometer").getBoundingClientRect().bottom < 160) return;
    const p = current();
    if (e.key === "ArrowLeft" && prevPeriod(p)) { e.preventDefault(); go(prevPeriod(p).id); }
    if (e.key === "ArrowRight" && nextPeriod(p)) { e.preventDefault(); go(nextPeriod(p).id); }
  });
}
