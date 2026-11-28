// Студія інфографіки у стилі інфографік ІМІ: синя плашка-заголовок, темне поле з картками, синя плашка з логотипом.
// Для кожного формату своя композиція; логотип однакового розміру й на однаковому місці в межах формату.
import { $, $$, h, esc, I, D, current, period, periods, catName, regionName, casesFor, ICON, download } from "./core.js";
import { openDialog } from "./ui.js";
import { makeI18n, plural } from "./i18n.js";
import { ICONS, LOGO_BODY, LOGO_VB } from "./icons.js";
import { iconFor } from "./summary.js";

const FORMATS = {
  "1080x1080": { W: 1080, H: 1080, pad: 54, head: 410, title: 64, foot: 110, cols: 3, tileH: 230, sum: 24 },
  "1080x1350": { W: 1080, H: 1350, pad: 54, head: 470, title: 74, foot: 120, cols: 3, tileH: 270, sum: 27 },
  "1080x1920": { W: 1080, H: 1920, pad: 60, head: 640, title: 90, foot: 140, cols: 2, tileH: 300, sum: 34 },
  "1920x1080": { W: 1920, H: 1080, pad: 60, head: 0, title: 70, foot: 120, cols: 3, tileH: 250, sum: 30 }
};
const S = { p: "", stat: "cats", cat: "", reg: "", lang: "uk", fmt: "1080x1350" };
let fontCSS = null;

function wrap(text, size, maxW, k = 0.56) {
  const words = String(text).split(/\s+/), lines = []; let line = "";
  words.forEach((w) => { const tr = line ? line + " " + w : w; if (tr.length * size * k > maxW && line) { lines.push(line); line = w; } else line = tr; });
  if (line) lines.push(line); return lines;
}
const tsp = (lines, x, lh) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join("");
const icon = (name, x, y, s, col) => { const src = ICONS[name]; if (!src) return ""; return src.replace("<svg", `<svg x="${x}" y="${y}" width="${s}" height="${s}" color="${col}" style="color:${col}"`).replace(/aria-hidden="true" focusable="false"/, ""); };
const logo = (x, y, w) => { const hh = (w * 502.3) / 1407.2; return `<svg x="${x}" y="${y}" width="${w}" height="${hh.toFixed(1)}" viewBox="${LOGO_VB}">${LOGO_BODY.replaceAll('class="lg-3"', 'fill="#fff"').replaceAll('class="lg-2"', 'fill="#222"').replaceAll('class="lg-1"', 'fill="#405bff"')}</svg>`; };

function compose() {
  const L = makeI18n(S.lang), F = FORMATS[S.fmt], { W, H, pad } = F, land = W > H, uk = S.lang === "uk";
  const p = period(S.p);
  const cn = (k) => (uk ? D.data.categories[k].uk : D.data.categories[k].en);
  const rn = (r) => (uk ? (r === "Київ" ? "м. Київ" : r + " область") : (D.data.regions[r] || r) + (r === "Київ" ? "" : " Oblast"));
  const o = [];
  o.push(`<defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a78d9"/><stop offset=".55" stop-color="#166cc9"/><stop offset="1" stop-color="#0b4f9a"/></linearGradient><radialGradient id="bgr" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#18233a"/><stop offset="1" stop-color="#070b14"/></radialGradient></defs>`);
  o.push(`<rect width="${W}" height="${H}" fill="url(#bgr)"/>`);
  const monthLabel = `${L.monthNom(p.month)} ${p.year}`;
  const title = uk ? ["БАРОМЕТР", "СВОБОДИ СЛОВА"] : ["FREEDOM OF SPEECH", "BAROMETER"];
  const sum = uk ? `Протягом ${L.monthGen(p.month)} ${p.year} року ІМІ зафіксував ${p.total} ${plural("uk", p.total, ["випадок", "випадки", "випадків"])} порушення свободи слова. З них ${p.ru} ${plural("uk", p.ru, ["злочин", "злочини", "злочинів"])} ${p.ru === 1 ? "вчинила" : "вчинила"} Росія. З боку української сторони зафіксовано ${p.ua} ${plural("uk", p.ua, ["порушення", "порушення", "порушень"])}.`
    : `IMI recorded ${p.total} press freedom violations in ${L.monthNom(p.month)} ${p.year}. Of these, ${p.ru} were committed by Russia. ${p.ua} violations by Ukrainian actors were recorded.`;
  // Заголовна плашка
  let bodyX = pad, bodyY, bodyW = W - pad * 2, bodyH;
  if (land) {
    const hw = 760;
    o.push(`<rect x="${pad}" y="${pad}" width="${hw}" height="${H - pad * 2 - F.foot - 24}" rx="44" fill="url(#hg)"/>`);
    o.push(`<rect x="${pad + 48}" y="${pad + 48}" width="${monthLabel.length * 17 + 52}" height="56" rx="16" fill="#0b3d78"/><text x="${pad + 74}" y="${pad + 86}" font-family="Overpass" font-size="28" fill="#fff">${esc(monthLabel)}</text>`);
    o.push(`<text x="${pad + 48}" y="${pad + 210}" font-family="KyivType Sans" font-weight="700" font-size="${F.title}" fill="#fff">${tsp(title, pad + 48, F.title * 1.02)}</text>`);
    o.push(`<text x="${pad + 48}" y="${pad + 210 + F.title * 1.02 + 90}" font-family="Overpass" font-weight="600" font-size="${F.sum}" fill="#FFBF0B">${tsp(wrap(sum, F.sum, hw - 96), pad + 48, F.sum * 1.4)}</text>`);
    bodyX = pad + hw + 48; bodyY = pad; bodyW = W - bodyX - pad; bodyH = H - pad * 2 - F.foot - 24;
  } else {
    o.push(`<rect x="${pad}" y="${pad}" width="${W - pad * 2}" height="${F.head}" rx="44" fill="url(#hg)"/>`);
    o.push(`<rect x="${pad + 44}" y="${pad + 44}" width="${monthLabel.length * 17 + 52}" height="56" rx="16" fill="#0b3d78"/><text x="${pad + 70}" y="${pad + 82}" font-family="Overpass" font-size="28" fill="#fff">${esc(monthLabel)}</text>`);
    o.push(`<text x="${pad + 44}" y="${pad + 108 + F.title}" font-family="KyivType Sans" font-weight="700" font-size="${F.title}" fill="#fff">${tsp(title, pad + 44, F.title * 1.02)}</text>`);
    const sy = pad + 108 + F.title * 2.02 + 58, ss = F.sum;
    o.push(`<text x="${pad + 44}" y="${sy}" font-family="Overpass" font-weight="600" font-size="${ss}" fill="#FFBF0B">${tsp(wrap(sum, ss, W - pad * 2 - 88), pad + 44, ss * 1.38)}</text>`);
    bodyY = pad + F.head + 40; bodyH = H - bodyY - pad - F.foot - 24;
  }
  // Легенда
  const legY = bodyY + (land ? 40 : 10);
  const legTitle = uk ? "Види та кількість порушень" : "Violation types and numbers";
  o.push(`<text x="${bodyX}" y="${legY + 34}" font-family="KyivType Sans" font-weight="700" font-size="${land ? 44 : 40}" fill="#fff">${tsp(wrap(legTitle, land ? 44 : 40, land ? 520 : 420, 0.6), bodyX, 48)}</text>`);
  const lx = bodyX + (land ? 560 : 470), lw = bodyX + bodyW - lx;
  o.push(`<rect x="${lx}" y="${legY + 4}" width="22" height="22" rx="5" fill="#D94343"/><text x="${lx + 36}" y="${legY + 22}" font-family="Overpass" font-size="20" fill="rgba(255,255,255,.75)">${esc(uk ? "злочини, вчинені Росією" : "crimes committed by Russia")}</text>`);
  o.push(`<rect x="${lx}" y="${legY + 44}" width="22" height="22" rx="5" fill="#FFBF0B"/><text x="${lx + 36}" y="${legY + 62}" font-family="Overpass" font-size="20" fill="rgba(255,255,255,.75)">${tsp(wrap(uk ? "порушення, за які відповідає українська сторона" : "violations by Ukrainian actors", 20, lw - 40), lx + 36, 26)}</text>`);
  const gy = legY + (S.fmt === "1080x1080" ? 112 : 130), gh = bodyY + bodyH - gy;
  // Тіло
  const tile = (x, y, w, hgt, side, num, label, ic) => {
    const col = side === "ru" ? "#D94343" : "#FFBF0B", ink = side === "ru" ? "#fff" : "#101828";
    const bs = Math.min(84, hgt * 0.3), ix = Math.min(hgt * 0.42, w * 0.4);
    return `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="30" fill="#141c2e" stroke="${col}" stroke-width="4"/>${icon(ic, x + (w - ix) / 2, y + 26, ix, "rgba(255,255,255,.9)")}
      <rect x="${x + 22}" y="${y + hgt - bs - 22}" width="${bs + (String(num).length > 1 ? 30 : 0)}" height="${bs}" rx="16" fill="${col}"/><text x="${x + 22 + (bs + (String(num).length > 1 ? 30 : 0)) / 2}" y="${y + hgt - 22 - bs * 0.24}" text-anchor="middle" font-family="KyivType Sans" font-weight="700" font-size="${bs * 0.72}" fill="${ink}">${num}</text>
      ${(() => { const bw = bs + (String(num).length > 1 ? 30 : 0), lx = x + 22 + bw + 16, avail = x + w - 18 - lx, longest = Math.max(...String(label).split(/\s+/).map((wd) => wd.length)), fs = Math.max(15, Math.min(24, avail / (longest * 0.6))); const ls = wrap(label, fs, avail, 0.6); return `<text x="${lx}" y="${y + hgt - 22 - bs / 2 - ((ls.length - 1) * fs * 1.25) / 2 + fs * 0.35}" font-family="Overpass" font-weight="600" font-size="${fs.toFixed(1)}" fill="#fff">${tsp(ls, lx, fs * 1.25)}</text>`; })()}`;
  };
  if (S.stat === "cats") {
    const rows = p.counts ? Object.entries(p.counts).sort((a, b) => (D.data.categories[a[0]].side === "ru" ? 0 : 1) - (D.data.categories[b[0]].side === "ru" ? 0 : 1) || b[1] - a[1]) : [];
    const cols = rows.length <= 4 && !land ? 2 : F.cols, rowsN = Math.max(1, Math.ceil(rows.length / cols)), gap = 22;
    const tw = (bodyW - gap * (cols - 1)) / cols, th = Math.min(F.tileH, (gh - gap * (rowsN - 1)) / rowsN);
    rows.forEach(([k, v], i) => { const c = i % cols, r = Math.floor(i / cols); o.push(tile(bodyX + c * (tw + gap), gy + r * (th + gap), tw, th, D.data.categories[k].side, v, cn(k), iconFor(k))); });
    if (!rows.length) o.push(`<text x="${bodyX}" y="${gy + 60}" font-family="Overpass" font-size="30" fill="#fff">${esc(uk ? "Категорії за цей місяць ще не внесено" : "Categories for this month not yet added")}</text>`);
  } else if (S.stat === "sides" || S.stat === "total") {
    const gap = 22, vertical = !land && S.fmt === "1080x1920", tw = vertical ? bodyW : (bodyW - gap) / 2, th = vertical ? (gh - gap) / 2 : Math.min(gh, 520);
    [["ru", p.ru], ["ua", p.ua]].forEach(([s, v], i) => {
      const x = vertical ? bodyX : bodyX + i * (tw + gap), y = vertical ? gy + i * (th + gap) : gy, col = s === "ru" ? "#D94343" : "#FFBF0B", ink = s === "ru" ? "#fff" : "#101828";
      const pc = p.total ? Math.round((v / p.total) * 100) : 0, big = Math.min(th * 0.55, 260);
      o.push(`<rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="36" fill="${col}"/><text x="${x + 36}" y="${y + 36 + big * 0.8}" font-family="KyivType Sans" font-weight="700" font-size="${big}" fill="${ink}">${v}</text><text x="${x + 36}" y="${y + th - 80}" font-family="Overpass" font-weight="600" font-size="28" fill="${ink}">${tsp(wrap(uk ? (s === "ru" ? "злочини, вчинені Росією" : "порушення з боку української сторони") : (s === "ru" ? "crimes committed by Russia" : "violations by Ukrainian actors"), 28, tw - 72), x + 36, 34)}</text><text x="${x + tw - 36}" y="${y + 60}" text-anchor="end" font-family="Overpass" font-weight="600" font-size="28" fill="${ink}">${pc}%</text>`);
    });
  } else if (S.stat === "category" || S.stat === "region") {
    let v, label, side = "ru", ic = "pin", sub = "";
    if (S.stat === "category") { v = p.counts?.[S.cat] || 0; label = cn(S.cat); side = D.data.categories[S.cat].side; ic = iconFor(S.cat); sub = uk ? (side === "ru" ? "злочини, вчинені Росією" : "порушення з боку української сторони") : (side === "ru" ? "crimes committed by Russia" : "violations by Ukrainian actors"); }
    else { const cs = casesFor([p.id]).filter((c) => c.region === S.reg && c.side !== "cr"); v = cs.length; label = rn(S.reg); side = cs.filter((c) => c.side === "ru").length >= cs.filter((c) => c.side === "ua").length ? "ru" : "ua"; sub = `${uk ? "Росія" : "Russia"}: ${cs.filter((c) => c.side === "ru").length} · ${uk ? "українська сторона" : "Ukrainian actors"}: ${cs.filter((c) => c.side === "ua").length}`; }
    const col = side === "ru" ? "#D94343" : "#FFBF0B", th = Math.min(gh, land ? 560 : 640);
    o.push(`<rect x="${bodyX}" y="${gy}" width="${bodyW}" height="${th}" rx="40" fill="#141c2e" stroke="${col}" stroke-width="5"/>${icon(ic, bodyX + bodyW - 230, gy + 40, 190, "rgba(255,255,255,.9)")}<text x="${bodyX + 44}" y="${gy + 60 + th * 0.36}" font-family="KyivType Sans" font-weight="700" font-size="${th * 0.42}" fill="${col}">${v}</text><text x="${bodyX + 44}" y="${gy + th - 120}" font-family="KyivType Sans" font-weight="700" font-size="46" fill="#fff">${tsp(wrap(label, 46, bodyW - 88, 0.6), bodyX + 44, 52)}</text><text x="${bodyX + 44}" y="${gy + th - 40}" font-family="Overpass" font-size="26" fill="rgba(255,255,255,.75)">${esc(sub)}</text>`);
  }
  // Плашка з логотипом (однакова в межах формату)
  const fy = H - pad - F.foot;
  o.push(`<rect x="${pad}" y="${fy}" width="${W - pad * 2}" height="${F.foot}" rx="40" fill="url(#hg)"/>${logo(W / 2 - 140, fy + (F.foot - 100) / 2, 280)}`);
  o.push(`<text x="${W - pad - 36}" y="${fy + F.foot / 2 + 8}" text-anchor="end" font-family="Overpass" font-size="20" fill="rgba(255,255,255,.75)">imi.org.ua</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${o.join("")}</svg>`;
}

async function b64(url) { const a = new Uint8Array(await (await fetch(url)).arrayBuffer()); let s = ""; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
async function fonts() {
  if (fontCSS) return fontCSS;
  const f = "assets/fonts/", [kt, c4, l4, c6, l6] = await Promise.all(["kyivtype-sans/KyivTypeSans-Bold.ttf", "overpass/overpass-imi-cyrillic-400.woff2", "overpass/overpass-imi-latin-400.woff2", "overpass/overpass-imi-cyrillic-600.woff2", "overpass/overpass-imi-latin-600.woff2"].map((x) => b64(f + x)));
  fontCSS = `@font-face{font-family:'KyivType Sans';font-weight:700;src:url(data:font/ttf;base64,${kt})}@font-face{font-family:'Overpass';font-weight:400;src:url(data:font/woff2;base64,${c4});unicode-range:U+0400-045F,U+0490-0491,U+2116}@font-face{font-family:'Overpass';font-weight:400;src:url(data:font/woff2;base64,${l4});unicode-range:U+0000-00FF,U+2000-206F}@font-face{font-family:'Overpass';font-weight:600;src:url(data:font/woff2;base64,${c6});unicode-range:U+0400-045F,U+0490-0491,U+2116}@font-face{font-family:'Overpass';font-weight:600;src:url(data:font/woff2;base64,${l6});unicode-range:U+0000-00FF,U+2000-206F}`;
  return fontCSS;
}
async function exportPNG() {
  const svg = compose().replace("<defs>", `<defs><style>${await fonts()}</style>`), F = FORMATS[S.fmt], k = 2;
  const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode(); await new Promise((r) => setTimeout(r, 150));
  const c = document.createElement("canvas"); c.width = F.W * k; c.height = F.H * k; c.getContext("2d").drawImage(img, 0, 0, F.W * k, F.H * k);
  c.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = fname("png"); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 800); }, "image/png");
}
const fname = (ext) => `imi-barometer-${S.p}-${S.stat}-${S.lang}-${S.fmt}.${ext}`;

export function openStudio() {
  const t = I.t.studio, uk = I.lang === "uk";
  S.p = current().id; S.lang = I.lang;
  const p = period(S.p);
  S.cat = S.cat || (p.counts ? Object.keys(p.counts)[0] : "newsroom");
  const regs = [...new Set(D.data.cases.map((c) => c.region).filter((r) => r && r !== "Росія"))].sort((a, b) => regionName(a).localeCompare(regionName(b), I.loc));
  S.reg = S.reg || regs[0];
  const sel = (id, label, html) => `<div class="field"><label for="${id}">${esc(label)}</label><span class="select"><select id="${id}">${html}</select>${ICON.chevD}</span></div>`;
  const stats = { cats: uk ? "Види та кількість (як у звіті)" : "Types and numbers (report style)", sides: t.stats.sides, category: t.cat, region: t.stats.region };
  const body = h("div", { class: "studio" });
  body.innerHTML = `<div class="studio-form">
      ${sel("s-p", I.t.scope.label, periods().slice().reverse().map((x) => `<option value="${x.id}" ${x.id === S.p ? "selected" : ""}>${esc(I.periodLabel(x))}</option>`).join(""))}
      ${sel("s-stat", t.stat, Object.entries(stats).map(([k, v]) => `<option value="${k}" ${S.stat === k ? "selected" : ""}>${esc(v)}</option>`).join(""))}
      ${sel("s-cat", t.cat, Object.entries(D.data.categories).filter(([, c]) => c.side !== "cr").map(([k]) => `<option value="${k}" ${S.cat === k ? "selected" : ""}>${esc(catName(k))}</option>`).join(""))}
      ${sel("s-reg", t.region, regs.map((r) => `<option value="${esc(r)}" ${S.reg === r ? "selected" : ""}>${esc(regionName(r))}</option>`).join(""))}
      ${sel("s-lang", t.lang, `<option value="uk" ${S.lang === "uk" ? "selected" : ""}>Українська</option><option value="en" ${S.lang === "en" ? "selected" : ""}>English</option>`)}
      <div class="field"><span class="lb">${esc(t.format)}</span><div class="toggle" role="group" aria-label="${esc(t.format)}">${Object.keys(FORMATS).map((f) => `<button type="button" data-fmt="${f}" aria-pressed="${S.fmt === f}">${f.replace("x", "×")}</button>`).join("")}</div></div>
      <div class="studio-act"><button type="button" class="btn-ink" id="s-png">${ICON.down}${esc(t.png)}</button><button type="button" class="btn" id="s-svg">${ICON.down}${esc(t.svg)}</button></div>
      <p class="note">${esc(uk ? "Логотип ІМІ стоїть однаково на кожному зображенні формату. SVG зберігає назви шрифтів для редагування. Англійські назви частини категорій ще треба звірити з ІМІ." : "The IMI logo keeps the same size and place in every image of a format. SVG keeps font names for editing. Some English category names still need to be checked with IMI.")}</p></div>
    <div class="studio-prev" id="s-prev" aria-live="polite"></div>`;
  openDialog(t.title, body, { wide: true });
  const upd = () => {
    S.p = $("#s-p").value; S.stat = $("#s-stat").value; S.cat = $("#s-cat").value; S.reg = $("#s-reg").value; S.lang = $("#s-lang").value;
    $("#s-cat").closest(".field").hidden = S.stat !== "category"; $("#s-reg").closest(".field").hidden = S.stat !== "region";
    $$("[data-fmt]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fmt === S.fmt)));
    $("#s-prev").innerHTML = compose().replace("<svg ", `<svg role="img" aria-label="${esc(t.title)}" `);
  };
  $$("#s-p, #s-stat, #s-cat, #s-reg, #s-lang").forEach((x) => x.addEventListener("change", upd));
  $$("[data-fmt]").forEach((b) => b.addEventListener("click", () => { S.fmt = b.dataset.fmt; upd(); }));
  $("#s-svg").addEventListener("click", () => download(fname("svg"), '<?xml version="1.0" encoding="UTF-8"?>\n' + compose(), "image/svg+xml"));
  $("#s-png").addEventListener("click", exportPNG);
  upd();
}
