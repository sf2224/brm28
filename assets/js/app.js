// Точка входу: шапка з офіційним логотипом ІМІ, підвал, оркестрація секцій, прямі посилання.
import { $, $$, h, esc, I, D, state, readURL, setState, onChange, loadData, current, latestFull, period, ICON, tween, REDUCED, pageURL } from "./core.js";
import { renderHero, initHeroKeys, alignHero, placeBg } from "./hero.js";
import { renderSummary } from "./summary.js";
import { renderDynamics, runPen } from "./barograph.js";
import { renderStructure } from "./structure.js";
import { renderMap } from "./map.js";
import { renderCases, setFocusCase } from "./cases.js";
import { renderArchive } from "./archive-preview.js";
import { LOGO, applyShellI18n, initShell, renderFooter, openCite, shellOnError } from "./shell.js";

function applyI18n() {
  applyShellI18n();
  document.title = `${I.t.project} — ${I.t.publisher}`;
  $("#tools-btn").innerHTML = `${ICON.dots}<span class="sr">${esc(I.t.tools)}</span>`;
  $("#open-briefing").innerHTML = `${ICON.play}<span>${esc(I.t.briefing)}</span>`;
  const uk = I.lang === "uk", tl = I.t.toolsList, q = state.lang !== "uk" ? { lang: state.lang } : {};
  const item = (k, ic, title, sub) => `<button type="button" role="menuitem" data-tool="${k}"><span class="ic">${ic}</span><span>${esc(title)}<small>${esc(sub)}</small></span></button>`;
  const link = (href, ic, title, sub) => `<a role="menuitem" href="${esc(href)}"><span class="ic">${ic}</span><span>${esc(title)}<small>${esc(sub)}</small></span></a>`;
  $("#tools-menu").innerHTML = item("briefing", ICON.play, I.t.briefing, uk ? "Слайди для виступу" : "Slides for a talk")
    + link(pageURL("compare/", q), ICON.compare, tl.compare, uk ? "Два періоди поруч" : "Two periods side by side")
    + link(pageURL("explore/", q), ICON.search, tl.research, uk ? "Фільтри й таблиця випадків" : "Filters and a table of cases")
    + item("timemachine", ICON.clock, uk ? "Архів Барометра" : "Barometer Archive", uk ? "Моніторинг з 1998 року" : "Monitoring since 1998")
    + `<hr>` + item("cite", ICON.copy, tl.cite, uk ? "Готовий текст із джерелом" : "Ready-made text with source");
  $$("#tools-menu [data-tool]").forEach((b) => b.addEventListener("click", () => { closeMenu(); openTool(b.dataset.tool); }));
}
function openTool(k) {
  if (k === "briefing") import("./briefing.js").then((m) => m.openBriefing());
  if (k === "timemachine") location.href = pageURL("archive/", state.lang !== "uk" ? { lang: state.lang } : {});
  if (k === "cite") openCite(current());
}
function closeMenu(focus) { $("#tools-menu").hidden = true; $("#tools-btn").setAttribute("aria-expanded", "false"); if (focus) $("#tools-btn").focus(); }
function initHeader() {
  $("#tools-btn").addEventListener("click", () => { const m = $("#tools-menu"), open = m.hidden; m.hidden = !open; $("#tools-btn").setAttribute("aria-expanded", String(open)); if (open) $("#tools-menu [role=menuitem]").focus(); });
  $("#tools-menu").addEventListener("keydown", (e) => {
    const items = $$("#tools-menu [role=menuitem]"), i = items.indexOf(document.activeElement);
    if (e.key === "Escape") closeMenu(true);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".menu-wrap")) closeMenu(); });
  $("#open-briefing").addEventListener("click", () => openTool("briefing"));
  $$("#nav a").forEach((a) => a.addEventListener("click", () => { $("#nav").classList.remove("open"); $("#nav-toggle").setAttribute("aria-expanded", "false"); }));
  // активний розділ: останній, чий верх уже вище 45% висоти екрана (працює і при миттєвому стрибку до кінця сторінки)
  const ids = ["barometer", "dynamics", "structure", "map", "cases", "archive"];
  const pick = () => {
    const line = innerHeight * 0.45, atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let cur = ids[0];
    ids.forEach((id) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) cur = id; });
    if (atEnd) cur = ids[ids.length - 1];
    $$("#nav a").forEach((a) => { const v = String(a.dataset.nav === cur); if (a.getAttribute("aria-current") !== v) a.setAttribute("aria-current", v); });
  };
  const spy = new IntersectionObserver(pick, { rootMargin: "-45% 0px -54% 0px" });
  pick();
  ids.forEach((id) => spy.observe(document.getElementById(id)));
}

let io = null;
function reveal() {
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el); el.classList.add("in");
    if (el.id === "drum") runPen();
    // лічильник у картці «Рік у цифрах»: ширину числа фіксуємо на час анімації, тож зміна цифр не перераховує сторінку
    const n = el.querySelector?.(".n[data-to]");
    if (n && !REDUCED && !n.dataset.ran) {
      n.dataset.ran = 1; n.style.minWidth = n.getBoundingClientRect().width + "px"; n.dataset.v = 0;
      tween(n, +n.dataset.to, 1100); setTimeout(() => { n.style.minWidth = ""; }, 1200);
    }
  }), { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
  $$(".reveal, #drum").forEach((el) => io.observe(el));
}

function renderAll() {
  applyI18n();
  renderHero(true); renderSummary(); renderDynamics(); renderStructure(); renderMap(); renderCases(); renderArchive(); renderFooter({ onCite: () => openCite(current()) });
  reveal();
}
onChange((changed) => {
  if (changed.includes("lang")) { renderAll(); return; }
  const has = (...k) => k.some((x) => changed.includes(x));
  if (has("m")) { renderHero(false); renderDynamics(); runPen(); }
  if (has("m", "scope", "smode", "cat")) renderStructure();
  if (has("m", "scope", "mmode", "mview", "reg")) renderMap();
  if (has("m", "scope", "side", "cat", "reg", "q", "med", "view", "tlo")) renderCases();
  if (has("bmode", "bf")) { renderDynamics(); runPen(); }
});

/** Старі посилання (?compare=A~B, ?research=1, ?studio=1) ведуть на нові сторінки або тихо прибираються */
function legacyRedirect(u) {
  const lang = u.get("lang") === "en" ? { lang: "en" } : {};
  if (u.has("compare")) { const [a, b] = (u.get("compare") || "").split("~"); location.replace(pageURL("compare/", { a, b, ...lang })); return true; }
  if (u.has("research")) { location.replace(pageURL("explore/", { from: u.get("rf"), to: u.get("rt"), side: u.get("rs"), cat: u.get("rc"), reg: u.get("rr"), q: u.get("rq"), ...lang })); return true; }
  if (u.has("studio")) { u.delete("studio"); history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : "") + location.hash); }
  return false;
}

async function boot() {
  const u = readURL();
  if (legacyRedirect(u)) return;
  // без даних не показуємо число з розмітки сторінки: воно могло застаріти
  try { await loadData(); } catch (e) { $$("#barometer, #summary, #dynamics, #structure, #map, #cases, #archive, #open-briefing, #tools-btn").forEach((el) => el.setAttribute("hidden", "")); $("#main").insertAdjacentHTML("afterbegin", `<p class="empty" role="alert" style="margin:24px">${esc(I.t.error)}</p>`); shellOnError(); return; }
  if (!period(state.m)) state.m = latestFull().id;
  if (u.get("case")) { const c = D.data.cases.find((x) => x.id === u.get("case")); if (c) { state.m = c.period; state.scope = "month"; setFocusCase(c.id); } }
  initShell(); initHeader();
  renderAll();
  initHeroKeys();
  // вирівнювання числа залежить від метрик шрифту: повторюємо, коли шрифти завантажились і коли змінилась ширина
  document.fonts?.ready.then(alignHero);
  let rz = 0; addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { alignHero(); placeBg(); }); }, { passive: true });
  if (u.has("briefing")) import("./briefing.js").then((m) => m.openBriefing(+u.get("briefing") || 1));
  if (location.hash && !u.get("case")) document.querySelector(location.hash)?.scrollIntoView();
}
if (window.d3 || document.readyState !== "loading") boot(); else addEventListener("DOMContentLoaded", boot);
