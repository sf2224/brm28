// Тексти інтерфейсу українською та англійською, відмінки місяців, множина.
const MONTHS = {
  uk: {
    nom: ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"],
    gen: ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"],
    loc: ["січні", "лютому", "березні", "квітні", "травні", "червні", "липні", "серпні", "вересні", "жовтні", "листопаді", "грудні"],
    short: ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"]
  },
  en: {
    nom: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    short: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  }
};

export function plural(lang, n, forms) {
  if (lang === "en") return Math.abs(n) === 1 ? forms[0] : forms[1];
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b === 1) return forms[0];
  if (b > 1 && b < 5) return forms[1];
  return forms[2];
}

const T = {
  uk: {
    skip: "До основного змісту",
    project: "Барометр свободи слова", publisher: "Інститут масової інформації",
    nav: { barometer: "Барометр", dynamics: "Динаміка", structure: "Категорії", map: "Карта", cases: "Випадки", archive: "Архів" },
    briefing: "Брифінг", tools: "Інструменти", menu: "Меню", close: "Закрити",
    toolsList: { compare: "Порівняти періоди", studio: "Студія інфографіки", research: "Режим дослідника", cite: "Як цитувати", data: "Завантажити дані (JSON)" },
    lang: "Мова",
    period: { prev: "Попередній опублікований місяць", next: "Наступний опублікований місяць", latest: "До останнього звіту", choose: "Обрати місяць", share: "Скопіювати посилання на місяць", copied: "Посилання скопійовано", compare: "Порівняти" },
    violations: ["порушення свободи слова", "порушення свободи слова", "порушень свободи слова"],
    violationsShort: ["порушення", "порушення", "порушень"],
    cases: ["випадок", "випадки", "випадків"],
    recordedIn: (m, y) => `зафіксовано у ${m} ${y} року`,
    diff: (n, word, more, m) => n === 0 ? `Стільки ж, скільки у ${m}` : `На ${n} ${word} ${more ? "більше" : "менше"}, ніж у ${m}`,
    diffNote: "Зміна кількості зафіксованих випадків сама по собі не свідчить про покращення чи погіршення ситуації.",
    share: (p) => `${p}% від загальної кількості`,
    openCases: "Відкрити випадки",
    scaleNote: (max) => `Шкала: 0–${max} випадків, однакова для всіх місяців`,
    overScale: (max) => `понад ${max}`,
    structureBar: "Співвідношення за відповідальною стороною",
    partial: "Для цього місяця в базі є лише підсумки за сторонами. Категорії, регіони й описи ще не внесено.",
    summary: { tag: "У цифрах", title: (y) => `${y} у цифрах`, total: "Усього порушень", period: (a, b, y) => `За ${a}–${b} ${y} року`, ru: "Злочини Росії", ua: "Порушення з боку українських громадян та інституцій", vsPrev: (d, n, y) => `${d} порівняно з тим самим періодом ${y} року (${n})`, topRu: "Найчастіший злочин Росії", topUa: "Найчастіше порушення з боку української сторони", topReg: "Регіон з найбільшою кількістю випадків", memorial: (n, k, m) => `Від початку повномасштабного вторгнення, за даними ІМІ станом на ${m}, загинули ${n} ${plural("uk", n, ["медійник", "медійники", "медійників"])}, ${k} з них — під час виконання професійних обов'язків. Ці дані ІМІ наводить окремо, вони не входять у підсумки Барометра.` },
    dyn: { tag: "Барограф", modes: { monthly: "За місяцями", cumulative: "Наростаючим підсумком", years: "Порівняння років" }, filter: "Показати", all: "Усі порушення", table: "Дані таблицею", notPublished: "ще не опубліковано", annual: (y, n) => `Усього за ${y} рік — ${n}`, open: "Відкрити барометр за цей місяць", report: "Звіт ІМІ" },
    struct: { tag: "Структура порушень", title: "Структура порушень", count: "Кількість", share: "Частка", filterHint: "Натисніть на категорію, щоб побачити її випадки", none: "Немає зафіксованих випадків" },
    scope: { month: "Місяць", year: (y) => `Увесь ${y} рік`, label: "Період" },
    map: { tag: "Карта", title: "Регіони з найбільшою кількістю порушень", modes: { all: "Усі порушення", ru: "Злочини Росії", ua: "Українська сторона" }, views: { fill: "Інтенсивність", dots: "Кружки" }, legend: "Абсолютна кількість зафіксованих випадків, без поправки на населення", zero: "0 зафіксованих випадків", nodata: "Немає геоданих за цей період", crimea: (n) => `АР Крим і Севастополь: ${n} ${n === 1 ? "випадок" : "випадків"}, ІМІ подає окремо`, unplaced: (n) => `Без географічної прив'язки (онлайн, загальнонаціональні рішення): ${n}`, russia: (n) => `Рішення органів РФ щодо українських медіа: ${n}`, rankTitle: "Регіони з найбільшою кількістю порушень", empty: "За цей період немає випадків з відомим регіоном" },
    casesT: { tag: "Випадки", title: "Усі випадки", views: { list: "Список", timeline: "Хронологія", table: "Таблиця" }, search: "Пошук: медіа, журналіст, місце, опис", side: "Сторона", cat: "Категорія", region: "Регіон", period: "Період", all: "Усі", allYear: (y) => `Увесь ${y} рік`, reset: "Скинути фільтри", found: (n, t) => `${n} з ${t}`, more: "Показати ще", empty: "За цими фільтрами випадків немає. Змініть або скиньте фільтри.", source: "Джерело", sourceReport: (m) => `звіт ІМІ за ${m}`, copyLink: "Посилання на випадок", eventDate: "Дата події", registered: "Зафіксовано у звіті за", memorial: "Загиблі медійники, яких згадано у звіті", memorialNote: "ІМІ наводить ці дані окремо від підсумку порушень." },
    archive: { tag: "Машина часу", title: "Архів моніторингу", lead: "ІМІ веде моніторинг свободи слова з 1998 року. Найраніший звіт, доступний онлайн, — за серпень 2003 року. Архів поповнюватиметься: тут видно, які роки вже перенесено в базу, а які доступні лише як оригінальні звіти.", status: { full: "Повністю структуровані дані", partial: "Частково структуровані", summary: "Лише річний підсумок", text: "Архівний текстовий звіт", missing: "Ще не додано" }, open: "Відкрити", original: "Оригінальна публікація", infographic: "Оригінальна інфографіка", missingText: "Дані за цей рік ще не перенесено. Оригінальні звіти можна знайти в архіві ІМІ.", archiveLink: "Архів звітів на imi.org.ua", toBarometer: "Відкрити в барометрі" },
    footer: { about: "«Барометр свободи слова» — щомісячний моніторинг порушень свободи слова в Україні, який веде Інститут масової інформації. Цей сайт подає дані щомісячних звітів ІМІ.", research: "Дослідження", data: "Дані та джерела", contact: "Зворотний зв'язок", archive: "Архів звітів", method: "Методологія", open: "Відкриті дані", cite: "Як цитувати", report: "Повідомити про порушення", contacts: "Контакти ІМІ", updated: "Дані оновлено", sources: "Звіти ІМІ, з яких узято дані", monthly: "Щомісячний звіт", annual: "Річний підсумок", projects: { barometer: "Барометр свободи слова", crimes: "Злочини Росії проти медіа", slapp: "Хроніка SLAPP" }, discrepancies: "Розбіжності в джерелах" },
    cite: { title: "Як цитувати", copy: "Скопіювати", copied: "Скопійовано", text: (m, y, n, upd) => `За даними моніторингу «Барометр свободи слова» Інституту масової інформації, у ${m} ${y} року зафіксовано ${n}. Дані станом на ${upd}.` },
    compareT: { title: "Порівняти періоди", a: "Період A", b: "Період B", sameLastYear: "Той самий місяць попереднього року", total: "Усього", diff: "Різниця", pct: "Зміна, %", noPct: "не обчислюється (база 0)", cats: "Категорії", geo: "Регіони", biggest: "Найбільші зміни за категоріями", warn: "Для одного з періодів у базі є лише підсумки за сторонами, тому категорії й регіони порівняти не можна.", method: "Методологію з поділом на відповідальні сторони ІМІ застосовує в обох періодах; перелік категорій міг змінюватися." },
    researchT: { title: "Режим дослідника", from: "Від", to: "До", cats: "Категорії", export: "Експорт", csv: "CSV", json: "JSON", copyStat: "Скопіювати висновок", copyLink: "Скопіювати посилання з фільтрами", rows: (n) => `${n} записів у вибірці`, statText: (n, from, to) => `За даними моніторингу «Барометр свободи слова» ІМІ, за період ${from} — ${to} у вибірці ${n}.` },
    studio: { title: "Студія інфографіки", stat: "Показник", stats: { total: "Підсумок місяця", sides: "Розподіл за сторонами", cats: "Категорії", region: "Регіон" }, format: "Формат", lang: "Мова", png: "PNG ×2", svg: "SVG", region: "Регіон", cat: "Категорія" },
    brief: { slide: "Слайд", of: "з", prev: "Назад", next: "Далі", full: "На весь екран", print: "Друк / PDF", exit: "Вийти (Esc)", titles: ["Підсумок місяця", "Хто відповідає", "Динаміка року", "Структура порушень", "Географія", "Задокументовані події", "Порівняння з попереднім місяцем", "Методологія та джерела"] },
    table: { month: "Місяць", total: "Усього", ru: "Росія", ua: "Українська сторона", date: "Дата", cat: "Категорія", side: "Сторона", region: "Регіон", media: "Медіа / журналіст", text: "Що сталося", id: "ID" },
    regionCity: "м. Київ", regionSuffix: " обл.", crimea: "АР Крим", russia: "Росія",
    loading: "Завантаження даних…", error: "Не вдалося завантажити дані. Оновіть сторінку."
  },
  en: {
    skip: "Skip to content",
    project: "Freedom of Speech Barometer", publisher: "Institute of Mass Information",
    nav: { barometer: "Barometer", dynamics: "Trends", structure: "Categories", map: "Map", cases: "Cases", archive: "Archive" },
    briefing: "Briefing", tools: "Tools", menu: "Menu", close: "Close",
    toolsList: { compare: "Compare periods", studio: "Infographic studio", research: "Research mode", cite: "How to cite", data: "Download data (JSON)" },
    lang: "Language",
    period: { prev: "Previous published month", next: "Next published month", latest: "Latest report", choose: "Choose a month", share: "Copy link to this month", copied: "Link copied", compare: "Compare" },
    violations: ["press freedom violation", "press freedom violations"],
    violationsShort: ["violation", "violations"],
    cases: ["case", "cases"],
    recordedIn: (m, y) => `recorded in ${m} ${y}`,
    diff: (n, word, more, m) => n === 0 ? `Same as in ${m}` : `${n} ${word} ${more ? "more" : "fewer"} than in ${m}`,
    diffNote: "A change in recorded cases does not by itself show that press freedom improved or deteriorated.",
    share: (p) => `${p}% of the total`,
    openCases: "Open cases",
    scaleNote: (max) => `Scale: 0–${max} cases, the same for every month`,
    overScale: (max) => `over ${max}`,
    structureBar: "Split by responsible side",
    partial: "For this month the database holds totals by side only. Categories, regions and case descriptions have not been added yet.",
    summary: { tag: "In numbers", title: (y) => `${y} in numbers`, total: "Total violations", period: (a, b, y) => `${a}–${b} ${y}`, ru: "Crimes committed by Russia", ua: "Violations by Ukrainian actors", vsPrev: (d, n, y) => `${d} compared with the same period of ${y} (${n})`, topRu: "Most frequent Russian crime", topUa: "Most frequent violation by Ukrainian actors", topReg: "Region with the most cases", memorial: (n, k, m) => `Since the full-scale invasion, IMI counts ${n} media workers killed as of ${m}, ${k} of them while working as journalists. IMI reports these figures separately; they are not part of Barometer totals.` },
    dyn: { tag: "Barograph", modes: { monthly: "By month", cumulative: "Cumulative", years: "Year comparison" }, filter: "Show", all: "All violations", table: "Data table", notPublished: "not yet published", annual: (y, n) => `${y} total — ${n}`, open: "Open the barometer for this month", report: "IMI report" },
    struct: { tag: "Structure", title: "Structure of violations", count: "Count", share: "Share", filterHint: "Select a category to see its cases", none: "No recorded cases" },
    scope: { month: "Month", year: (y) => `All of ${y}`, label: "Period" },
    map: { tag: "Map", title: "Regions with the most violations", modes: { all: "All violations", ru: "Russia", ua: "Ukrainian actors" }, views: { fill: "Shading", dots: "Circles" }, legend: "Absolute number of recorded cases, not adjusted for population", zero: "0 recorded cases", nodata: "No geographic data for this period", crimea: (n) => `Crimea and Sevastopol: ${n} case${n === 1 ? "" : "s"}, listed separately by IMI`, unplaced: (n) => `No location (online, nationwide decisions): ${n}`, russia: (n) => `Decisions by Russian authorities against Ukrainian media: ${n}`, rankTitle: "Regions with the most violations", empty: "No cases with a known region in this period" },
    casesT: { tag: "Cases", title: "All cases", views: { list: "List", timeline: "Timeline", table: "Table" }, search: "Search: outlet, journalist, place, description", side: "Side", cat: "Category", region: "Region", period: "Period", all: "All", allYear: (y) => `All of ${y}`, reset: "Reset filters", found: (n, t) => `${n} of ${t}`, more: "Show more", empty: "No cases match these filters. Change or reset them.", source: "Source", sourceReport: (m) => `IMI report for ${m}`, copyLink: "Link to this case", eventDate: "Event date", registered: "Recorded in the report for", memorial: "Media workers killed, named in the report", memorialNote: "IMI reports these figures separately from violation totals.", ukOnly: "Case descriptions are available in Ukrainian." },
    archive: { tag: "Time machine", title: "Monitoring archive", lead: "IMI has monitored press freedom since 1998. The earliest report available online covers August 2003. The archive will grow: you can see which years are already in the database and which exist only as original reports.", status: { full: "Fully structured data", partial: "Partially structured", summary: "Annual total only", text: "Archived text report", missing: "Not added yet" }, open: "Open", original: "Original publication", infographic: "Original infographic", missingText: "This year has not been added yet. Original reports are in the IMI archive.", archiveLink: "Report archive on imi.org.ua", toBarometer: "Open in the barometer" },
    footer: { about: "The Freedom of Speech Barometer is a monthly monitoring of press freedom violations in Ukraine run by the Institute of Mass Information. This site presents data from IMI's monthly reports.", research: "Research", data: "Data and sources", contact: "Contact", archive: "Report archive", method: "Methodology", open: "Open data", cite: "How to cite", report: "Report a violation", contacts: "IMI contacts", updated: "Data updated", sources: "IMI reports used", monthly: "Monthly report", annual: "Annual summary", projects: { barometer: "Freedom of Speech Barometer", crimes: "Russia's crimes against media", slapp: "SLAPP chronicle" }, discrepancies: "Source discrepancies" },
    cite: { title: "How to cite", copy: "Copy", copied: "Copied", text: (m, y, n, upd) => `According to the Freedom of Speech Barometer monitoring by the Institute of Mass Information, ${n} were recorded in ${m} ${y}. Data as of ${upd}.` },
    compareT: { title: "Compare periods", a: "Period A", b: "Period B", sameLastYear: "Same month a year earlier", total: "Total", diff: "Difference", pct: "Change, %", noPct: "not calculated (base is 0)", cats: "Categories", geo: "Regions", biggest: "Largest changes by category", warn: "One of the periods holds totals by side only, so categories and regions cannot be compared.", method: "IMI splits violations by responsible side in both periods; the list of categories may have changed." },
    researchT: { title: "Research mode", from: "From", to: "To", cats: "Categories", export: "Export", csv: "CSV", json: "JSON", copyStat: "Copy statement", copyLink: "Copy link with filters", rows: (n) => `${n} records selected`, statText: (n, from, to) => `According to IMI's Freedom of Speech Barometer, the selection for ${from} — ${to} contains ${n}.` },
    studio: { title: "Infographic studio", stat: "Metric", stats: { total: "Monthly total", sides: "Split by side", cats: "Categories", region: "Region" }, format: "Format", lang: "Language", png: "PNG ×2", svg: "SVG", region: "Region", cat: "Category" },
    brief: { slide: "Slide", of: "of", prev: "Back", next: "Next", full: "Full screen", print: "Print / PDF", exit: "Exit (Esc)", titles: ["Monthly total", "Who is responsible", "The year so far", "Structure of violations", "Geography", "Documented events", "Compared with the previous month", "Methodology and sources"] },
    table: { month: "Month", total: "Total", ru: "Russia", ua: "Ukrainian actors", date: "Date", cat: "Category", side: "Side", region: "Region", media: "Outlet / journalist", text: "What happened", id: "ID" },
    regionCity: "Kyiv city", regionSuffix: "", crimea: "Crimea", russia: "Russia",
    loading: "Loading data…", error: "Could not load the data. Please reload the page."
  }
};

export function makeI18n(lang) {
  const t = T[lang] || T.uk;
  const L = lang === "en" ? "en" : "uk";
  const loc = L === "uk" ? "uk-UA" : "en-GB";
  const nf = new Intl.NumberFormat(loc);
  const pf = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  const df = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const dfs = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", timeZone: "UTC" });
  const M = MONTHS[L];
  return {
    lang: L, t, loc,
    n: (x) => nf.format(x),
    pct: (x) => pf.format(x),
    date: (iso) => df.format(new Date(iso + "T00:00:00Z")),
    dateShort: (iso) => dfs.format(new Date(iso + "T00:00:00Z")),
    monthNom: (m) => M.nom[m - 1],
    monthLoc: (m) => (L === "uk" ? M.loc[m - 1] : M.nom[m - 1]),
    monthGen: (m) => (L === "uk" ? M.gen[m - 1] : M.nom[m - 1]),
    monthShort: (m) => M.short[m - 1],
    periodLabel: (p) => `${M.nom[p.month - 1]} ${p.year}`,
    periodLoc: (p, refYear) => {
      const m = L === "uk" ? M.loc[p.month - 1] : M.nom[p.month - 1];
      if (p.year === refYear) return m;
      return L === "uk" ? `${m} ${p.year} року` : `${m} ${p.year}`;
    },
    pl: (n, forms) => plural(L, n, forms),
    viol: (n) => plural(L, n, t.violations),
    violShort: (n) => plural(L, n, t.violationsShort),
    caseWord: (n) => plural(L, n, t.cases)
  };
}
