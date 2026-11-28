#!/usr/bin/env python3
"""Повторна перевірка: заново завантажує рубрику, усі звіти й англійські версії
(з паузою), щоб порівняти з попередньою копією. Використання:
    python3 research/tools/recheck.py
Після цього: scrape.py parse, fetch_en.py, extract.py, build.py, media.py, issues.py.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import scrape
scrape.cmd_list(refresh=True)
scrape.cmd_fetch(refresh=True)
ROOT = Path(__file__).resolve().parents[1]
ex = json.loads((ROOT / "data" / "extracted.json").read_text(encoding="utf-8"))
for n, u in enumerate(sorted({r["en_url"] for r in ex if r.get("en_url")}), 1):
    scrape.get(u, refresh=True, stage="recheck_en")
    if n % 25 == 0:
        print("en", n, flush=True)
print("готово")
