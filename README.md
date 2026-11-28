# Барометр свободи слова — Інститут масової інформації

Статичний сайт для GitHub Pages. Без збірки й серверної частини: HTML, CSS, ES-модулі та локальні JSON.

## Структура

```
index.html               головна сторінка
compare/index.html       порівняння періодів (окрема сторінка)
explore/index.html       кабінет дослідника (окрема сторінка)
assets/css/tokens.css    дизайн-токени: primitive → semantic → component
assets/css/app.css       інтерфейс
assets/css/pages.css     окремі сторінки: порівняння й кабінет дослідника
assets/css/print.css     друк сторінки та слайдів брифінгу
assets/js/app.js         точка входу, шапка, підвал
assets/js/core.js        дані, стан у URL, запити
assets/js/i18n.js        українська та англійська, відмінки місяців
assets/js/hero.js        перший екран і барометр
assets/js/summary.js     «Рік у цифрах»
assets/js/barograph.js   динаміка: за місяцями, наростаючим підсумком, порівняння років
assets/js/structure.js   структура порушень
assets/js/map.js         карта й рейтинг регіонів
assets/js/cases.js       випадки: список, хронологія, таблиця
assets/js/archive.js     машина часу
assets/js/shell.js       спільні шапка, перемикач мови й підвал для всіх сторінок
assets/js/compare-page.js порівняння періодів
assets/js/explore-page.js кабінет дослідника
assets/js/briefing.js    режим брифінгу (за потреби)
data/barometer.json      єдине джерело даних
data/map.json            контури областей (Альберс), точки підписів
data/archive.json        стан архіву за роками
```

## Дані

`data/barometer.json` — єдине джерело для всіх розділів і брифінгу. Публічного завантаження даних (CSV, JSON, XLSX, PDF) сайт не пропонує.

- `periods`: один запис на місяць. `completeness`: `full` (є категорії й описи), `totals` (лише підсумки за сторонами).
- `cases`: описи випадків. `id` стабільний: `РРРР-ММ-NN` за порядком у звіті. `eventDate` — дата події, `period` — місяць звіту.
- `discrepancies`: розбіжності між джерелами, які показано на сайті.
- `meta.dataUpdated`: дата останнього оновлення даних (не дата збирання сайту).

Новий місяць: додати запис у `periods` (з `counts`, `url`, `notes`) і його випадки в `cases`. Суми `counts` за сторонами мають дорівнювати `ru` і `ua`.

## Параметри URL

Головна: `m` місяць (`2026-10`), `scope` (`month`/`year`), `side`, `cat`, `reg`, `med`, `q`, `view` (`list`/`timeline`/`table`), `tlo` (порядок хроніки: `desc`/`asc`), `case`, `lang=en`, `briefing=N`. Зміна `m`, `scope` чи `view` додає крок в історію браузера.

Порівняння: `compare/?a=2026-09&b=2026-10` (також роки `a=2025&b=2024` і діапазони `a=2025-01..2025-10`).

Кабінет дослідника: `explore/?from=2026-01&to=2026-10&side=ru,ua&cat=threats&reg=Київ&q=…&med=…&sort=date&dir=1&open=2026-10-03`.

Старі посилання `?compare=A~B` і `?research=1&rf=…` переадресовуються на нові сторінки.

## Локальний запуск

```
python3 -m http.server 8000
```

## Шрифти

KyivType Sans і Overpass зберігаються локально, умови й обмеження в `assets/fonts/README.md`.
