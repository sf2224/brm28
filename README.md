# Барометр свободи слова — Інститут масової інформації

Статичний сайт для GitHub Pages. Без збірки й серверної частини: HTML, CSS, ES-модулі та локальні JSON.

## Структура

```
index.html
assets/css/tokens.css    дизайн-токени: primitive → semantic → component
assets/css/app.css       інтерфейс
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
assets/js/compare.js     порівняння періодів (завантажується за потреби)
assets/js/research.js    режим дослідника, CSV/JSON (за потреби)
assets/js/briefing.js    режим брифінгу (за потреби)
assets/js/studio.js      студія інфографіки (за потреби)
data/barometer.json      єдине джерело даних
data/map.json            контури областей (Альберс), точки підписів
data/archive.json        стан архіву за роками
```

## Дані

`data/barometer.json` — єдине джерело для всіх розділів, брифінгу, студії та експорту.

- `periods`: один запис на місяць. `completeness`: `full` (є категорії й описи), `totals` (лише підсумки за сторонами).
- `cases`: описи випадків. `id` стабільний: `РРРР-ММ-NN` за порядком у звіті. `eventDate` — дата події, `period` — місяць звіту.
- `discrepancies`: розбіжності між джерелами, які показано на сайті.
- `meta.dataUpdated`: дата останнього оновлення даних (не дата збирання сайту).

Новий місяць: додати запис у `periods` (з `counts`, `url`, `notes`) і його випадки в `cases`. Суми `counts` за сторонами мають дорівнювати `ru` і `ua`.

## Параметри URL

`m` місяць (`2026-10`), `scope` (`month`/`year`), `side`, `cat`, `reg`, `med`, `q`, `view` (`list`/`timeline`/`table`), `case`, `lang=en`, `briefing=N`, `compare=2026-09~2026-10`, `research=1` (+`rf`, `rt`, `rs`, `rc`, `rr`, `rq`), `studio=1`.

## Локальний запуск

```
python3 -m http.server 8000
```

## Шрифти

KyivType Sans і Overpass зберігаються локально, умови й обмеження в `assets/fonts/README.md`.
