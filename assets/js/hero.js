// Перший екран: ліворуч перемикач місяця, число й показники сторін, праворуч хромований барометр.
// Каркас будується один раз; під час перемикання місяця змінюються лише тексти й числа,
// тож геометрія першого екрана не залежить від обраного місяця.
import { $, $$, h, esc, I, D, state, setState, current, latestFull, prevPeriod, nextPeriod, periods, period, sideName, hasSplit, REDUCED, WEAK, ICON, pageURL } from "./core.js";
import { createDial } from "./dial.js";

let dial = null, built = false;

/* Перемикач місяця: стрілки, назва місяця (відкриває календар), смужка з 12 стовпчиків року і перехід до останнього звіту.
   Стовпчик — підсумок місяця відносно найбільшого в цьому році; обраний темний, під ним світла «доріжка», що переїжджає.
   Місяці, за які звіту ще немає, позначено крапкою. Стовпчики дублюють календар для миші й дотику, тому прибрані з порядку Tab. */
const SKIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5l7 7-7 7M18 5v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let shownP = null;
function buildPeriod() {
  const t = I.t.period, root = $("#period");
  root.innerHTML = "";
  const sw = h("div", { class: "mswitch" });
  const bars = h("div", { class: "mbars", id: "mbars", "aria-hidden": "true" });
  bars.innerHTML = `<i class="mb-ind"></i>` + Array.from({ length: 12 }, (_, i) => `<button type="button" tabindex="-1" data-m="${i + 1}"><b></b></button>`).join("");
  bars.addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b && !b.disabled) go(b.dataset.id); });
  sw.append(
    h("button", { type: "button", class: "arr", id: "pprev", onclick: () => { const p = prevPeriod(current()); if (p) go(p.id); } }, ICON.chevL),
    h("button", { type: "button", class: "pm", id: "pmonth", "aria-haspopup": "dialog", "aria-expanded": "false", onclick: toggleCal }, `<span class="pm-l" id="pmonth-l"></span>${ICON.chevD}`),
    bars,
    h("button", { type: "button", class: "arr", id: "pnext", onclick: () => { const p = nextPeriod(current()); if (p) go(p.id); } }, ICON.chevR),
    h("button", { type: "button", class: "arr tolast", id: "plast", onclick: () => go(latestFull().id) }, SKIP)
  );
  const aux = h("div", { class: "paux" });
  aux.append(h("a", { class: "pbtn", id: "pcmp", href: pageURL("compare/"), "aria-label": t.compare, title: t.compare }, `${ICON.compare}<span>${esc(t.compare)}</span>`));
  root.append(sw, aux);
}

function updatePeriod() {
  const p = current(), t = I.t.period, latest = latestFull(), prev = prevPeriod(p), next = nextPeriod(p);
  const lab = $("#pmonth-l"), before = shownP;
  lab.innerHTML = `<b>${esc(I.monthNom(p.month))}</b> <span>${p.year}</span>`;
  // назва місяця заїжджає з того боку, куди рухаємось у часі
  if (before && before !== p.id && !REDUCED && lab.animate) {
    const dir = p.id > before ? 1 : -1;
    lab.animate([{ transform: `translate3d(${dir * 14}px,0,0)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.22,.61,.36,1)" });
  }
  shownP = p.id;
  $("#pmonth").setAttribute("aria-label", `${t.choose}. ${I.periodLabel(p)}`);
  const pb = $("#pprev"), nb = $("#pnext"), lb = $("#plast"), atLatest = p.id === latest.id;
  pb.disabled = !prev; pb.setAttribute("aria-label", t.prev + (prev ? ": " + I.periodLabel(prev) : ""));
  nb.disabled = !next; nb.setAttribute("aria-label", t.next + (next ? ": " + I.periodLabel(next) : ""));
  lb.disabled = atLatest; lb.setAttribute("aria-label", t.latest + ": " + I.periodLabel(latest)); lb.title = t.latest;
  updateBars(p);
  const prevOf = prevPeriod(p) || p;
  $("#pcmp").href = pageURL("compare/", { a: prevOf.id, b: p.id, ...(state.lang !== "uk" ? { lang: state.lang } : {}) });
}
function updateBars(p) {
  const box = $("#mbars"); if (!box) return;
  const ms = Array.from({ length: 12 }, (_, i) => period(`${p.year}-${String(i + 1).padStart(2, "0")}`));
  const max = Math.max(10, ...ms.map((x) => (x ? x.total || 0 : 0)));
  $$("button", box).forEach((b, i) => {
    const x = ms[i], bar = $("b", b);
    b.disabled = !x; b.dataset.id = x ? x.id : "";
    b.classList.toggle("nil", !x); b.classList.toggle("on", !!x && x.id === p.id);
    b.title = `${I.monthNom(i + 1)} ${p.year}: ${x ? I.n(x.total) + " " + I.violShort(x.total) : I.t.dyn.notPublished}`;
    // місяць без звіту — крапка, а не короткий стовпчик: відсутній звіт не має виглядати як мала кількість порушень
    bar.style.transform = x ? `scaleY(${Math.max(0.1, (x.total || 0) / max).toFixed(3)})` : "none";
  });
  box.style.setProperty("--mi", p.month - 1);
}
/** Перехід на місяць; якщо вибір зроблено в календарі з клавіатури, фокус повертається на кнопку місяця, а не губиться */
function go(id) { closeCal(!!document.activeElement?.closest?.("#cal")); setState({ m: id }); }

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
    const mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key];
    if (mv) { e.preventDefault(); e.stopPropagation(); let j = i + mv; while (btns[j] && btns[j].disabled) j += mv; btns[j]?.focus(); }
  });
}
function drawCal(focusCurrent) {
  const cal = $("#cal"), years = [...new Set(periods().map((x) => x.year))], cur = current(), uk = I.lang === "uk";
  cal.innerHTML = "";
  // роки чипами: усі роки видно одразу, без гортання стрілками
  const ys = h("div", { class: "cal-ys", role: "group", "aria-label": uk ? "Рік" : "Year" });
  years.forEach((y) => ys.append(h("button", { type: "button", "aria-pressed": String(y === calYear), onclick: () => { calYear = y; drawCal(); $(`.cal-ys button[aria-pressed="true"]`, cal)?.focus(); } }, String(y))));
  const g = h("div", { class: "cal-g" });
  for (let m = 1; m <= 12; m++) {
    const id = `${calYear}-${String(m).padStart(2, "0")}`, x = period(id);
    g.append(h("button", { type: "button", disabled: !x, "aria-current": x && x.id === cur.id ? "true" : false, onclick: () => go(id) },
      `${esc(I.monthNom(m))}<small>${x ? I.n(x.total) + " " + esc(I.violShort(x.total)) : esc(I.t.dyn.notPublished)}</small>`));
  }
  const early = years[0];
  cal.append(ys, g, h("p", { class: "cal-note" }, uk
    ? `Місячні підсумки ІМІ є з ${early} року. Ранні звіти — на сторінці <a href="${esc(pageURL("archive/"))}">«Архів Барометра»</a>.`
    : `IMI monthly totals are available from ${early}. Earlier reports are on the <a href="${esc(pageURL("archive/", { lang: "en" }))}">Barometer Archive</a> page.`));
  if (focusCurrent) ($(".cal-g button[aria-current=true]", cal) || $(".cal-g button:not(:disabled)", cal))?.focus();
}

function openCases(side) {
  setState({ scope: "month", side, cat: "", reg: "", q: "", med: "" });
  document.getElementById("cases").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
}

function buildSides() {
  // число і частка в одному рядку («4 · 27%»), під ними повна назва групи; пояснення частки лише для читачів екрана
  const side = (s) => `<button type="button" class="scard ${s}" data-side="${s}"><span class="v num" data-v="0">0</span><span class="p"></span><span class="l">${esc(sideName(s, true))}</span><span class="nx"></span></button>`;
  $("#sides").innerHTML = side("ru") + side("ua");
  $$("#sides [data-side]").forEach((b) => b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") !== "true") openCases(b.dataset.side); }));
}
function updateSides(p) {
  const can = p.completeness === "full", split = hasSplit(p), uk = I.lang === "uk";
  $("#sides").classList.toggle("na", !split);
  ["ru", "ua"].forEach((s) => {
    const b = $(`#sides [data-side="${s}"]`), v = p[s], live = can && split && v > 0;
    const pc = split && p.total ? Math.round((v / p.total) * 100) : 0;
    $(".v", b).textContent = split ? I.n(v) : "—";
    $(".p", b).innerHTML = split ? `${I.pct(pc)}%<span class="sr"> ${uk ? "від загальної кількості" : "of the total"}</span>` : "";
    $(".nx", b).textContent = split ? "" : (p.year < 2022 ? (uk ? "Без поділу до 2022 року" : "No split before 2022") : (uk ? "Без поділу в цьому звіті" : "No split in this report"));
    b.setAttribute("aria-disabled", String(!live));
    b.classList.toggle("static", !live);
    b.setAttribute("aria-label", `${sideName(s, true)}: ${split ? `${v}, ${I.t.share(I.pct(pc))}` : uk ? "немає даних" : "no data"}${live ? ". " + I.t.openCases : ""}`);
  });
}

/** Пояснення під картками: звідки число і чого бракує для цього місяця */
function heroNote(p) {
  const uk = I.lang === "uk", out = [];
  if (p.completeness === "full") return "";
  if (p.totalKind === "later") out.push(uk ? "У звіті за цей місяць загальної кількості не було; число взято з пізнішого звіту ІМІ." : "The report for this month gave no total; the figure comes from a later IMI report.");
  if (p.totalKind === "sum2") out.push(uk ? `ІМІ навів окремо ${p.parts[0]} порушень за 1–23 лютого і ${p.parts[1]} злочинів Росії за 24–28 лютого; ${p.total} — наша сума цих чисел.` : `IMI gave ${p.parts[0]} violations for 1–23 February and ${p.parts[1]} crimes by Russia for 24–28 February separately; ${p.total} is our sum.`);
  if (p.totalKind === "calc") out.push(uk ? `ІМІ навів ${p.ru} злочинів Росії; загальна кількість і число порушень української сторони — наша сума за розділами звіту.` : `IMI gave ${p.ru} crimes by Russia; the total and the Ukrainian side are our sums of the report sections.`);
  else if (p.uaKind === "calc") out.push(uk ? "Число порушень української сторони — різниця між загальною кількістю і злочинами Росії зі звіту." : "The Ukrainian side figure is the difference between the report's total and crimes by Russia.");
  if (p.era === "history") out.push(uk ? "Категорії й описи випадків є в оригінальному звіті ІМІ." : "Categories and case descriptions are in IMI's original report.");
  else out.push(I.t.partial);
  return out.join(" ");
}

/** Вирівнювання числа: ліве «очко» цифри по лівому краю карток, верх цифр по верху підпису,
    нижній рядок підпису по базовій лінії цифр. Міряємо шрифт через canvas: дешево, без анімацій. */
let mctx = null;
const NARROW = matchMedia("(max-width: 640px)"), STACK = matchMedia("(max-width: 960px)");
/** На вузьких екранах пояснення до місяця стоїть одразу під синім блоком: його довжина не зсуває прилад між місяцями */
function placeNote() {
  const note = $("#hero-note"), hero = $("#barometer"); if (!note || !hero) return;
  const below = STACK.matches, inL = note.parentElement.classList.contains("hero-l");
  if (below && inL) hero.after(note);
  else if (!below && !inL) $(".hero-l", hero).append(note);
  note.classList.toggle("below", below);
}
function ink(el, text) {
  const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
  mctx ||= document.createElement("canvas").getContext("2d");
  mctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  const m = mctx.measureText(text), lh = parseFloat(cs.lineHeight) || fs * 1.2;
  if (m.fontBoundingBoxAscent == null) return null;
  const base = (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
  return { fs, lh, base, top: base - m.actualBoundingBoxAscent, left: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, adv: m.width };
}
export function alignHero() {
  const num = $("#hero-total"), head = $(".hero-head"), cap = $(".hero-cap"), word = $("#hero-word"), when = $("#hero-when"), sides = $("#sides");
  if (!num || !head) return;
  num.style.fontSize = ""; num.style.marginLeft = ""; word.style.marginTop = "";
  placeNote();
  // розмір рахуємо за еталоном «88»: одно- й двоцифрові числа однакової висоти, тризначні зменшуються, щоб умістилися
  const txt = num.textContent, n = ink(num, txt.length > 2 ? txt : "88");
  if (!n) return;
  // число разом із підписом не ширше за ряд карток: найширше слово підпису й рядки «зафіксовано у…» мають уміститися праворуч
  const twoCol = getComputedStyle(head).gridTemplateColumns.split(" ").length > 1;
  // на телефоні розмір числа задає CSS, підпис переноситься по словах праворуч від нього
  if (twoCol && !NARROW.matches) {
    const W = sides.getBoundingClientRect().width, gap = parseFloat(getComputedStyle(head).columnGap) || 24;
    // ширину підпису беремо за найдовшими можливими рядками, а не за поточним місяцем: розмір числа не стрибає між місяцями.
    // Підпис уміщається у два рядки («порушень / свободи слова»), рядок «зафіксовано у листопаді» не переноситься
    const uk = I.lang === "uk", longest = uk ? ["зафіксовано у листопаді", "2026 року"] : ["recorded in September", "2026"];
    const two = (t) => { const ws = t.split(/\s+/); let best = ink(word, t).w; for (let i = 1; i < ws.length; i++) best = Math.min(best, Math.max(ink(word, ws.slice(0, i).join(" ")).w, ink(word, ws.slice(i).join(" ")).w)); return best; };
    const capMin = Math.max(...I.t.violations.map(two), ...longest.map((x) => ink(when, x).w)) + 8;
    if (n.w + gap + capMin > W) num.style.fontSize = Math.floor(n.fs * (W - gap - capMin) / n.w) + "px";
  }
  // на телефоні колонка числа завжди завширшки як «88»: тризначні числа зменшуються, підпис не перескакує між місяцями
  if (twoCol && NARROW.matches) {
    const ref = ink(num, "88"), cur = ink(num, txt);
    if (cur.w > ref.w) num.style.fontSize = Math.floor(ref.fs * ref.w / cur.w) + "px";
    num.style.width = Math.ceil(ref.adv) + "px";
  } else num.style.width = "";
  const k = ink(num, txt);
  num.style.marginLeft = k.left + "px";
  if (!twoCol || NARROW.matches) return;
  const first = (word.textContent.split(/\s+/)[0] || ""), w = ink(word, first);
  word.style.marginTop = Math.max(0, k.top - w.top) + "px";
}

/* ---------- фон першого екрана: легка анімація замість сітки ----------
   Варіанти: rings (хвилі тиску й пунктирні кола довкола осі стрілки барометра, типово), orbs (світлові плями),
   lines (ізобари синоптичної карти). Перемикач для перегляду: ?bg=rings | orbs | lines | none.
   Фон живе сам по собі й не реагує на вибір місяця. Анімуються лише transform і opacity (компонується відеокартою),
   фон зупиняється, коли перший екран поза видимістю, і стоїть нерухомо при «зменшенні руху». */
const BG = ["rings", "orbs", "lines", "none"];
let bgV = "rings";
function initBg() {
  const hero = $("#barometer"); if (!hero || $(".hero-bg", hero)) return;
  const q = new URLSearchParams(location.search).get("bg");
  bgV = BG.includes(q) ? q : "rings";
  hero.dataset.bg = bgV;
  if (bgV === "none") return;
  let inner = "";
  if (bgV === "rings") {
    // пунктирні кола з круглими кінцями: різні радіуси, ритм штрихів і напрям обертання; кожне ще й повільно «дихає».
    // Це span, а хвилі — i: так :nth-of-type у CSS рахує лише хвилі
    const dash = (R, w, d, cls) => `<span class="hb-dash ${cls}" style="width:${2 * R}px;height:${2 * R}px;margin:${-R}px 0 0 ${-R}px"><svg width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}"><circle cx="${R}" cy="${R}" r="${R - 3}" fill="none" stroke="#fff" stroke-width="${w}" stroke-dasharray="${d}" stroke-linecap="round"/></svg></span>`;
    const dashes = WEAK ? dash(560, 2.5, "3 18", "d1") : dash(560, 2.5, "3 18", "d1") + dash(700, 2, "26 22 4 22", "d2");
    inner = dashes + (WEAK ? [0, 2] : [0, 1, 2, 3]).map((i) => `<i class="hb-ring" style="animation-delay:${-i * 4 - 1.5}s"></i>`).join("");
  }
  if (bgV === "orbs") inner = `<i class="hb-orb a"></i><i class="hb-orb b"></i><i class="hb-orb c"></i>`;
  if (bgV === "lines") {
    const W = 1200, layer = (n, off, amp) => { const paths = []; for (let k = 0; k < n; k++) { const base = 60 + k * (820 / n) + off, a1 = amp + (k % 3) * 9, a2 = 10 + ((k * 7) % 5) * 4, f1 = 1 + (k % 2), f2 = 2 + (k % 3), ph1 = k * 0.9 + off, ph2 = k * 1.7; let d = ""; for (let x = 0; x <= 2 * W; x += 24) { const y = base + a1 * Math.sin((2 * Math.PI * f1 * x) / W + ph1) + a2 * Math.sin((2 * Math.PI * f2 * x) / W + ph2); d += (x ? "L" : "M") + x + " " + y.toFixed(1); } paths.push(`<path d="${d}"/>`); } return paths.join(""); };
    inner = `<svg class="hb-lines" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="none"><g fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.6" vector-effect="non-scaling-stroke">${layer(9, 0, 18)}</g></svg><svg class="hb-lines back" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="none"><g fill="none" stroke="rgba(255,255,255,.07)" stroke-width="1.2" vector-effect="non-scaling-stroke">${layer(7, 46, 28)}</g></svg>`;
  }
  hero.insertAdjacentHTML("afterbegin", `<div class="hero-bg ${bgV}" aria-hidden="true">${inner}</div>`);
  placeBg();
  // анімація йде лише тоді, коли перший екран видно і вкладка не прихована
  let inView = !("IntersectionObserver" in window);
  const run = () => hero.classList.toggle("bg-run", inView && !document.hidden);
  if (!inView) new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }).observe(hero);
  document.addEventListener("visibilitychange", run);
  run();
  // без відеокарти — той самий спрощений фон, що й на слабких пристроях: одне пунктирне коло і дві хвилі
  if (!WEAK && bgV === "rings") addEventListener("barometer:lowfx", () => { $$(".hero-bg .hb-dash.d2, .hero-bg .hb-ring:nth-of-type(2n)").forEach((el) => el.remove()); }, { once: true });
}

/** Центр кіл — вісь стрілки барометра (залежить від ширини екрана) */
export function placeBg() {
  const hero = $("#barometer"), bg = $(".hero-bg"), d = $("#dial");
  if (!hero || !bg || !d) return;
  const hr = hero.getBoundingClientRect(), dr = d.getBoundingClientRect();
  bg.style.setProperty("--px", Math.round(dr.left + dr.width / 2 - hr.left) + "px");
  bg.style.setProperty("--py", Math.round(dr.top + dr.height / 2 - hr.top) + "px");
}

export function renderHero(full) {
  const p = current(), max = D.data.meta.scaleMax;
  if (full || !built) {
    dial = createDial($("#dial"), { prefix: "hd", max, title: I.lang === "en" ? "FREEDOM OF SPEECH BAROMETER" : "БАРОМЕТР СВОБОДИ СЛОВА", overLabel: I.t.overScale });
    buildPeriod(); buildSides(); built = true;
    initBg();
  }
  closeCal();
  updatePeriod();
  const uk = I.lang === "uk";
  $("#hero-total").textContent = I.n(p.total);
  $("#hero-word").textContent = I.viol(p.total);
  $("#hero-when").innerHTML = uk ? `зафіксовано у ${esc(I.monthLoc(p.month))}<br>${p.year} року` : `recorded in ${esc(I.monthNom(p.month))}<br>${p.year}`;
  updateSides(p);
  const note = heroNote(p);
  $("#hero-note").innerHTML = note ? esc(note) + (p.url && p.completeness !== "full" ? ` <a href="${esc(p.url)}" target="_blank" rel="noopener">${uk ? "Звіт ІМІ" : "IMI report"}</a>` : "") : "";
  $("#dial").setAttribute("aria-label", `${I.periodLabel(p)}: ${p.total} ${I.viol(p.total)}.${hasSplit(p) ? ` ${sideName("ru")}: ${p.ru}, ${sideName("ua")}: ${p.ua}.` : ""}${p.total > max ? " " + I.t.overScale(max) + "." : ""}`);
  alignHero();
  // число з підписом показуємо лише після вимірювання з уже завантаженим шрифтом:
  // інакше перші частки секунди видно «сирий» розмір із CSS, а потім число зменшується
  const head = $(".hero-head");
  if (!head.classList.contains("ready")) {
    const show = () => { alignHero(); head.classList.add("ready"); };
    // чекаємо лише шрифти самого числа й підпису, а не всі шрифти сторінки
    const fontOf = (el) => { const c = getComputedStyle(el); return `${c.fontWeight} 32px ${c.fontFamily}`; };
    const els = [$("#hero-total"), $("#hero-word"), $("#hero-when")];
    // шрифти вже є (звичайний випадок: їх завантажено наперед) — показуємо одразу, не чекаючи, доки домалюється решта сторінки
    if (!document.fonts?.load || els.every((el) => document.fonts.check(fontOf(el), el.textContent))) show();
    else Promise.all(els.map((el) => document.fonts.load(fontOf(el), el.textContent))).then(show, show);
  }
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
