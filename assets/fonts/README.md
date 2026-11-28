# Шрифти

Усі шрифти лежать у репозиторії й підключаються локально через `@font-face` у `assets/css/tokens.css` з відносними адресами (`../fonts/…`). Зовнішніх шрифтових сервісів (Google Fonts, CDN) сайт не використовує.

| Гарнітура | Файли | Накреслення | Формат |
|---|---|---|---|
| KyivType Sans | `kyivtype-sans/KyivTypeSans-Bold.ttf` | 700 | TTF |
| Overpass | `overpass/overpass-imi-{cyrillic,cyrillic-ext,latin,latin-ext}-{400,600}.woff2` | 400, 600 | WOFF2 |
| IBM Plex Sans (лише сторінка «Машина часу») | `ibm-plex-sans/IBMPlexSans-{ExtraLight,Light,Regular,Medium,SemiBold}-{Latin1,Cyrillic,Pi}.woff2` | 200, 300, 400, 500, 600 | WOFF2 |

## KyivType Sans

- Автор: Dmitry Rastvortsev, © 2019.
- Умови з метаданих файлу: «Freeware. Font free for commercial and non-commercial use. Must not be decompiled. NoDerivates.» Дозвіл на вбудовування (fsType = 8): Editable.
- Файл використано без змін (SHA-256 `2b077d8bac8d7a59aa054e27e8c36aa2be26de01ac9d84e4d4c0cbaf23e3ef14`).
- **Обмеження.** Умова NoDerivates забороняє похідні файли, тому шрифт не перетворено на WOFF2 і не розбито на підмножини. GitHub Pages віддає TTF зі стисненням gzip. Якщо автор дозволить конвертацію, файл можна замінити на WOFF2 без зміни гарнітури.

## Overpass

- © 2021 The Overpass Project Authors. SIL Open Font License 1.1, текст ліцензії в `overpass/OFL.txt`.
- Підмножини (кирилиця, розширена кирилиця, латиниця, розширена латиниця) взято з пакета `@fontsource/overpass` без змін. Браузер завантажує лише ті підмножини, символи яких є на сторінці (`unicode-range`).

## Завантаження

- `font-display: swap`.
- Для запобігання зсувам макета під час заміни шрифту оголошено резервні гарнітури `Overpass Fallback` і `KyivType Sans Fallback` на основі системного Arial з `size-adjust`, `ascent-override`, `descent-override`, підібраними за метриками файлів.
- Попередньо завантажуються лише KyivType Sans і кирилиця Overpass 400, потрібні на першому екрані.

## IBM Plex Sans

- © 2017 IBM Corp., Reserved Font Name «Plex». SIL Open Font License 1.1, текст ліцензії в `ibm-plex-sans/OFL.txt`.
- Джерело: офіційний пакет `@ibm/plex-sans` 2.0.0 (репозиторій https://github.com/IBM/plex), теки `fonts/split/woff2`. Файли не змінено.
- Підмножини Latin1, Cyrillic і Pi з офіційними `unicode-range`; накреслення ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600. Thin 100 не підключено.
- `@font-face` оголошено лише в `assets/css/archive.css`, тож головна й інші сторінки IBM Plex Sans не завантажують. Попереднє завантаження (`preload`) є тільки в `archive/index.html`.
