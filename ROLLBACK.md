# Відкат версій

## Точки відновлення

| | Версія 2.0 (попередня стабільна) | Версія 2.1 |
|---|---|---|
| Коміт | `170bec24f8e4b4922d942ee2dbb42a55edcf3f5e` | `fe23e02148963ad9b75f5945528ee453613770e9` (вміст сайту; далі лише документація) |
| Тег | `barometer-v2.0-stable` | `barometer-v2.1` |
| Резервна гілка | `backup/before-barometer-2.1` | — |

GitHub Pages публікує сайт із гілки `main` (коренева тека, без збірки). Будь-який push у `main` запускає нове розгортання.

Теги створено локально під час підготовки 2.1, але середовище, з якого публікувалися зміни, не дозволяє надсилати теги в GitHub. Резервна гілка `backup/before-barometer-2.1` опублікована й указує на 2.0. Щоб теги з'явилися в GitHub, виконайте з будь-якого клону з правом запису:

```
git fetch origin
git tag -a barometer-v2.0-stable 170bec24f8e4b4922d942ee2dbb42a55edcf3f5e -m "Барометр 2.0: стабільна версія перед 2.1"
git tag -a barometer-v2.1 origin/main -m "Барометр 2.1"
git push origin barometer-v2.0-stable barometer-v2.1
```

У командах нижче замість тегів можна писати SHA: `170bec2` для 2.0 і `origin/main` (або SHA останнього коміту 2.1).

Історію не переписуємо: без `git push --force` і `git reset --hard` на опублікованих гілках. Відкат робиться новими комітами через `git revert`.

## Коміти версії 2.1

| Коміт | Що змінює |
|---|---|
| `08c53b8` | perf: self-host existing font resources |
| `d132102` | refactor: improve header and hero layout |
| `9eb3ee6` | refactor: open editorial spacing between sections |
| `cba7d6b` | fix(data): align site data with IMI sources |
| `1f8848a` | remove: infographic studio and data exports |
| `7cb5fc9` | refactor: improve synoptic map |
| `ce86107` | feat: redesign period comparison |
| `7970de2` | feat: redesign event chronology |
| `4b36633` | fix: browser history for period, scope and view |
| `9108012` | refactor: improve research interface |
| `0e651dc` | fix: explore page fits 320 px screens |
| `fe23e02` | docs: changelog and rollback guide for 2.1 |
| `fe8907e` | docs: rollback guide with SHAs and tag commands |
| `83cfdaf` | perf: smooth scrolling (2.1.1) |

## Повний відкат до 2.0

```
git checkout main
git pull
git revert --no-edit 170bec2..HEAD
git push origin main
```

`git revert` з діапазоном створить по одному зворотному коміту на кожну зміну, від найновішої до найстарішої. Щоб отримати один коміт:

```
git revert --no-commit 170bec2..HEAD
git commit -m "revert: return to Barometer 2.0"
git push origin main
```

Перевірка, що файли збігаються з 2.0: `git diff 170bec2 HEAD` має бути порожнім (CHANGELOG.md і ROLLBACK.md теж зникнуть, бо їх додано у 2.1; за потреби поверніть їх з історії).

## Відкат окремої зміни

```
git revert <коміт>
git push origin main
```

Залежності, які треба враховувати:
- `ce86107` (порівняння) додав спільну оболонку `assets/js/shell.js` і `assets/css/pages.css`, на них спирається кабінет дослідника. Щоб відкотити порівняння, спершу відкотіть `0e651dc` і `9108012`, потім `ce86107`.
- `4b36633` (історія браузера) і `7970de2` (хроніка) змінюють `assets/js/core.js`; відкочуйте їх від новішого до старішого.
- `1f8848a` повертає «Студію інфографіки» й експорт даних; після такого відкату знову з'являться кнопки вивантаження.
- `cba7d6b` змінює дані. Його відкат поверне на сайт неправильне число за грудень 2025 року (9 замість 8 за звітом ІМІ).

Якщо `git revert` повідомляє про конфлікт, розв'яжіть його у файлах, потім `git add <файли>` і `git revert --continue`.

## Повторне розгортання GitHub Pages

1. Після push у `main` відкрийте вкладку Actions репозиторію: там з'явиться запуск «pages build and deployment». Зачекайте зеленої позначки (зазвичай 1–2 хвилини).
2. Якщо розгортання не запустилося, створіть порожній коміт: `git commit --allow-empty -m "chore: redeploy GitHub Pages"` і `git push origin main`.
3. Відкрийте https://sf2224.github.io/brm28/ з оновленням без кешу (Ctrl+Shift+R) і перевірте, що завантажилася потрібна версія.

## Тимчасовий перегляд старої версії

Без зміни опублікованого сайту: `git checkout backup/before-barometer-2.1`, потім `python3 -m http.server 8000` у корені репозиторію й відкрийте http://localhost:8000/. Повернення: `git checkout main`.

## Машина часу (версія 2.2)

| | Попередня стабільна | Машина часу |
|---|---|---|
| Коміт | `3eb3a1851a73239afd256eff5b28529306745854` (2.1.1) | останній коміт `main` з цим розділом |
| Тег | `barometer-v2.1-stable` | `barometer-v2.2-time-machine` |
| Резервна гілка | `backup/before-time-machine` (опублікована) | — |

Теги створено локально; середовище публікації не дозволяє надсилати теги в GitHub. Створити їх з будь-якого клону з правом запису:

```
git fetch origin
git tag -a barometer-v2.1-stable 3eb3a1851a73239afd256eff5b28529306745854 -m "Барометр 2.1.1"
git tag -a barometer-v2.2-time-machine origin/main -m "Барометр 2.2: машина часу"
git push origin barometer-v2.1-stable barometer-v2.2-time-machine
```

Коміти машини часу:

| Коміт | Що змінює |
|---|---|
| `e42f120` | feat: add locally hosted IBM Plex Sans |
| `df54b89` | feat: integrate verified historical data |
| `76e6d6c` | feat: introduce historical archive page (і перейменування модуля архівного блоку головної на archive-preview.js) |
| `f84c734` | feat: integrate archive preview into homepage |
| останній | test/docs: CHANGELOG, ROLLBACK |

### Повний відкат машини часу без втрати покращень 2.1

Відкочуємо лише коміти машини часу, від новішого до старішого. Усі зміни 2.1 і 2.1.1 лишаються.

```
git checkout main && git pull
git revert --no-commit 3eb3a18..HEAD
git commit -m "revert: remove time machine (return to 2.1.1)"
git push origin main
```

Перевірка: `git diff 3eb3a18 HEAD` має бути порожнім.

### Вибірковий відкат

- Повернути старий архівний блок на головній, залишивши сторінку машини часу: `git revert f84c734`. Сторінка `archive/` продовжить працювати за прямим посиланням.
- Прибрати сторінку машини часу: спершу `git revert f84c734`, потім `git revert 76e6d6c`. Без першого кроку превʼю на головній посилатиметься на неіснуючу сторінку.
- Прибрати дані й зображення машини часу (близько 25 МБ): після попереднього пункту `git revert df54b89`.
- Шрифт IBM Plex Sans (`e42f120`) відкочується останнім: на нього спирається лише сторінка машини часу.

Дані машини часу генерує `research/tools/build_history.py` у гілці `research`:

```
git worktree add ../brm28-research research
cd ../brm28-research/research && python3 tools/build_history.py /шлях/до/клону/main
```

## Дизайн-система ІМІ і нова машина часу (версія 2.3)

| | Попередня (2.2) | 2.3 |
|---|---|---|
| Коміт | `ce1533f1b8232fcc737ecd2e2153db4fada58376` | останній коміт `main` з цим розділом |
| Тег | `barometer-v2.2-time-machine` | `barometer-v2.3-design-system` |
| Резервна гілка | `backup/before-design-system` (опублікована) | — |

Теги створено локально; середовище публікації не дозволяє надсилати теги в GitHub. Створити їх з будь-якого клону з правом запису:

```
git fetch origin
git tag -a barometer-v2.2-time-machine ce1533f1b8232fcc737ecd2e2153db4fada58376 -m "Барометр 2.2: машина часу"
git tag -a barometer-v2.3-design-system origin/main -m "Барометр 2.3: дизайн-система ІМІ"
git push origin barometer-v2.2-time-machine barometer-v2.3-design-system
```

Коміти версії 2.3:

| Коміт | Що змінює |
|---|---|
| `01254e4` | feat(design): палітра ІМІ, шкала заокруглень, кольорові блоки, `DESIGN.md` |
| `3941556` | feat: власні випадні списки (`select.js`) |
| `fc688bc` | refactor: середня крапка замінена пігулками й розривами рядків |
| `2a31cbe` | feat: нова машина часу (мозаїка, «Тоді й зараз», рік із вкладками) і превʼю на головній |
| `526bdf6` | remove: IBM Plex Sans |
| останній | docs: CHANGELOG, ROLLBACK |

### Повний відкат до 2.2

```
git checkout main && git pull
git revert --no-commit ce1533f..HEAD
git commit -m "revert: return to Barometer 2.2"
git push origin main
```

Перевірка: `git diff ce1533f HEAD` має бути порожнім.

### Вибірковий відкат

- Повернути попередню машину часу (карусель і шкалу, IBM Plex Sans), лишивши дизайн-систему: `git revert 526bdf6`, потім `git revert 2a31cbe`. Порядок важливий: стара сторінка потребує файлів шрифту.
- Повернути системні випадні списки: `git revert 3941556`. Стилі нових списків лишаться в `app.css`, але без `select.js` вони не застосовуються.
- Повернути середні крапки: `git revert fc688bc`.
- Відкат `01254e4` (палітра) робіть останнім: на токени палітри спираються всі наступні коміти. Спершу відкотіть `2a31cbe` і `526bdf6`.

## Шліфування інтерфейсу (версія 2.4)

| | Попередня (2.3.1) | 2.4 |
|---|---|---|
| Коміт | `908661e` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-2.4` (опублікована) | — |

Повний відкат до 2.3.1:

```
git checkout main && git pull
git revert --no-commit 908661e..HEAD
git commit -m "revert: return to Barometer 2.3.1"
git push origin main
```

Перевірка: `git diff 908661e HEAD` має бути порожнім.

Коміти 2.4 ідуть у такому порядку: спершу оформлення всього сайту (червоний, шапка, списки, прокрутка, картки, графіки, швидкодія), потім сторінка «Барометр крізь роки» (назва, шапка року), наостанок документація. Щоб повернути лише стару назву «Машина часу» й попередню шапку року, відкотіть другий коміт: `git revert f1f0812`; усе оформлення 2.4 (`d95efa5`) при цьому лишиться.

## Перший екран і місяці з 2017 року (версія 2.5)

| | Попередня (2.4) | 2.5 |
|---|---|---|
| Коміт | `2f7d76b` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-2.5` (опублікована) | — |

Повний відкат до 2.4:

```
git checkout main && git pull
git revert --no-commit 2f7d76b..HEAD
git commit -m "revert: return to Barometer 2.4"
git push origin main
```

Окремо прибрати лише місяці 2017–2024 років із першого екрана: повернути `data/barometer.json` з коміту `2f7d76b` (`git checkout 2f7d76b -- data/barometer.json`), закомітити й опублікувати. Код першого екрана працює і з короткими даними.

Змінити фон першого екрана без відкату: у `assets/js/hero.js` у функції `initBg` замінити типовий варіант `"rings"` на `"orbs"`, `"lines"` або `"none"`.

## Шапка-скло і варіанти фону (версія 2.6)

| | Попередня (2.5.2) | 2.6 |
|---|---|---|
| Коміт | `c2fdd14` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-2.6` (опублікована) | — |

Повний відкат до 2.5.2:

```
git checkout main && git pull
git revert --no-commit c2fdd14..HEAD
git commit -m "revert: return to Barometer 2.5.2"
git push origin main
```

Лише прибрати скло в шапці: в `assets/css/app.css` видалити блок `@supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px)))` у розділі «шапка». Лишиться майже непрозора панель із 2.5.2.

Змінити типовий фон першого екрана: у `assets/js/hero.js`, функція `initBg`, рядок `bgV = BG.includes(q) ? q : "rings";` — замінити `"rings"` на `"radar"`, `"pulse"`, `"flow"`, `"orbs"`, `"lines"` або `"none"`.

## Хвилі, перемикач місяця, матова шапка (версія 2.6.1)

| | Попередня (2.6) | 2.6.1 |
|---|---|---|
| Коміт | `e7af292` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-2.6.1` (опублікована) | — |

Повний відкат до 2.6:

```
git checkout main && git pull
git revert --no-commit e7af292..HEAD
git commit -m "revert: return to Barometer 2.6"
git push origin main
```

Варіанти фону `radar`, `pulse`, `flow` можна повернути з коміту `0c3ac04` (файли `assets/js/hero.js` і `assets/css/app.css`).

## Шліфування й кросбраузерність (версія 2.7)

| | Попередня (2.6.1) | 2.7 |
|---|---|---|
| Коміт | `ebd5912` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-2.7` (опублікована) | — |
| Тег | `barometer-v2.6.1` (лише локально) | `barometer-v2.7` (лише локально) |

Теги з цієї сесії опублікувати не вдалося: проксі середовища блокує запис тегів у GitHub. Опублікувати їх може власник зі свого комп'ютера:

```
git fetch origin
git tag -a barometer-v2.6.1 ebd5912e6f7d7ef1f0769737aaf674e4ae01742a -m "Barometer 2.6.1"
git tag -a barometer-v2.7 <SHA останнього коміту 2.7> -m "Barometer 2.7"
git push origin barometer-v2.6.1 barometer-v2.7
```

Повний відкат до 2.6.1:

```
git checkout main && git pull
git revert --no-commit ebd5912..HEAD
git commit -m "revert: return to Barometer 2.6.1"
git push origin main
```

Вибірковий відкат: коміти 2.7 логічні, кожен можна відкотити окремо (`git log --oneline ebd5912..HEAD`, потім `git revert <SHA>`). Перейменування архіву, скло шапки, легкий режим і стабільність першого екрана не залежать одне від одного; документацію відкочувати останньою.

Лише повернути старе скло (псевдоелемент): відкотити коміт «fix(header): glass as a separate layer». Лише вимкнути автоматичний легкий режим без відеокарти: у `assets/js/shell.js` прибрати рядок з `onSoftwareRender`.

## Якість деталей (версія 3.0)

| | Попередня (2.7) | 3.0 |
|---|---|---|
| Коміт | `eda593a` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-3.0` (опублікована) | — |
| Тег | `barometer-v2.7` (лише локально) | `barometer-v3.0` (лише локально) |

Теги з цієї сесії знову не вдалося опублікувати (проксі середовища блокує запис тегів). Власник може зробити це зі свого комп'ютера:

```
git fetch origin
git tag -a barometer-v2.7 eda593ab1ce402d211357dad9cfbb3dc0c9fa3cc -m "Barometer 2.7"
git tag -a barometer-v3.0 <SHA останнього коміту 3.0> -m "Barometer 3.0"
git push origin barometer-v2.7 barometer-v3.0
```

Повний відкат до 2.7:

```
git checkout main && git pull
git revert --no-commit eda593a..HEAD
git commit -m "revert: return to Barometer 2.7"
git push origin main
```

Вибірковий відкат: кожен коміт 3.0 стосується одного розділу (`git log --oneline eda593a..HEAD`), їх можна відкочувати окремо через `git revert <SHA>`. Документацію відкочувати останньою.

- Повернути насичені плашки структури порушень без відкату: у `assets/js/structure.js` прибрати клас `light` з `st-grid`.
- Повернути загиблих медійників у сітку карток: відкотити коміт «feat(summary): four-level hierarchy».
- Повернути старий мобільний перший екран: відкотити коміт «feat(hero): compact mobile first screen» і коміт із виправленням CLS.

## Точність деталей (версія 3.1)

| | Попередня (3.0.1) | 3.1 |
|---|---|---|
| Коміт | `7a33341` | останній коміт `main` з цим розділом |
| Резервна гілка | `backup/before-visual-precision-3.1` (опублікована) | — |
| Тег | `barometer-v3.0.1` (лише локально) | `barometer-v3.1` (лише локально) |

Повний відкат до 3.0.1:

```
git checkout main && git pull
git revert --no-commit 7a33341..HEAD
git commit -m "revert: return to Barometer 3.0.1"
git push origin main
```

Кожен коміт 3.1 стосується однієї теми (`git log --oneline 7a33341..HEAD`), їх можна відкочувати окремо. Виправлення стрілки барометра (`fix(dial)`) і навігації року (`fix(archive): year navigation overlap`) краще не відкочувати: це виправлення вад.

Опублікувати теги зі свого комп'ютера:

```
git fetch origin
git tag -a barometer-v3.0.1 7a3334179cd62b2a6982e32d45fd987254df87aa -m "Barometer 3.0.1"
git tag -a barometer-v3.1 <SHA останнього коміту 3.1> -m "Barometer 3.1"
git push origin barometer-v3.0.1 barometer-v3.1
```

## 3.2–3.3 (правки власника)

Точка перед ними — коміт `b857ef5` (3.1). Окремо відкочуються коміти «polish: owner feedback…» (відсотки, обводки, червоний, підкладка заголовків), «fix: year-in-numbers counters…» (лічильники й хвилі карти) і «feat(dynamics): barograph…» (новий барограф). Старий барограф повертається відкотом лише останнього.

## 3.4 (логотип і чистка коду)

Точка перед версією — коміт `e2ccf6e`, резервна гілка `backup/before-cleanup-3.4` (опублікована). Сам виправлений логотип є вже в `e2ccf6e`; відкочувати його не треба.

| Коміт | Що змінює |
|---|---|
| `f4d390f` | chore: remove dead JS, unused hero backgrounds and unused images |
| `7abb8c7` | chore(css): remove rules no page uses and duplicate token declarations |
| `abe2b5a` | chore(js): paper grid lives in the briefing module |

Коміти незалежні, кожен відкочується окремо, наприклад:

```
git revert abe2b5a
git push origin main
```

Усю чистку одразу: `git revert --no-edit abe2b5a 7abb8c7 f4d390f` (від новішого до старішого).

## 3.5 (телефони)

Точка перед версією — коміт `efe3f71`, резервна гілка `backup/before-mobile-3.5` (опублікована).

| Коміт | Що змінює |
|---|---|
| `669db76` | chore(css): remove 90 design tokens nothing refers to |
| `175dba1` | chore(i18n): remove interface strings nothing shows |
| `43977a4` | fix(barograph): touch shows the month first; labels readable on phones |
| `75a3277` | fix(mobile): Samsung S25 (360 px) and phones in landscape |

`43977a4` і `75a3277` відкочуються разом: перший змінює геометрію підписів барографа, другий — їхній розмір. Усю версію: `git revert --no-edit 75a3277 43977a4 175dba1 669db76`, потім `git push origin main`.

## 3.5.1

Кнопку «Порівняти» на першому екрані повертає `git revert` коміту «remove compare button from the first screen» (SHA — у `git log`).

## 3.5.2

Один коміт «fix(i18n): numbers agree with words…» — відкочується `git revert` цього коміту (SHA — у `git log`). Форми для карток сторін лежать у `data/barometer.json` (`sides.ru/ua.countUk/countEn`); якщо відкотити лише JS, ці поля просто не використовуються.
