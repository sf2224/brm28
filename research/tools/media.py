#!/usr/bin/env python3
"""Опис зображень з архіву Барометра (media-manifest.json).

Інфографіку завантажує в research/.cache/media/ (не в репозиторій) і рахує
SHA-256, розмір, формат і пікселі. Інші зображення описує лише за HTML.
Оригінали не змінюються, водяні знаки не прибираються. Права на
публікацію не встановлено, тому файли не входять у публічну збірку.
"""
import hashlib
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).parent))
import scrape  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MEDIA = ROOT / ".cache" / "media"
MEDIA.mkdir(parents=True, exist_ok=True)
TODAY = date.today().isoformat()

ex = json.loads((DATA / "extracted.json").read_text(encoding="utf-8"))
en = json.loads((DATA / "documents_en.json").read_text(encoding="utf-8")) if (DATA / "documents_en.json").exists() else []
manifest_path = ROOT / "media-manifest.json"
old = {}
if manifest_path.exists():
    for m_ in json.loads(manifest_path.read_text(encoding="utf-8"))["items"]:
        old[m_["original_url"]] = m_
        if m_.get("displayed_url"):
            old[m_["displayed_url"]] = m_


def kind_of(src, caption, page_type):
    s, c = src.lower(), (caption or "").lower()
    if "sites/default/files/images/barometr.jpg" in s:
        return "header_image"
    if any(k in s for k in ("barometer", "barometr", "infograph", "bar_", "baro")) or \
            "свобода слова в україні" in c or "порушень свободи слова" in c or "freedom of speech in ukraine" in c:
        return "infographic"
    if "cover" in s:
        return "cover"
    return "illustration"


def lang_of(src, page_lang):
    s = src.lower()
    if re.search(r"(_|-)(eng?|en|anhl)(\b|[-_.])", s):
        return "en"
    return page_lang


def credit_of(caption):
    m = re.search(r"((?:Ілюстрація|Колаж|Фото|Інфографіка|Illustration|Collage|Photo)[^.;]{0,160})", caption or "")
    return m.group(1).strip() if m else None


items = []
pages = [(r["url"], "uk", r["type"], r.get("year"), r.get("month"), r.get("images", [])) for r in ex]
pages += [(d["url"], "en", "english_version", None, None, d.get("images", [])) for d in en]
period_by_url = {r["url"]: (r.get("year"), r.get("month")) for r in ex}
en_to_uk = {r["en_url"]: r["url"] for r in ex if r.get("en_url")}
seen = set()
for url, lang, ptype, y, mth, imgs in pages:
    if lang == "en" and url in en_to_uk:
        y, mth = period_by_url.get(en_to_uk[url], (None, None))
    for im in imgs:
        src = im["src"]
        key = (src, url)
        if key in seen:
            continue
        seen.add(key)
        k = kind_of(src, im.get("caption"), ptype)
        ext = Path(urlparse(src).path).suffix.lower().lstrip(".") or None
        rec = {
            "original_url": src, "publication_url": url, "publication_type": ptype,
            "year": y, "month": mth, "language": lang_of(src, lang), "type": k,
            "format": ext, "caption": im.get("caption") or None, "alt": im.get("alt") or None,
            "authorship": credit_of(im.get("caption")) or "ІМІ (вказано не на зображенні, а за місцем публікації)",
            "html_width": im.get("width"), "html_height": im.get("height"),
            "terms": "права на повторну публікацію не встановлено; файл не включено до публічної збірки",
            "bytes": None, "sha256": None, "pixel_size": None, "downloaded": False,
        }
        prev = old.get(src)
        if prev and (prev.get("sha256") or prev.get("broken")):
            for f in ("bytes", "sha256", "pixel_size", "downloaded", "local_cache", "broken", "broken_note",
                      "http_status", "original_url", "displayed_url", "full_size_note", "repo_path", "terms"):
                if f in prev:
                    rec[f] = prev[f]
        elif k in ("infographic", "header_image"):
            r = None
            try:
                html, status, _ = (None, None, None)
                import time
                wait = scrape.DELAY - (time.time() - scrape._last[0])
                if wait > 0:
                    time.sleep(wait)
                r = scrape.session.get(src, timeout=60)
                scrape._last[0] = time.time()
            except Exception as e:  # noqa: BLE001
                scrape.log_error("media", src, e)
            if r is not None and r.status_code == 200 and not r.headers.get("content-type", "").startswith("image/"):
                rec.update({"broken": True, "http_status": 200,
                            "broken_note": "сервер повертає HTML головної сторінки замість зображення"})
            elif r is not None and r.status_code == 200:
                b = r.content
                h = hashlib.sha256(b).hexdigest()
                lp = MEDIA / (h[:16] + "." + (ext or "bin"))
                lp.write_bytes(b)
                rec.update({"bytes": len(b), "sha256": h, "downloaded": True, "local_cache": str(lp.relative_to(ROOT))})
                try:
                    from PIL import Image
                    with Image.open(lp) as imx:
                        rec["pixel_size"] = list(imx.size)
                except Exception:  # noqa: BLE001
                    pass
            elif r is not None:
                rec["http_status"] = r.status_code
                scrape.log_error("media", src, f"HTTP {r.status_code}")
        items.append(rec)
        if len(items) % 25 == 0:
            print(len(items), flush=True)

uk_srcs = {i["displayed_url"] if i.get("displayed_url") else i["original_url"] for i in items if i["publication_type"] != "english_version"}
for i in items:
    s0 = i.get("displayed_url") or i["original_url"]
    if not re.search(r"(_|-)(eng?|en|anhl)(\b|[-_.])", s0.lower()) and s0 in uk_srcs:
        i["language"] = "uk"
manifest = {"generated": TODAY,
            "note": "Оригінали не змінювалися. Файли інфографік збережено лише в локальному кеші дослідження для контрольних сум; у репозиторій вони не потрапляють, доки ІМІ не підтвердить права на повторну публікацію.",
            "count": len(items), "items": items}
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("зображень:", len(items), "інфографік:", sum(1 for i in items if i["type"] == "infographic"))
