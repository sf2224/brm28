// Перший екран: ліворуч перемикач місяця, число й показники сторін, праворуч хромований барометр.
// Каркас будується один раз; під час перемикання місяця змінюються лише тексти й числа,
// тож геометрія першого екрана не залежить від обраного місяця.
import { $, $$, h, esc, I, D, state, setState, current, latestFull, prevPeriod, nextPeriod, periods, period, sideName, hasSplit, REDUCED, WEAK, ICON, pageURL } from "./core.js";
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
   Варіанти: rings (хвилі тиску довкола стрілки барометра, типово), radar (промінь і точки-порушення місяця),
   pulse (барограма за 24 місяці), flow (частинки, що здіймаються), orbs (світлові плями), lines (ізобари синоптичної карти).
   Перемикач для перегляду: ?bg=rings | radar | pulse | flow | orbs | lines | none. Анімуються лише transform і opacity (компонується відеокартою),
   фон зупиняється, коли перший екран поза видимістю, і стоїть нерухомо при «зменшенні руху». */
const BG = ["rings", "radar", "pulse", "flow", "orbs", "lines", "none"];
let bgObs = null, bgV = "rings";
/** Детермінований «випадок» для розкладки точок: та сама картинка для того самого місяця */
function rnd(seed) { let x = 0; for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
function initBg() {
  const hero = $("#barometer"); if (!hero || $(".hero-bg", hero)) return;
  const q = new URLSearchParams(location.search).get("bg");
  bgV = BG.includes(q) ? q : "rings";
  hero.dataset.bg = bgV;
  if (bgV === "none") return;
  let inner = "";
  if (bgV === "rings") {
    // хвилі тиску від осі стрілки + пунктирне коло-шкала, що повільно обертається
    const tick = (R, dash, cls) => `<svg class="hb-tick ${cls}" width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}" style="margin:${-R}px 0 0 ${-R}px"><circle cx="${R}" cy="${R}" r="${R - 2}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="${dash}" stroke-linecap="round"/></svg>`;
    inner = (WEAK ? "" : tick(560, "3 18", "t1")) + (WEAK ? [0, 2] : [0, 1, 2, 3]).map((i) => `<i class="hb-ring" style="animation-delay:${-i * 4 - 1.5}s"></i>`).join("");
  }
  if (bgV === "radar") {
    // радар: промінь обертається довкола осі стрілки, точки спалахують, коли промінь їх проходить
    const R = 940, rings = [0.52, 0.7, 0.86, 1].map((k) => `<circle cx="${R}" cy="${R}" r="${(R * k - 2).toFixed(0)}"/>`).join("");
    const spokes = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<line x1="${R + Math.sin(a) * R * 0.5}" y1="${R - Math.cos(a) * R * 0.5}" x2="${R + Math.sin(a) * (R - 2)}" y2="${R - Math.cos(a) * (R - 2)}"/>`; }).join("");
    inner = `<svg class="hb-grid" width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}" style="margin:${-R}px 0 0 ${-R}px"><g fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 10">${rings}</g><g stroke="#fff" stroke-width="1" opacity=".6" stroke-dasharray="1 14">${spokes}</g></svg>
      <i class="hb-sweep"></i><div class="hb-blips"></div>`;
  }
  if (bgV === "pulse") inner = `<div class="hb-seis"></div>`;
  if (bgV === "flow") {
    // потік: легкі частинки повільно здіймаються, як повітря над барометром; три шари різної глибини
    const r = rnd("flow"), n = WEAK ? 14 : 42;
    inner = Array.from({ length: n }, (_, i) => {
      const z = i % 3, size = [3, 5, 8][z], x = (r() * 100).toFixed(1), dur = [26, 19, 14][z] + r() * 8, del = -(r() * dur).toFixed(1), sway = (8 + r() * 26).toFixed(0);
      return `<i class="hb-p z${z}" style="left:${x}%;--y:${(r() * 100).toFixed(0)};--s:${size}px;--sw:${sway}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${del}s"><b style="animation-duration:${(5 + r() * 5).toFixed(1)}s"></b></i>`;
    }).join("");
  }
  if (bgV === "orbs") inner = `<i class="hb-orb a"></i><i class="hb-orb b"></i><i class="hb-orb c"></i>`;
  if (bgV === "lines") {
    const W = 1200, layer = (n, off, amp) => { const paths = []; for (let k = 0; k < n; k++) { const base = 60 + k * (820 / n) + off, a1 = amp + (k % 3) * 9, a2 = 10 + ((k * 7) % 5) * 4, f1 = 1 + (k % 2), f2 = 2 + (k % 3), ph1 = k * 0.9 + off, ph2 = k * 1.7; let d = ""; for (let x = 0; x <= 2 * W; x += 24) { const y = base + a1 * Math.sin((2 * Math.PI * f1 * x) / W + ph1) + a2 * Math.sin((2 * Math.PI * f2 * x) / W + ph2); d += (x ? "L" : "M") + x + " " + y.toFixed(1); } paths.push(`<path d="${d}"/>`); } return paths.join(""); };
    inner = `<svg class="hb-lines" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="none"><g fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.6" vector-effect="non-scaling-stroke">${layer(9, 0, 18)}</g></svg><svg class="hb-lines back" viewBox="0 0 ${2 * W} 900" preserveAspectRatio="none"><g fill="none" stroke="rgba(255,255,255,.07)" stroke-width="1.2" vector-effect="non-scaling-stroke">${layer(7, 46, 28)}</g></svg>`;
  }
  hero.insertAdjacentHTML("afterbegin", `<div class="hero-bg ${bgV}${WEAK ? " weak" : ""}" aria-hidden="true">${inner}</div>`);
  placeBg();
  if ("IntersectionObserver" in window) { bgObs = new IntersectionObserver(([e]) => hero.classList.toggle("bg-run", e.isIntersecting)); bgObs.observe(hero); }
  else hero.classList.add("bg-run");
}

/** Фон реагує на обраний місяць:
    rings — частота хвиль залежить від кількості порушень, зміна місяця дає яскраву хвилю;
    radar — кожна точка є одним порушенням місяця (червоні — злочини Росії, жовті — українська сторона, білі — місяці без поділу);
    pulse — лінія-барограма з місячних підсумків за два роки до обраного місяця; обраний місяць праворуч. */
const RADAR_P = 6; // секунд на один оберт променя (як у CSS .hb-sweep)
let lastPulse = null, lastP = null, seisIdx = null;
function pulseBg(p) {
  const bg = $(".hero-bg"); if (!bg) return;
  const changed = lastPulse !== null && lastPulse !== p.id;
  lastP = p;
  if (bgV === "rings") {
    const max = D.data.meta.scaleMax, rate = 0.7 + 0.9 * Math.min(1, p.total / max);
    $$(".hb-ring", bg).forEach((el) => el.getAnimations().forEach((a) => (a.updatePlaybackRate ? a.updatePlaybackRate(rate) : (a.playbackRate = rate))));
    if (changed && !REDUCED) { const b = document.createElement("i"); b.className = "hb-burst"; b.addEventListener("animationend", () => b.remove(), { once: true }); bg.append(b); }
  }
  if (bgV === "radar" && lastPulse !== p.id) layoutBlips();
  if (bgV === "pulse" && lastPulse !== p.id) drawSeis(p);
  lastPulse = p.id;
}

/** Радар: точки розкидано по всьому першому екрану, крім кола барометра. Кожна спалахує в мить,
    коли над нею проходить промінь: затримку анімації рахуємо від поточної фази променя. */
function layoutBlips() {
  const bg = $(".hero-bg.radar"), p = lastP, hero = $("#barometer"), d = $("#dial");
  if (!bg || !p || !hero || !d) return;
  const hr = hero.getBoundingClientRect(), dr = d.getBoundingClientRect(), W = hr.width, H = hr.height;
  const [cx, cy] = radarCentre(hero, hr, dr), dx0 = dr.left + dr.width / 2 - hr.left, dy0 = dr.top + dr.height / 2 - hr.top, R = dr.width / 2 + 18;
  const far = (($(".hb-sweep", bg)?.offsetWidth || 2200) / 2) * 0.86; // точки лише там, куди сягає промінь
  const r = rnd(p.id), split = hasSplit(p), n = p.total || 0;
  // фаза променя: частка поточного оберту (не залежить від затримки анімації)
  const sw = $(".hb-sweep", bg)?.getAnimations?.()[0], s0 = sw ? (sw.effect?.getComputedTiming().progress || 0) * RADAR_P : 0;
  // точки не лягають під текст і кнопки першого екрана
  const keep = [".hero-head", ".hero-top", ".sides", ".hero-note"].map((q) => $(q, hero)?.getBoundingClientRect()).filter((b) => b && b.height > 0)
    .map((b) => [b.left - hr.left - 14, b.top - hr.top - 14, b.right - hr.left + 14, b.bottom - hr.top + 14]);
  const out = [];
  // кожне порушення має свою точку: якщо вільного місця забракне, решта точок лягає й під текст
  for (let i = 0, tries = 0; i < n && tries < n * 400; tries++) {
    const x = 14 + r() * (W - 28), y = 14 + r() * (H - 28), dx = x - cx, dy = y - cy;
    if ((x - dx0) ** 2 + (y - dy0) ** 2 < R * R || dx * dx + dy * dy > far * far) continue;
    // під картками точок не видно, тож туди їх не ставимо ніколи; під текст — лише якщо бракує місця
    if (keep.some(([a, b, c, d], k) => (k === 2 || tries < n * 60) && x > a && x < c && y > b && y < d)) continue;
    const ang = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360, hit = (ang / 360) * RADAR_P;
    const delay = -((((s0 - hit) % RADAR_P) + RADAR_P) % RADAR_P);
    const k = !split ? "w" : i < p.ru ? "r" : "u";
    out.push(`<i class="hb-blip ${k}" style="transform:translate3d(${dx.toFixed(0)}px,${dy.toFixed(0)}px,0)"><b style="animation-delay:${delay.toFixed(2)}s"></b></i>`);
    i++;
  }
  $(".hb-blips", bg).innerHTML = out.join("");
}

/** Барограма: 24 місяці до обраного включно, вирівняні праворуч; вісь Y від нуля.
    Перехід на сусідній місяць зсуває стрічку на крок, як на барографі; інші переходи — плавна заміна. */
function drawSeis(p) {
  const box = $(".hb-seis"); if (!box) return;
  const ps = periods(), i = ps.findIndex((x) => x.id === p.id); if (i < 0) return;
  const N = ($("#barometer")?.clientWidth || 1000) < 720 ? 12 : 24; // на вузькому екрані рік, інакше два
  const win = ps.slice(Math.max(0, i - N + 1), i + 1), W = 1440, H = 200, step = W / (N - 1), base = H - 22;
  const max = Math.max(20, ...win.map((x) => x.total || 0));
  const pts = win.map((x, k) => [W - (win.length - 1 - k) * step, base - ((x.total || 0) / max) * (base - 18)]);
  const path = pts.map(([x, y], k) => {
    if (!k) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const p0 = pts[k - 2] || pts[k - 1], p1 = pts[k - 1], p3 = pts[k + 1] || [x, y];
    const c1x = p1[0] + (x - p0[0]) / 6, c1y = p1[1] + (y - p0[1]) / 6, c2x = x - (p3[0] - p1[0]) / 6, c2y = y - (p3[1] - p1[1]) / 6;
    return `C${c1x.toFixed(1)} ${Math.min(base, c1y).toFixed(1)} ${c2x.toFixed(1)} ${Math.min(base, c2y).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join("");
  const ticks = win.map((x, k) => { const tx = pts[k][0].toFixed(1), jan = x.id.endsWith("-01"); return `M${tx} ${base + 6}V${base + (jan ? 20 : 12)}`; }).join("");
  const last = pts[pts.length - 1], tr = document.createElement("div");
  tr.className = "hb-trace";
  tr.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="M0 ${base}H${W}M0 ${(base * 0.36).toFixed(0)}H${W}M0 ${(base * 0.68).toFixed(0)}H${W}" stroke="rgba(255,255,255,.13)" stroke-width="1" stroke-dasharray="2 6" vector-effect="non-scaling-stroke"/><path d="${ticks}" stroke="rgba(255,255,255,.3)" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="${path}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${path}" fill="none" stroke="rgba(255,255,255,.62)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><i class="hb-head" style="left:100%;top:${((last[1] / H) * 100).toFixed(2)}%"></i>`;
  const old = $$(".hb-trace", box);
  box.append(tr);
  const dir = seisIdx == null ? 0 : Math.sign(i - seisIdx), shift = ((step / W) * 100).toFixed(2) + "%";
  seisIdx = i;
  if (REDUCED || !old.length || !tr.animate) { old.forEach((o) => o.remove()); return; }
  const opt = { duration: 720, easing: "cubic-bezier(.22,.61,.36,1)", fill: "both" };
  tr.animate([{ transform: `translate3d(${dir ? (dir > 0 ? shift : "-" + shift) : "0"},0,0)`, opacity: 0 }, { transform: "translate3d(0,0,0)", opacity: 1 }], opt);
  old.forEach((o) => o.animate([{ transform: "translate3d(0,0,0)", opacity: 1 }, { transform: `translate3d(${dir ? (dir > 0 ? "-" + shift : shift) : "0"},0,0)`, opacity: 0 }], opt).finished.then(() => o.remove(), () => o.remove()));
}

/** Центр радара: на широкому екрані — вісь стрілки барометра; в одну колонку барометр унизу, тож радар крутиться довкола числа */
function radarCentre(hero, hr, dr) {
  if (hr.width >= 720) return [dr.left + dr.width / 2 - hr.left, dr.top + dr.height / 2 - hr.top];
  const hd = $(".hero-head", hero)?.getBoundingClientRect();
  return [hr.width * 0.62, hd ? (hd.top + hd.bottom) / 2 - hr.top : hr.height * 0.3];
}
/** Центр кілець і радара — вісь стрілки барометра (залежить від ширини екрана); смуга барограми — між перемикачем місяця і числом */
export function placeBg() {
  const hero = $("#barometer"), bg = $(".hero-bg"), d = $("#dial");
  if (!hero || !bg || !d) return;
  const hr = hero.getBoundingClientRect(), dr = d.getBoundingClientRect();
  const [px, py] = bgV === "radar" ? radarCentre(hero, hr, dr) : [dr.left + dr.width / 2 - hr.left, dr.top + dr.height / 2 - hr.top];
  bg.style.setProperty("--px", Math.round(px) + "px");
  bg.style.setProperty("--py", Math.round(py) + "px");
  if (bgV === "radar") bg.classList.toggle("mid", hr.width < 720);
  if (bgV === "pulse") {
    const top = $(".hero-top", hero) || $(".period", hero), head = $(".hero-head", hero);
    if (top && head) {
      const a = top.getBoundingClientRect().bottom - hr.top + 16, b = head.getBoundingClientRect().top - hr.top - 12;
      bg.style.setProperty("--st", Math.round(a) + "px");
      bg.style.setProperty("--sh", Math.round(Math.max(110, b - a)) + "px");
      const n = hr.width < 720 ? 12 : 24;
      if (lastP && bg.dataset.n && +bg.dataset.n !== n) { seisIdx = null; drawSeis(lastP); }
      bg.dataset.n = n;
    }
  }
  if (bgV === "radar") layoutBlips();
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
