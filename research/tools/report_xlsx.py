#!/usr/bin/env python3
"""Будує summary.xlsx для людей: зрозумілі назви статусів, вкладка для редакторки
з переліком по місяцях, перелік виправлень, глосарій і підсумок з формулами."""
import json
from collections import defaultdict
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parents[1]
load = lambda n: json.loads((ROOT / n).read_text(encoding="utf-8"))
mr = load("monthly-reports.json")["reports"]
cov = load("coverage.json")
ann = load("annual-reports.json")
dis = load("discrepancies.json")["items"]
igc_path = ROOT / "data" / "infographic_checks.json"
igc_all = json.loads(igc_path.read_text(encoding="utf-8"))["checks"] if igc_path.exists() else []
igc = {}
for r in igc_all:
    if r["id"] not in igc or r["status"] != "збігається":
        igc[r["id"]] = r

MON = ["", "січень", "лютий", "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень", "листопад", "грудень"]
ST = {"stated": "Число з тексту ІМІ", "stated_in_later_report": "Число з пізнішого звіту ІМІ", "computed": "Наш розрахунок",
      "not_applicable": "Не застосовується", "unavailable": "Немає в джерелі", "unverified": "Не підтверджено"}
COMP = {"verified_full": "Перевірено повністю", "verified_totals": "Є загальна кількість, категорії не сходяться",
        "partial": "Лише категорії", "text_only": "Лише текст", "inaccessible": "Сторінка недоступна",
        "not_found": "Звіту не знайдено", "not_published_yet": "Ще не опубліковано", "not_reviewed": "Не переглянуто"}
CLS = {"confirmed_error": "Підтверджена помилка", "probable_error": "Імовірна помилка",
       "technical_issue": "Технічна проблема сторінки", "methodological_question": "Питання щодо методики"}
FIX_STATES = ["Не почато", "Виправлено", "Не погоджуюся", "Потрібне уточнення"]

F = "Arial"
HDR = PatternFill("solid", fgColor="0B3563")
GREEN = PatternFill("solid", fgColor="DDF3E4")
YELLOW = PatternFill("solid", fgColor="FFF4CC")
RED = PatternFill("solid", fgColor="FBE0E0")
GREY = PatternFill("solid", fgColor="EEF1F5")
EDIT = PatternFill("solid", fgColor="FFFF99")
thin = Side(style="thin", color="DCE3EB")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
COMP_FILL = {"Перевірено повністю": GREEN, "Є загальна кількість, категорії не сходяться": YELLOW, "Лише категорії": GREY,
             "Лише текст": GREY, "Сторінка недоступна": RED, "Звіту не знайдено": RED}


def style_header(ws, row=1):
    for c in ws[row]:
        if c.value is None:
            continue
        c.font = Font(name=F, bold=True, color="FFFFFF")
        c.fill = HDR
        c.alignment = Alignment(wrap_text=True, vertical="top")
        c.border = BORDER


def style_body(ws, start=2, wrap_cols=()):
    for row in ws.iter_rows(min_row=start):
        for c in row:
            c.font = Font(name=F, size=10, bold=c.font.bold if c.font else False)
            c.alignment = Alignment(wrap_text=c.column_letter in wrap_cols, vertical="top")
            c.border = BORDER


def widths(ws, ws_w):
    for i, w in enumerate(ws_w, 1):
        ws.column_dimensions[get_column_letter(i)].width = w


issues_by_period = defaultdict(list)
for d in dis:
    ps = set(d.get("affected_periods") or [])
    if d.get("period") and len(d["period"]) == 7:
        ps.add(d["period"])
    for p in ps:
        issues_by_period[p].append(d)


def month_story(m):
    """Повертає (що перевірено, що правильно, що не так, що виправити, чого бракує, вплив, пункти)."""
    f = m["figures"]
    t, ru, ua = f["total"], f["russia"], f["ukraine_side"]
    ck = m["checks"]
    y = m["period"]["year"]
    checked, ok, bad, fix, miss, impact = [], [], [], [], [], []
    comp = m["completeness"]
    if comp == "inaccessible":
        checked.append("Сторінку відкрито: тексту немає або повний звіт у недоступному файлі")
        miss.append("Текст звіту")
    else:
        checked.append("Текст звіту")
    if t["status"] == "stated":
        checked.append("загальна кількість")
    if m["categories"]:
        checked.append("категорії в додатку")
    if y >= 2022 and ru["value"] is not None:
        checked.append("частки Росії й української сторони")
    if m.get("en_check"):
        checked.append("англійська версія")
    if m["id"] in igc:
        checked.append("інфографіка")
    if ck.get("categories_vs_total") == "збігається":
        ok.append(f"Загальна кількість {t['value']} = сума категорій")
    elif ck.get("categories_vs_total"):
        bad.append(f"Загальна кількість {t['value']}, сума категорій {ck['categories_sum']} ({ck['categories_vs_total']})")
    if ck.get("russia_vs_sections") == "збігається" and ck.get("ukraine_vs_sections", "збігається") == "збігається":
        ok.append(f"Росія {ru['value']} і українська сторона {ua['value']} сходяться з розділами")
    elif ck.get("russia_vs_sections") and ck["russia_vs_sections"] != "збігається":
        bad.append(f"Частка Росії {ru['value']}, сума розділу «Злочини РФ» {ck['russia_sections_sum']}")
    en = m.get("en_check")
    if en and en["status"] == "збігається":
        ok.append("Англійська версія збігається")
    g = igc.get(m["id"])
    if g:
        if g["status"] == "збігається":
            ok.append("Інфографіка збігається з текстом")
        elif g["status"] == "розбіжність":
            bad.append("Інфографіка: " + g["note"])
    if t["value"] is None:
        if t.get("stated_in_later_report"):
            ok.append(f"Загальна кількість {t['stated_in_later_report']['value']} відома з пізнішого звіту")
        elif comp != "inaccessible":
            miss.append("Загальна кількість (у звітах цього періоду її не наводили)")
    ids = []
    for d in issues_by_period.get(m["id"], []):
        ids.append(d["id"])
        if d["class"] in ("confirmed_error", "probable_error", "technical_issue"):
            bad.append(f'{d["id"]}: {d["problem"].split(". ")[0]}')
            fix.append(f'{d["id"]}: {d["suggestion_or_question"]}')
        else:
            fix.append(f'{d["id"]} (питання): {d["suggestion_or_question"]}')
        impact.append(f'{d["id"]}: {d["impact_on_analysis"]}')
    if m.get("duplicate_of"):
        bad.append(f'Копія звіту {m["duplicate_of"]}')
    return ("; ".join(checked), "; ".join(ok), "; ".join(bad), "; ".join(fix), "; ".join(miss),
            "; ".join(impact) or ("Виправлень не потрібно" if not bad else ""), ", ".join(ids))


wb = Workbook()

# ---------- 1. Як читати ----------
ws = wb.active
ws.title = "Як читати"
rows = [
    ["Як читати цю таблицю"],
    ["Дані перевірено 28.11.2026 за сайтом imi.org.ua. Кожне число в дослідженні має позначку, звідки воно взялося. Нижче — що означає кожна позначка."],
    [],
    ["Позначка біля числа", "Що означає", "Приклад"],
    [ST["stated"], "Число прямо написане у звіті ІМІ. Ми зберегли речення, з якого його взято.", "Жовтень 2026: «…зафіксували 15 випадків…»"],
    [ST["stated_in_later_report"], "У звіті за цей місяць числа немає, але ІМІ назвало його в одному з наступних звітів.", "Березень 2017: 16 випадків, названо у звіті за вересень 2017"],
    [ST["computed"], "Число порахували ми (сума категорій або різниця). Це не офіційне число ІМІ.", "Березень 2022: 155 + 11 = 166"],
    [ST["not_applicable"], "Такого показника тоді не існувало, тому клітинка порожня.", "Частка Росії до 24 лютого 2022 року"],
    [ST["unavailable"], "Показник міг би бути, але у звіті його немає.", "Загальна кількість у звітах 2003–2016 років"],
    [ST["unverified"], "Число шукали, але речення-доказ не знайшли. Потрібна ручна перевірка.", "Зараз таких немає"],
    [],
    ["Стан місяця", "Що означає"],
] + [[v, d] for v, d in [
    (COMP["verified_full"], "Є загальна кількість у тексті, і вона дорівнює сумі категорій у тому самому звіті. З 2022 року також сходяться злочини Росії та порушення української сторони."),
    (COMP["verified_totals"], "Число в тексті є, але сума категорій інша або категорій немає. Причину описано в примітці."),
    (COMP["partial"], "Загальної кількості у звіті немає, є лише числа за категоріями (так у більшості звітів 2003–2016 років)."),
    (COMP["text_only"], "Звіт є, але чисел, які можна звести в таблицю, у ньому немає."),
    (COMP["inaccessible"], "Сторінка порожня, або повний звіт лежав у файлі, який більше не відкривається."),
    (COMP["not_found"], "Звіту за цей місяць у рубриці немає."),
    (COMP["not_published_yet"], "Місяць ще не закінчився або звіт ще не мав вийти."),
]] + [
    [],
    ["Вкладки"],
    ["Для редакторки", "Кожен місяць з 2003 по 2026 рік: що перевірено, що правильно, що не так, що виправити, чого бракує. Жовті стовпці заповнює редакторка."],
    ["Що виправити", f"{len(dis)} пунктів для ІМІ: помилки, технічні проблеми, питання щодо методики. Жовті стовпці заповнює редакторка."],
    ["Підсумок", "Скільки місяців у кожному стані і скільки пунктів уже виправлено (рахується автоматично)."],
    ["Місячні звіти", "Числа за кожен місяць з позначками, звідки вони взялися, і результат звірки з англійською версією та інфографікою."],
    ["Інфографіка", "Звірка чисел на інфографіці з текстом звіту за кожен місяць, де інфографіка є, і шлях до файлу в репозиторії."],
    ["Річні звірки", "Річні підсумки ІМІ проти суми місячних звітів."],
    ["Покриття", "Стан кожного місяця 1998–2026 років."],
    [],
    ["Що буде після виправлень", "Переробляти дослідження з нуля не треба. Після правок на сайті ми запускаємо ті самі скрипти: вони заново завантажують сторінки, перераховують числа й оновлюють усі таблиці (близько години, переважно автоматично). Вручну переглядаємо лише місяці, де змінилися числа або з’явилися відновлені звіти старого формату."],
]
for r in rows:
    ws.append(r)
ws["A1"].font = Font(name=F, bold=True, size=14)
for r in (4, 12):
    for c in ws[r]:
        if c.value:
            c.font = Font(name=F, bold=True, color="FFFFFF")
            c.fill = HDR
for row in ws.iter_rows(min_row=2):
    for c in row:
        if c.row not in (4, 12):
            c.font = Font(name=F, size=10, bold=c.column == 1 and c.row > 4)
        c.alignment = Alignment(wrap_text=True, vertical="top")
for r in range(1, ws.max_row + 1):
    if ws.cell(r, 1).value in ("Вкладки", "Як читати цю таблицю"):
        ws.cell(r, 1).font = Font(name=F, bold=True, size=12)
ws.merge_cells("A2:C2")
widths(ws, [42, 90, 55])

# ---------- 2. Для редакторки ----------
ws = wb.create_sheet("Для редакторки")
hdr = ["Рік", "Місяць", "Стан", "Що перевірено", "Що правильно", "Що не так", "Що виправити", "Чого бракує",
       "Як виправлення вплине на аналіз", "Пункти в «Що виправити»", "Посилання на звіт", "Статус (заповнює редакторка)", "Коментар редакторки"]
ws.append(hdr)
by_id = {m["id"]: m for m in mr}
for y in range(1998, 2027):
    for mm in range(1, 13):
        c = cov["years"][str(y)]["months"][str(mm)]
        st = COMP.get(c["status"], c["status"])
        if c["status"] == "not_published_yet":
            continue
        pid = f"{y}-{mm:02d}"
        if c["status"] == "not_found":
            if (y, mm) < (2003, 8):
                continue
            later = c.get("total_in_later_report")
            ws.append([y, MON[mm], st, "Усі 32 сторінки рубрики", f"Число {later} відоме з пізнішого звіту" if later else "",
                       "Звіту немає в рубриці", "Додати звіт, якщо він є в архіві ІМІ", "Звіт за місяць",
                       "Якщо звіт додадуть, він обробиться автоматично", "", "", "", ""])
            continue
        m = by_id[pid]
        a = month_story(m)
        ws.append([y, MON[mm], st, a[0], a[1], a[2], a[3], a[4], a[5], a[6], m["url"], "", ""])
# рядок для періоду без звітів
ws.insert_rows(2)
ws["A2"], ws["B2"], ws["C2"] = "1998–2003", "до липня 2003", COMP["not_found"]
ws["D2"] = "Усі 32 сторінки рубрики, сторінка «Хто ми»"
ws["F2"] = "Звітів 1998 — липня 2003 року онлайн немає, хоча моніторинг ведеться з 1998 року"
d1998 = next(d["id"] for d in dis if "1996 — рік реєстрації" in d["problem"])
ws["G2"] = f"{d1998}: де зберігаються ці звіти і чи можна їх оцифрувати?"
ws["J2"] = d1998
ws["H2"] = "Звіти 1998–2003 років"
style_header(ws)
style_body(ws, wrap_cols="DEFGHIJ")
for r in range(2, ws.max_row + 1):
    fill = COMP_FILL.get(ws.cell(r, 3).value)
    if fill:
        ws.cell(r, 3).fill = fill
    for col in (12, 13):
        ws.cell(r, col).fill = EDIT
    ws.cell(r, 11).font = Font(name=F, size=9, color="1F4E79", underline="single")
    ws.cell(r, 11).hyperlink = ws.cell(r, 11).value or None
dv = DataValidation(type="list", formula1='"' + ",".join(FIX_STATES) + '"', allow_blank=True)
ws.add_data_validation(dv)
dv.add(f"L2:L{ws.max_row}")
ws.freeze_panes = "C2"
ws.auto_filter.ref = f"A1:M{ws.max_row}"
widths(ws, [9, 11, 22, 26, 34, 40, 44, 26, 38, 14, 30, 18, 30])
editor_rows = ws.max_row

# ---------- 3. Що виправити ----------
ws = wb.create_sheet("Що виправити")
ws.append(["№", "Тип", "Серйозність", "Звіт або сторінка", "Що не так", "Підстава", "Що зробити або питання", "Як вплине на аналіз",
           "Чи треба переробляти аналіз", "Посилання", "Статус (заповнює редакторка)", "Коментар редакторки"])
order = {"confirmed_error": 0, "probable_error": 1, "technical_issue": 2, "methodological_question": 3}
sev = {"висока": 0, "середня": 1, "низька": 2}
RERUN = {"автоматично": "Ні, перерахується автоматично", "не впливає": "Ні, не впливає на числа",
         "одна правка": "Ні, одна правка в базі", "частково вручну": "Ні, але нові дані переглянемо вручну",
         "вручну": "Потрібна оцінка"}
for d in sorted(dis, key=lambda d: (order[d["class"]], sev[d["severity"]], d["id"])):
    ws.append([d["id"], CLS[d["class"]], d["severity"], d["publication_title"], d["problem"], d["evidence"],
               d["suggestion_or_question"], d["impact_on_analysis"], RERUN.get(d["rerun"], d["rerun"]), d["url"], "", ""])
style_header(ws)
style_body(ws, wrap_cols="DEFGHI")
for r in range(2, ws.max_row + 1):
    ws.cell(r, 3).fill = {"висока": RED, "середня": YELLOW, "низька": GREY}[ws.cell(r, 3).value]
    for col in (11, 12):
        ws.cell(r, col).fill = EDIT
    ws.cell(r, 10).hyperlink = ws.cell(r, 10).value
    ws.cell(r, 10).font = Font(name=F, size=9, color="1F4E79", underline="single")
dv2 = DataValidation(type="list", formula1='"' + ",".join(FIX_STATES) + '"', allow_blank=True)
ws.add_data_validation(dv2)
dv2.add(f"K2:K{ws.max_row}")
ws.freeze_panes = "E2"
ws.auto_filter.ref = f"A1:L{ws.max_row}"
widths(ws, [7, 20, 11, 34, 60, 50, 50, 40, 24, 30, 18, 30])
fix_rows = ws.max_row

# ---------- 4. Місячні звіти ----------
ws = wb.create_sheet("Місячні звіти")
ws.append(["Рік", "Місяць", "Загальна кількість", "Звідки число", "Злочини Росії", "Звідки число", "Порушення української сторони",
           "Звідки число", "Сума категорій у звіті", "Звірка", "Стан", "Позначка в назві звіту", "Копія іншого запису",
           "Англійська версія", "Інфографіка", "Посилання"])
for m in mr:
    f = m["figures"]
    t = f["total"]
    tv, ts = t["value"], ST.get(t["status"], t["status"])
    if tv is None and t.get("stated_in_later_report"):
        tv, ts = t["stated_in_later_report"]["value"], ST["stated_in_later_report"]
    g = igc.get(m["id"])
    ws.append([m["period"]["year"], MON[m["period"]["month"]], tv, ts,
               f["russia"]["value"], ST.get(f["russia"]["status"]), f["ukraine_side"]["value"], ST.get(f["ukraine_side"]["status"]),
               m["checks"].get("categories_sum"), m["checks"].get("categories_vs_total", ""), COMP.get(m["completeness"]),
               m["correction"]["in_title"] or "", m.get("duplicate_of") or "",
               (m.get("en_check") or {}).get("status", "немає"), (g or {}).get("status", "є" if m["infographic"] else "немає"), m["url"]])
style_header(ws)
style_body(ws)
for r in range(2, ws.max_row + 1):
    fill = COMP_FILL.get(ws.cell(r, 11).value)
    if fill:
        ws.cell(r, 11).fill = fill
    if ws.cell(r, 4).value == ST["computed"]:
        ws.cell(r, 3).fill = YELLOW
ws.freeze_panes = "C2"
ws.auto_filter.ref = f"A1:P{ws.max_row}"
widths(ws, [7, 11, 11, 26, 10, 24, 12, 24, 11, 16, 26, 12, 12, 14, 14, 60])
monthly_rows = ws.max_row

# ---------- 4b. Інфографіка ----------
ws = wb.create_sheet("Інфографіка")
ws.append(["Рік", "Місяць", "Результат", "Що видно на інфографіці", "Як прочитано", "Файл у репозиторії", "Звіт"])
for g in sorted(igc_all, key=lambda g: g["id"]):
    y, mth = g["id"].split("-")
    ws.append([int(y), MON[int(mth)], g["status"], g["note"], g["method"], g["image"], by_id[g["id"]]["url"]])
style_header(ws)
style_body(ws, wrap_cols="D")
for r in range(2, ws.max_row + 1):
    ws.cell(r, 3).fill = GREEN if ws.cell(r, 3).value == "збігається" else YELLOW
ws.freeze_panes = "C2"
widths(ws, [7, 11, 14, 70, 22, 70, 60])

# ---------- 5. Річні звірки ----------
ws = wb.create_sheet("Річні звірки")
ws.append(["Період", "Показник", "Число ІМІ в річному звіті", "Сума місячних звітів", "Різниця", "Результат", "Примітка", "Посилання"])
FLD = {"total": "Усього", "russia": "Злочини Росії", "ukraine_side": "Українська сторона"}
for i, a in enumerate(ann["checks_vs_monthly"], start=2):
    diff = f"=IF(D{i}=\"\",\"\",D{i}-C{i})" if a["monthly_sum"] is not None else ""
    ws.append([a["period"], FLD[a["field"]], a["annual_value"], a["monthly_sum"], diff,
               "збігається" if a["status"] == "збігається" else a["status"].split(" ")[0] if a["monthly_sum"] is not None else a["status"],
               a.get("note", ""), a["url"]])
style_header(ws)
style_body(ws, wrap_cols="FG")
for r in range(2, ws.max_row + 1):
    ws.cell(r, 6).fill = GREEN if ws.cell(r, 6).value == "збігається" else YELLOW
    ws.cell(r, 5).number_format = '+0;-0;0'
widths(ws, [10, 20, 16, 16, 10, 20, 50, 60])

# ---------- 6. Покриття ----------
ws = wb.create_sheet("Покриття")
ws.append(["Рік"] + MON[1:])
for y, d in cov["years"].items():
    ws.append([int(y)] + [COMP.get(d["months"][str(i)]["status"]) for i in range(1, 13)])
style_header(ws)
style_body(ws)
for row in ws.iter_rows(min_row=2, min_col=2):
    for c in row:
        fill = COMP_FILL.get(c.value)
        if fill:
            c.fill = fill
        c.alignment = Alignment(wrap_text=True, vertical="top")
widths(ws, [7] + [16] * 12)

# ---------- 7. Підсумок (формули) ----------
ws = wb.create_sheet("Підсумок", 1)
ws["A1"] = "Підсумок перевірки"
ws["A1"].font = Font(name=F, bold=True, size=14)
ws.append([])
ws.append(["Стан місяця (серпень 2003 — жовтень 2026)", "Місяців"])
r0 = ws.max_row
for k in ["verified_full", "verified_totals", "partial", "text_only", "inaccessible", "not_found"]:
    ws.append([COMP[k], f"=COUNTIF('Для редакторки'!$C$3:$C${editor_rows},A{ws.max_row + 1})"])
ws.append(["Усього", f"=SUM(B{r0 + 1}:B{ws.max_row})"])
ws.append([])
ws.append(["Пункти для ІМІ", "Усього", "Виправлено", "Не погоджуюся", "Потрібне уточнення", "Ще не почато"])
r1 = ws.max_row
for cls in ["Підтверджена помилка", "Імовірна помилка", "Технічна проблема сторінки", "Питання щодо методики"]:
    n = ws.max_row + 1
    rng = f"'Що виправити'!$B$2:$B${fix_rows}"
    st = f"'Що виправити'!$K$2:$K${fix_rows}"
    ws.append([cls, f"=COUNTIF({rng},A{n})", f"=COUNTIFS({rng},A{n},{st},\"Виправлено\")",
               f"=COUNTIFS({rng},A{n},{st},\"Не погоджуюся\")", f"=COUNTIFS({rng},A{n},{st},\"Потрібне уточнення\")",
               f"=B{n}-C{n}-D{n}-E{n}"])
n = ws.max_row + 1
ws.append(["Усього"] + [f"=SUM({c}{r1 + 1}:{c}{n - 1})" for c in "BCDEF"])
for r in (r0, r1):
    for c in ws[r]:
        if c.value:
            c.font = Font(name=F, bold=True, color="FFFFFF")
            c.fill = HDR
for row in ws.iter_rows(min_row=2):
    for c in row:
        if c.row not in (r0, r1):
            c.font = Font(name=F, size=10, bold=c.value in ("Усього",))
widths(ws, [46, 12, 12, 15, 19, 14])

wb.save(ROOT / "summary.xlsx")
print("summary.xlsx: рядків для редакторки", editor_rows - 1, "пунктів", fix_rows - 1, "місячних", monthly_rows - 1)
