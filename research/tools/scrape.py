#!/usr/bin/env python3
"""Скрапер архіву «Барометр свободи слова» на imi.org.ua.

Етапи:
  list   — обхід сторінок рубрики /monitorings/barometr-svobody-slova/page/N,
           перелік карток (URL, заголовок, дата, позначка перекладу).
  fetch  — завантаження кожного документа в локальний кеш (research/.cache/).
  parse  — розбір HTML: заголовок, дати публікації та оновлення, текст,
           зображення, посилання, англійська версія.
  check  — повторна перевірка: нові звіти, змінені дати оновлення, змінені числа.

Правила:
  * пауза між запитами (типово 1,5 с), один потік, власний User-Agent;
  * кеш: повторний запуск не завантажує сторінку вдруге без --refresh;
  * стан у research/tools/state.json, тож перерваний обхід продовжується
    з останньої обробленої сторінки;
  * помилки пишуться в research/logs/errors.jsonl;
  * записи з "manual_verified": true у monthly-reports.json не
    перезаписуються: зміни на сайті потрапляють у research/logs/changes.jsonl.

Запуск:  python3 research/tools/scrape.py list|fetch|parse|check [--refresh]
"""
import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]          # research/
CACHE = ROOT / ".cache"
LOGS = ROOT / "logs"
DATA = ROOT / "data"
STATE = ROOT / "tools" / "state.json"
BASE = "https://imi.org.ua"
CATEGORY = BASE + "/monitorings/barometr-svobody-slova"
DELAY = 1.5
UA = "IMI-Barometer-archive-audit/1.0 (research branch sf2224/brm28; contact: IMI analytics)"

for d in (CACHE, LOGS, DATA):
    d.mkdir(parents=True, exist_ok=True)

session = requests.Session()
session.headers["User-Agent"] = UA
_last = [0.0]


def now():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def log_error(stage, url, err):
    with open(LOGS / "errors.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": now(), "stage": stage, "url": url, "error": str(err)}, ensure_ascii=False) + "\n")


def load_state():
    if STATE.exists():
        return json.loads(STATE.read_text(encoding="utf-8"))
    return {"listing": {"last_page_done": 0, "max_page": None}, "fetched": {}, "runs": []}


def save_state(st):
    STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding="utf-8")


def cache_path(url):
    p = urlparse(url).path.strip("/").replace("/", "__") or "index"
    return CACHE / (p[:180] + ".html")


def get(url, refresh=False, stage="fetch"):
    """Завантажує сторінку з паузою; повертає (html, status, з_кешу)."""
    cp = cache_path(url)
    if cp.exists() and not refresh:
        return cp.read_text(encoding="utf-8"), 200, True
    wait = DELAY - (time.time() - _last[0])
    if wait > 0:
        time.sleep(wait)
    for attempt in range(3):
        try:
            r = session.get(url, timeout=40)
            _last[0] = time.time()
            if r.status_code == 200:
                r.encoding = "utf-8"
                cp.write_text(r.text, encoding="utf-8")
                return r.text, 200, False
            if r.status_code in (404, 410):
                log_error(stage, url, f"HTTP {r.status_code}")
                return None, r.status_code, False
            log_error(stage, url, f"HTTP {r.status_code}, спроба {attempt + 1}")
        except Exception as e:  # мережеві збої
            log_error(stage, url, f"{type(e).__name__}: {e}, спроба {attempt + 1}")
        time.sleep(5 * (attempt + 1))
    return None, -1, False


# ---------- list ----------

def parse_listing(html):
    soup = BeautifulSoup(html, "lxml")
    cards = []
    for c in soup.select(".monitorings-card"):
        a = c.select_one("a._item-link")
        t = c.select_one(".monitorings-card__title")
        tm = c.select_one("time._date")
        img = c.select_one(".monitorings-card__thumbnail img")
        tags = [x.get_text(strip=True) for x in c.select(".monitorings-card__tags a")]
        cards.append({
            "url": a["href"].rstrip("/") if a else None,
            "title": t.get_text(" ", strip=True) if t else None,
            "listing_datetime": tm.get("datetime") if tm else None,
            "translated_icon": bool(c.select_one(".monitorings-card__multilang")),
            "thumbnail": img.get("src") if img else None,
            "tags": tags,
        })
    pages = [int(x) for x in re.findall(r"barometr-svobody-slova/page/(\d+)", html)]
    return cards, (max(pages) if pages else 1)


def cmd_list(refresh=False):
    st = load_state()
    inv_path = DATA / "inventory.json"
    inv = json.loads(inv_path.read_text(encoding="utf-8")) if inv_path.exists() else {"items": []}
    by_url = {i["url"]: i for i in inv["items"]}
    page = 1 if refresh else st["listing"]["last_page_done"] + 1
    max_page = st["listing"].get("max_page") or 10 ** 6
    while page <= max_page:
        url = CATEGORY if page == 1 else f"{CATEGORY}/page/{page}"
        html, status, cached = get(url, refresh=refresh, stage="list")
        if html is None:
            log_error("list", url, f"сторінку рубрики не отримано (статус {status})")
            break
        cards, mp = parse_listing(html)
        max_page = max(mp, page)
        st["listing"]["max_page"] = max_page
        for pos, c in enumerate(cards, 1):
            if not c["url"]:
                continue
            if c["url"] in by_url:
                by_url[c["url"]].setdefault("seen_on_pages", [])
                if page not in by_url[c["url"]]["seen_on_pages"]:
                    by_url[c["url"]]["seen_on_pages"].append(page)
                continue
            c["listing_page"] = page
            c["listing_pos"] = pos
            c["seen_on_pages"] = [page]
            c["first_seen"] = now()
            by_url[c["url"]] = c
        st["listing"]["last_page_done"] = page
        save_state(st)
        print(f"сторінка {page}/{max_page}: карток {len(cards)}{' (кеш)' if cached else ''}", flush=True)
        page += 1
    items = sorted(by_url.values(), key=lambda x: (x.get("listing_datetime") or ""), reverse=True)
    inv = {"category": CATEGORY, "pages": st["listing"]["max_page"], "generated": now(),
           "count": len(items), "items": items}
    inv_path.write_text(json.dumps(inv, ensure_ascii=False, indent=1), encoding="utf-8")
    st["runs"].append({"cmd": "list", "ts": now(), "items": len(items)})
    save_state(st)
    print("унікальних URL:", len(items))


# ---------- fetch ----------

def cmd_fetch(refresh=False, extra=None):
    st = load_state()
    inv = json.loads((DATA / "inventory.json").read_text(encoding="utf-8"))
    urls = [i["url"] for i in inv["items"]] + list(extra or [])
    for n, u in enumerate(urls, 1):
        if u in st["fetched"] and not refresh and cache_path(u).exists():
            continue
        html, status, cached = get(u, refresh=refresh)
        st["fetched"][u] = {"status": status, "ts": now(),
                            "sha1": hashlib.sha1(html.encode()).hexdigest() if html else None}
        if n % 10 == 0:
            save_state(st)
            print(f"{n}/{len(urls)}", flush=True)
    save_state(st)
    st["runs"].append({"cmd": "fetch", "ts": now(), "n": len(urls)})
    save_state(st)


# ---------- parse ----------

BLOCKS = ["p", "li", "h1", "h2", "h3", "h4", "h5", "h6", "figcaption", "div", "tr", "td", "th", "table", "ul", "ol", "blockquote"]


def text_of(el):
    el = BeautifulSoup(str(el), "lxml")       # копія, щоб не змінювати дерево
    for br in el.find_all("br"):
        br.replace_with("\n")
    for t in el.find_all(BLOCKS):
        t.append("\n")
    for t in el.find_all("td"):
        t.append(" | ")
    txt = el.get_text("")
    txt = re.sub(r"[ \t ]+", " ", txt)
    txt = re.sub(r" *\n[ \n]*", "\n", txt)
    return txt.strip()


def parse_doc(url, html):
    soup = BeautifulSoup(html, "lxml")
    meta = lambda p: (soup.find("meta", attrs={"property": p}) or soup.find("meta", attrs={"name": p}) or {}).get("content")
    title = (soup.select_one("h1.article-info__headline") or soup.select_one("h1") or soup.title)
    body = (soup.select_one(".article-content") or soup.select_one("article.article-body")
            or soup.select_one("article") or soup.body)
    # дата, видима на сторінці
    vis = None
    for sel in ("time.article-info__label-date", "time._date", "time"):
        el = soup.select_one(sel)
        if el:
            vis = el.get("datetime") or el.get_text(strip=True)
            break
    edit = soup.select_one("#edit-link[data-id]")
    wp_id = edit.get("data-id") if edit else None
    translated_icon = bool(soup.select_one(".article-info__multilang"))
    imgs = []
    for im in (body.select("img") if body else []):
        src = im.get("src") or im.get("data-src")
        if not src or src.startswith("data:"):
            continue
        fig = im.find_parent("figure")
        cap = fig.select_one("figcaption") if fig else None
        imgs.append({"src": urljoin(url, src), "alt": im.get("alt") or "",
                     "caption": cap.get_text(" ", strip=True) if cap else "",
                     "width": im.get("width"), "height": im.get("height")})
    links = []
    for a in (body.select("a[href]") if body else []):
        links.append({"href": urljoin(url, a["href"]), "text": a.get_text(" ", strip=True)})
    alt_langs = []
    for l in soup.select('link[rel="alternate"][hreflang]'):
        alt_langs.append({"hreflang": l.get("hreflang"), "href": l.get("href")})
    for h in sorted(set(re.findall(r'href="(https://imi\.org\.ua/en/[^"#?]+)"', html))):
        if "/en/monitorings/" in h and not re.search(r"/en/monitorings/?$|/page/\d+", h):
            alt_langs.append({"hreflang": "en", "href": h.rstrip("/")})
    lang = (soup.html.get("lang") if soup.html else None)
    return {
        "url": url,
        "wp_id": wp_id,
        "title": title.get_text(" ", strip=True) if title else None,
        "lang": lang,
        "translated_icon": translated_icon,
        "og_title": meta("og:title"),
        "og_description": meta("og:description"),
        "published": meta("article:published_time"),
        "modified": meta("article:modified_time") or meta("og:updated_time"),
        "visible_date": vis,
        "og_image": meta("og:image"),
        "text": text_of(body) if body else "",
        "images": imgs,
        "links": links,
        "alternates": alt_langs,
        "parsed": now(),
    }


def cmd_parse():
    st = load_state()
    out = []
    for u, f in st["fetched"].items():
        cp = cache_path(u)
        if f.get("status") != 200 or not cp.exists():
            out.append({"url": u, "error": f"статус {f.get('status')}"})
            continue
        try:
            out.append(parse_doc(u, cp.read_text(encoding="utf-8")))
        except Exception as e:
            log_error("parse", u, e)
            out.append({"url": u, "error": str(e)})
    (DATA / "documents.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("розібрано:", len(out))


# ---------- check ----------

def numbers_fingerprint(text):
    return sorted(set(re.findall(r"\b\d{1,4}\b", text or "")))


def cmd_check():
    """Шукає нові звіти на першій сторінці рубрики й зміни в уже відомих.

    Нічого не перезаписує в перевірених вручну даних: розбіжності пишуться
    в logs/changes.jsonl для ручного розгляду.
    """
    inv_path = DATA / "inventory.json"
    inv = json.loads(inv_path.read_text(encoding="utf-8"))
    known = {i["url"] for i in inv["items"]}
    docs = {d["url"]: d for d in json.loads((DATA / "documents.json").read_text(encoding="utf-8")) if "url" in d}
    monthly_path = ROOT / "monthly-reports.json"
    verified = set()
    if monthly_path.exists():
        for r in json.loads(monthly_path.read_text(encoding="utf-8")).get("reports", []):
            if r.get("manual_verified"):
                verified.add(r["url"])
    html, status, _ = get(CATEGORY, refresh=True, stage="check")
    if html is None:
        print("рубрику не отримано"); return
    cards, _ = parse_listing(html)
    changes = []
    for c in cards:
        if c["url"] not in known:
            changes.append({"type": "new", "url": c["url"], "title": c["title"], "date": c["listing_datetime"]})
            continue
        old = docs.get(c["url"])
        h2, s2, _ = get(c["url"], refresh=True, stage="check")
        if not h2 or not old:
            continue
        new = parse_doc(c["url"], h2)
        if new.get("modified") != old.get("modified") or numbers_fingerprint(new["text"]) != numbers_fingerprint(old["text"]):
            changes.append({"type": "updated", "url": c["url"], "old_modified": old.get("modified"),
                            "new_modified": new.get("modified"),
                            "numbers_changed": numbers_fingerprint(new["text"]) != numbers_fingerprint(old["text"]),
                            "manual_verified_record": c["url"] in verified,
                            "action": "потрібна ручна перевірка" if c["url"] in verified else "можна перерахувати автоматично"})
    with open(LOGS / "changes.jsonl", "a", encoding="utf-8") as f:
        for ch in changes:
            ch["ts"] = now()
            f.write(json.dumps(ch, ensure_ascii=False) + "\n")
    print(json.dumps(changes, ensure_ascii=False, indent=1) if changes else "змін не виявлено")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "list"
    refresh = "--refresh" in sys.argv
    {"list": lambda: cmd_list(refresh), "fetch": lambda: cmd_fetch(refresh),
     "parse": cmd_parse, "check": cmd_check}[cmd]()
