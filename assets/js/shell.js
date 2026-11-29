// Спільна оболонка сторінок: логотип, шапка, перемикач мови, підвал.
// Головна сторінка й окремі сторінки (порівняння, кабінет дослідника) використовують ті самі функції.
import { $, $$, esc, I, D, state, setState, ICON, pageURL, dataUpdatedText, toast, copyText, WEAK, onSoftwareRender } from "./core.js";
import { openDialog } from "./ui.js";
import { LOGO_BODY, LOGO_VB } from "./logo.js";

export const LOGO = (label) => `<svg viewBox="${LOGO_VB}" role="img" aria-label="${esc(label)}">${LOGO_BODY}</svg>`;

/** Тексти шапки, спільні для всіх сторінок */
export function applyShellI18n() {
  document.documentElement.lang = I.lang === "en" ? "en" : "uk";
  $$("[data-i18n]").forEach((el) => { const v = el.dataset.i18n.split(".").reduce((o, k) => o?.[k], I.t); if (typeof v === "string") el.textContent = v; });
  $$("[data-nav]").forEach((a) => { a.textContent = I.t.nav[a.dataset.nav]; });
  $("#nav")?.setAttribute("aria-label", I.lang === "uk" ? "Розділи" : "Sections");
  const brand = $("#brand");
  if (brand) { brand.innerHTML = LOGO(I.t.publisher); brand.setAttribute("aria-label", I.t.publisher); }
  $("#lang-switch")?.setAttribute("aria-label", I.t.lang);
  $$("#lang-switch [data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I.lang)));
  const nt = $("#nav-toggle"); if (nt) nt.innerHTML = `${ICON.menu}<span class="sr">${esc(I.t.menu)}</span>`;
}

/** Мова й мобільне меню; для окремих сторінок посилання навігації ведуть на розділи головної */
/** Тінь і «завіса» під плаваючою шапкою, коли під нею прокручується вміст.
    Один IntersectionObserver на позначці вгорі сторінки: без обробників прокрутки й без розмиття (дешево для старих комп'ютерів). */
function stickyHeader() {
  const top = $("#top");
  if (!top || top.dataset.stuck != null || !("IntersectionObserver" in window)) return;
  top.dataset.stuck = "";
  // окремий шар матового скла за шапкою (див. app.css, «Матове скло шапки»)
  const hdr = $(".hdr", top);
  if (hdr && !$(".hdr-glass", top)) { const g = document.createElement("div"); g.className = "hdr-glass"; g.setAttribute("aria-hidden", "true"); hdr.before(g); }
  const mark = document.createElement("div");
  mark.setAttribute("aria-hidden", "true");
  mark.style.cssText = "position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none";
  document.body.prepend(mark);
  new IntersectionObserver(([e]) => top.classList.toggle("stuck", !e.isIntersecting)).observe(mark);
}

/** Мікроанімації шапки: «пігулка» активного розділу переїжджає між пунктами, світла підсвітка йде за курсором,
    крапки логотипа роблять хвилю після завантаження. Позиції читаються лише при зміні розділу, наведенні чи зміні ширини. */
function headerMotion() {
  const nav = $("#nav");
  if (nav && !nav.querySelector(".nav-ind")) {
    const ind = document.createElement("span"), hov = document.createElement("span");
    ind.className = "nav-ind"; hov.className = "nav-hov"; ind.setAttribute("aria-hidden", "true"); hov.setAttribute("aria-hidden", "true");
    nav.prepend(hov, ind); nav.classList.add("js-ind");
    const put = (el, a) => { el.style.setProperty("--x", a.offsetLeft + "px"); el.style.setProperty("--w", a.offsetWidth + "px"); };
    const sync = () => {
      const a = nav.querySelector('a[aria-current="true"], a[aria-current="page"]');
      ind.classList.toggle("off", !a);
      if (a) put(ind, a);
    };
    // перший раз ставимо без анімації, далі пігулка їде
    ind.style.transition = "none"; sync(); requestAnimationFrame(() => requestAnimationFrame(() => (ind.style.transition = "")));
    new MutationObserver(sync).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"], childList: true, characterData: true });
    nav.addEventListener("pointerover", (e) => { const a = e.target.closest("a"); if (!a || e.pointerType === "touch") return; if (!nav.classList.contains("has-hov")) { hov.style.transition = "none"; put(hov, a); hov.offsetWidth; hov.style.transition = ""; } else put(hov, a); nav.classList.add("has-hov"); });
    nav.addEventListener("pointerleave", () => nav.classList.remove("has-hov"));
    let rz = 0; addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(sync); }, { passive: true });
    document.fonts?.ready.then(sync);
    nav.addEventListener("sync", sync);
  }
  const brand = $("#brand");
  if (brand && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setTimeout(() => { brand.classList.add("wave"); setTimeout(() => brand.classList.remove("wave"), 1100); }, 700);
  }
}
/** Після зміни мови ширина пунктів інша: пересунути пігулку */
export function syncNav() { $("#nav")?.dispatchEvent(new Event("sync")); }

/** Якщо дані не завантажилися: шапка все одно працює (логотип, меню, мова), а порожній підвал ховаємо */
export function shellOnError({ subpage = false } = {}) {
  try { applyShellI18n(); initShell({ subpage }); } catch { /* шапка без даних — не критично */ }
  $("#footer")?.setAttribute("hidden", "");
}

export function initShell({ subpage = false } = {}) {
  // легкий режим: на слабких пристроях одразу, без відеокарти — щойно це з'ясується (подія для фону першого екрана)
  if (WEAK) document.documentElement.classList.add("lowfx");
  else onSoftwareRender(() => { document.documentElement.classList.add("lowfx"); dispatchEvent(new Event("barometer:lowfx")); });
  stickyHeader();
  headerMotion();
  $$("#lang-switch [data-lang]").forEach((b) => b.addEventListener("click", () => setState({ lang: b.dataset.lang })));
  $("#nav-toggle")?.addEventListener("click", () => { const n = $("#nav"), o = !n.classList.contains("open"); n.classList.toggle("open", o); $("#nav-toggle").setAttribute("aria-expanded", String(o)); });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#nav, #nav-toggle")) { $("#nav")?.classList.remove("open"); $("#nav-toggle")?.setAttribute("aria-expanded", "false"); } });
  if (subpage) {
    $("#brand").setAttribute("href", pageURL(""));
    $$("[data-nav]").forEach((a) => a.setAttribute("href", pageURL("", state.lang !== "uk" ? { lang: state.lang } : {}) + "#" + a.dataset.nav));
  }
}
export function updateSubpageLinks() {
  $$("[data-nav]").forEach((a) => a.setAttribute("href", pageURL("", state.lang !== "uk" ? { lang: state.lang } : {}) + "#" + a.dataset.nav));
  $("#brand")?.setAttribute("href", pageURL("", state.lang !== "uk" ? { lang: state.lang } : {}));
}

export function openCite(p) {
  const t = I.t.cite, uk = I.lang === "uk";
  const n = uk ? `${p.total} ${I.pl(p.total, ["випадок", "випадки", "випадків"])} порушення свободи слова` : `${p.total} ${I.viol(p.total)}`;
  const txt = t.text(uk ? I.monthLoc(p.month) : I.monthNom(p.month), p.year, n, dataUpdatedText());
  const src = `${I.t.project}, ${I.t.publisher}. ${p.url || D.data.meta.source}`;
  const body = document.createElement("div");
  body.innerHTML = `<p class="note" style="margin-bottom:12px">${esc(uk ? "Текст сформовано з даних обраного місяця." : "Generated from the selected month's data.")}</p><div class="cite-box">${esc(txt)}</div><p class="note" style="margin:12px 0 16px">${esc(src)}</p><p class="note">${esc(uk ? D.data.meta.licenseNote.uk : D.data.meta.licenseNote.en)}</p><div style="margin-top:18px"><button type="button" class="btn-ink" id="cite-copy">${ICON.copy}${esc(t.copy)}</button></div>`;
  openDialog(t.title, body);
  $("#cite-copy").addEventListener("click", async () => { if (await copyText(txt + " " + src)) toast(t.copied); });
}

export function renderFooter({ onCite, archive = false } = {}) {
  const f = I.t.footer, uk = I.lang === "uk", home = pageURL("", state.lang !== "uk" ? { lang: state.lang } : {});
  const byYear = {};
  // у підвалі лише звіти двох останніх років; решта — на сторінці «Архів Барометра»
  const lastY = D.data.periods[D.data.periods.length - 1].year;
  D.data.periods.filter((p) => p.url && p.year >= lastY - 1).forEach((p) => (byYear[p.year] ||= []).push(p));
  // джерела згорнуті; на сторінках архіву підпис пояснює, що тут — звіти останніх років, а першоджерела обраного року — на самій сторінці
  const ys = Object.keys(byYear).sort(), nRep = Object.values(byYear).reduce((a, l) => a + l.length, 0);
  const span = ys.length > 1 ? `${ys[0]}–${ys[ys.length - 1]}` : ys[0];
  const srcNote = archive
    ? (uk ? `Звіти ${span} років для головної сторінки. Першоджерела обраного року — у його розділі «Документи».` : `Reports from ${span} used on the main page. Sources for a chosen year are in its Documents tab.`)
    : (uk ? `${nRep} ${I.pl(nRep, ["щомісячний звіт", "щомісячні звіти", "щомісячних звітів"])} за ${span}, річні підсумки й методологія` : `${nRep} monthly reports for ${span}, annual summaries and methodology`);
  $("#footer").innerHTML = `<div class="ft-grid">
      <div><div class="ft-brand">${LOGO(I.t.publisher)}</div><p class="ft-about">${esc(f.about)}</p></div>
      <div class="ft-col"><h3>${esc(f.research)}</h3><ul><li><a href="${esc(home)}">${esc(f.projects.barometer)}</a></li><li><a href="https://psv98.github.io/rs/" target="_blank" rel="noopener">${esc(f.projects.crimes)}</a></li><li><a href="https://tomasmikkelson-arch.github.io/sl60/" target="_blank" rel="noopener">${esc(f.projects.slapp)}</a></li></ul></div>
      <div class="ft-col"><h3>${esc(f.data)}</h3><ul><li><a href="${esc(pageURL("archive/", state.lang !== "uk" ? { lang: state.lang } : {}))}">${esc(I.t.archive.tag)}</a></li><li><a href="${esc(pageURL("compare/", state.lang !== "uk" ? { lang: state.lang } : {}))}">${esc(I.t.toolsList.compare)}</a></li><li><a href="${esc(pageURL("explore/", state.lang !== "uk" ? { lang: state.lang } : {}))}">${esc(I.t.toolsList.research)}</a></li><li><a href="${esc(D.data.meta.methodology)}" target="_blank" rel="noopener">${esc(f.method)}</a></li>${onCite ? `<li><button type="button" id="ft-cite">${esc(f.cite)}</button></li>` : ""}</ul></div>
      <div class="ft-col"><h3>${esc(f.contact)}</h3><ul><li><a href="https://imi.org.ua/" target="_blank" rel="noopener">${esc(f.report)}</a></li><li><a href="https://imi.org.ua/" target="_blank" rel="noopener">${esc(f.contacts)}</a></li></ul></div></div>
    <details class="ft-src"><summary><span class="ft-sh">${esc(f.sources)}</span><span class="ft-sn">${esc(srcNote)}</span>${ICON.chevD}</summary><div class="ft-years">
      ${Object.keys(byYear).sort().reverse().map((yy) => `<div class="ft-year"><h4><span class="tag light">${yy}</span>${esc(f.monthly)}</h4><ul>${byYear[yy].slice().reverse().map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(I.periodLabel(p))}${p.updated ? ` <small class="upd">${uk ? "оновлено" : "updated"} ${esc(I.dateShort(p.updated))}</small>` : ""}</a></li>`).join("")}</ul></div>`).join("")}
      <div class="ft-year one"><h4>${esc(f.annual)}${uk ? " і " : " and "}${esc(f.method).toLowerCase()}</h4><ul>${D.data.years.filter((x) => x.source && x.source !== D.data.meta.source && x.year >= lastY - 2).map((x) => `<li><a href="${esc(x.source)}" target="_blank" rel="noopener">${uk ? "Підсумки" : "Summary"} ${x.year}: ${I.n(x.total)}</a></li>`).join("")}<li><a href="${esc(D.data.meta.methodology)}" target="_blank" rel="noopener">${esc(f.method)}</a></li><li><a href="${esc(D.data.meta.source)}" target="_blank" rel="noopener">${esc(f.archive)}</a></li></ul></div></div>
      <details class="ft-disc"><summary>${esc(f.discrepancies)}</summary><ul>${D.data.discrepancies.map((d) => `<li>${esc(uk ? d.uk : d.en)}</li>`).join("")}</ul></details></details>
    <div class="ft-bot"><span>${esc(f.updated)}: ${esc(dataUpdatedText())}</span><span>${esc(uk ? "Цитуючи дані, посилайтеся на Інститут масової інформації" : "When citing, credit the Institute of Mass Information")}</span></div>`;
  if (onCite) $("#ft-cite").addEventListener("click", onCite);
}
