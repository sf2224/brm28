#!/usr/bin/env python3
"""Збирає підсумкові файли дослідження з research/data/extracted.json.

Вихід (у research/): monthly-reports.json, annual-reports.json, coverage.json,
sources.json, category-mapping.json, historical-cases.json,
russian-crimes-monitoring.json, data/checks.json, summary.csv, summary.xlsx.

Правило: кожне число має статус (stated / computed / stated_in_later_report /
0 / null) і доказ. Обчислене ніколи не видається за офіційне.
"""
import csv
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import extract as X  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
TODAY = date.today().isoformat()
MONTH_LABEL = X.MONTH_NOM


def load(p, default=None):
    p = Path(p)
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def dump(name, obj):
    (ROOT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


ex = load(DATA / "extracted.json")
docs = {d["url"]: d for d in load(DATA / "documents.json")}
inv = load(DATA / "inventory.json")
state = load(ROOT / "tools" / "state.json", {})
overrides = load(ROOT / "tools" / "overrides.json", {})
en_docs = {d["url"]: d for d in load(DATA / "documents_en.json", [])}
old_files = load(DATA / "old_files_check.json", [])


def ev(url, fragment, section=None, verification="auto_extracted", computed=False, infographic=None, note=None):
    e = {"url": url, "fragment": fragment, "section": section, "extracted_at": TODAY,
         "verification": verification, "computed": computed, "infographic": infographic}
    if note:
        e["note"] = note
    return e


def val(value, status, evidence=None, note=None):
    v = {"value": value, "status": status}
    if evidence:
        v["evidence"] = evidence
    if note:
        v["note"] = note
    return v


def infographic_of(rec):
    for im in rec.get("images", []):
        s = im["src"].lower()
        if "sites/default/files/images/barometr.jpg" in s:
            continue
        if any(k in s for k in ("barometer", "barometr", "infograph", "bar_", "baro")) or \
                "свобода слова в україні" in (im.get("caption") or "").lower() or \
                "порушень свободи слова" in (im.get("caption") or "").lower():
            return im["src"]
    return None


def find_fragment(text, rx, flags=re.I):
    m = re.search(rx, text, flags)
    if not m:
        return None, None
    return m, X.sentence_around(text, m.start(), m.end())


# ---------------- місячні звіти ----------------
monthly_src = sorted([r for r in ex if r["type"] == "monthly_report"],
                     key=lambda r: (r["year"] or 0, r["month"] or 0, r["published"] or ""))
seen_period = {}
monthly = []
checks = []
for r in monthly_src:
    pid = f'{r["year"]}-{r["month"]:02d}'
    ov = overrides.get(r["url"], {})
    rid = pid
    dup_of = None
    if pid in seen_period:
        rid = pid + "-b"
        dup_of = seen_period[pid]
    else:
        seen_period[pid] = rid
    if ov.get("primary_for_period") and dup_of:
        # цей документ — основний; попередній позначаємо копією
        prev = next(m for m in monthly if m["id"] == dup_of)
        prev["id"], rid = rid, dup_of
        prev["duplicate_of"] = rid
        dup_of = None
    text = docs[r["url"]].get("text", "")
    info = infographic_of(r)
    hs = r.get("headers") or []
    year = r["year"]
    wartime = year >= 2022 and not (year == 2022 and r["month"] == 1)

    def side_of(h):
        if not wartime:
            return "not_applicable"
        return {"ru": "russia", "ua": "ukraine_side"}.get(h["side_by_group"], "unknown")

    cats, terr, prot, unknown, group_tot = [], [], [], [], []
    for h in hs:
        item = {"original": h["original"], "key": h["key"], "normalized": h["normalized"], "count": h["count"],
                "value_status": "stated", "methodology_category": h.get("method_cat"),
                "section": h["group"], "side": side_of(h) if h["kind"] == "violation" else None,
                "fragment": h["fragment"], "numbered_items": h["items_count"]}
        {"violation": cats, "territory": terr, "protection": prot, "update": prot,
         "group_total": group_tot}.get(h["kind"], unknown).append(item)
    for t in terr:
        t["side"] = "russia" if (wartime and t["section"] and t["section"].lower().startswith(("злочин", "російськ"))) else "окремо"

    # загальна кількість
    total = None
    if ov.get("total"):
        o = ov["total"]
        total = val(o["value"], o.get("status", "stated"), ev(r["url"], o["fragment"], "вступ", "manual", infographic=info), o.get("note"))
    elif r.get("total_stated"):
        ts = r["total_stated"]
        total = val(ts["value"], "stated", ev(r["url"], ts["fragment"], "вступ", "auto_extracted", infographic=info))
    ru = ua = None
    if wartime:
        if ov.get("russia"):
            o = ov["russia"]
            ru = val(o["value"], o.get("status", "stated"), ev(r["url"], o["fragment"], "вступ", "manual"), o.get("note"))
        elif r.get("ru_stated"):
            ru = val(r["ru_stated"]["value"], "stated", ev(r["url"], r["ru_stated"]["fragment"], "вступ"))
        elif group_tot and group_tot[0]["side"] is None and group_tot[0]["section"].lower().startswith("злочин"):
            g = group_tot[0]
            ru = val(g["count"], "stated", ev(r["url"], g["fragment"], "заголовок розділу «Злочини Росії»"))
        if ov.get("ukraine_side"):
            o = ov["ukraine_side"]
            ua = val(o["value"], o.get("status", "stated"), ev(r["url"], o["fragment"], "вступ", "manual"), o.get("note"))
        elif r.get("ua_stated"):
            ua = val(r["ua_stated"]["value"], "stated", ev(r["url"], r["ua_stated"]["fragment"], "вступ"))
    # суми за розділами (наші обчислення)
    cat_sum = sum(c["count"] for c in cats) if cats else None
    ru_sum = sum(c["count"] for c in cats if c["side"] == "russia") if (cats and wartime) else None
    ua_sum = sum(c["count"] for c in cats if c["side"] == "ukraine_side") if (cats and wartime) else None
    # обчислення відсутніх часток
    if wartime and total and total["value"] is not None:
        if ru and not ua:
            ua = val(total["value"] - ru["value"], "computed",
                     ev(r["url"], f'{total["value"]} − {ru["value"]} = {total["value"] - ru["value"]}', "обчислено", "computed", True),
                     "Обчислено як різниця загальної кількості та злочинів Росії")
        elif ua and not ru:
            ru = val(total["value"] - ua["value"], "computed",
                     ev(r["url"], f'{total["value"]} − {ua["value"]} = {total["value"] - ua["value"]}', "обчислено", "computed", True),
                     "Обчислено як різниця загальної кількості та порушень української сторони")
    if wartime and not total and ru and ua_sum is not None:
        ua = val(ua_sum, "computed", ev(r["url"], f"сума категорій розділу «Порушення з боку української сторони» = {ua_sum}", "додаток зі списком випадків", "computed", True))
        total = val(ru["value"] + ua_sum, "computed", ev(r["url"], f'{ru["value"]} + {ua_sum} = {ru["value"] + ua_sum}', "обчислено", "computed", True),
                    "Загальної кількості у тексті немає; обчислено з даних звіту")
    if not wartime:
        ru = val(None, "not_applicable", note="До лютого 2022 року Барометр не ділив випадки на злочини Росії та порушення української сторони")
        ua = val(None, "not_applicable")
    if total is None:
        total = val(None, "unavailable", note="Загальної кількості в тексті звіту немає")
        if cat_sum:
            total["computed_from_categories"] = val(cat_sum, "computed", ev(r["url"], "сума категорій порушень (без Криму, окупованих територій, розділу «Захист свободи слова» і «Нових елементів»)", "додаток зі списком випадків", "computed", True),
                                                    "Орієнтовна сума; методика ранніх років могла рахувати інакше")
    if ru is None:
        ru = val(None, "unavailable")
    if ua is None:
        ua = val(None, "unavailable")

    # звірка
    ck = {"id": rid, "url": r["url"]}
    if total["value"] is not None and cat_sum is not None:
        ck["categories_sum"] = cat_sum
        ck["categories_vs_total"] = "збігається" if cat_sum == total["value"] else f"розбіжність {cat_sum - total['value']:+d}"
    if wartime and ru["value"] is not None and ru_sum is not None:
        ck["russia_sections_sum"] = ru_sum
        ck["russia_vs_sections"] = "збігається" if ru_sum == ru["value"] else f"розбіжність {ru_sum - ru['value']:+d}"
    if wartime and ua["value"] is not None and ua_sum is not None:
        ck["ukraine_sections_sum"] = ua_sum
        ck["ukraine_vs_sections"] = "збігається" if ua_sum == ua["value"] else f"розбіжність {ua_sum - ua['value']:+d}"
    checks.append(ck)
    consistent = ck.get("categories_vs_total") == "збігається" and \
        (not wartime or (ck.get("russia_vs_sections", "збігається") == "збігається"))
    for f in (total, ru, ua):
        if f.get("evidence") and consistent and f["status"] == "stated":
            f["evidence"]["verification"] = "cross_checked"

    # повнота
    if ov.get("completeness"):
        comp = ov["completeness"]
    elif r["text_len"] < 50:
        comp = "inaccessible"
    elif total["value"] is not None and total["status"] in ("stated",) and consistent:
        comp = "verified_full"
    elif total["value"] is not None and total["status"] in ("stated", "computed"):
        comp = "verified_totals"
    elif cats:
        comp = "partial"
    else:
        comp = "text_only"
    # мертві посилання на файли
    dead = [l["href"] for l in r.get("links_internal", []) if "/files/" in l["href"]]
    rec = {
        "id": rid, "period": {"year": year, "month": r["month"], "label": f'{MONTH_LABEL[r["month"]]} {year}'},
        "title_original": r["title"], "url": r["url"], "wp_id": r.get("wp_id"), "en_url": r.get("en_url"),
        "language": "uk", "doc_type": "monthly_report", "published": r["published"], "updated": r["modified"],
        "correction": {"in_title": r.get("correction_in_title"), "notes": r.get("notes", [])},
        "figures": {"total": total, "russia": ru, "ukraine_side": ua},
        "categories": cats, "territories_separate": terr, "protection_and_updates": prot,
        "unrecognized_headers": unknown, "section_totals": group_tot,
        "checks": {k: v for k, v in ck.items() if k not in ("id", "url")},
        "regions_fragment": r.get("regions_fragment"),
        "infographic": info,
        "images": [im["src"] for im in r.get("images", [])],
        "legacy_file_links": dead,
        "text_length": r["text_len"],
        "completeness": comp,
        "manual_verified": bool(ov.get("manual_verified")),
        "duplicate_of": dup_of,
        "notes": ov.get("notes", []),
    }
    monthly.append(rec)

# ---------------- перехресні посилання на попередні місяці ----------------
stated_total = {m["id"]: m["figures"]["total"]["value"] for m in monthly
                if m["figures"]["total"]["status"] == "stated" and not m.get("duplicate_of")}
xref = []
PAIR = re.compile(X.MONTH_RE + r"\s*[–—-]\s*(\d+)", re.I)
for m in monthly:
    if m["figures"]["total"]["status"] != "stated":
        continue
    text = docs[m["url"]]["text"]
    frag = m["figures"]["total"]["evidence"]["fragment"]
    pos = text.find(frag[:40])
    if pos < 0:
        continue
    seg = text[pos:pos + len(frag) + 250]
    par = re.search(r"\(([^()]{5,260})\)", seg)
    if not par:
        continue
    between = seg[len(frag) - 5:par.start()] if par.start() > len(frag) else ""
    if par.start() > len(frag) + 5 and (len(PAIR.findall(par.group(1))) < 3 or
                                        re.search(r"категор|перешкодж|погроз|побит|доступ|кібер|напад|цензур", between, re.I)):
        continue
    for pm in PAIR.finditer(par.group(1)):
        mm = X.month_of(pm.group(1))
        y = m["period"]["year"] if mm < m["period"]["month"] else m["period"]["year"] - 1
        ref = f"{y}-{mm:02d}"
        own = stated_total.get(ref)
        xref.append({"in_report": m["id"], "in_url": m["url"], "refers_to": ref, "value_in_later_report": int(pm.group(2)),
                     "value_in_own_report": own, "fragment": "(" + par.group(1) + ")",
                     "status": "немає власного числа" if own is None else ("збігається" if own == int(pm.group(2)) else "розбіжність")})

# числа з пізніших звітів для місяців без власної загальної кількості
later_vals = defaultdict(list)
for x in xref:
    later_vals[x["refers_to"]].append(x)
for m in monthly:
    if m["figures"]["total"]["value"] is None and m["id"] in later_vals:
        vals = Counter(x["value_in_later_report"] for x in later_vals[m["id"]])
        v, _ = vals.most_common(1)[0]
        src = next(x for x in later_vals[m["id"]] if x["value_in_later_report"] == v)
        m["figures"]["total"]["stated_in_later_report"] = val(
            v, "stated_in_later_report",
            ev(src["in_url"], src["fragment"], f'вступ звіту {src["in_report"]}', "auto_extracted"),
            "Число наведено в пізнішому звіті ІМІ, а не у звіті за цей місяць" + (
                f"; інші пізніші звіти дають {dict(vals)}" if len(vals) > 1 else ""))

# ---------------- англійські версії ----------------
EN_NUM = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
          "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16,
          "seventeen": 17, "eighteen": 18, "nineteen": 19, "twenty": 20}
EN_NUMS = r"(\d+|" + "|".join(EN_NUM) + r")"
EN_TOTAL = re.compile(r"(?:recorded|registered|regisered|documented)\b[^.\d]{0,40}?" + EN_NUMS +
                      r"\s+(?:cases? of\s+)?(?:press freedom violations?|violations?|crimes?)\b|" + EN_NUMS +
                      r"\s+cases of violations of free(?:dom of)? (?:speech|press) have been recorded", re.I)
en_cmp = []
EN_CAND = re.compile(EN_NUMS + r"\s+(?:\S+\s+){0,5}?(?:violations?|crimes?|cases?|crime)\b", re.I)
for m in monthly:
    e = en_docs.get(m.get("en_url"))
    if not e or not e.get("text"):
        continue
    body = re.sub(r"^(Illustration|Photo|Collage)[^\n]*\n", "", e["text"])
    sents = re.split(r"(?<=[.!?])\s+", body[:1200])
    lead = " ".join(sents[:3])
    cands = []
    for c in EN_CAND.finditer(lead):
        g = c.group(1).lower()
        cands.append(int(g) if g.isdigit() else EN_NUM.get(g))
    uk = m["figures"]["total"]["value"]
    row = {"id": m["id"], "uk_url": m["url"], "en_url": m["en_url"], "en_title": e.get("title"),
           "en_candidates": cands, "uk_total": uk, "en_lead": lead[:400],
           "en_published": e.get("visible_date"), "en_updated": e.get("modified")}
    row["status"] = ("немає числа в UK" if uk is None else "немає числа в EN" if not cands
                     else "збігається" if uk in cands else "розбіжність")
    en_cmp.append(row)
    m["en_check"] = {"en_numbers_in_lead": cands, "status": row["status"]}

# ---------------- річні та інші підсумкові ----------------
ANNUAL_SPECS = [
    # (рядок у назві, період, поле, регулярний вираз, чи загальна кількість)
    ("2017 році в Україні зафіксовано 281", "2017", [("total", r"ІМІ зафіксував\s+281\s+випад\w* порушен\w* свободи слова"),
                                                     ("ref_2016", r"у 2016 році – 264"), ("ref_2015", r"у 2015 році – 310"), ("ref_2014", r"у 2014 році – 995")]),
    ("Повний перелік фізичної агресії за 2017", "2017", [("physical_aggression", r"збільшилася до 181 випадку \(замість 176\)")]),
    ("235 порушень свободи слова", "2018", [("total", r"ІМІ зафіксував\s+235\s+випадків"), ("ref_2017", r"коли було зафіксовано 281 порушення")]),
    ("116 порушень свободи слова", "2019-H1", [("total", r"зафіксували в Україні 116 випадків"), ("ref_2018_H1", r"\(126, з яких 92")]),
    ("75 порушень свободи слова", "2019-Q3", [("total", r"зафіксували 75 випадків"), ("ytd_2019", r"191 випадок порушень свободи слова")]),
    ("Свобода слова в Україні у 2019 році", "2019", [("total", r"243 випадки порушень свободи слова зафіксували")]),
    ("ІМІ зафіксував 62 порушення свободи слова", "2020-Q1", [("total", r"зафіксували в Україні 62 випадки"), ("ref_2019_Q1", r"72, з них 49")]),
    ("112 випадків порушень свободи слова", "2020-H1", [("total", r"зафіксували в Україні 112 випадків"), ("ref_2019_H1", r"було зафіксовано 116 випадків")]),
    ("229 випадків порушень свободи слова", "2020", [("total", r"229 випадків порушень свободи слова зафіксували експерти ІМІ"), ("ref_2019", r"у 2019 році загалом було зафіксовано 243")]),
    ("567 порушень свободи слова", "2022", [("total", r"567 порушень свободи слова зафіксували"), ("russia", r"З них 470 порушень вчинила Росія"),
                                           ("ukraine_side", r"ІМІ зафіксував 97 випадків порушення свободи слова"), ("ref_2021", r"2021 року ІМІ зафіксував 197"), ("ref_2020", r"2020 року – 229")]),
    ("150 порушень свободи слова", "2023", [("total", r"150 порушень свободи слова зафіксували"), ("russia", r"З них 67 злочинів скоїла Росія")]),
    ("у 2024 році: 268", "2024", [("total", r"зафіксовано 268 порушень свободи слова"), ("russia", r"З них 155 злочинів скоїла Росія"), ("ref_2023", r"у 2023 році ІМІ зафіксував в Україні 150"), ("ref_2023_russia", r"З них 67 злочинів скоїла Росія")]),
    ("у 2025 році: 130", "2025", [("total", r"зафіксовано 130 порушень свободи слова"), ("russia", r"З них 67 злочинів скоїла Росія"), ("ref_2024", r"у 2024 році ІМІ зафіксував в Україні 268")]),
]
annual = []
for r in ex:
    if r["type"] not in ("annual_report", "quarterly_report", "interim_report", "historical_report"):
        continue
    text = docs[r["url"]]["text"]
    rec = {"url": r["url"], "title_original": r["title"], "doc_type": r["type"], "subtype": r["subtype"],
           "published": r["published"], "updated": r["modified"], "en_url": r.get("en_url"),
           "correction_in_title": r.get("correction_in_title"), "period": None, "figures": {},
           "infographic": infographic_of(r)}
    for key, period, fields in ANNUAL_SPECS:
        if key in (r["title"] or ""):
            rec["period"] = period
            for name, rx in fields:
                m, frag = find_fragment(text, rx)
                if not m:
                    rec["figures"][name] = val(None, "unverified", note=f"фрагмент не знайдено ({rx})")
                    continue
                nums = [int(x) for x in re.findall(r"\d+", m.group(0)) if not 1990 <= int(x) <= 2030]
                n = nums[0] if name != "physical_aggression" else 181
                rec["figures"][name] = val(n, "stated", ev(r["url"], frag, "вступ", "auto_extracted"))
    if r["subtype"] == "elections_2012" or r["subtype"] == "quarantine" or r["type"] == "historical_report":
        rec["period"] = rec["period"] or (r["published"] or "")[:4]
        mt = re.search(r"(\d+)\s+(?:[“\"]?карантинних[”\"]?\s+)?(?:випад\w*|порушен\w*|факт\w*|позов\w*)", r["title"] or "")
        if mt:
            rec["figures"]["headline"] = val(int(mt.group(1)), "stated", ev(r["url"], r["title"], "заголовок"))
        elif r.get("total_stated"):
            rec["figures"]["headline"] = val(r["total_stated"]["value"], "stated", ev(r["url"], r["total_stated"]["fragment"], "вступ"))
        else:
            rec["figures"]["headline"] = val(None, "unavailable")
        rec["note"] = "Тематичний проміжний звіт; цифри не додаються до місячних підсумків"
    annual.append(rec)
annual.sort(key=lambda a: a["published"] or "")

# звірка річних із сумами місяців
def month_sum(y, field, months=range(1, 13)):
    vals = []
    for mm in months:
        rec = next((m for m in monthly if m["id"] == f"{y}-{mm:02d}"), None)
        if not rec:
            return None, f"немає звіту {y}-{mm:02d}"
        v = rec["figures"][field]["value"]
        if v is None and field == "ukraine_side" and rec["figures"][field]["status"] == "not_applicable":
            v = rec["figures"]["total"]["value"]  # до вторгнення всі випадки — відповідальність української сторони
        if v is None and field == "russia" and rec["figures"][field]["status"] == "not_applicable":
            v = 0  # до вторгнення окремої частки Росії не було
        if v is None:
            alt = rec["figures"][field].get("stated_in_later_report")
            if alt:
                v = alt["value"]
            else:
                return None, f"немає числа {y}-{mm:02d}"
        vals.append(v)
    return sum(vals), None

annual_checks = []
for a in annual:
    p = a["period"] or ""
    rng = {"": None}
    if re.fullmatch(r"\d{4}", p):
        months, y = range(1, 13), int(p)
    elif p.endswith("-H1"):
        months, y = range(1, 7), int(p[:4])
    elif p.endswith("-Q1"):
        months, y = range(1, 4), int(p[:4])
    elif p.endswith("-Q3"):
        months, y = range(7, 10), int(p[:4])
    else:
        continue
    for field, key in (("total", "total"), ("russia", "russia"), ("ukraine_side", "ukraine_side")):
        f = a["figures"].get(key)
        if not f or f["value"] is None:
            continue
        s, why = month_sum(y, field, months)
        row = {"period": p, "field": field, "annual_value": f["value"], "monthly_sum": s,
               "status": why or ("збігається" if s == f["value"] else f"розбіжність {s - f['value']:+d}"),
               "url": a["url"]}
        annual_checks.append(row)
        a.setdefault("checks", []).append(row)
# 2021: окремого річного звіту в рубриці немає, число 197 подано у звіті за 2022
s21, _ = month_sum(2021, "total")
annual_checks.append({"period": "2021", "field": "total", "annual_value": 197, "monthly_sum": s21,
                      "status": "збігається" if s21 == 197 else f"розбіжність {s21 - 197:+d}",
                      "url": next(a["url"] for a in annual if a["period"] == "2022"),
                      "note": "Річного звіту за 2021 рік у рубриці не знайдено; число 197 наведено у звіті за 2022 рік"})

# ---------------- моніторинг злочинів Росії (окремо) ----------------
rc = []
for r in sorted([x for x in ex if x["type"] == "russian_crimes_monitoring"], key=lambda r: r["published"] or ""):
    slug_n = re.findall(r"/(\d{3,4})-|-(\d{3,4})-zlochyn", r["url"])
    slug_v = next((int(a or b) for a, b in slug_n), None)
    rc.append({"url": r["url"], "title_original": r["title"], "published": r["published"], "updated": r["modified"],
               "cumulative_total": r.get("rc_total_title"), "cumulative_in_url": slug_v,
               "title_vs_url": None if slug_v is None else ("збігається" if slug_v == r.get("rc_total_title") else "різниться"),
               "correction_in_title": r.get("correction_in_title"),
               "note": "Окремий накопичувальний моніторинг з 24.02.2022; не підсумовується з Барометром"})
prev = None
for x in rc:
    x["delta_vs_previous"] = None if prev is None or x["cumulative_total"] is None else x["cumulative_total"] - prev
    if x["cumulative_total"] is not None:
        prev = x["cumulative_total"]

# ---------------- справи ----------------
cases = []
for m in monthly:
    if m.get("duplicate_of"):
        continue
    src = next(r for r in monthly_src if r["url"] == m["url"])
    for h in src.get("headers") or []:
        if h["kind"] not in ("violation", "territory"):
            continue
        for it in h.get("item_rows", []):
            cases.append({"id": f'{m["id"]}-{len(cases) + 1:05d}', "report": m["id"], "report_url": m["url"],
                          "category_original": h["original"], "category_key": h["key"],
                          "side": ("russia" if h["side_by_group"] == "ru" else "ukraine_side" if h["side_by_group"] == "ua" else None)
                          if m["period"]["year"] >= 2022 else "not_applicable",
                          "territory": h["kind"] == "territory",
                          "item_number": it["n"], "title_original": it["title"], "event_date": it["date"],
                          "status": "auto_extracted"})

# ---------------- покриття ----------------
by_period = defaultdict(list)
for m in monthly:
    by_period[f'{m["period"]["year"]}-{m["period"]["month"]:02d}'].append(m)
cov_years = {}
for y in range(1998, 2027):
    months = {}
    for mm in range(1, 13):
        pid = f"{y}-{mm:02d}"
        ms = [m for m in by_period.get(pid, []) if not m.get("duplicate_of")]
        if ms:
            m = ms[0]
            months[str(mm)] = {"status": m["completeness"], "report": m["id"], "url": m["url"],
                               "total": m["figures"]["total"]["value"],
                               "total_status": m["figures"]["total"]["status"]}
            if m["figures"]["total"].get("stated_in_later_report"):
                months[str(mm)]["total_in_later_report"] = m["figures"]["total"]["stated_in_later_report"]["value"]
        elif (y, mm) > (2026, 10):
            months[str(mm)] = {"status": "not_published_yet"}
        else:
            months[str(mm)] = {"status": "not_found"}
            if pid in later_vals:
                v = later_vals[pid][0]
                months[str(mm)]["total_in_later_report"] = v["value_in_later_report"]
                months[str(mm)]["source_of_number"] = v["in_url"]
    cnt = Counter(v["status"] for v in months.values())
    cov_years[str(y)] = {"months": months, "summary": dict(cnt)}
coverage = {
    "generated": TODAY,
    "statuses": {
        "verified_full": "є офіційна загальна кількість, і вона збігається із сумою категорій у звіті (з 2022 — також частки Росії та української сторони)",
        "verified_totals": "є офіційна загальна кількість, але категорії відсутні або не сходяться",
        "partial": "загальної кількості немає, є лише кількості за категоріями (сума — наша, орієнтовна)",
        "text_only": "є текст звіту без структурованих чисел",
        "inaccessible": "сторінка звіту порожня або повний текст винесено у файл, який більше не відкривається",
        "not_found": "звіту за цей місяць у рубриці не знайдено",
        "not_reviewed": "не переглянуто",
        "not_published_yet": "звіт ще не мав бути опублікований",
    },
    "note": "Статус «verified_*» означає, що число взято з тексту ІМІ з фрагментом-доказом і звірено з іншими місцями того самого звіту. Незалежної перевірки редакцією ІМІ ще не було.",
    "years": cov_years,
}

# ---------------- джерела ----------------
fetched = state.get("fetched", {})
sources = []
for r in sorted(ex, key=lambda r: r["published"] or ""):
    st = fetched.get(r["url"], {})
    sources.append({"id": f'imi-{r.get("wp_id") or hashlib.sha1(r["url"].encode()).hexdigest()[:8]}',
                    "url": r["url"], "title_original": r["title"], "type": r["type"], "subtype": r["subtype"],
                    "period": f'{r["year"]}-{r["month"]:02d}' if r.get("year") and r.get("month") else None,
                    "published": r["published"], "updated": r["modified"], "language": "uk",
                    "en_url": r.get("en_url"), "http_status": st.get("status"), "html_sha1": st.get("sha1"),
                    "fetched_at": st.get("ts"), "text_length": r["text_len"],
                    "listing_page": r.get("listing_page"), "correction_in_title": r.get("correction_in_title")})
for e in en_docs.values():
    sources.append({"id": "en-" + hashlib.sha1(e["url"].encode()).hexdigest()[:8], "url": e["url"],
                    "title_original": e.get("title"), "type": "english_version", "language": "en",
                    "published": e.get("visible_date"), "updated": e.get("modified"), "http_status": e.get("status"),
                    "text_length": len(e.get("text") or "")})
for u, t in (("https://imi.org.ua/about", "Хто ми"),
             ("https://imi.org.ua/monitorings/metodologiya-monitoringu-svobodi-slova-i28544", "Методологія моніторингу свободи слова")):
    sources.append({"id": "ref-" + hashlib.sha1(u.encode()).hexdigest()[:8], "url": u, "title_original": t,
                    "type": "methodology" if "metod" in u else "reference", "language": "uk", "http_status": 200})
for f in old_files:
    sources.append({"id": "legacy-" + hashlib.sha1(f["url"].encode()).hexdigest()[:8], "url": f["url"],
                    "type": "legacy_file", "http_status": f.get("status"), "final_url": f.get("final_url"),
                    "accessible": False, "note": "Посилання зі звітів 2011–2012 років; сайт перенаправляє на головну сторінку або повертає 404"})

# ---------------- мапа категорій ----------------
obs = defaultdict(lambda: {"originals": Counter(), "years": set(), "count_sum": 0})
for m in monthly:
    for c in m["categories"] + m["territories_separate"] + m["protection_and_updates"]:
        k = c["key"]
        o = obs[k]
        o["originals"][c["original"]] += 1
        o["years"].add(m["period"]["year"])
        o["count_sum"] += c["count"]
mapping = []
for key, rx, label, kind, mcat in X.CATS:
    o = obs.get(key)
    mapping.append({"key": key, "normalized_uk": label, "kind": kind, "methodology_category": mcat,
                    "match_rule": rx,
                    "original_names": [{"name": n, "reports": c} for n, c in o["originals"].most_common()] if o else [],
                    "years": sorted(o["years"]) if o else [],
                    "counted_in_violation_total": kind == "violation"})

# ---------------- запис ----------------
dump("monthly-reports.json", {"generated": TODAY, "count": len(monthly), "reports": monthly})
dump("annual-reports.json", {"generated": TODAY, "reports": annual, "checks_vs_monthly": annual_checks})
dump("coverage.json", coverage)
dump("sources.json", {"generated": TODAY, "count": len(sources), "sources": sources})
dump("category-mapping.json", {"generated": TODAY, "note": "Нормалізовані назви — робоча класифікація дослідження, не офіційна методологія ІМІ. Оригінальні назви збережено.", "categories": mapping})
dump("historical-cases.json", {"generated": TODAY, "count": len(cases),
                               "note": "Пронумеровані випадки зі звітів (заголовок пункту і дата з наступного рядка). Опис і доказ — за посиланням на звіт. Ненумеровані пункти не потрапили до списку.",
                               "cases": cases})
dump("russian-crimes-monitoring.json", {"generated": TODAY, "note": "Окремий моніторинг ІМІ «Злочини Росії проти журналістів і медіа». Накопичувальні числа. Не підсумовувати з Барометром без підтвердженої методологічної сумісності.", "reports": rc})
(DATA / "checks.json").write_text(json.dumps({"monthly": checks, "cross_references": xref, "english": en_cmp,
                                              "annual_vs_monthly": annual_checks}, ensure_ascii=False, indent=1), encoding="utf-8")

# зведена таблиця
rows = []
for m in monthly:
    f = m["figures"]
    rows.append({
        "id": m["id"], "рік": m["period"]["year"], "місяць": m["period"]["month"],
        "загалом": f["total"]["value"], "статус_загалом": f["total"]["status"],
        "загалом_з_пізнішого_звіту": (f["total"].get("stated_in_later_report") or {}).get("value"),
        "сума_категорій_орієнтовно": (f["total"].get("computed_from_categories") or {}).get("value"),
        "росія": f["russia"]["value"], "статус_росія": f["russia"]["status"],
        "українська_сторона": f["ukraine_side"]["value"], "статус_українська_сторона": f["ukraine_side"]["status"],
        "сума_категорій": m["checks"].get("categories_sum"), "звірка_категорій": m["checks"].get("categories_vs_total"),
        "повнота": m["completeness"], "виправлення_в_назві": m["correction"]["in_title"] or "",
        "копія_іншого_запису": m.get("duplicate_of") or "", "en_звірка": (m.get("en_check") or {}).get("status", ""),
        "інфографіка": m["infographic"] or "", "url": m["url"],
    })
with open(ROOT / "summary.csv", "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)
try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = Workbook()
    ws = wb.active
    ws.title = "Місячні звіти"
    ws.append(list(rows[0].keys()))
    for rr in rows:
        ws.append(list(rr.values()))
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="0B3563")
        c.alignment = Alignment(wrap_text=True, vertical="top")
    ws.freeze_panes = "B2"
    for col, wdt in zip("ABCDEFGHIJKLMNOPQRSTU", (9, 6, 7, 9, 22, 12, 12, 8, 18, 12, 18, 10, 16, 16, 12, 10, 14, 40, 60)):
        ws.column_dimensions[col].width = wdt
    ws2 = wb.create_sheet("Річні звірки")
    ws2.append(["період", "показник", "річне число ІМІ", "сума місяців", "статус", "url"])
    for a in annual_checks:
        ws2.append([a["period"], a["field"], a["annual_value"], a["monthly_sum"], a["status"], a["url"]])
    for c in ws2[1]:
        c.font = Font(bold=True)
    ws3 = wb.create_sheet("Покриття")
    ws3.append(["рік"] + [MONTH_LABEL[i] for i in range(1, 13)])
    for y, d in cov_years.items():
        ws3.append([int(y)] + [d["months"][str(i)]["status"] for i in range(1, 13)])
    for c in ws3[1]:
        c.font = Font(bold=True)
    wb.save(ROOT / "summary.xlsx")
except ImportError:
    pass

print("monthly", len(monthly), "annual", len(annual), "cases", len(cases), "rc", len(rc), "sources", len(sources))
print("completeness", Counter(m["completeness"] for m in monthly if not m.get("duplicate_of")))
print("xref", Counter(x["status"] for x in xref))
print("en", Counter(x["status"] for x in en_cmp))
for a in annual_checks:
    print("annual", a["period"], a["field"], a["annual_value"], a["monthly_sum"], a["status"])
