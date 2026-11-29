// Хромований барометр: шкала 0–max, кольорова смуга (Росія / українська сторона), стрілка з пружиною, логотип ІМІ.
import { LOGO_BODY } from "./logo.js";

const A0 = -84, A1 = 84, C = 500;
const r1 = (n) => Math.round(n * 10) / 10;
function P(r, a) { const t = (a * Math.PI) / 180; return [C + r * Math.sin(t), C - r * Math.cos(t)]; }
function arc(r, a0, a1) { const p = P(r, a0), q = P(r, a1); return `M${r1(p[0])} ${r1(p[1])}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${r1(q[0])} ${r1(q[1])}`; }
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Плитка логотипа ІМІ (офіційна темна версія) */
export function logoTile(x, y, s) {
  const k = s / 502.3;
  const tile = LOGO_BODY.match(/<rect[^>]*class="lg-3"[^>]*\/>/)?.[0] || "";
  const rest = (LOGO_BODY.match(/<path class="lg-2"[^>]*\/>|<circle class="lg-1"[^>]*\/>/g) || []).join("");
  return `<g transform="translate(${x} ${y}) scale(${k.toFixed(5)})">${tile.replace('class="lg-3"', 'fill="#222"')}${rest.replaceAll('class="lg-2"', 'fill="#fff"').replaceAll('class="lg-1"', 'fill="#405bff"')}</g>`;
}

/** Знак ІМІ (літера М і три крапки) без плитки, вписаний у коло радіуса r з центром (cx, cy) */
export function logoMark(cx, cy, r) {
  const k = r / 214, rest = (LOGO_BODY.match(/<path class="lg-2"[^>]*\/>|<circle class="lg-1"[^>]*\/>/g) || []).join("");
  return `<g transform="translate(${r1(cx - 251 * k)} ${r1(cy - 251 * k)}) scale(${k.toFixed(5)})">${rest.replaceAll('class="lg-2"', 'fill="#fff"').replaceAll('class="lg-1"', 'fill="#405bff"')}</g>`;
}

export function createDial(el, { prefix = "d", max = 30, title = "БАРОМЕТР СВОБОДИ СЛОВА", sub = "", overLabel = null } = {}) {
  const id = (s) => `${prefix}-${s}`;
  const ang = (v) => A0 + ((A1 - A0) * v) / max;
  const s = [];
  s.push(`<defs>
    <linearGradient id="${id("ng")}" x1="0" x2="1"><stop offset="0" stop-color="#0d1a2c"/><stop offset=".48" stop-color="#2c3d55"/><stop offset=".52" stop-color="#0f1d31"/><stop offset="1" stop-color="#0d1a2c"/></linearGradient>
    <radialGradient id="${id("cap")}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#c9d2de"/><stop offset="1" stop-color="#5e6d82"/></radialGradient>
    <radialGradient id="${id("cap2")}" cx=".4" cy=".32" r=".95"><stop offset="0" stop-color="#2a2f38"/><stop offset="1" stop-color="#111318"/></radialGradient>
    <filter id="${id("blur")}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
    <path id="${id("t")}" d="${arc(246, -60, 60)}"/>
  </defs>`);
  s.push(`<path d="${arc(338, A0, A1)}" fill="none" stroke="#e4e9f0" stroke-width="22"/>`);
  s.push(`<path id="${id("ru")}" class="band" d="${arc(338, A0, A1)}" pathLength="${max}" fill="none" stroke="#A81D30" stroke-width="22" stroke-dasharray="0 ${max * 2}"/>`);
  s.push(`<path id="${id("ua")}" class="band" d="${arc(338, A0, A1)}" pathLength="${max}" fill="none" stroke="#F8C828" stroke-width="22" stroke-dasharray="0 0 0 ${max * 2}"/>`);
  for (let v = 0; v <= max; v++) {
    const a = ang(v), major = v % 5 === 0, p = P(366, a), q = P(major ? 406 : 389, a);
    s.push(`<line x1="${r1(p[0])}" y1="${r1(p[1])}" x2="${r1(q[0])}" y2="${r1(q[1])}" stroke="#22324a" stroke-width="${major ? 4.2 : 1.8}" stroke-linecap="round"/>`);
    if (major) { const t = P(446, a); s.push(`<text x="${r1(t[0])}" y="${r1(t[1])}" text-anchor="middle" dominant-baseline="central" font-family="KyivType Sans, Overpass, sans-serif" font-weight="700" font-size="${v % 10 === 0 ? 40 : 31}" fill="${v % 10 === 0 ? "#14233a" : "#4a5a70"}">${v}</text>`); }
  }
  for (let v = 0; v < max; v++) { const a = ang(v + 0.5), p = P(366, a), q = P(377, a); s.push(`<line x1="${r1(p[0])}" y1="${r1(p[1])}" x2="${r1(q[0])}" y2="${r1(q[1])}" stroke="#8a97a9" stroke-width="1"/>`); }
  s.push(`<path d="${arc(366, A0, A1)}" fill="none" stroke="#22324a" stroke-width="1.4"/>`);
  s.push(`<text font-family="Overpass, sans-serif" font-size="17" font-weight="600" letter-spacing="4.5" fill="#7d8a9c"><textPath href="#${id("t")}" startOffset="50%" text-anchor="middle">${title}</textPath></text>`);
  if (sub) s.push(`<text x="500" y="430" text-anchor="middle" font-family="Overpass, sans-serif" font-size="18" fill="#7d8a9c">${sub}</text>`);
  // Значення понад максимум шкали: стрілка впирається в кінець шкали, а біля нього з'являється позначка «понад N».
  { const e = P(300, A1 - 4); s.push(`<g id="${id("over")}" visibility="hidden"><text x="${r1(e[0])}" y="${r1(e[1])}" text-anchor="end" dominant-baseline="central" font-family="Overpass, sans-serif" font-weight="600" font-size="26" fill="#8A1727">${overLabel ? overLabel(max) : "> " + max}</text></g>`); }
  s.push(`<g id="${id("nsh")}" opacity=".28" filter="url(#${id("blur")})"><path d="M492 530L497 118h6L508 530z" fill="#000"/></g>`);
  s.push(`<g id="${id("n")}"><path d="M500 530a13 13 0 0 1-13-13L496 112h8l9 405a13 13 0 0 1-13 13z" fill="url(#${id("ng")})"/><path d="M500 500V124" stroke="rgba(255,255,255,.28)" stroke-width="1.2"/></g>`);
  // Вісь стрілки: сталевий обідок і чорний диск із логотипом ІМІ (логотип не обертається разом зі стрілкою)
  s.push(`<circle cx="500" cy="500" r="58" fill="url(#${id("cap")})"/><circle cx="500" cy="500" r="58" fill="none" stroke="rgba(13,26,44,.35)"/><circle cx="500" cy="500" r="50" fill="url(#${id("cap2")})"/><circle cx="500" cy="500" r="50" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>${logoMark(500, 500, 39)}`);
  el.innerHTML = `<div class="d-shadow"></div><div class="d-case"></div><div class="d-rim"></div><div class="d-rim2"></div><div class="d-well"></div><div class="d-face"></div><svg class="d-svg" viewBox="0 0 1000 1000" aria-hidden="true">${s.join("")}</svg><div class="d-glass"></div>`;
  const n = el.querySelector("#" + id("n")), sh = el.querySelector("#" + id("nsh")), ru = el.querySelector("#" + id("ru")), ua = el.querySelector("#" + id("ua")), over = el.querySelector("#" + id("over"));
  const G = { val: 0, vel: 0, raf: 0 };
  const draw = () => { const a = ang(Math.max(-0.3, Math.min(max + 0.3, G.val))); n.setAttribute("transform", `rotate(${r1(a)} 500 500)`); sh.setAttribute("transform", `translate(10 14) rotate(${r1(a)} 500 500)`); };
  draw();
  return {
    set(p, animate = true) {
      // без поділу за сторонами смуга нейтральна: це «не застосовується», а не нуль
      const split = p.ru != null && p.ua != null, tot = Math.min(p.total, max), r = split ? Math.min(p.ru, max) : 0, u = Math.max(0, tot - r);
      ua.setAttribute("stroke", split ? "#F8C828" : "#9aa6b8");
      over.setAttribute("visibility", p.total > max ? "visible" : "hidden");
      ru.setAttribute("stroke-dasharray", `${r} ${max * 2}`);
      ua.setAttribute("stroke-dasharray", `0 ${r} ${u} ${max * 2}`);
      cancelAnimationFrame(G.raf);
      if (REDUCED || !animate) { G.val = tot; draw(); return; }
      // пружина рахується в реальному часі дрібними кроками по 16 мс: на повільному пристрої з кількома кадрами
      // на секунду стрілка доходить до числа так само швидко, а не за десятки секунд; через 2,5 с — гарантовано на місці
      let last = performance.now(); const t0 = last;
      const step = (t) => {
        let left = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t;
        while (left > 0) { const dt = Math.min(0.016, left); left -= dt; G.vel += (52 * (tot - G.val) - 10 * G.vel) * dt; G.val += G.vel * dt; }
        draw();
        if (t - t0 < 2500 && (Math.abs(G.vel) > 0.01 || Math.abs(tot - G.val) > 0.01)) G.raf = requestAnimationFrame(step); else { G.val = tot; G.vel = 0; draw(); }
      };
      G.raf = requestAnimationFrame(step);
    }
  };
}
