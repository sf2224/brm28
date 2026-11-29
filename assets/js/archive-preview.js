// Превʼю «Машини часу» на головній: мала мозаїка 29 років у кольорах епох ІМІ і посилання на окрему сторінку.
// Покажчик архіву (data/history/index.json) завантажується лише тоді, коли розділ наближається до екрана.
import { $, $$, esc, I, state, pageURL, BASE } from "./core.js";
import { ERAS, eraOf } from "./eras.js";

let index = null, loading = null;
const FIRST = 1998;

function headline(x) { return x.annual ? x.annual.v : x.monthlySum ? x.monthlySum.v : null; }

export function renderArchive() {
  const uk = I.lang === "uk", lang = state.lang !== "uk" ? { lang: state.lang } : {};
  const last = index ? index.to : new Date().getFullYear();
  const years = Array.from({ length: last - FIRST + 1 }, (_, i) => FIRST + i);
  const info = (y) => index?.years.find((x) => x.y === y);
  const tile = (y) => {
    const e = eraOf(y), x = info(y), v = x ? headline(x) : null, none = x ? x.kind === "none" : y < 2003;
    const href = none ? pageURL("archive/", lang) : pageURL("archive/", { ...lang, year: y });
    const label = `${y}${v != null ? `: ${v} ${uk ? I.pl(v, ["порушення", "порушення", "порушень"]) : v === 1 ? "violation" : "violations"}` : none ? (uk ? ": звітів онлайн немає" : ": no reports online") : ""}`;
    return `<a class="amt${!x || v == null ? " muted" : ""}${none ? " none" : ""}" style="--bg:${e.bg};--ink:${e.ink}" href="${esc(href)}" aria-label="${esc(label)}"><b>${y}</b>${v != null ? `<span>${I.n(v)}</span>` : ""}</a>`;
  };
  $("#archive").innerHTML = `<div class="am">
    <div class="am-text"><div class="tags"><span class="tag">${esc(I.t.archive.tag)}</span></div>
      <h2 class="h2" id="archive-title">${uk ? `Машина часу: <span class="hl">${years.length} ${I.pl(years.length, ["рік", "роки", "років"])}</span> моніторингу` : `Time machine: <span class="hl">${years.length} years</span> of monitoring`}</h2>
      <p class="lead">${esc(uk ? "Усі роки «Барометра» на одному екрані. Оберіть рік, щоб побачити головне число, місяці й оригінальні звіти ІМІ, або порівняйте місяць тоді й зараз." : "Every year of the Barometer on one screen. Pick a year to see its key figure, months and IMI's original reports, or compare a month then and now.")}</p>
      <ul class="am-key">${ERAS.map((e) => `<li style="--bg:${e.bg}">${e.from}–${Math.min(e.to, last)}</li>`).join("")}</ul>
      <p class="am-go"><a class="btn-ink" href="${esc(pageURL("archive/", lang))}">${esc(uk ? "Відкрити машину часу" : "Open the time machine")}</a></p></div>
    <nav class="am-grid" aria-label="${esc(uk ? "Роки моніторингу" : "Years of monitoring")}">${years.map(tile).join("")}</nav></div>`;
  if (!index) lazyLoad();
}

function lazyLoad() {
  const el = $("#archive");
  if (!el || loading) return;
  const go = () => {
    loading = fetch(BASE + "data/history/index.json").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) { index = d; renderArchive(); } }).catch(() => {});
  };
  if (!("IntersectionObserver" in window)) return go();
  const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "600px 0px" });
  io.observe(el);
}
