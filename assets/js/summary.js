// «Рік у цифрах»: кольорові картки з великими числами.
import { $, $$, esc, I, D, setState, currentYear, fullYearPeriods, yearPeriods, countsFor, sumBy, catName, regionName, casesFor, pctChange, REDUCED, ICON } from "./core.js";

function tops(obj) { const max = Math.max(0, ...Object.values(obj)); return { max, keys: Object.keys(obj).filter((k) => obj[k] === max && max > 0) }; }

export function renderSummary() {
  const y = currentYear(), ps = fullYearPeriods(), t = I.t.summary;
  const first = ps[0], last = ps[ps.length - 1];
  const prevSame = yearPeriods(y - 1).filter((p) => p.month >= first.month && p.month <= last.month);
  const tot = sumBy(ps, "total"), ru = sumBy(ps, "ru"), ua = sumBy(ps, "ua");
  const pTot = sumBy(prevSame, "total"), pRu = sumBy(prevSame, "ru"), pUa = sumBy(prevSame, "ua");
  const yr = D.data.years.find((x) => x.year === y - 1);
  const per = I.lang === "uk" ? `Січень–${I.monthNom(last.month).toLowerCase()} ${y}` : `January–${I.monthNom(last.month)} ${y}`;
  const pc = (a, b) => { const c = pctChange(b, a); return c === null ? "—" : `${c >= 0 ? "+" : "−"}${I.pct(Math.abs(c))}%`; };
  const counts = countsFor(ps), ruC = {}, uaC = {};
  Object.entries(counts).forEach(([k, v]) => { (D.data.categories[k].side === "ru" ? ruC : uaC)[k] = v; });
  const tr = tops(ruC), tu = tops(uaC);
  const reg = {};
  casesFor(ps.map((p) => p.id)).forEach((c) => { if (c.side !== "cr" && c.region && c.region !== "Росія") reg[c.region] = (reg[c.region] || 0) + 1; });
  const tg = tops(reg), regSum = Object.values(reg).reduce((a, b) => a + b, 0);
  const join = (arr) => arr.join(I.lang === "uk" ? " і " : " and ");
  const m = D.data.memorial, mp = D.data.byId[m.asOf];
  const uk = I.lang === "uk";
  const cards = [
    { cls: "w3 blue", go: "dynamics", k: t.total, n: I.n(tot), to: tot, pl: per, cap: uk ? `<b>${pc(tot, pTot)}</b> порівняно з тими самими місяцями ${y - 1} року (${I.n(pTot)})` : `<b>${pc(tot, pTot)}</b> on the same months of ${y - 1} (${I.n(pTot)})` },
    { cls: "w3 black pct", go: "dynamics", k: uk ? "Зміна до минулого року" : "Change on last year", n: pc(tot, pTot), pl: uk ? `${I.n(tot)} проти ${I.n(pTot)}` : `${I.n(tot)} vs ${I.n(pTot)}`, cap: uk ? `За весь ${y - 1} рік ІМІ зафіксував ${I.n(yr?.total ?? 0)} ${I.w("violation", yr?.total ?? 0)}. У ${y}-му цю позначку перейдено вже в ${firstOver(ps, yr?.total)}.` : `IMI recorded ${I.n(yr?.total ?? 0)} ${I.w("violation", yr?.total ?? 0)} in all of ${y - 1}. In ${y} that mark was passed in ${firstOver(ps, yr?.total)}.` },
    { cls: "w3 red pair", side: "ru", k: uk ? "Злочини Росії" : "Crimes by Russia", n: I.n(ru), to: ru, pl: sideName2("ru"), cap: uk ? `<b>${pc(ru, pRu)}</b> до тих самих місяців ${y - 1} року (${I.n(pRu)})` : `<b>${pc(ru, pRu)}</b> on the same months of ${y - 1} (${I.n(pRu)})`, icon: "strikes-on-journalists" },
    { cls: "w3 yellow pair", side: "ua", k: uk ? "Українська сторона" : "Ukrainian actors", n: I.n(ua), to: ua, pl: sideName2("ua"), cap: uk ? `<b>${pc(ua, pUa)}</b> до тих самих місяців ${y - 1} року (${I.n(pUa)})` : `<b>${pc(ua, pUa)}</b> on the same months of ${y - 1} (${I.n(pUa)})`, icon: "obstruction" },
    { cls: "w2 mini", dot: "ru", cat: tr.keys[0], k: uk ? "Найчастіший злочин Росії" : "Most frequent Russian crime", n: I.n(tr.max), to: tr.max, pl: join(tr.keys.map(catName)), cap: uk ? `${I.pct(Math.round((tr.max / ru) * 100))}% усіх злочинів Росії у ${y} році` : `${I.pct(Math.round((tr.max / ru) * 100))}% of all Russian crimes in ${y}`, icon: D.data.categories[tr.keys[0]] && iconFor(tr.keys[0]) },
    { cls: "w2 mini", dot: "ua", cat: tu.keys[0], k: uk ? "Найчастіше з боку української сторони" : "Most frequent by Ukrainian actors", n: I.n(tu.max), to: tu.max, pl: join(tu.keys.map(catName)), cap: uk ? `${I.pct(Math.round((tu.max / ua) * 100))}% порушень української сторони` : `${I.pct(Math.round((tu.max / ua) * 100))}% of violations by Ukrainian actors`, icon: iconFor(tu.keys[0]) },
    { cls: "w2 mini", reg: tg.keys[0], k: uk ? "Регіон з найбільшою кількістю" : "Region with the most cases", n: I.n(tg.max), to: tg.max, pl: join(tg.keys.map((r) => regionName(r))), cap: uk ? `Із ${I.n(regSum)} ${I.w("caseGen", regSum)} із відомим місцем` : `Of ${I.n(regSum)} ${I.w("case", regSum)} with a known location`, icon: "pin" }
  ];
  const card = (c) => {
    const body = `${c.extra || ""}<span class="k">${c.dot ? `<i class="dot ${c.dot}" aria-hidden="true"></i>` : ""}${esc(c.k)}</span><span class="n" ${c.to != null ? `data-to="${c.to}"` : ""}>${c.n}</span><span class="pl">${esc(c.pl)}</span><p class="cap">${c.cap}</p>`;
    const attrs = c.go ? `data-go="${c.go}"` : c.side ? `data-side="${c.side}"` : c.cat ? `data-cat="${c.cat}"` : c.reg ? `data-reg="${esc(c.reg)}"` : "";
    if (c.href) return `<a class="b ${c.cls} reveal" href="${esc(c.href)}" target="_blank" rel="noopener" style="text-decoration:none">${body}</a>`;
    return attrs ? `<button type="button" class="b ${c.cls} reveal" ${attrs}>${body}</button>` : `<div class="b ${c.cls} reveal">${body}</div>`;
  };
  $("#summary").innerHTML = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(uk ? "Підсумок року" : "Year to date")}</span><span class="tag out">${esc(per)}</span></div>
      <h2 class="h2" id="summary-title">${uk ? `${y} <span class="hl">у цифрах</span>` : `${y} <span class="hl">in numbers</span>`}</h2></div>
      <p class="lead" style="max-width:44ch">${esc(I.t.diffNote)}</p></div>
    <div class="bento">${cards.map(card).join("")}</div>
    <aside class="memo-x" aria-labelledby="memo-k">
      <p class="mx-k" id="memo-k">${esc(uk ? "Окремий моніторинг ІМІ" : "Separate IMI monitoring")}</p>
      <p class="mx-n num">${I.n(m.total)}</p>
      <div class="mx-t"><p class="mx-l">${esc(uk ? I.w("mediaKilled", m.total) : I.w("mediaKilled", m.total))}</p>
        <p class="mx-c">${esc(uk ? `Від початку повномасштабного вторгнення, станом на ${mp ? I.monthNom(mp.month).toLowerCase() + " " + mp.year : ""}; ${m.onDuty} з них ${I.w("killed", m.onDuty)} під час роботи. ІМІ веде цей облік окремо, до підсумків Барометра він не входить.` : `Since the full-scale invasion, as of ${mp ? I.monthNom(mp.month) + " " + mp.year : ""}; ${m.onDuty} ${I.w("killed", m.onDuty)} while working. IMI keeps this count separately; it is not part of Barometer totals.`)}</p></div>
      <a class="mx-a" href="${esc(m.source)}" target="_blank" rel="noopener">${ICON.ext}<span>${esc(uk ? "Перелік ІМІ" : "IMI list")}</span></a>
    </aside>`;
  const sc = (id) => document.getElementById(id).scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
  countUp();
  $$("#summary [data-go]").forEach((b) => b.addEventListener("click", () => sc(b.dataset.go)));
  $$("#summary [data-side]").forEach((b) => b.addEventListener("click", () => { setState({ scope: "year", side: b.dataset.side, cat: "", reg: "", q: "", med: "" }); sc("cases"); }));
  $$("#summary [data-cat]").forEach((b) => b.addEventListener("click", () => { setState({ scope: "year", cat: b.dataset.cat, side: "", reg: "", q: "", med: "" }); sc("cases"); }));
  $$("#summary [data-reg]").forEach((b) => b.addEventListener("click", () => { setState({ scope: "year", reg: b.dataset.reg, cat: "", side: "", q: "", med: "" }); sc("map"); }));
}
function sideName2(s) { return I.lang === "uk" ? (s === "ru" ? "вчинила Росія" : "громадяни та інституції України") : (s === "ru" ? "committed by Russia" : "Ukrainian citizens and institutions"); }
function iconFor(k) {
  const map = { newsroom: "newsroom-damage", shelling: "strikes-on-journalists", attempt: "assassination-attempts", tower: "tv-tower-strikes", broadcast: "broadcast-takeover", cyber: "cybercrimes", threats: "threats", legal: "legal-pressure", closed: "media-closures", blocking: "internet-blocking", uattempt: "crosshair", attack: "attack", obstruct: "obstruction", access: "access", uthreats: "threats", indirect: "indirect", ucyber: "cybercrimes", online: "online", ulegal: "legal-pressure", crimea: "pin" };
  return map[k];
}
export { iconFor };
function firstOver(ps, ref) {
  let s = 0;
  for (const p of ps) { s += p.total; if (ref && s > ref) return I.lang === "uk" ? I.monthLoc(p.month) : I.monthNom(p.month); }
  return "—";
}

/** Лічильники «Року в цифрах»: кожне число блоку (і «+58%», і окремий моніторинг) спершу намальоване як нуль
 *  з тими самими знаком і суфіксом, а коли потрапляє на екран — набігає до значення. Без руху — одразу значення. */
function countUp() {
  const els = $$("#summary .b .n, #summary .mx-n").filter((n) => {
    const m = n.textContent.trim().match(/^([+\-−]?)([\d\s\u00a0\u202f]+)(\D*)$/);
    if (!m) return false;
    n.dataset.to = m[2].replace(/\D/g, ""); n.dataset.pre = m[1]; n.dataset.suf = m[3];
    return true;
  });
  if (REDUCED || !("IntersectionObserver" in window)) return;
  els.forEach((n) => { n.textContent = n.dataset.pre + "0" + n.dataset.suf; });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target); run(e.target);
  }), { threshold: 0.4 });
  els.forEach((n) => io.observe(n));
}
function run(n) {
  const to = +n.dataset.to, pre = n.dataset.pre, suf = n.dataset.suf, t0 = performance.now(), ms = 1200;
  const node = n.firstChild;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms), v = pre + I.n(Math.round(to * (1 - Math.pow(1 - k, 3)))) + suf;
    if (node.nodeValue !== v) node.nodeValue = v;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

