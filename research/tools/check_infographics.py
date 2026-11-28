#!/usr/bin/env python3
"""Звіряє числа з інфографіки (OCR + ручне прочитання) з текстом звітів.
Вхід: data/infographics_ocr.json, tools/infographic_manual.json (ручні прочитання).
Вихід: data/infographic_checks.json."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ocr = json.loads((ROOT / "data" / "infographics_ocr.json").read_text(encoding="utf-8"))
mm = json.loads((ROOT / "media-manifest.json").read_text(encoding="utf-8"))["items"]
mr = {m["id"]: m for m in json.loads((ROOT / "monthly-reports.json").read_text(encoding="utf-8"))["reports"]}
manp = ROOT / "tools" / "infographic_manual.json"
manual = json.loads(manp.read_text(encoding="utf-8")) if manp.exists() else {}


def parse(t):
    t = re.sub(r"\s+", " ", t)
    g = lambda rx: (lambda m: int(m.group(1)) if m else None)(re.search(rx, t, re.I))
    return {"total": g(r"зафіксува\w*\s+(\d+)\s+(?:випад|поруш|злочин)"),
            "russia": g(r"[З3]\s*них\s+(\d+)\s+злочин"),
            "ukraine_side": g(r"зафіксовано\s+(\d+)\s+(?:випад|поруш)")}


checks = []
seen = set()
for it in mm:
    p = it.get("repo_path")
    if (p, it.get("period_label")) in seen:
        continue
    seen.add((p, it.get("period_label")))
    if not p or it["language"] != "uk" or not re.match(r"\d{4}-\d{2}$", it.get("period_label", "")):
        continue
    pid = it["period_label"]
    m = mr.get(pid)
    if not m:
        continue
    f = m["figures"]
    text = {k: f[k]["value"] for k in ("total", "russia", "ukraine_side")}
    if p in manual:
        man = manual[p]
        got = {"total": man.get("total"), "russia": man.get("russia"), "ukraine_side": man.get("ukraine_side"),
               "categories_sum": man.get("categories_sum")}
        how = "прочитано вручну"
        ref_total = text["total"]
        if ref_total is None:
            ref_total = sum(c["count"] for c in m["categories"]) or None
        shown = got["total"] if got["total"] is not None else got["categories_sum"]
        if man.get("regions_sum") is not None:
            status, note = ("збігається" if man["regions_sum"] == text["total"] else "розбіжність"), man["note"]
        elif shown is None:
            status, note = "не прочитано", man.get("note") or "Чисел не видно"
        elif shown == ref_total:
            status, note = "збігається", man.get("note") or f"{shown}"
        else:
            status = "розбіжність"
            note = man.get("note") or f"на інфографіці {shown}, у тексті {ref_total}"
        checks.append({"id": pid, "image": p, "infographic": got, "text": text, "status": status, "note": note, "method": how})
        continue
    else:
        a, b = parse(ocr[p]["normal"]), parse(ocr[p]["inverted"])
        got = {k: a[k] if a[k] is not None else b[k] for k in a}
        how = "розпізнано автоматично"
    keys = [k for k in ("total", "russia", "ukraine_side") if got.get(k) is not None]
    if not keys:
        status, note = "не прочитано", "Чисел у заголовку інфографіки не розпізнано; потрібен перегляд"
    else:
        diffs = [k for k in keys if text[k] is not None and got[k] != text[k]]
        names = {"total": "усього", "russia": "Росія", "ukraine_side": "українська сторона"}
        if diffs:
            status = "розбіжність"
            note = "; ".join(f"{names[k]}: на інфографіці {got[k]}, у тексті {text[k]}" for k in diffs)
        else:
            status, note = "збігається", ", ".join(f"{names[k]} {got[k]}" for k in keys)
    checks.append({"id": pid, "image": p, "infographic": got, "text": text, "status": status, "note": note, "method": how})
(ROOT / "data" / "infographic_checks.json").write_text(json.dumps({"checks": checks}, ensure_ascii=False, indent=1), encoding="utf-8")
from collections import Counter
print(Counter((c["status"], c["method"]) for c in checks))
for c in checks:
    if c["status"] != "збігається":
        print(c["id"], c["status"], c["note"], c["image"])
