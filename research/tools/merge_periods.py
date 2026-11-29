"""Додає до data/barometer.json місяці 2017–2024 з data/history (числа з текстів звітів ІМІ).

Запуск з кореня основного репозиторію:  python3 <шлях>/merge_periods.py [корінь_репозиторію]
Скрипт ідемпотентний: перед додаванням прибирає записи, які сам додав раніше (era == "history").
Правила:
- беремо лише місяці, для яких є загальна кількість: зі звіту (stated), з пізнішого звіту ІМІ (later)
  або сума двох чисел ІМІ за сторонами (calc, лише березень 2022 року);
- поділ за сторонами (ru/ua) лише там, де ІМІ його навів; до 2022 року ru/ua = null («не застосовується»), а не нуль;
- місяці 2025–2026 років не чіпаємо: вони вже є в основних даних.
"""
import json, sys, pathlib

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
site_p = root / "data" / "barometer.json"
site = json.load(open(site_p, encoding="utf-8"))
FIRST, LAST = 2017, 2024

# Виправлення лютого 2022 року в data/history (після повторного запуску build_history.py цей крок треба повторити).
# У звіті ІМІ два окремі числа: 19 порушень за 1–23 лютого і 13 злочинів Росії за 24–28 лютого.
# Загальної кількості за місяць і поділу 19 випадків за сторонами у звіті немає.
FEB22 = "https://imi.org.ua/monitorings/barometr-svobody-slova-za-lyutyj-2022-roku-i44489"
h22p = root / "data" / "history" / "2022.json"
h22 = json.load(open(h22p, encoding="utf-8"))
fm = h22["months"][1]
if fm["total"].get("st") != "none":
    fm["total"] = {"v": None, "st": "none"}
    fm["ru"] = {"v": None, "st": "na"}
    fm["ua"] = {"v": None, "st": "na"}
    fm["separate"] = [{"name": "Порушення свободи слова 1–23 лютого", "n": 19}, {"name": "Злочини Росії проти медіа 24–28 лютого", "n": 13}] + [x for x in (fm.get("separate") or []) if x["name"] != "Порушення свободи слова 1–23 лютого"]
    json.dump(h22, open(h22p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    ip = root / "data" / "history" / "index.json"
    ix = json.load(open(ip, encoding="utf-8"))
    for yy in ix["years"]:
        if yy["y"] == 2022:
            e = yy["months"][1]; e["v"] = None; e["ru"] = None; e["ua"] = None
    json.dump(ix, open(ip, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

OVERRIDE = {
    # загальної кількості немає; сума двох окремих чисел ІМІ, позначена як наш розрахунок
    "2022-02": {"total": 32, "ru": None, "ua": None, "totalKind": "sum2", "parts": [19, 13]},
}

site["periods"] = [p for p in site["periods"] if p.get("era") != "history"]
have = {p["id"] for p in site["periods"]}
added = []
for y in range(FIRST, LAST + 1):
    H = json.load(open(root / "data" / "history" / f"{y}.json", encoding="utf-8"))
    for m in H["months"]:
        pid = f"{y}-{m['m']:02d}"
        if pid in have:
            continue
        t = m.get("total") or {}
        kind, total, src = None, None, None
        if t.get("st") == "stated" and t.get("v") is not None:
            kind, total = "stated", t["v"]
        elif t.get("st") == "calc" and t.get("v") is not None:
            kind, total = "calc", t["v"]
        elif (m.get("later") or {}).get("v") is not None:
            kind, total, src = "later", m["later"]["v"], m["later"].get("src")
        ov = OVERRIDE.get(pid)
        if total is None and not ov:
            continue
        side = lambda k: (m.get(k) or {}).get("v") if (m.get(k) or {}).get("st") in ("stated", "calc") else None
        ru, ua = side("ru"), side("ua")
        if ru is None or ua is None:
            ru = ua = None
        rec = {
            "id": pid, "year": y, "month": m["m"], "total": total, "ru": ru, "ua": ua,
            "completeness": "totals", "url": m.get("url"), "archiveUrl": site["meta"]["source"],
            "published": m.get("published"), "updated": m.get("updated"), "counts": None, "notes": [], "killed": [],
            "era": "history", "totalKind": kind, **({"totalSrc": src} if src else {}),
        }
        if ru is not None and (m.get("ru") or {}).get("st") == "calc": rec["ruKind"] = "calc"
        if ua is not None and (m.get("ua") or {}).get("st") == "calc": rec["uaKind"] = "calc"
        if ov: rec.update(ov)
        added.append(rec)
site["periods"] = sorted(site["periods"] + added, key=lambda p: p["id"])

# річні підсумки ІМІ 2017–2023 (числа й посилання з покажчика архіву)
idx = json.load(open(root / "data" / "history" / "index.json", encoding="utf-8"))
site["years"] = [x for x in site["years"] if not x.get("era") == "history"]
known = {x["year"] for x in site["years"]}
for yi in idx["years"]:
    y = yi["y"]
    if y < FIRST or y in known or not yi.get("annual"):
        continue
    H = json.load(open(root / "data" / "history" / f"{y}.json", encoding="utf-8"))
    a = H["annual"]
    sv = lambda k: (a.get(k) or {}).get("v") if isinstance(a.get(k), dict) else None
    site["years"].append({"year": y, "total": a["v"], "ru": sv("ru"), "ua": sv("ua"), "note": "за рік",
                          "source": a.get("src"), "kind": a.get("kind"), "era": "history"})
site["years"].sort(key=lambda x: x["year"])

json.dump(site, open(site_p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"added {len(added)} months; periods now {len(site['periods'])} ({site['periods'][0]['id']}..{site['periods'][-1]['id']}); years {[x['year'] for x in site['years']]}")
