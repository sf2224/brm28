// Перший екран: ліворуч перемикач місяця, число й показники сторін, праворуч хромований барометр.
// Каркас будується один раз; під час перемикання місяця змінюються лише тексти й числа,
// тож геометрія першого екрана не залежить від обраного місяця.
import { $, $$, h, esc, I, D, state, setState, current, latestFull, prevPeriod, nextPeriod, periods, period, sideName, tween, REDUCED, ICON, copyText, toast, shareURL, pageURL } from "./core.js";
import { createDial } from "./dial.js";

let dial = null, built = false;

function buildPeriod() {
  const t = I.t.period, root = $("#period");
  root.innerHTML = "";
  const sw = h("div", { class: "mswitch" });
  sw.append(
    h("button", { type: "button", class: "arr", id: "pprev", onclick: () => { const p = prevPeriod(current()); if (p) go(p.id); } }, ICON.chevL),
    h("button", { type: "button", class: "pm", id: "pmonth", "aria-haspopup": "dialog", "aria-expanded": "false", onclick: toggleCal }, `<span id="pmonth-l"></span>`),
    h("button", { type: "button", class: "arr", id: "pnext", onclick: () => { const p = nextPeriod(current()); if (p) go(p.id); } }, ICON.chevR)
  );
  const aux = h("div", { class: "paux" });
  // Кнопка повернення до актуального місяця має зарезервоване місце: коли вона не потрібна, її сховано без зміни композиції.
  aux.append(
    h("button", { type: "button", class: "latest", id: "plast", onclick: () => go(latestFull().id) }, esc(t.latest)),
    h("a", { class: "pbtn", id: "pcmp", href: pageURL("compare/") }, `${ICON.compare}<span>${esc(t.compare)}</span>`),
    h("button", { type: "button", class: "pbtn icon", id: "pshare", "aria-label": t.share, title: t.share, onclick: async () => { if (await copyText(shareURL({ m: current().id, ...(state.lang !== "uk" ? { lang: state.lang } : {}) }))) toast(t.copied); } }, ICON.link)
  );
  root.append(sw, aux);
}

function updatePeriod() {
  const p = current(), t = I.t.period, latest = latestFull(), prev = prevPeriod(p), next = nextPeriod(p);
  $("#pmonth-l").textContent = I.periodLabel(p);
  $("#pmonth").setAttribute("aria-label", `${t.choose}. ${I.periodLabel(p)}`);
  const pb = $("#pprev"), nb = $("#pnext");
  pb.disabled = !prev; pb.setAttribute("aria-label", t.prev + (prev ? ": " + I.periodLabel(prev) : ""));
  nb.disabled = !next; nb.setAttribute("aria-label", t.next + (next ? ": " + I.periodLabel(next) : ""));
  const lb = $("#plast"), atLatest = p.id === latest.id;
  lb.classList.toggle("off", atLatest); lb.disabled = atLatest; lb.setAttribute("aria-hidden", String(atLatest)); lb.tabIndex = atLatest ? -1 : 0;
  const prevOf = prevPeriod(p) || p;
  $("#pcmp").href = pageURL("compare/", { a: prevOf.id, b: p.id, ...(state.lang !== "uk" ? { lang: state.lang } : {}) });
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

function buildSides() {
  const side = (s) => `<button type="button" class="scard ${s}" data-side="${s}"><span class="v num" data-v="0">0</span><span class="l">${esc(sideName(s, true))}</span><span class="p"></span><span class="gi" aria-hidden="true">${ICON.arrow}</span></button>`;
  $("#sides").innerHTML = side("ru") + side("ua");
  $$("#sides [data-side]").forEach((b) => b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") !== "true") openCases(b.dataset.side); }));
}
function updateSides(p) {
  const can = p.completeness === "full";
  ["ru", "ua"].forEach((s) => {
    const b = $(`#sides [data-side="${s}"]`), v = p[s], pc = p.total ? Math.round((v / p.total) * 100) : 0, live = can && v > 0;
    tween($(".v", b), v, 600);
    $(".p", b).textContent = I.t.share(I.pct(pc));
    b.setAttribute("aria-disabled", String(!live));
    b.classList.toggle("static", !live);
    b.setAttribute("aria-label", `${sideName(s, true)}: ${v}${live ? ". " + I.t.openCases : ""}`);
  });
}

export function renderHero(full) {
  const p = current(), max = D.data.meta.scaleMax;
  if (full || !built) {
    dial = createDial($("#dial"), { prefix: "hd", max, title: I.lang === "en" ? "FREEDOM OF SPEECH BAROMETER" : "БАРОМЕТР СВОБОДИ СЛОВА", overLabel: I.t.overScale });
    buildPeriod(); buildSides(); built = true;
  }
  closeCal();
  updatePeriod();
  $("#hero-total").classList.toggle("w3", p.total >= 100);
  tween($("#hero-total"), p.total, 700);
  $("#hero-word").textContent = I.viol(p.total);
  $("#hero-when").textContent = I.t.recordedIn(I.lang === "uk" ? I.monthLoc(p.month) : I.monthNom(p.month), p.year);
  updateSides(p);
  $("#hero-note").textContent = p.completeness === "full" ? "" : I.t.partial;
  $("#dial").setAttribute("aria-label", `${I.periodLabel(p)}: ${p.total} ${I.viol(p.total)}. ${sideName("ru")}: ${p.ru}, ${sideName("ua")}: ${p.ua}.${p.total > max ? " " + I.t.overScale(max) + "." : ""}`);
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
