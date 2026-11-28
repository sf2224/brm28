// Режим дослідника: розширені фільтри, таблиця, експорт CSV/JSON, цитування.
import { $, $$, h, esc, I, D, catName, sideName, regionName, period, ICON, copyText, toast, download, dataUpdatedText, state } from "./core.js";
import { openDialog } from "./ui.js";

const R = { from: "", to: "", sides: ["ru", "ua"], cats: [], reg: "", q: "", sort: "date", dir: -1 };

export function openResearch() {
  const u = new URLSearchParams(location.search);
  const full = D.data.periods.filter((p) => p.completeness === "full");
  R.from = period(u.get("rf"))?.id || full[0].id;
  R.to = period(u.get("rt"))?.id || full[full.length - 1].id;
  if (u.get("rs")) R.sides = u.get("rs").split(",");
  if (u.get("rc")) R.cats = u.get("rc").split(",").filter((k) => D.data.categories[k]);
  R.reg = u.get("rr") || ""; R.q = u.get("rq") || "";
  const t = I.t.researchT;
  const opt = (sel) => full.map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(I.periodLabel(p))}</option>`).join("");
  const regs = [...new Set(D.data.cases.map((c) => c.region).filter(Boolean))].sort((a, b) => regionName(a).localeCompare(regionName(b), I.loc));
  const body = h("div");
  body.innerHTML = `<p class="note" style="margin-bottom:16px">${esc(I.lang === "uk" ? "Вибірка з описів випадків у щомісячних звітах ІМІ. Випадки в окупованому Криму ІМІ подає окремо, поза місячними підсумками." : "A selection of case descriptions from IMI's monthly reports. IMI lists cases in occupied Crimea separately, outside monthly totals.")}</p>
    <div class="res-f">
      <div class="field"><label for="r-from">${esc(t.from)}</label><span class="select"><select id="r-from">${opt(R.from)}</select>${ICON.chevD}</span></div>
      <div class="field"><label for="r-to">${esc(t.to)}</label><span class="select"><select id="r-to">${opt(R.to)}</select>${ICON.chevD}</span></div>
      <div class="field"><label for="r-reg">${esc(I.t.casesT.region)}</label><span class="select"><select id="r-reg"><option value="">${esc(I.t.casesT.all)}</option>${regs.map((r) => `<option value="${esc(r)}" ${R.reg === r ? "selected" : ""}>${esc(regionName(r))}</option>`).join("")}</select>${ICON.chevD}</span></div>
      <div class="field"><label for="r-q">${esc(I.lang === "uk" ? "Пошук" : "Search")}</label><input id="r-q" type="search" value="${esc(R.q)}"></div>
    </div>
    <fieldset style="border:0;padding:0;margin:16px 0 0"><legend style="font-size:13px;font-weight:600;color:var(--color-ink-2)">${esc(I.t.casesT.side)}</legend><div class="res-cats">${["ru", "ua", "cr"].map((s) => `<label><input type="checkbox" name="r-side" value="${s}" ${R.sides.includes(s) ? "checked" : ""}>${esc(sideName(s))}</label>`).join("")}</div></fieldset>
    <fieldset style="border:0;padding:0;margin:12px 0 0"><legend style="font-size:13px;font-weight:600;color:var(--color-ink-2)">${esc(t.cats)} <span class="note">(${I.lang === "uk" ? "нічого не обрано — усі" : "none selected means all"})</span></legend><div class="res-cats">${Object.entries(D.data.categories).filter(([, c]) => c.side !== "cr").map(([k, c]) => `<label><input type="checkbox" name="r-cat" value="${k}" ${R.cats.includes(k) ? "checked" : ""}><i style="width:8px;height:8px;border-radius:2px;background:var(--color-${c.side})" aria-hidden="true"></i>${esc(catName(k))}</label>`).join("")}</div></fieldset>
    <div class="res-act"><button type="button" class="btn" id="r-csv">${ICON.down}${esc(t.csv)}</button><button type="button" class="btn" id="r-json">${ICON.down}${esc(t.json)}</button><button type="button" class="btn" id="r-stat">${ICON.copy}${esc(t.copyStat)}</button><button type="button" class="btn" id="r-link">${ICON.link}${esc(t.copyLink)}</button><span class="note" id="r-count" aria-live="polite"></span></div>
    <div class="tbl-wrap res-tbl" id="r-table"></div>`;
  openDialog(t.title, body, { wide: true });
  const upd = () => {
    R.from = $("#r-from").value; R.to = $("#r-to").value; R.reg = $("#r-reg").value; R.q = $("#r-q").value.trim();
    if (R.from > R.to) [R.from, R.to] = [R.to, R.from];
    R.sides = $$("input[name=r-side]:checked").map((x) => x.value);
    R.cats = $$("input[name=r-cat]:checked").map((x) => x.value);
    draw();
  };
  ["#r-from", "#r-to", "#r-reg"].forEach((s) => $(s).addEventListener("change", upd));
  let qt; $("#r-q").addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(upd, 200); });
  $$("input[name=r-side], input[name=r-cat]").forEach((x) => x.addEventListener("change", upd));
  $("#r-csv").addEventListener("click", () => download(`imi-barometer-${R.from}_${R.to}.csv`, "﻿" + toCSV(rows()), "text/csv;charset=utf-8"));
  $("#r-json").addEventListener("click", () => download(`imi-barometer-${R.from}_${R.to}.json`, JSON.stringify({ source: D.data.meta.source, dataUpdated: D.data.meta.dataUpdated, filters: { from: R.from, to: R.to, sides: R.sides, categories: R.cats, region: R.reg, query: R.q }, license: D.data.meta.licenseNote[I.lang], cases: rows().map(clean) }, null, 2), "application/json"));
  $("#r-stat").addEventListener("click", async () => { if (await copyText(statement())) toast(I.t.cite.copied); });
  $("#r-link").addEventListener("click", async () => {
    const u = new URL(location.href); u.search = new URLSearchParams({ ...(state.lang !== "uk" ? { lang: state.lang } : {}), research: "1", rf: R.from, rt: R.to, rs: R.sides.join(","), ...(R.cats.length ? { rc: R.cats.join(",") } : {}), ...(R.reg ? { rr: R.reg } : {}), ...(R.q ? { rq: R.q } : {}) }).toString(); u.hash = "";
    if (await copyText(u.toString())) toast(I.t.period.copied);
  });
  draw();
}

function rows() {
  const q = R.q.toLowerCase();
  const key = { date: (c) => c.eventDate, cat: (c) => catName(c.cat), side: (c) => c.side, region: (c) => regionName(c.region) || "", media: (c) => c.media || "" };
  return D.data.cases.filter((c) => c.period >= R.from && c.period <= R.to && R.sides.includes(c.side) && (!R.cats.length || R.cats.includes(c.cat)) && (!R.reg || c.region === R.reg) && (!q || [c.media, c.text, c.place, regionName(c.region)].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => { const x = key[R.sort](a), y = key[R.sort](b); return (x < y ? -1 : x > y ? 1 : 0) * R.dir; });
}
const clean = (c) => ({ id: c.id, reportPeriod: c.period, eventDate: c.eventDate, side: c.side, category: c.cat, categoryName: catName(c.cat), region: c.region, place: c.place, media: c.media, description: c.text, source: c.source });
function toCSV(list) {
  const cols = ["id", "reportPeriod", "eventDate", "side", "category", "categoryName", "region", "place", "media", "description", "source"];
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...list.map(clean).map((r) => cols.map((c) => q(r[c])).join(","))].join("\r\n");
}
function statement() {
  const list = rows(), n = list.length, a = period(R.from), b = period(R.to);
  const byS = (s) => list.filter((c) => c.side === s).length;
  const lbl = (p) => (I.lang === "uk" ? `${I.monthNom(p.month).toLowerCase()} ${p.year}` : `${I.monthNom(p.month)} ${p.year}`);
  const parts = R.sides.filter((s) => byS(s)).map((s) => `${sideName(s)}: ${byS(s)}`).join("; ");
  const base = I.t.researchT.statText(`${n} ${I.caseWord(n)}`, lbl(a), lbl(b));
  return `${base.replace(/\.$/, "")}${parts ? ` (${parts})` : ""}${R.cats.length ? (I.lang === "uk" ? `. Категорії: ${R.cats.map(catName).join(", ")}` : `. Categories: ${R.cats.map(catName).join(", ")}`) : ""}. ${I.lang === "uk" ? "Дані станом на" : "Data as of"} ${dataUpdatedText()}. ${D.data.meta.source}`;
}
function draw() {
  const list = rows(), t = I.t.table;
  $("#r-count").textContent = I.t.researchT.rows(I.n(list.length));
  const th = (k, l) => `<th aria-sort="${R.sort === k ? (R.dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-rsort="${k}">${esc(l)}</button></th>`;
  $("#r-table").innerHTML = `<table class="t"><thead><tr>${th("date", t.date)}${th("side", t.side)}${th("cat", t.cat)}${th("region", t.region)}${th("media", t.media)}<th>${esc(t.text)}</th><th>${esc(I.t.casesT.source)}</th></tr></thead><tbody>${list.map((c) => `<tr><td style="white-space:nowrap">${c.eventDate}</td><td>${esc(sideName(c.side))}</td><td>${esc(catName(c.cat))}</td><td>${esc(regionName(c.region) || "—")}</td><td>${esc(c.media || "—")}</td><td style="min-width:300px">${esc(c.text)}</td><td><a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.period)}</a></td></tr>`).join("")}</tbody></table>`;
  $$("[data-rsort]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.rsort; R.dir = R.sort === k ? -R.dir : 1; R.sort = k; draw(); $(`[data-rsort="${k}"]`).focus(); }));
}
