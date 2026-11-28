"""Публічні дані для сторінки «Машина часу» (main: data/history/, assets/img/history/).

Беремо лише перевірені результати дослідження: числа з текстів ІМІ з посиланням на звіт,
статуси повноти, назви й дати звітів, оригінальні інфографіки (зменшені копії без обрізання).
Внутрішній реєстр питань до ІМІ, фрагменти-докази й робочі примітки сюди не потрапляють.

python3 tools/build_history.py /шлях/до/main
"""
import json, sys, os, re, collections
from pathlib import Path
from PIL import Image

R = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve()
DATA = OUT / "data" / "history"
IMG = OUT / "assets" / "img" / "history"
DATA.mkdir(parents=True, exist_ok=True)
IMG.mkdir(parents=True, exist_ok=True)

monthly = json.load(open(R / "monthly-reports.json"))["reports"]
annual = json.load(open(R / "annual-reports.json"))
coverage = json.load(open(R / "coverage.json"))["years"]
media = json.load(open(R / "media-manifest.json"))["items"]
site = json.load(open(OUT / "data" / "barometer.json"))

FROM, TO = 1998, 2026
ABOUT = "https://imi.org.ua/about"
METHOD = "https://imi.org.ua/monitorings/metodologiya-monitoringu-svobodi-slova-i28544"
RUBRIC = "https://imi.org.ua/monitorings/barometr-svobody-slova"

by_id = {r["id"]: r for r in monthly if not r.get("duplicate_of")}
dups = collections.defaultdict(list)
for r in monthly:
    if r.get("duplicate_of"):
        dups[r["duplicate_of"]].append(r)

# ---------- інфографіка: зменшені копії без обрізання й зміни кольорів ----------
def optimise(src_rel, year, stem):
    src = R / src_rel
    out_dir = IMG / str(year); out_dir.mkdir(parents=True, exist_ok=True)
    res = {}
    with Image.open(src) as im:
        im = im.convert("RGBA") if im.mode in ("P", "LA") else im
        if im.mode == "RGBA":
            bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
        else:
            im = im.convert("RGB")
        w, h = im.size
        for tag, target, q in (("s", 640, 80), ("l", 1800, 86)):
            tw = min(w, target); th = round(h * tw / w)
            p = out_dir / f"{stem}-{tag}.webp"
            if not p.exists():
                im.resize((tw, th), Image.LANCZOS).save(p, "WEBP", quality=q, method=6)
            res[tag] = f"assets/img/history/{year}/{p.name}"
        res["w"], res["h"] = w, h
    return res

info_by_period = collections.defaultdict(list)
seen = set()
for it in media:
    if not it.get("repo_path") or it.get("language") != "uk" or it.get("broken"):
        continue
    key = (it.get("period_label"), it["sha256"])
    if key in seen:
        continue
    seen.add(key)
    pl = it.get("period_label") or ""
    year = it.get("year") or int(pl[:4])
    stem = re.sub(r"[^a-z0-9-]+", "-", Path(it["repo_path"]).stem.lower()).strip("-")[:70]
    img = optimise(it["repo_path"], year, stem)
    info_by_period[pl].append({
        "img": img, "caption": it.get("caption") or None, "page": it.get("publication_url"),
        "original": it.get("original_url"), "type": it.get("publication_type"),
        "credit": "Інститут масової інформації"
    })

# ---------- місяці ----------
LABEL_ORDER = ["verified_full", "verified_totals", "partial", "text_only", "inaccessible", "not_found", "not_published_yet"]

def fig(f):
    if not f:
        return None
    st = f.get("status")
    if st in ("stated", "stated_in_later_report"):
        return {"v": f["value"], "st": "stated" if st == "stated" else "later", "src": (f.get("evidence") or {}).get("url")}
    if st == "computed":
        return {"v": f["value"], "st": "calc"}
    if st == "not_applicable":
        return {"v": None, "st": "na"}
    out = {"v": None, "st": "none"}
    c = f.get("computed_from_categories")
    if c and c.get("value") is not None:
        out["calc"] = c["value"]
    return out

TAG = re.compile(r"\[/?(?:b|i|u)\]", re.I)
def clean(x):
    return re.sub(r"\s+", " ", TAG.sub("", x or "")).strip() or None

def month_entry(y, m):
    pid = f"{y}-{m:02d}"
    cov = coverage.get(str(y), {}).get("months", {}).get(str(m), {"status": "not_found"})
    r = by_id.get(pid)
    e = {"m": m, "status": cov["status"]}
    if cov.get("total_in_later_report") is not None:
        e["later"] = {"v": cov["total_in_later_report"], "src": cov.get("source_of_number")}
    if not r:
        return e
    f = r["figures"]
    e.update({
        "title": clean(r["title_original"]), "url": r["url"], "en": r.get("en_url"),
        "published": (r.get("published") or "")[:10] or None,
        "updated": (r.get("updated") or "")[:10] if r.get("correction", {}).get("in_title") or r.get("correction", {}).get("notes") else None,
        "total": fig(f.get("total")), "ru": fig(f.get("russia")), "ua": fig(f.get("ukraine_side")),
    })
    cats = [{"name": clean(c["original"]), "n": c["count"], "side": c["side"] if c["side"] in ("russia", "ukraine") else None}
            for c in r.get("categories", []) if c.get("value_status") == "stated" and c.get("count") is not None]
    if cats:
        e["cats"] = cats
    terr = [{"name": clean(c["original"]), "n": c["count"]} for c in r.get("territories_separate", []) if c.get("value_status") == "stated"]
    if terr:
        e["separate"] = terr
    corr = r.get("correction") or {}
    if corr.get("in_title") or corr.get("notes"):
        e["correction"] = {"label": corr.get("in_title"), "notes": corr.get("notes") or []}
    if r.get("legacy_file_links"):
        e["fileGone"] = True
    if dups.get(pid):
        e["copies"] = [{"title": d["title_original"], "url": d["url"], "published": (d.get("published") or "")[:10]} for d in dups[pid]]
    infos = info_by_period.get(pid)
    if infos:
        e["infographics"] = infos
    return e

# ---------- річні підсумки ----------
ann_reports = [a for a in annual["reports"] if a.get("doc_type") == "annual_report" and (a.get("figures") or {}).get("total", {}).get("value") is not None]
annual_by_year = {}
for a in ann_reports:
    y = int(str(a["period"])[:4])
    if str(a["period"]) != str(y):
        continue
    f = a["figures"]
    annual_by_year[y] = {"v": f["total"]["value"], "kind": "official", "src": a["url"], "title": a["title_original"],
                         "published": (a.get("published") or "")[:10],
                         "ru": fig(f.get("russia")) if f.get("russia") else None, "ua": fig(f.get("ukraine_side")) if f.get("ukraine_side") else None}
for x in annual.get("annual_totals_from_later_sources", []):
    note = "Число з графіка на інфографіці річного підсумку 2018 року; у текстах звітів його немає" if x["year"] in (2012, 2013) else "Число наведено в тексті річного підсумку 2017 року"
    annual_by_year.setdefault(x["year"], {"v": x["total"], "kind": "later", "src": x["evidence"]["url"], "note": note})
for c in annual.get("checks_vs_monthly", []):
    if c["period"] == "2021" and 2021 not in annual_by_year:
        annual_by_year[2021] = {"v": c["annual_value"], "kind": "later", "src": c["url"], "note": "Окремого річного звіту за 2021 рік у рубриці немає; число наведено в річному підсумку 2022 року"}

other_docs = collections.defaultdict(list)
for a in annual["reports"]:
    y = int(str(a["period"])[:4])
    other_docs[y].append({"title": a["title_original"], "url": a["url"], "type": a.get("doc_type"), "published": (a.get("published") or "")[:10],
                          "v": ((a.get("figures") or {}).get("total") or {}).get("value")})

# ---------- епохи методології (лише підтверджене звітами й сторінками ІМІ) ----------
def rep(pid):
    r = by_id.get(pid); return r["url"] if r else None

ERAS = [
    {"from": 1998, "to": 2003, "uk": "Початок моніторингу", "en": "Monitoring begins",
     "text_uk": "За сторінкою «Хто ми», ІМІ фіксує порушення свободи слова й регулярно публікує «Барометр» з 1998 року. Звітів за 1998 — липень 2003 року в онлайн-архіві немає.",
     "text_en": "According to IMI's “About” page, the Institute has recorded press freedom violations and regularly published the Barometer since 1998. Reports for 1998 – July 2003 are not in the online archive.",
     "src": ABOUT},
    {"from": 2003, "to": 2012, "uk": "Розділи з числами", "en": "Sections with counts",
     "text_uk": "Звіт «Барометр за [місяць]» складається з розділів із числом у заголовку: загиблі та зниклі журналісти, арешти, побиття, перешкоджання й цензура, позови, тиск. Загальної кількості за місяць у текстах немає.",
     "text_en": "Each “Barometer for [month]” consists of sections with a count in the heading: killed and missing journalists, arrests, beatings, obstruction and censorship, lawsuits, pressure. The reports give no monthly total.",
     "src": rep("2003-08")},
    {"from": 2011, "to": 2012, "uk": "Повні тексти у файлах", "en": "Full texts in attachments",
     "text_uk": "З липня 2011 до квітня 2012 року повні звіти виходили вкладеними файлами DOC або PDF. Ці файли зараз не відкриваються, на сторінках лишилися анонси.",
     "text_en": "From July 2011 to April 2012 full reports were published as DOC or PDF attachments. The files no longer open; the pages keep short announcements.",
     "src": rep("2011-07")},
    {"from": 2013, "to": 2013, "uk": "Шість категорій методології", "en": "Six methodology categories",
     "text_uk": "З 2013 року звіти побудовано за категоріями опублікованої методології: фізична агресія; цензура й доступ до інформації; непрямий тиск; інтернет-тиск; юридичний тиск; захист свободи слова. Останню категорію до порушень не зараховують.",
     "text_en": "From 2013 reports follow the categories of the published methodology: physical aggression; censorship and access to information; indirect pressure; online pressure; legal pressure; defence of free speech. The last one is not counted as violations.",
     "src": METHOD},
    {"from": 2013, "to": 2013, "uk": "Цифрові загрози", "en": "Digital threats",
     "text_uk": "У березні 2013 року в звіті з'являється окремий розділ «Кібер-злочини проти журналістів та ЗМІ».",
     "text_en": "In March 2013 a separate section on cybercrimes against journalists and media appears in the report.",
     "src": rep("2013-03")},
    {"from": 2014, "to": 2014, "uk": "Короткі підсумки", "en": "Short summaries",
     "text_uk": "Звіти за 2014 рік — короткі тексти з кількостями за окремими категоріями, без повного списку випадків. Річне число 995 ІМІ навело у звіті за 2017 рік.",
     "text_en": "2014 reports are short texts with counts for some categories and no full list of cases. IMI gave the annual figure of 995 in its 2017 report.",
     "src": rep("2014-01")},
    {"from": 2015, "to": 2017, "uk": "Крим і окуповані території окремо", "en": "Crimea and occupied areas listed separately",
     "text_uk": "Повні списки випадків за категоріями; випадки в Криму та на окупованих територіях Донеччини й Луганщини йдуть окремими розділами й до підсумку не входять.",
     "text_en": "Full lists of cases by category; cases in Crimea and the occupied parts of Donetsk and Luhansk regions are listed separately and are not part of the total.",
     "src": rep("2015-01")},
    {"from": 2017, "to": 2017, "uk": "Інфографіка й загальна кількість", "en": "Infographics and a monthly total",
     "text_uk": "З січня 2017 року до звітів додають інфографіку, з травня 2017 року кожен звіт починається з загальної кількості порушень за місяць.",
     "text_en": "From January 2017 reports come with an infographic; from May 2017 every report opens with the monthly total.",
     "src": rep("2017-05")},
    {"from": 2022, "to": 2022, "uk": "Злочини Росії", "en": "Crimes by Russia",
     "text_uk": "У звіті за лютий 2022 року з'являється окрема рубрика злочинів Росії. З березня 2022 року звіти називають «злочини проти свободи слова» і окремо — скільки з них вчинила Росія і за скільки відповідальна українська сторона.",
     "text_en": "The February 2022 report introduces a separate section on crimes by Russia. From March 2022 reports count “crimes against freedom of speech” and state how many were committed by Russia and how many the Ukrainian side is responsible for.",
     "src": rep("2022-03")},
    {"from": 2024, "to": 2026, "uk": "Випадки порушення свободи слова", "en": "Cases of violations",
     "text_uk": "Формулювання знову «випадки порушення свободи слова». Розділ «Крим» стоїть усередині злочинів Росії, але до їх числа не входить. У примітці до звіту за березень 2026 року ІМІ пояснює, що загиблих військових-медійників не враховують у статистиці злочинів проти медіа.",
     "text_en": "Reports again count “cases of violations of freedom of speech”. The Crimea section sits inside crimes by Russia but is not part of that count. A note to the March 2026 report says killed military media workers are not counted in the statistics of crimes against media.",
     "src": rep("2026-03")},
]

# ---------- випадки з основного сайту (2026) ----------
site_cases = collections.defaultdict(list)
for c in site["cases"]:
    site_cases[int(c["period"][:4])].append({k: c.get(k) for k in ("id", "period", "eventDate", "side", "cat", "region", "place", "media", "text", "source")})
cat_names = {k: {"uk": v["uk"], "en": v["en"], "side": v["side"]} for k, v in site["categories"].items()}

# ---------- роки ----------
years_index = []
for y in range(FROM, TO + 1):
    months = [month_entry(y, m) for m in range(1, 13)]
    if y == 2003:
        for e in months:
            if e["m"] < 8:
                e["status"] = "before"
    st = collections.Counter(e["status"] for e in months)
    have = sum(1 for e in months if e.get("url"))
    stated = [e for e in months if e.get("total") and e["total"]["st"] == "stated"]
    pub = [e for e in months if e["status"] != "not_published_yet" and e["status"] != "before"]
    msum = None
    if pub and len(stated) == len(pub):
        msum = {"v": sum(e["total"]["v"] for e in stated), "months": len(stated)}
        if all(e.get("ru") and e["ru"]["st"] in ("stated", "calc") for e in stated) and y >= 2022:
            msum["ru"] = sum(e["ru"]["v"] for e in stated if e["ru"]["v"] is not None)
            msum["ua"] = sum(e["ua"]["v"] for e in stated if e.get("ua") and e["ua"]["v"] is not None)
    # категорії за рік — лише з повністю перевірених місяців, оригінальні назви
    cat_tot = collections.Counter(); cat_side = {}
    full = [e for e in months if e["status"] == "verified_full"]
    if full and len(full) == len(pub):
        for e in full:
            for c in e.get("cats", []):
                cat_tot[c["name"]] += c["n"]; cat_side[c["name"]] = c["side"]
    if have == 0 and y < 2003:
        kind = "none"
    elif st.get("verified_full", 0) + st.get("verified_totals", 0) == len(pub) and pub:
        kind = "verified"
    elif st.get("partial", 0) + st.get("verified_full", 0) + st.get("verified_totals", 0) >= max(1, len(pub) // 2):
        kind = "partial"
    else:
        kind = "text"
    docs = sorted(other_docs.get(y, []), key=lambda d: d["published"])
    yinfo = [i for pl, lst in info_by_period.items() if pl.startswith(str(y)) and not re.match(r"^\d{4}-\d{2}$", pl) for i in lst]
    ydata = {
        "year": y, "kind": kind, "months": months,
        "annual": annual_by_year.get(y), "monthlySum": msum,
        "categories": [{"name": k, "n": v, "side": cat_side.get(k)} for k, v in cat_tot.most_common()] if cat_tot else None,
        "documents": docs, "yearInfographics": yinfo,
        "cases": site_cases.get(y) or None,
        "eras": [i for i, e in enumerate(ERAS) if e["from"] <= y <= e["to"]],
    }
    if ydata["cases"]:
        ydata["catNames"] = cat_names
        ydata["regionsNote"] = "Регіони вказано за описами випадків у звітах ІМІ; випадки в окупованому Криму ІМІ подає окремо."
    json.dump(ydata, open(DATA / f"{y}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    years_index.append({
        "y": y, "kind": kind, "reports": have,
        "status": {k: v for k, v in st.items()},
        "annual": {k: annual_by_year[y][k] for k in ("v", "kind", "src")} if y in annual_by_year else None,
        "monthlySum": msum, "infographics": sum(len(e.get("infographics", [])) for e in months) + len(yinfo),
        "months": [{"m": e["m"], "s": e["status"], "v": e["total"]["v"] if e.get("total") and e["total"]["st"] == "stated" else (e["later"]["v"] if e.get("later") else None),
                    "lt": bool(e.get("later") and not (e.get("total") and e["total"]["st"] == "stated")), "i": e["infographics"][0]["img"]["s"] if e.get("infographics") else None, "t": e.get("title"), "u": e.get("url"),
                    "c": [[c["name"], c["n"]] for c in sorted([c for c in e.get("cats", []) if c["n"]], key=lambda c: -c["n"])[:3]] or None,
                    "ru": e["ru"]["v"] if e.get("ru") and e["ru"]["st"] == "stated" else None, "ua": e["ua"]["v"] if e.get("ua") and e["ua"]["st"] == "stated" else None} for e in months],
    })

earliest = by_id["2003-08"]
index = {
    "generated": "2026-11-29", "from": FROM, "to": TO,
    "milestones": {
        "monitoringStart": {"y": 1998, "src": ABOUT},
        "regularPublication": {"y": 1998, "src": ABOUT},
        "earliestAvailable": {"period": "2003-08", "title": earliest["title_original"], "url": earliest["url"], "published": earliest["published"][:10]},
        "latest": max((e for e in years_index for _ in [0]), key=lambda e: e["y"])["y"],
    },
    "sources": {"rubric": RUBRIC, "methodology": METHOD, "about": ABOUT},
    "eras": ERAS, "years": years_index,
}
latest_m = max(r["id"] for r in by_id.values())
index["milestones"]["latestReport"] = {"period": latest_m, "url": by_id[latest_m]["url"], "title": by_id[latest_m]["title_original"]}
json.dump(index, open(DATA / "index.json", "w"), ensure_ascii=False, separators=(",", ":"))
tot = sum(f.stat().st_size for f in IMG.rglob("*.webp"))
print("years", len(years_index), "infographics", sum(len(v) for v in info_by_period.values()), "webp MB", round(tot / 1e6, 1),
      "index KB", round((DATA / "index.json").stat().st_size / 1024, 1))
