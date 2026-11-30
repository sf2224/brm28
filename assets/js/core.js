// Ядро: дані, стан у URL, запити до даних, дрібні помічники.
import "./select.js";
import { makeI18n } from "./i18n.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Слабкий пристрій (2 ядра або ≤2 ГБ пам'яті): без розмиття шапки, менше шарів у фоні першого екрана.
    Для перевірки вручну: ?fx=lite вмикає легкий режим, ?fx=full — повний (наприклад, якщо пристрій визначено помилково). */
const FX = new URLSearchParams(location.search).get("fx");
export const WEAK = FX === "full" ? false : FX === "lite" ? true : (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
/** Чи малює браузер без відеокарти (GPU у чорному списку, віртуальна машина, вимкнене прискорення).
    Тоді великі анімовані шари й розмиття рахує процесор: за вимірами в програмному композитингу фон із хвилями
    знижує частоту кадрів до ~35 fps, а легкий режим тримає 60. Перевірка одна, коли браузер вільний (~15 мс). */
export function onSoftwareRender(cb) {
  if (WEAK || FX === "full") return;
  const run = () => {
    let soft = false;
    try {
      const c = document.createElement("canvas"), gl = c.getContext("webgl", { failIfMajorPerformanceCaveat: true });
      if (!gl) soft = true;
      else {
        const d = gl.getExtension("WEBGL_debug_renderer_info"), r = String(d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
        soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    } catch { soft = true; }
    if (soft) cb();
  };
  "requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 800);
}

export const D = { data: null, map: null };
/** Корінь сайту (на GitHub Pages це /brm28/): від нього будуються адреси даних і сторінок */
export const BASE = new URL("../../", import.meta.url).href;
export function pageURL(path = "", params = {}) {
  const u = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) if (v !== null && v !== undefined && v !== "") u.searchParams.set(k, v);
  return u.pathname + u.search + u.hash;
}
export let I = makeI18n("uk");

const DEFAULTS = { lang: "uk", m: "", scope: "month", side: "", cat: "", reg: "", med: "", q: "", view: "list", case: "", bf: "all", by: "", smode: "count", mmode: "all", mview: "iso", tlo: "desc" };
export const state = { ...DEFAULTS };
const listeners = new Set();
export function onChange(fn) { listeners.add(fn); }

export function readURL() {
  const u = new URLSearchParams(location.search);
  for (const k of Object.keys(DEFAULTS)) if (u.has(k)) state[k] = u.get(k);
  if (!["uk", "en"].includes(state.lang)) state.lang = "uk";
  I = makeI18n(state.lang);
  return u;
}
let urlExtras = null;
/** Окремі сторінки додають до адреси власні параметри (наприклад, a і b на сторінці порівняння) */
export function setURLExtras(fn) { urlExtras = fn; }
/** Зміна періоду, масштабу чи вигляду додає крок в історію браузера (кнопка «Назад» повертає попередній стан); фільтри й пошук лише оновлюють адресу */
const HISTORY_KEYS = new Set(["m", "scope", "view"]);
export function writeURL(extra = {}, push = false) {
  const u = new URLSearchParams();
  if (urlExtras) for (const [k, v] of Object.entries(urlExtras())) if (v !== null && v !== undefined && v !== "") u.set(k, v);
  for (const [k, v] of Object.entries(state)) {
    if (!(k in DEFAULTS)) continue;
    if (k === "m" && v === latestFull().id) continue;
    if (v !== DEFAULTS[k] && v !== "") u.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) if (v !== null && v !== undefined && v !== "") u.set(k, v);
  const s = u.toString();
  const url = location.pathname + (s ? "?" + s : "") + location.hash;
  if (push && url !== location.pathname + location.search + location.hash) history.pushState(null, "", url);
  else history.replaceState(null, "", url);
}
export function setState(patch, opts = {}) {
  const changed = Object.keys(patch).filter((k) => state[k] !== patch[k]);
  if (!changed.length) return;
  Object.assign(state, patch);
  if (changed.includes("lang")) I = makeI18n(state.lang);
  if (!opts.silentURL) writeURL(opts.extra, opts.push ?? changed.some((k) => HISTORY_KEYS.has(k)));
  listeners.forEach((fn) => fn(changed));
}
/** «Назад» і «Вперед»: стан читається з адреси, перемальовуються лише змінені частини */
if (typeof window !== "undefined") window.addEventListener("popstate", () => {
  const before = { ...state };
  Object.assign(state, DEFAULTS);
  readURL();
  const changed = Object.keys(DEFAULTS).filter((k) => before[k] !== state[k]);
  if (changed.length) listeners.forEach((fn) => fn(changed));
});

export async function loadData() {
  const [data, map] = await Promise.all(
    ["data/barometer.json", "data/map.json"].map((u) => fetch(BASE + u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }))
  );
  D.data = data; D.map = map;
  data.periods.sort((a, b) => a.id.localeCompare(b.id));
  data.byId = Object.fromEntries(data.periods.map((p) => [p.id, p]));
  data.cases.forEach((c, i) => { c._i = i; });
  return D;
}

/* ---------- Запити ---------- */
export const periods = () => D.data.periods;
export const period = (id) => D.data.byId[id];
/** Чи навів ІМІ поділ за сторонами для цього місяця (до 2022 року поділу немає: це «не застосовується», а не нуль) */
export const hasSplit = (p) => !!p && p.ru != null && p.ua != null;
export const latestFull = () => [...D.data.periods].reverse().find((p) => p.completeness === "full");
export const current = () => period(state.m) || latestFull();
export const currentYear = () => latestFull().year;
export const yearPeriods = (y) => D.data.periods.filter((p) => p.year === y);
export const fullYearPeriods = () => yearPeriods(currentYear()).filter((p) => p.completeness === "full");
export function prevPeriod(p) { const i = D.data.periods.indexOf(p); return i > 0 ? D.data.periods[i - 1] : null; }
export function nextPeriod(p) { const i = D.data.periods.indexOf(p); return i >= 0 && i < D.data.periods.length - 1 ? D.data.periods[i + 1] : null; }
export const cat = (k) => D.data.categories[k];
export const catName = (k) => (I.lang === "en" ? cat(k).en : cat(k).uk);
export const sideName = (s, long) => { const x = D.data.sides[s]; return I.lang === "en" ? (long ? x.en : x.enShort) : (long ? x.ukLong : x.uk); };
/** Повна назва сторони, узгоджена з числом: «1 злочин, вчинений Росією», «4 злочини…», «5 злочинів…».
 *  Форми слів — у data/barometer.json (sides.*.countUk / countEn), правило вибору форми — plural() в i18n.js */
export const sideCount = (s, n) => { const x = D.data.sides[s], f = I.lang === "en" ? x.countEn : x.countUk; return f ? I.pl(n, f) : sideName(s, true); };

export function regionName(r, short) {
  if (!r) return "";
  if (I.lang === "en") {
    const e = D.data.regions[r] || r;
    if (r === "Київ" || r === "Росія") return e;
    if (r === "Крим") return "Crimea";
    return short ? e : e + " Oblast";
  }
  if (r === "Київ") return I.t.regionCity;
  if (r === "Крим") return I.t.crimea;
  if (r === "Росія") return I.t.russia;
  return short ? r + I.t.regionSuffix : r + " область";
}

/** Випадки в межах аналітичного періоду (scope) */
export function scopePeriods() {
  if (state.scope === "year") return fullYearPeriods();
  const p = current();
  return p.completeness === "full" ? [p] : [];
}
export function scopeLabel() {
  if (state.scope === "year") {
    const ps = fullYearPeriods();
    return I.lang === "uk" ? `${I.monthNom(ps[0].month)}–${I.monthNom(ps[ps.length - 1].month).toLowerCase()} ${currentYear()}` : `${I.monthNom(ps[0].month)}–${I.monthNom(ps[ps.length - 1].month)} ${currentYear()}`;
  }
  return I.periodLabel(current());
}
export function casesFor(ids) { const set = new Set(ids); return D.data.cases.filter((c) => set.has(c.period)); }
export function countsFor(ps) {
  const out = {};
  ps.forEach((p) => p.counts && Object.entries(p.counts).forEach(([k, v]) => { out[k] = (out[k] || 0) + v; }));
  return out;
}
export function sumBy(ps, key) { return ps.reduce((a, p) => a + (p[key] || 0), 0); }

/* ---------- Дрібниці ---------- */
export function h(tag, attrs = {}, html = "") {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v; else if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? "" : v);
  }
  if (html) el.innerHTML = html;
  return el;
}
export function tween(el, to, ms = 700, fmt = (x) => I.n(x)) {
  const from = parseFloat(el.dataset.v ?? to);
  el.dataset.v = to;
  if (REDUCED || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  // оновлюємо наявний текстовий вузол, а не створюємо новий на кожному кадрі
  if (!el.firstChild || el.firstChild.nodeType !== 3 || el.childNodes.length > 1) el.textContent = fmt(from);
  const node = el.firstChild;
  const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3), v = fmt(Math.round(from + (to - from) * e)); if (node.nodeValue !== v) node.nodeValue = v; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = h("textarea", { style: "position:fixed;opacity:0" }); ta.value = text; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch {} ta.remove(); return ok;
  }
}
export function toast(msg) {
  let t = $("#toast"); if (!t) { t = h("div", { id: "toast", role: "status", "aria-live": "polite" }); document.body.append(t); }
  t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2200);
}
export function pctChange(a, b) { return a === 0 ? null : Math.round(((b - a) / a) * 100); }
export function dataUpdatedText() { return I.date(D.data.meta.dataUpdated); }
export function shareURL(params) {
  const u = new URL(location.href); u.search = new URLSearchParams(params).toString(); u.hash = ""; return u.toString();
}
export const ICON = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M21 16l-5-5-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  notes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h9l3 3v13H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 11h6M9 15h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  chevL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevD: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16M9 3v4M15 3v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  compare: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16M17 4v16M4 8h6M14 16h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 21h6M12 17v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6M5 20h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
};
