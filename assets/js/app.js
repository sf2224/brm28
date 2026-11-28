// Точка входу: шапка з офіційним логотипом ІМІ, підвал, оркестрація секцій, прямі посилання.
import { $, $$, h, esc, I, D, state, readURL, setState, onChange, loadData, current, latestFull, period, ICON, copyText, toast, dataUpdatedText, tween, REDUCED, currentYear } from "./core.js";
import { renderHero, initHeroKeys } from "./hero.js";
import { renderSummary } from "./summary.js";
import { renderDynamics, runPen } from "./barograph.js";
import { renderStructure } from "./structure.js";
import { renderMap } from "./map.js";
import { renderCases, setFocusCase } from "./cases.js";
import { renderArchive } from "./archive.js";
import { openDialog } from "./ui.js";
import { LOGO_BODY, LOGO_VB } from "./icons.js";

export const LOGO = (label) => `<svg viewBox="${LOGO_VB}" role="img" aria-label="${esc(label)}">${LOGO_BODY}</svg>`;

function applyI18n() {
  document.documentElement.lang = I.lang === "en" ? "en" : "uk";
  document.title = `${I.t.project} — ${I.t.publisher}`;
  $$("[data-i18n]").forEach((el) => { const v = el.dataset.i18n.split(".").reduce((o, k) => o?.[k], I.t); if (typeof v === "string") el.textContent = v; });
  $$("[data-nav]").forEach((a) => { a.textContent = I.t.nav[a.dataset.nav]; });
  $("#nav").setAttribute("aria-label", I.lang === "uk" ? "Розділи" : "Sections");
  $("#brand").innerHTML = LOGO(I.t.publisher);
  $("#brand").setAttribute("aria-label", I.t.publisher);
  $("#lang-switch").setAttribute("aria-label", I.t.lang);
  $$("#lang-switch [data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I.lang)));
  $("#tools-btn").innerHTML = `${ICON.dots}<span class="sr">${esc(I.t.tools)}</span>`;
  $("#nav-toggle").innerHTML = `${ICON.menu}<span class="sr">${esc(I.t.menu)}</span>`;
  $("#open-briefing").innerHTML = `${ICON.play}<span>${esc(I.t.briefing)}</span>`;
  const uk = I.lang === "uk", tl = I.t.toolsList;
  const item = (k, ic, title, sub) => `<button type="button" role="menuitem" data-tool="${k}"><span class="ic">${ic}</span><span>${esc(title)}<small>${esc(sub)}</small></span></button>`;
  $("#tools-menu").innerHTML = item("briefing", ICON.play, I.t.briefing, uk ? "Слайди для виступу" : "Slides for a talk")
    + item("compare", ICON.compare, tl.compare, uk ? "Два місяці поруч" : "Two months side by side")
    + item("studio", ICON.image, tl.studio, uk ? "Картинки для соцмереж" : "Images for social media")
    + item("research", ICON.down, tl.research, uk ? "Таблиця, CSV, JSON" : "Table, CSV, JSON")
    + item("timemachine", ICON.clock, uk ? "Машина часу" : "Time machine", uk ? "Архів з 1996 року" : "Archive since 1996")
    + `<hr>` + item("cite", ICON.copy, tl.cite, uk ? "Готовий текст із джерелом" : "Ready-made text with source")
    + `<a role="menuitem" href="data/barometer.json" download="imi-barometer.json"><span class="ic">${ICON.down}</span><span>${esc(tl.data)}<small>${uk ? "Усі дані сайту" : "All site data"}</small></span></a>`;
  $$("#tools-menu [data-tool]").forEach((b) => b.addEventListener("click", () => { closeMenu(); openTool(b.dataset.tool); }));
}
function openTool(k) {
  if (k === "compare") import("./compare.js").then((m) => m.openCompare());
  if (k === "research") import("./research.js").then((m) => m.openResearch());
  if (k === "studio") import("./studio.js").then((m) => m.openStudio());
  if (k === "briefing") import("./briefing.js").then((m) => m.openBriefing());
  if (k === "timemachine") document.getElementById("archive").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
  if (k === "cite") openCite();
}
function closeMenu(focus) { $("#tools-menu").hidden = true; $("#tools-btn").setAttribute("aria-expanded", "false"); if (focus) $("#tools-btn").focus(); }
function initHeader() {
  $$("#lang-switch [data-lang]").forEach((b) => b.addEventListener("click", () => setState({ lang: b.dataset.lang })));
  $("#tools-btn").addEventListener("click", () => { const m = $("#tools-menu"), open = m.hidden; m.hidden = !open; $("#tools-btn").setAttribute("aria-expanded", String(open)); if (open) $("#tools-menu [role=menuitem]").focus(); });
  $("#tools-menu").addEventListener("keydown", (e) => {
    const items = $$("#tools-menu [role=menuitem]"), i = items.indexOf(document.activeElement);
    if (e.key === "Escape") closeMenu(true);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".menu-wrap")) closeMenu(); if (!e.target.closest("#nav, #nav-toggle")) { $("#nav").classList.remove("open"); $("#nav-toggle").setAttribute("aria-expanded", "false"); } });
  $("#open-briefing").addEventListener("click", () => openTool("briefing"));
  $("#nav-toggle").addEventListener("click", () => { const n = $("#nav"), o = !n.classList.contains("open"); n.classList.toggle("open", o); $("#nav-toggle").setAttribute("aria-expanded", String(o)); });
  $$("#nav a").forEach((a) => a.addEventListener("click", () => { $("#nav").classList.remove("open"); $("#nav-toggle").setAttribute("aria-expanded", "false"); }));
  const spy = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) $$("#nav a").forEach((a) => a.setAttribute("aria-current", String(a.dataset.nav === en.target.id))); }), { rootMargin: "-40% 0px -55% 0px" });
  ["barometer", "dynamics", "structure", "map", "cases", "archive"].forEach((id) => spy.observe(document.getElementById(id)));
}

function openCite() {
  const p = current(), t = I.t.cite, uk = I.lang === "uk";
  const n = uk ? `${p.total} ${I.pl(p.total, ["випадок", "випадки", "випадків"])} порушення свободи слова` : `${p.total} ${I.viol(p.total)}`;
  const txt = t.text(uk ? I.monthLoc(p.month) : I.monthNom(p.month), p.year, n, dataUpdatedText());
  const src = `${I.t.project}, ${I.t.publisher}. ${p.url || D.data.meta.source}`;
  const body = h("div", {}, `<p class="note" style="margin-bottom:12px">${esc(uk ? "Текст сформовано з даних обраного місяця." : "Generated from the selected month's data.")}</p><div class="cite-box">${esc(txt)}</div><p class="note" style="margin:12px 0 16px">${esc(src)}</p><p class="note">${esc(uk ? D.data.meta.licenseNote.uk : D.data.meta.licenseNote.en)}</p><div style="margin-top:18px"><button type="button" class="btn-ink" id="cite-copy">${ICON.copy}${esc(t.copy)}</button></div>`);
  openDialog(t.title, body);
  $("#cite-copy").addEventListener("click", async () => { if (await copyText(txt + " " + src)) toast(t.copied); });
}

function renderFooter() {
  const f = I.t.footer, uk = I.lang === "uk";
  const byYear = {};
  D.data.periods.filter((p) => p.url).forEach((p) => (byYear[p.year] ||= []).push(p));
  $("#footer").innerHTML = `<div class="ft-grid">
      <div><div class="ft-brand">${LOGO(I.t.publisher)}</div><p class="ft-about">${esc(f.about)}</p></div>
      <div class="ft-col"><h3>${esc(f.research)}</h3><ul><li><a href="./">${esc(f.projects.barometer)}</a></li><li><a href="https://psv98.github.io/rs/" target="_blank" rel="noopener">${esc(f.projects.crimes)}</a></li><li><a href="https://tomasmikkelson-arch.github.io/sl60/" target="_blank" rel="noopener">${esc(f.projects.slapp)}</a></li></ul></div>
      <div class="ft-col"><h3>${esc(f.data)}</h3><ul><li><a href="#archive">${esc(f.archive)}</a></li><li><a href="${esc(D.data.meta.methodology)}" target="_blank" rel="noopener">${esc(f.method)}</a></li><li><a href="data/barometer.json" download="imi-barometer.json">${esc(f.open)}</a></li><li><button type="button" id="ft-cite">${esc(f.cite)}</button></li></ul></div>
      <div class="ft-col"><h3>${esc(f.contact)}</h3><ul><li><a href="https://imi.org.ua/" target="_blank" rel="noopener">${esc(f.report)}</a></li><li><a href="https://imi.org.ua/" target="_blank" rel="noopener">${esc(f.contacts)}</a></li></ul></div></div>
    <div class="ft-src"><h3>${esc(f.sources)}</h3><div class="ft-years">
      ${Object.keys(byYear).sort().reverse().map((yy) => `<div class="ft-year"><h4><span class="tag light">${yy}</span>${esc(f.monthly)}</h4><ul>${byYear[yy].slice().reverse().map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(I.periodLabel(p))}${p.updated ? ` <small>· ${uk ? "оновлено" : "updated"} ${esc(I.dateShort(p.updated))}</small>` : ""}</a></li>`).join("")}</ul></div>`).join("")}
      <div class="ft-year one"><h4>${esc(f.annual)} · ${esc(f.method)}</h4><ul>${D.data.years.filter((x) => x.source && x.source !== D.data.meta.source).map((x) => `<li><a href="${esc(x.source)}" target="_blank" rel="noopener">${uk ? "Підсумки" : "Summary"} ${x.year}: ${I.n(x.total)}</a></li>`).join("")}<li><a href="${esc(D.data.meta.methodology)}" target="_blank" rel="noopener">${esc(f.method)}</a></li><li><a href="${esc(D.data.meta.source)}" target="_blank" rel="noopener">${esc(f.archive)}</a></li></ul></div></div>
      <details class="ft-disc"><summary>${esc(f.discrepancies)}</summary><ul>${D.data.discrepancies.map((d) => `<li>${esc(uk ? d.uk : d.en)}</li>`).join("")}</ul></details></div>
    <div class="ft-bot"><span>${esc(f.updated)}: ${esc(dataUpdatedText())}</span><span>${esc(uk ? "Цитуючи дані, посилайтеся на Інститут масової інформації" : "When citing, credit the Institute of Mass Information")}</span></div>`;
  $("#ft-cite").addEventListener("click", openCite);
}

let io = null;
function reveal() {
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el); el.classList.add("in");
    if (el.id === "drum") runPen();
    const n = el.querySelector?.(".n[data-to]");
    if (n && !REDUCED) { const to = +n.dataset.to; n.dataset.v = 0; tween(n, to, 1100); }
  }), { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
  $$(".reveal, #drum").forEach((el) => io.observe(el));
}

function renderAll() {
  applyI18n();
  renderHero(true); renderSummary(); renderDynamics(); renderStructure(); renderMap(); renderCases(); renderArchive(); renderFooter();
  reveal();
}
onChange((changed) => {
  if (changed.includes("lang")) { renderAll(); return; }
  const has = (...k) => k.some((x) => changed.includes(x));
  if (has("m")) { renderHero(false); renderDynamics(); runPen(); }
  if (has("m", "scope", "smode", "cat")) renderStructure();
  if (has("m", "scope", "mmode", "mview", "reg")) renderMap();
  if (has("m", "scope", "side", "cat", "reg", "q", "med", "view")) renderCases();
  if (has("bmode", "bf")) { renderDynamics(); runPen(); }
});

async function boot() {
  const u = readURL();
  try { await loadData(); } catch (e) { $("#main").insertAdjacentHTML("afterbegin", `<p class="empty" style="margin:24px">${esc(I.t.error)}</p>`); return; }
  if (!period(state.m)) state.m = latestFull().id;
  if (u.get("case")) { const c = D.data.cases.find((x) => x.id === u.get("case")); if (c) { state.m = c.period; state.scope = "month"; setFocusCase(c.id); } }
  initHeader();
  renderAll();
  initHeroKeys();
  if (u.has("briefing")) import("./briefing.js").then((m) => m.openBriefing(+u.get("briefing") || 1));
  if (u.has("compare")) import("./compare.js").then((m) => m.openCompare(u.get("compare")));
  if (u.has("studio")) import("./studio.js").then((m) => m.openStudio());
  if (u.has("research")) import("./research.js").then((m) => m.openResearch());
  if (location.hash && !u.get("case")) document.querySelector(location.hash)?.scrollIntoView();
}
if (window.d3 || document.readyState !== "loading") boot(); else addEventListener("DOMContentLoaded", boot);
