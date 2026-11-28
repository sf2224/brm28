# Відкат версій

## Точки відновлення

| | Версія 2.0 (попередня стабільна) | Версія 2.1 |
|---|---|---|
| Коміт | `170bec24f8e4b4922d942ee2dbb42a55edcf3f5e` | див. тег `barometer-v2.1` |
| Тег | `barometer-v2.0-stable` | `barometer-v2.1` |
| Резервна гілка | `backup/before-barometer-2.1` | — |

GitHub Pages публікує сайт із гілки `main` (коренева тека, без збірки). Будь-який push у `main` запускає нове розгортання.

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

## Повний відкат до 2.0

```
git checkout main
git pull
git revert --no-edit 170bec2..barometer-v2.1
git push origin main
```

`git revert` з діапазоном створить по одному зворотному коміту на кожну зміну, від найновішої до найстарішої. Щоб отримати один коміт:

```
git revert --no-commit 170bec2..barometer-v2.1
git commit -m "revert: return to Barometer 2.0"
git push origin main
```

Перевірка, що файли збігаються з 2.0: `git diff barometer-v2.0-stable HEAD -- . ':!CHANGELOG.md' ':!ROLLBACK.md'` має бути порожнім.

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

Без зміни опублікованого сайту: `git checkout barometer-v2.0-stable`, потім `python3 -m http.server 8000` у корені репозиторію й відкрийте http://localhost:8000/. Повернення: `git checkout main`.
