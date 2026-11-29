// Усі випадки: список, хронологія, таблиця; фільтри в URL; прямі посилання.
import { $, $$, esc, I, D, state, setState, current, currentYear, fullYearPeriods, scopePeriods, casesFor, catName, regionName, sideName, period, ICON, copyText, toast, shareURL, pageURL } from "./core.js";
import { partialEmpty, bindScope } from "./structure.js";

const PAGE = 20;
let shown = PAGE, sortKey = "date", sortDir = -1, focusId = null;
const reset = () => { shown = PAGE; };

export function filteredCases() {
  const ps = scopePeriods(), q = state.q.trim().toLowerCase(), med = state.med.trim().toLowerCase();
  return casesFor(ps.map((p) => p.id)).filter((c) => {
    if (state.side && c.side !== state.side) return false;
    if (state.cat && c.cat !== state.cat) return false;
    if (state.reg && c.region !== state.reg) return false;
    if (med && !(c.media || "").toLowerCase().includes(med)) return false;
    if (q && ![c.media, c.text, c.place, regionName(c.region), catName(c.cat)].join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
}
const hl = (s) => {
  const e = esc(s || ""), terms = [state.q, state.med].map((x) => x.trim()).filter(Boolean);
  if (!terms.length) return e;
  return e.replace(new RegExp("(" + terms.map((t) => esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi"), "<mark>$1</mark>");
};
export const place = (c) => [c.place, c.region === "Київ" ? (c.place ? "" : regionName("Київ")) : c.region ? regionName(c.region) : ""].filter(Boolean).join(", ");
const pLabel = (id) => { const p = period(id); return I.lang === "uk" ? `${I.monthNom(p.month).toLowerCase()} ${p.year}` : `${I.monthNom(p.month)} ${p.year}`; };
const sel = (id, label, opts) => `<label class="select"><span class="sr">${esc(label)}</span><select id="${id}" aria-label="${esc(label)}">${opts}</select>${ICON.chevD}</label>`;

function row(c, i) {
  const t = I.t.casesT;
  return `<article class="crow ${focusId === c.id ? "focus" : ""}" id="case-${c.id}" aria-labelledby="case-${c.id}-t">
    <span class="ci">${String(i + 1).padStart(2, "0")}</span>
    <span><span class="cd">${esc(I.dateShort(c.eventDate))}</span></span>
    <div><h3 class="cw" id="case-${c.id}-t">${c.media ? hl(c.media) : esc(catName(c.cat))}</h3><p class="ct">${hl(c.text)}</p>${place(c) ? `<p class="cp">${ICON.pin}${hl(place(c))}</p>` : ""}
      <p class="cl"><a href="${esc(c.source)}" target="_blank" rel="noopener">${ICON.ext}${esc(t.sourceReport(pLabel(c.period)))}</a><button type="button" data-copy="${c.id}">${ICON.link}${esc(t.copyLink)}</button></p></div>
    <div class="cc"><span><b>${esc(catName(c.cat))}</b><span class="sidep ${c.side}">${esc(sideName(c.side))}</span></span></div>
    <a class="go" href="${esc(c.source)}" target="_blank" rel="noopener" aria-label="${esc(t.sourceReport(pLabel(c.period)))}">${ICON.arrow}</a>
  </article>`;
}

export function renderCases() {
  const t = I.t.casesT, y = currentYear(), ps = scopePeriods(), uk = I.lang === "uk";
  const all = ps.length ? casesFor(ps.map((p) => p.id)) : [], list = ps.length ? filteredCases() : [];
  const fy = fullYearPeriods();
  const periodOpts = `<option value="year" ${state.scope === "year" ? "selected" : ""}>${esc(t.allYear(y))}</option>${fy.slice().reverse().map((p) => `<option value="${p.id}" ${state.scope === "month" && current().id === p.id ? "selected" : ""}>${esc(I.periodLabel(p))}</option>`).join("")}${state.scope === "month" && current().completeness !== "full" ? `<option value="${current().id}" selected>${esc(I.periodLabel(current()))}</option>` : ""}`;
  const cats = Object.entries(D.data.categories).filter(([, c]) => (state.side ? c.side === state.side : true));
  const regs = [...new Set(all.map((c) => c.region).filter(Boolean))].sort((a, b) => regionName(a).localeCompare(regionName(b), I.loc));
  const medias = [...new Set(all.map((c) => c.media).filter(Boolean))].sort((a, b) => a.localeCompare(b, I.loc));
  const chips = [];
  if (state.cat) chips.push(["cat", catName(state.cat)]);
  if (state.reg) chips.push(["reg", regionName(state.reg)]);
  if (state.med) chips.push(["med", state.med]);
  if (state.q) chips.push(["q", `«${state.q}»`]);
  const sideCount = (s) => all.filter((c) => c.side === s).length;
  $("#cases").innerHTML = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(t.tag)}</span><span class="tag out">${esc(state.scope === "year" ? t.allYear(y) : I.periodLabel(current()))}</span></div>
      <h2 class="h2" id="cases-title">${uk ? `Що саме <span class="hl">сталося</span>` : `What <span class="hl">happened</span>`}</h2>${uk ? "" : `<p class="lead">${esc(t.ukOnly)}</p>`}</div>
      <div class="controls"><div class="toggle" role="group" aria-label="${esc(t.title)}">${Object.entries(t.views).map(([k, v]) => `<button type="button" data-view="${k}" aria-pressed="${state.view === k}">${esc(v)}</button>`).join("")}</div><a class="btn" id="open-research" href="${esc(exploreHref())}">${ICON.search}${esc(I.t.toolsList.research)}</a></div></div>
    <div class="c-ctrl" role="search">
      <span class="search">${ICON.search}<input id="f-q" type="search" value="${esc(state.q)}" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}" autocomplete="off"></span>
      ${sel("f-period", t.period, periodOpts)}
      ${sel("f-cat", t.cat, `<option value="">${esc(uk ? "Усі категорії" : "All categories")}</option>${cats.map(([k]) => `<option value="${k}" ${state.cat === k ? "selected" : ""}>${esc(catName(k))}${state.side ? "" : ` (${esc(sideName(D.data.categories[k].side))})`}</option>`).join("")}`)}
      ${sel("f-reg", t.region, `<option value="">${esc(uk ? "Усі регіони" : "All regions")}</option>${regs.map((r) => `<option value="${esc(r)}" ${state.reg === r ? "selected" : ""}>${esc(regionName(r))}</option>`).join("")}`)}
      <span class="search sm"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10h8M8 14h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="f-med" list="f-med-list" value="${esc(state.med)}" placeholder="${esc(uk ? "Медіа або журналіст" : "Outlet or journalist")}" aria-label="${esc(uk ? "Медіа або журналіст" : "Outlet or journalist")}" autocomplete="off"></span><datalist id="f-med-list">${medias.map((m) => `<option value="${esc(m)}"></option>`).join("")}</datalist>
    </div>
    <div class="chips" role="group" aria-label="${esc(t.side)}">${[["", uk ? "Усі" : "All", all.length], ["ru", sideName("ru"), sideCount("ru")], ["ua", sideName("ua"), sideCount("ua")], ["cr", sideName("cr"), sideCount("cr")]].filter(([s, , n]) => !s || n).map(([s, l, n]) => `<button type="button" class="chip" data-side="${s}" aria-pressed="${state.side === s}">${s ? `<i style="background:var(--color-${s})" aria-hidden="true"></i>` : ""}${esc(l)}<b class="chip-n">${n}</b></button>`).join("")}</div>
    ${chips.length ? `<div class="active-f">${chips.map(([k, v]) => `<button type="button" class="fchip" data-clear="${k}" aria-label="${esc(uk ? "Прибрати фільтр" : "Remove filter")}: ${esc(v)}">${esc(v)}${ICON.close}</button>`).join("")}<button type="button" class="linkbtn" id="f-reset">${esc(t.reset)}</button></div>` : ""}
    <div class="c-bar"><p class="cnt">${ps.length ? `<b>${I.n(list.length)}</b> ${uk ? "з" : "of"} ${I.n(all.length)} ${esc(I.caseWord(all.length))}` : ""}</p></div>
    <div id="cases-out"></div>`;
  const out = $("#cases-out");
  if (!ps.length) out.innerHTML = `<div style="margin-top:20px">${partialEmpty()}</div>`;
  else if (!list.length) out.innerHTML = `<div class="empty" style="margin-top:20px">${esc(t.empty)}<br><button type="button" class="btn" id="f-reset2">${esc(t.reset)}</button></div>`;
  else if (state.view === "table") out.innerHTML = tableHTML(list);
  else if (state.view === "timeline") out.innerHTML = timelineHTML(list);
  else out.innerHTML = listHTML(list);
  bind();
  if (focusId) { const el = document.getElementById("case-" + focusId); if (el) { el.scrollIntoView({ block: "center" }); const hh = el.querySelector("h3"); hh.setAttribute("tabindex", "-1"); hh.focus({ preventScroll: true }); } focusId = null; }
}

function listHTML(list) {
  const t = I.t.casesT, sorted = list.slice().sort((a, b) => b.period.localeCompare(a.period) || b.eventDate.localeCompare(a.eventDate) || a.id.localeCompare(b.id));
  const part = sorted.slice(0, shown), groups = [];
  part.forEach((c) => { const g = groups[groups.length - 1]; if (g && g.id === c.period) g.items.push(c); else groups.push({ id: c.period, items: [c] }); });
  const noF = !state.side && !state.cat && !state.reg && !state.q && !state.med;
  let n = 0;
  return groups.map((g) => {
    const p = period(g.id), cnt = list.filter((c) => c.period === g.id).length;
    const disc = D.data.discrepancies.filter((d) => d.period === g.id).map((d) => (I.lang === "en" ? d.en : d.uk));
    const notes = disc.length ? disc : I.lang === "uk" ? p.notes : [];
    const done = g.items.length === cnt;
    const memo = noF && done && p.killed.length ? `<div class="mnote"><b>${esc(t.memorial)}.</b> ${esc(t.memorialNote)}<ul class="memo-list">${p.killed.map((k) => `<li><b>${esc(k.name)}</b>${I.lang === "uk" ? ", " + esc(k.about) : ""}</li>`).join("")}</ul></div>` : "";
    return `<section class="mgroup"><h3>${esc(I.periodLabel(p))}<span class="mg-meta"><span class="cnt-pill">${I.n(cnt)} ${esc(I.caseWord(cnt))}</span><a class="src-pill" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(I.t.dyn.report)}</a></span></h3>${notes.map((x) => `<p class="mnote">${esc(x)}</p>`).join("")}${g.items.map((c) => row(c, n++)).join("")}${memo}</section>`;
  }).join("") + (sorted.length > shown ? `<div class="more-row"><button type="button" class="btn" id="c-more">${esc(t.more)} <b class="chip-n">${I.n(sorted.length - shown)}</b></button></div>` : "");
}
/** Кабінет дослідника відкривається з тими самими фільтрами, що й список */
function exploreHref() {
  const ps = state.scope === "year" ? scopePeriods().map((p) => p.id) : [current().id];
  const o = { ...(state.lang !== "uk" ? { lang: state.lang } : {}), from: ps[0], to: ps[ps.length - 1] };
  if (state.side) o.side = state.side;
  if (state.cat) o.cat = state.cat;
  if (state.reg) o.reg = state.reg;
  if (state.q) o.q = state.q;
  if (state.med) o.med = state.med;
  return pageURL("explore/", o);
}
function timelineHTML(list) {
  const t = I.t.casesT, uk = I.lang === "uk", asc = state.tlo === "asc";
  const sorted = list.slice().sort((a, b) => (asc ? 1 : -1) * (a.eventDate.localeCompare(b.eventDate) || a.id.localeCompare(b.id)));
  const groups = [];
  sorted.forEach((c) => { const m = c.eventDate.slice(0, 7), g = groups[groups.length - 1]; if (g && g.m === m) g.items.push(c); else groups.push({ m, items: [c] }); });
  const mLabel = (m) => { const [yy, mm] = m.split("-").map(Number); return `${I.monthNom(mm)} ${yy}`; };
  const nav = `<nav class="tl-nav" aria-label="${esc(uk ? "Місяці хроніки" : "Chronicle months")}">${groups.map((g) => `<a href="#tl-${g.m}">${esc(mLabel(g.m))} <small>${g.items.length}</small></a>`).join("")}</nav>`;
  const order = `<div class="toggle tl-order" role="group" aria-label="${esc(uk ? "Порядок подій" : "Order of events")}"><button type="button" data-tlo="desc" aria-pressed="${!asc}">${esc(uk ? "Спершу нові" : "Newest first")}</button><button type="button" data-tlo="asc" aria-pressed="${asc}">${esc(uk ? "Спершу давні" : "Oldest first")}</button></div>`;
  const body = groups.map((g) => `<section class="tl-g" id="tl-${g.m}" aria-labelledby="tl-${g.m}-h"><h3 class="tl-mh" id="tl-${g.m}-h">${esc(mLabel(g.m))}<small>${g.items.length} ${esc(I.caseWord(g.items.length))}</small></h3><ol class="tl-list">${g.items.map((c) => {
    const otherMonth = c.period !== c.eventDate.slice(0, 7);
    return `<li class="tl-e ${c.side}"><p class="tl-date"><time datetime="${c.eventDate}">${dayMonth(c.eventDate)}</time>${otherMonth ? `<small>${esc(uk ? "у звіті за " : "in the report for ")}${esc(pLabel(c.period))}</small>` : ""}</p><span class="tl-mark" aria-hidden="true"></span>
      <div class="tl-c"><h4><a href="?case=${c.id}#case-${c.id}" data-case="${c.id}">${hl(c.media || catName(c.cat))}</a></h4><p class="tl-t">${hl(c.text)}</p>
      <p class="tl-meta"><span class="sidep ${c.side}">${esc(sideName(c.side))}</span><span>${esc(catName(c.cat))}</span>${place(c) ? `<span>${ICON.pin}${hl(place(c))}</span>` : ""}</p>
      <p class="tl-src"><a href="${esc(c.source)}" target="_blank" rel="noopener">${ICON.ext}${esc(t.sourceReport(pLabel(c.period)))}</a></p></div></li>`;
  }).join("")}</ol></section>`).join("");
  return `<div class="tl2"><div class="tl-bar">${nav}${order}</div><p class="note tl-key">${esc(uk ? "Дата — це день події. Якщо подію внесено до звіту за інший місяць, це позначено під датою." : "The date is the day of the event. If the event appears in another month's report, this is noted under the date.")}</p>${body}</div>`;
}
function tableHTML(list) {
  const t = I.t.table;
  const key = { date: (c) => c.eventDate, cat: (c) => catName(c.cat), side: (c) => sideName(c.side), region: (c) => regionName(c.region) || "", media: (c) => c.media || "" };
  const sorted = list.slice().sort((a, b) => { const x = key[sortKey](a), y = key[sortKey](b); return (x < y ? -1 : x > y ? 1 : 0) * sortDir; });
  const th = (k, l) => `<th aria-sort="${sortKey === k ? (sortDir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-sort="${k}">${esc(l)}</button></th>`;
  return `<div class="tbl-wrap" style="margin-top:20px"><table class="t"><caption class="sr">${esc(I.t.casesT.title)}</caption><thead><tr>${th("date", t.date)}${th("side", t.side)}${th("cat", t.cat)}${th("region", t.region)}${th("media", t.media)}<th>${esc(t.text)}</th><th>${esc(t.id)}</th></tr></thead>
    <tbody>${sorted.map((c) => `<tr><td style="white-space:nowrap">${esc(c.eventDate)}</td><td><span class="sidep ${c.side}" style="margin:0">${esc(sideName(c.side))}</span></td><td>${esc(catName(c.cat))}</td><td>${hl(regionName(c.region) || "—")}</td><td>${hl(c.media || "—")}</td><td style="min-width:320px">${hl(c.text)}</td><td><a href="?case=${c.id}#case-${c.id}" data-case="${c.id}">${esc(c.id)}</a></td></tr>`).join("")}</tbody></table></div>`;
}

function bind() {
  const root = $("#cases");
  bindScope(root);
  $$("[data-view]", root).forEach((b) => b.addEventListener("click", () => { reset(); setState({ view: b.dataset.view }); }));
  let qt;
  $("#f-q").addEventListener("input", (e) => { clearTimeout(qt); qt = setTimeout(() => { reset(); const pos = e.target.selectionStart; setState({ q: e.target.value }); const i = $("#f-q"); i.focus(); i.setSelectionRange(pos, pos); }, 250); });
  $("#f-med").addEventListener("change", (e) => { reset(); setState({ med: e.target.value.trim() }); });
  $("#f-period").addEventListener("change", (e) => { reset(); const v = e.target.value; v === "year" ? setState({ scope: "year" }) : setState({ scope: "month", m: v }); });
  $("#f-cat").addEventListener("change", (e) => { reset(); setState({ cat: e.target.value }); });
  $("#f-reg").addEventListener("change", (e) => { reset(); setState({ reg: e.target.value }); });
  $$(".chip[data-side]", root).forEach((b) => b.addEventListener("click", () => { reset(); const s = b.dataset.side; setState({ side: s, cat: state.cat && s && D.data.categories[state.cat].side !== s ? "" : state.cat }); }));
  $$("[data-clear]", root).forEach((b) => b.addEventListener("click", () => { reset(); setState({ [b.dataset.clear]: "" }); }));
  const resetAll = () => { reset(); setState({ side: "", cat: "", reg: "", q: "", med: "" }); };
  $("#f-reset")?.addEventListener("click", resetAll); $("#f-reset2")?.addEventListener("click", resetAll);
  $("#c-more")?.addEventListener("click", () => { shown += PAGE; renderCases(); });
  $$("[data-sort]", root).forEach((b) => b.addEventListener("click", () => { const k = b.dataset.sort; sortDir = sortKey === k ? -sortDir : 1; sortKey = k; renderCases(); $(`[data-sort="${k}"]`)?.focus(); }));
  $$("[data-copy]", root).forEach((b) => b.addEventListener("click", async () => { if (await copyText(shareURL({ ...(state.lang !== "uk" ? { lang: state.lang } : {}), case: b.dataset.copy }) + "#case-" + b.dataset.copy)) toast(I.t.period.copied); }));
  $$("a[data-case]", root).forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); openCase(a.dataset.case); }));
  $$("[data-tlo]", root).forEach((b) => b.addEventListener("click", () => { setState({ tlo: b.dataset.tlo }); $(`[data-tlo="${b.dataset.tlo}"]`)?.focus(); }));
}
export function openCase(id) {
  const c = D.data.cases.find((x) => x.id === id); if (!c) return;
  focusId = id; shown = 9999;
  setState({ m: c.period, scope: "month", side: "", cat: "", reg: "", q: "", med: "", view: "list" }, { extra: { case: id } });
  renderCases();
}
export function setFocusCase(id) { focusId = id; shown = 9999; }

/** «30 жовтня» → число окремо від місяця: у хронології дата має власну ієрархію */
function dayMonth(d) {
  const t = I.dateShort(d), n = (t.match(/\d+/) || [""])[0];
  return n ? `<b>${n}</b> <span>${esc(t.replace(n, "").trim())}</span>` : esc(t);
}
