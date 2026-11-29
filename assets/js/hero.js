// Перший екран: ліворуч перемикач місяця, число й показники сторін, праворуч хромований барометр.
// Каркас будується один раз; під час перемикання місяця змінюються лише тексти й числа,
// тож геометрія першого екрана не залежить від обраного місяця.
import { $, $$, h, esc, I, D, state, setState, current, latestFull, prevPeriod, nextPeriod, periods, period, sideName, hasSplit, REDUCED, ICON, pageURL } from "./core.js";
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
    h("a", { class: "pbtn", id: "pcmp", href: pageURL("compare/") }, `${ICON.compare}<span>${esc(t.compare)}</span>`)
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
    ? `Місячні підсумки ІМІ є з ${early} року. Ранні звіти — на сторінці <a href="${esc(pageURL("archive/"))}">«Барометр крізь роки»</a>.`
    : `IMI monthly totals are available from ${early}. Earlier reports are on the <a href="${esc(pageURL("archive/", { lang: "en" }))}">Through the years</a> page.`));
  if (focusCurrent) ($(".cal-g button[aria-current=true]", cal) || $(".cal-g button:not(:disabled)", cal))?.focus();
}

function openCases(side) {
  setState({ scope: "month", side, cat: "", reg: "", q: "", med: "" });
  document.getElementById("cases").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
}

function buildSides() {
  const side = (s) => `<button type="button" class="scard ${s}" data-side="${s}"><span class="v num" data-v="0">0</span><span class="l">${esc(sideName(s, true))}</span><span class="p"></span></button>`;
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
    $(".p", b).textContent = split ? I.t.share(I.pct(pc)) : (p.year < 2022 ? (uk ? "До 2022 року ІМІ не ділив порушення за сторонами" : "Before 2022 IMI did not split violations by side") : (uk ? "У звіті немає поділу за сторонами" : "The report gives no split by side"));
    b.setAttribute("aria-disabled", String(!live));
    b.classList.toggle("static", !live);
    b.setAttribute("aria-label", `${sideName(s, true)}: ${split ? v : uk ? "немає даних" : "no data"}${live ? ". " + I.t.openCases : ""}`);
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
function ink(el, text) {
  const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
  mctx ||= document.createElement("canvas").getContext("2d");
  mctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  const m = mctx.measureText(text), lh = parseFloat(cs.lineHeight) || fs * 1.2;
  if (m.fontBoundingBoxAscent == null) return null;
  const base = (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
  return { fs, lh, base, top: base - m.actualBoundingBoxAscent, left: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight };
}
export function alignHero() {
  const num = $("#hero-total"), head = $(".hero-head"), cap = $(".hero-cap"), word = $("#hero-word"), when = $("#hero-when"), sides = $("#sides");
  if (!num || !head) return;
  num.style.fontSize = ""; num.style.marginLeft = ""; word.style.marginTop = ""; when.style.marginBottom = "";
  // розмір рахуємо за еталоном «88»: одно- й двоцифрові числа однакової висоти, тризначні зменшуються, щоб умістилися
  const txt = num.textContent, n = ink(num, txt.length > 2 ? txt : "88");
  if (!n) return;
  // число разом із підписом не ширше за ряд карток: найширше слово підпису й рядки «зафіксовано у…» мають уміститися праворуч
  const twoCol = getComputedStyle(head).gridTemplateColumns.split(" ").length > 1;
  if (twoCol) {
    const W = sides.getBoundingClientRect().width, gap = parseFloat(getComputedStyle(head).columnGap) || 24;
    // ширину підпису беремо за найдовшими можливими словами, а не за поточним місяцем: розмір числа не стрибає між місяцями
    const uk = I.lang === "uk", tokens = [...new Set(I.t.violations.join(" ").split(/\s+/))], longest = uk ? ["зафіксовано у листопаді", "2026 року"] : ["recorded in September", "2026"];
    const capMin = Math.max(...tokens.map((x) => ink(word, x).w), ...longest.map((x) => ink(when, x).w)) + 4;
    if (n.w + gap + capMin > W) num.style.fontSize = Math.floor(n.fs * (W - gap - capMin) / n.w) + "px";
  }
  const k = ink(num, txt);
  num.style.marginLeft = k.left + "px";
  if (!twoCol) return;
  const first = (word.textContent.split(/\s+/)[0] || ""), w = ink(word, first);
  word.style.marginTop = Math.max(0, k.top - w.top) + "px";
  const lines = Math.max(1, Math.round(when.getBoundingClientRect().height / ink(when, "0").lh)), e = ink(when, "2026");
  const numH = num.getBoundingClientRect().height, lastBase = (lines - 1) * e.lh + e.base;
  when.style.marginBottom = Math.max(0, (numH - k.base) - (when.getBoundingClientRect().height - lastBase)) + "px";
}

/* ---------- фон першого екрана: легка анімація замість сітки ----------
   Варіанти: rings (ізобари довкола стрілки барометра, типово), orbs (світлові плями), lines (ізобари синоптичної карти).
   Перемикач для перегляду: ?bg=rings | orbs | lines | none. Анімуються лише transform і opacity (компонується відеокартою),
   фон зупиняється, коли перший екран поза видимістю, і стоїть нерухомо при «зменшенні руху». */
const BG = ["rings", "orbs", "lines", "none"];
let bgObs = null;
function initBg() {
  const hero = $("#barometer"); if (!hero || $(".hero-bg", hero)) return;
  const q = new URLSearchParams(location.search).get("bg"), v = BG.includes(q) ? q : "rings";
  hero.dataset.bg = v;
  if (v === "none") return;
  let inner = "";
  if (v === "rings") {
    // хвилі тиску від осі стрілки + дві повільні «шкали» з рисками, що обертаються назустріч одна одній
    const tick = (R, dash, cls) => `<svg class="hb-tick ${cls}" width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}" style="margin:${-R}px 0 0 ${-R}px"><circle cx="${R}" cy="${R}" r="${R - 2}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="${dash}" stroke-linecap="round"/></svg>`;
    // слабкі пристрої (2 ядра або ≤2 ГБ пам'яті): дві хвилі без шкали
    const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
    inner = (weak ? "" : tick(560, "3 18", "t1")) + (weak ? [0, 2] : [0, 1, 2, 3]).map((i) => `<i class="hb-ring" style="animation-delay:${-i * 4 - 1.5}s"></i>`).join("");
  }
  if (v === "orbs") inner = `<i class="hb-orb a"></i><i class="hb-orb b"></i><i class="hb-orb c"></i>`;
  if (v === "lines") {
    const W = 1200, paths = [];
    for (let k = 0; k < 9; k++) {
      const base = 70 + k * 92, a1 = 18 + (k % 3) * 9, a2 = 10 + ((k * 7) % 5) * 4, f1 = 1 + (k % 2), f2 = 2 + (k % 3), ph1 = k * 0.9, ph2 = k * 1.7;
      let d = "";
      for (let x = 0; x <= 2 * W; x += 24) { const y = base + a1 * Math.sin((2 * Math.PI * f1 * x) / W + ph1) + a2 * Math.sin((2 * Math.PI * f2 * x) / W + ph2); d += (x ? "L" : "M") + x + " " + y.toFixed(1); }
      paths.push(`<path d="${d}"/>`);
    }
    inner = `<svg class="hb-lines" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.6" vector-effect="non-scaling-stroke">${paths.join("")}</g></svg>`;
  }
  hero.insertAdjacentHTML("afterbegin", `<div class="hero-bg ${v}" aria-hidden="true">${inner}</div>`);
  placeBg();
  if ("IntersectionObserver" in window) { bgObs = new IntersectionObserver(([e]) => hero.classList.toggle("bg-run", e.isIntersecting)); bgObs.observe(hero); }
  else hero.classList.add("bg-run");
}
/** Ритм хвиль залежить від тиску: що більше порушень у місяці, то частіше хвилі (у межах 0,7–1,6×).
    Під час зміни місяця від осі стрілки розходиться яскравіша хвиля. */
let lastPulse = null;
function pulseBg(p) {
  const bg = $(".hero-bg.rings"); if (!bg) return;
  const max = D.data.meta.scaleMax, rate = 0.7 + 0.9 * Math.min(1, p.total / max);
  $$(".hb-ring", bg).forEach((el) => el.getAnimations().forEach((a) => (a.updatePlaybackRate ? a.updatePlaybackRate(rate) : (a.playbackRate = rate))));
  if (lastPulse !== null && lastPulse !== p.id && !REDUCED) {
    const b = document.createElement("i"); b.className = "hb-burst";
    b.addEventListener("animationend", () => b.remove(), { once: true });
    bg.append(b);
  }
  lastPulse = p.id;
}
/** Центр кілець — вісь стрілки барометра (залежить від ширини екрана) */
export function placeBg() {
  const hero = $("#barometer"), bg = $(".hero-bg.rings"), d = $("#dial");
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
  pulseBg(p);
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
