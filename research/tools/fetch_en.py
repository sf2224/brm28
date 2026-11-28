#!/usr/bin/env python3
"""Завантажує англійські версії документів (посилання з research/data/extracted.json)."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import scrape

ROOT = Path(__file__).resolve().parents[1]
ex = json.loads((ROOT / "data" / "extracted.json").read_text(encoding="utf-8"))
urls = sorted({r["en_url"] for r in ex if r.get("en_url")})
out = []
for n, u in enumerate(urls, 1):
    html, status, cached = scrape.get(u, stage="fetch_en")
    rec = {"url": u, "status": status}
    if html:
        d = scrape.parse_doc(u, html)
        rec.update({k: d[k] for k in ("title", "visible_date", "modified", "og_description", "text", "images")})
    out.append(rec)
    if n % 20 == 0:
        print(f"{n}/{len(urls)}", flush=True)
(ROOT / "data" / "documents_en.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("EN:", len(out))
