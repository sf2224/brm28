#!/usr/bin/env python3
"""Копіює інфографіку з кешу в research/infographics/ без жодних змін (байт у байт)
і дописує шлях у media-manifest.json. Дозвіл на зберігання в репозиторії дав
Ігор (аналітичний відділ ІМІ) 28.11.2026."""
import hashlib
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urlparse, unquote

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "infographics"
OUT.mkdir(exist_ok=True)
mm = json.loads((ROOT / "media-manifest.json").read_text(encoding="utf-8"))
ex = json.loads((ROOT / "data" / "extracted.json").read_text(encoding="utf-8"))
ann = json.loads((ROOT / "annual-reports.json").read_text(encoding="utf-8"))["reports"]
by_url = {r["url"]: r for r in ex}
en_to_uk = {r["en_url"]: r["url"] for r in ex if r.get("en_url")}
ann_period = {a["url"]: a["period"] for a in ann if a.get("period")}


def label_for(item):
    page = item["publication_url"]
    uk = en_to_uk.get(page, page)
    r = by_url.get(uk)
    if not r:
        return "інше", "unknown"
    if r["type"] == "monthly_report" and r.get("year"):
        return str(r["year"]), f'{r["year"]}-{r["month"]:02d}'
    if uk in ann_period:
        p = ann_period[uk]
        return p[:4], f"{p}_{r['type'].replace('_report', '')}"
    pub = (r.get("published") or "")[:10]
    return (pub[:4] or "інше"), f"{pub}_{r['subtype']}"


done = 0
by_hash = {}
for f in OUT.rglob("*"):
    if f.is_file():
        f.unlink()
for it in sorted(mm["items"], key=lambda i: (0 if i.get("publication_type") == "monthly_report" else 2 if i.get("publication_type") == "english_version" else 1)):
    if it["type"] != "infographic" or not it.get("local_cache"):
        continue
    src = ROOT / it["local_cache"] if not it["local_cache"].startswith("research/") else ROOT.parent / it["local_cache"]
    if not src.exists():
        src = ROOT / ".cache" / "media" / Path(it["local_cache"]).name
    year, lab = label_for(it)
    if it["sha256"] in by_hash:
        it["repo_path"], it["period_label"] = by_hash[it["sha256"]], lab
        it["terms"] = "зберігається в репозиторії з дозволу ІМІ (Ігор, аналітичний відділ, 28.11.2026); файл не змінювався"
        continue
    base = unquote(Path(urlparse(it["original_url"]).path).name)
    base = re.sub(r"[^\w.\-]+", "_", base)
    dest = OUT / year / f"{lab}_{it['language']}_{base}"
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)
    assert hashlib.sha256(dest.read_bytes()).hexdigest() == it["sha256"], dest
    it["repo_path"] = str(dest.relative_to(ROOT))
    by_hash[it["sha256"]] = it["repo_path"]
    it["period_label"] = lab
    it["terms"] = "зберігається в репозиторії з дозволу ІМІ (Ігор, аналітичний відділ, 28.11.2026); файл не змінювався"
    done += 1
mm["note"] = ("Інфографіку скопійовано в infographics/ байт у байт, як на сайті ІМІ (для 11 зменшених копій — "
              "повнорозмірний оригінал з медіатеки). Контрольна сума SHA-256 збігається з файлом на сайті на дату завантаження.")
(ROOT / "media-manifest.json").write_text(json.dumps(mm, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("скопійовано файлів:", done, "записів з файлом:", sum(1 for i in mm["items"] if i.get("repo_path")))
