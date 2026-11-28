// Превʼю «Машини часу» на головній: три роки (сірий, великий синій, сірий), короткий опис і посилання на окрему сторінку.
// Гарнітури головної; IBM Plex Sans тут не підключається.
import { $, esc, I, state, pageURL } from "./core.js";

export function renderArchive() {
  const uk = I.lang === "uk", lang = state.lang !== "uk" ? { lang: state.lang } : {};
  const href = (y) => pageURL("archive/", { ...lang, year: y });
  const yrs = [
    { y: 1998, cls: "side", cap: uk ? "ІМІ починає фіксувати порушення свободи слова" : "IMI begins recording press freedom violations" },
    { y: 2003, cls: "main", cap: uk ? "Найраніший звіт, що зберігся онлайн: серпень 2003 року" : "The earliest report preserved online: August 2003" },
    { y: 2026, cls: "side", cap: uk ? "Щомісячні звіти з перевіреними числами" : "Monthly reports with verified figures" }
  ];
  $("#archive").innerHTML = `<div class="sec-head"><div><div class="tags"><span class="tag">${esc(I.t.archive.tag)}</span></div>
      <h2 class="h2" id="archive-title">${uk ? `Історія <span class="hl">з 1998 року</span>` : `History <span class="hl">since 1998</span>`}</h2>
      <p class="lead">${esc(uk ? "Машина часу — окрема сторінка з архівом «Барометра»: звіти й інфографіка ІМІ за кожен рік, календар місяців, зміни методології та чесні позначки, де даних бракує." : "The time machine is a separate page with the Barometer archive: IMI reports and infographics for every year, a month calendar, methodology changes and honest notes where data is missing.")}</p></div></div>
    <div class="tmp">${yrs.map((x) => `<a class="tmp-y ${x.cls}" href="${esc(href(x.y))}"><span class="n">${x.y}</span><span class="c">${esc(x.cap)}</span></a>`).join("")}</div>
    <p class="tmp-go"><a class="btn-ink" href="${esc(pageURL("archive/", lang))}">${esc(uk ? "Відкрити машину часу" : "Open the time machine")}</a></p>`;
}
