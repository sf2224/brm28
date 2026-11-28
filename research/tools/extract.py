#!/usr/bin/env python3
"""Класифікація документів і вилучення показників Барометра з доказами.

Вхід:  research/data/inventory.json, research/data/documents.json (з scrape.py),
       research/tools/overrides.json (ручні рішення з поясненнями).
Вихід: research/data/extracted.json — проміжний файл для build.py.

Кожне число має доказ: URL, фрагмент оригіналу, розділ, дату вилучення,
спосіб отримання (stated — прямо в тексті; computed — обчислено нами).
"""
import json
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
TODAY = date.today().isoformat()

MONTHS = [
    ("січ", 1), ("лют", 2), ("берез", 3), ("квіт", 4), ("трав", 5), ("черв", 6),
    ("лип", 7), ("серп", 8), ("верес", 9), ("жовт", 10), ("листопад", 11), ("груд", 12),
]
MONTH_NOM = ["", "січень", "лютий", "березень", "квітень", "травень", "червень", "липень",
             "серпень", "вересень", "жовтень", "листопад", "грудень"]
MONTH_RE = r"(січ\w*|лют\w*|берез\w*|квіт\w*|трав\w*|черв\w*|лип\w*|серп\w*|верес\w*|жовт\w*|листопад\w*|груд\w*)"

NUMWORDS = {
    "один": 1, "одна": 1, "одне": 1, "одного": 1, "одну": 1, "два": 2, "дві": 2, "двох": 2,
    "три": 3, "трьох": 3, "чотири": 4, "чотирьох": 4, "п’ять": 5, "п'ять": 5, "пʼять": 5,
    "п’ятьох": 5, "п'ятьох": 5, "шість": 6, "шістьох": 6, "сім": 7, "сімох": 7, "сімох": 7,
    "вісім": 8, "вісьмох": 8, "дев’ять": 9, "дев'ять": 9, "девʼять": 9, "дев’ятьох": 9,
    "десять": 10, "десятьох": 10, "одинадцять": 11, "дванадцять": 12, "тринадцять": 13,
    "чотирнадцять": 14, "п’ятнадцять": 15, "п'ятнадцять": 15, "шістнадцять": 16,
    "сімнадцять": 17, "вісімнадцять": 18, "дев’ятнадцять": 19, "дев'ятнадцять": 19, "двадцять": 20,
}
NUM_RE = r"(\d+|" + "|".join(sorted(NUMWORDS, key=len, reverse=True)) + r")"


def num(s):
    s = s.lower()
    return int(s) if s.isdigit() else NUMWORDS.get(s)


def month_of(word):
    w = word.lower()
    for p, m in MONTHS:
        if w.startswith(p):
            return m
    return None


# ---------- класифікація ----------

def classify(title, text):
    t = title or ""
    tl = t.lower()
    if "блогосфер" in tl or "блогерів" in tl:
        return "related_publication", "blog_barometer"
    if re.search(r"злочин\w*", tl) and re.search(r"\b(рф|росія|росії)\b|росія скоїла|росія вчинила", tl) and "барометр" not in tl:
        return "russian_crimes_monitoring", "monthly_cumulative"
    if re.search(r"(у|в) 20\d\d році|підсумки стану свободи слова|свобода слова в україні у 20\d\d", tl):
        return "annual_report", "annual_summary"
    if "хроніка свободи слова" in tl:
        return "historical_report", "chronicle"
    if "повний перелік" in tl:
        return "annual_report", "annual_appendix"
    if "квартал" in tl:
        return "quarterly_report", "quarter"
    if "півріччя" in tl:
        return "interim_report", "half_year"
    if "карантин" in tl:
        return "interim_report", "quarantine"
    if re.search(r"вибор", tl):
        return "interim_report", "elections_2012"
    if re.search(r"барометр", tl) and re.search(MONTH_RE, tl) and re.search(r"20\d\d", tl):
        return "monthly_report", "monthly"
    if re.match(r"у " + MONTH_RE + r"\b", tl) and "барометр" not in tl and re.search(r"зафіксува", tl):
        return "related_publication", "monthly_news"
    if re.match(r"у " + MONTH_RE + r"\b", tl):
        # напр. «У вересні в Україні основним порушенням…» (2012) — перевіряється вручну
        return "monthly_report", "monthly_untitled"
    if "реакція" in tl and "підсумки" in tl:
        return "related_publication", "annual_thematic"
    return "related_publication", "other"


def period_from_title(title, published):
    tl = (title or "").lower().replace("груднь", "грудень")
    m = re.search(MONTH_RE + r"\W{0,3}\s*(\d{4})", tl)
    if m:
        return int(m.group(2)), month_of(m.group(1))
    m = re.match(r"у " + MONTH_RE, tl)
    if m and published:
        y, pm = int(published[:4]), int(published[5:7])
        mm = month_of(m.group(1))
        return (y if mm <= pm else y - 1), mm
    return None, None


# ---------- категорії ----------

CATS = [
    ("pressure_combined", r"^(економічний, політичний|політичний, економічний|економічний та політичний|економічний,політичний)", "Економічний, політичний, непрямий тиск (стара комбінована категорія)", "violation", "3"),
    ("obstruction_censorship", r"^(цензура, перешкоджання|перешкоджання виконувати обов\S*язки, цензура|перешкоджання професійній діяльності журналістів, цензура)", "Перешкоджання і цензура (стара комбінована категорія)", "violation", "1+2"),
    ("lawsuits_unspecified", r"^(судові )?позови змі та журналістів$", "Судові позови (напрям у назві не вказано)", "ambiguous", "5|6"),
    ("legal_combined", r"^юридичний тиск$", "Юридичний тиск (без підкатегорії)", "violation", "5"),
    ("pressure_other", r"^інші види тиску$", "Інші види тиску", "violation", "3"),
    ("updates_case", r"^справа зниклого журналіста", "Нові елементи у справі зниклого журналіста", "update", "legacy"),
    # (ключ, регулярний вираз, нормалізована назва, тип: violation|protection|update|territory, методологічна категорія)
    ("killed", r"^(вбивства|убивства|убивство|вбивство|загиблі(,| та) ?зниклі журналісти|вбиті(,| та) зниклі журналісти|загиблі журналісти|загибель журналістів|вбивства журналістів)", "Убивства / загибель журналістів", "violation", "1"),
    ("missing", r"^(зниклі журналісти|зникнення)", "Зникнення журналістів", "violation", "1"),
    ("attempted_murder", r"^замах", "Замах на вбивство", "violation", "1"),
    ("abduction", r"^(захоплення та викрадення|викрадення|викрадення та затримання|затримання|арешти(,| та)? ?затримання|арешти|арешти журналістів|затримання \(протиправні|полон)", "Викрадення, затримання", "violation", "1"),
    ("injured", r"^(поранені|поранення)", "Поранення журналістів", "violation", "1"),
    ("shelling", r"^(обстріли? журналістів|обстріли$|обстріл$)", "Обстріли журналістів", "violation", "1"),
    ("beating", r"^(побиття|напади|побиття, напади)", "Побиття, напади", "violation", "1"),
    ("threats", r"^(погрози|переслідування журналістів|залякування|переслідування)", "Погрози, залякування, переслідування", "violation", "1"),
    ("property", r"^(пошкодження майн|пошкоджен\w* редакц|пошкоджені офіси|постраждалі офіси|руйнування і пошкодження|захоплення(,| та) (знищення та )?напади|захоплення, напади, обстріли редакц|знищення|пошкодження офісів|напади на офіси|пошкодження приміщень|пошкодження і напади|пошкодження та знищення)", "Пошкодження майна, редакцій, офісів медіа", "violation", "1"),
    ("obstruction", r"^перешкоджан", "Перешкоджання законній журналістській діяльності", "violation", "1"),
    ("censorship", r"^(цензура|використання темників|темники)", "Цензура, темники", "violation", "2"),
    ("access", r"^(доступ|інші випадки обмеження доступу|обмеження доступу|недопуск)", "Доступ до інформації", "violation", "2"),
    ("censorship_other", r"^інші випадки цензури", "Інші випадки цензури, темників, обмеження доступу", "violation", "2"),
    ("political", r"^політичний тиск", "Політичний тиск", "violation", "3"),
    ("economic", r"^економічний тиск", "Економічний тиск", "violation", "3"),
    ("surveillance", r"^стеження", "Стеження за журналістами", "violation", "3"),
    ("indirect_other", r"^інші (види|випадки) непрямого тиску", "Інші випадки непрямого тиску", "violation", "3"),
    ("cyber", r"^(кібер|ddos|блокування веб)", "Кібератаки, кіберзлочини", "violation", "4"),
    ("internet_other", r"^інші (види|випадки) інтернет", "Інші випадки інтернет-тиску", "violation", "4"),
    ("secrecy", r"^(порушення журналістської таємниці|допити)", "Порушення журналістської таємниці, допити", "violation", "5"),
    ("searches", r"^(обшуки?|протиправні обшуки)", "Протиправні обшуки", "violation", "5"),
    ("lawsuits", r"^(зловживання (судовими )?позовами|(судові )?позови (та заяви )?(до|проти) |судові позови до змі та журналістів|судові позови та заяви проти)", "Зловживання позовами проти медіа", "violation", "5"),
    ("sanctions", r"^(протиправне застосування арешту|арешт майна)", "Протиправне застосування арешту, інших санкцій", "violation", "5"),
    ("legal_other", r"^інші (види|випадки) юридичного тиску", "Інші випадки юридичного тиску", "violation", "5"),
    ("tv_towers", r"^обстріли? (та захоплення )?телевеж", "Обстріли і захоплення телевеж", "violation", "war"),
    ("broadcast_off", r"^(вимкнення|відключення) українського мовлення", "Вимкнення українського мовлення", "violation", "war"),
    ("media_closed", r"^(медіа, (які|що) припинили|медіа, про припинення|закриті медіа|закриття медіа|припинення роботи медіа)", "Закриття медіа внаслідок війни", "violation", "war"),
    ("internet_block", r"^блокування (інтернет|доступу)", "Блокування інтернет-доступу до медіа", "violation", "war"),
    ("propaganda", r"^(трансляція|поширення) (своєї |російської )?пропаганди", "Трансляція російської пропаганди", "violation", "war"),
    ("reaction_auth", r"^(реакція|реакцій) влад[иі]", "Реакція влади на порушення свободи слова", "protection", "6"),
    ("reaction_comm", r"^(реакція|реація|реакції) журналістськ", "Реакція журналістської спільноти", "protection", "6"),
    ("suits_by_journ", r"^(судові )?позови від", "Судові позови від журналістів", "protection", "6"),
    ("protection_other", r"^інші прояви захисту", "Інші прояви захисту свободи слова", "protection", "6"),
    ("updates", r"^нові ел\w*", "Нові елементи у справах минулих періодів", "update", "legacy"),
    ("gongadze", r"^справа гонгадзе", "Справа Гонгадзе (нові елементи)", "update", "legacy"),
    ("crimea", r"^крим\b", "Крим (окупована територія)", "territory", "territory"),
    ("occupied", r"(окупован|днр|лнр|ордло)", "Окуповані території Донецької і Луганської областей", "territory", "territory"),
]
GROUP_RE = re.compile(
    r"^(злочини (рф|росії|росіі)|злочини росії проти|фізична агресія|цензура[.,]? ?(темники[,.]? )?доступ до інформації|цензура, темники, доступ до інформації|"
    r"непрямий тиск|інтернет-тиск|юридичний тиск|захист свободи слова|порушення, не пов’язані з російською|"
    r"російські злочини проти медіа|ситуація зі свободою слова)", re.I)
HEADER_RE = re.compile(r"^(?P<name>[^\d\n][^\n]{1,140}?)\s+[–—-]\s*(?P<n>\d{1,3})\s*\.?\s*$")
HEADER_RE3 = re.compile(r"^(?P<name>Медіа[^–—\n]{5,140}?)\s+[–—]\s*(?P<n>\d{1,3})\.\s")
HEADER_RE2 = re.compile(r"^(?P<name>[^\d\n][^\n]{1,140}?)\s*[–—-]\s*(?P<n>\d{1,3})\s*\.?\s*$")


def norm_cat(name):
    n = re.sub(r"\[/?[a-z]+\]", "", name).strip().strip("*").strip().lower()
    n = re.sub(r"\s+", " ", n)
    for key, rx, label, kind, mcat in CATS:
        if re.search(rx, n):
            return key, label, kind, mcat
    return None, None, None, None


def side_of_group(g):
    if not g:
        return None
    g = g.lower()
    if g.startswith("злочини") or g.startswith("російські злочини"):
        return "ru"
    if g.startswith("захист"):
        return "protection"
    return "ua"


def find_headers(text):
    lines = text.split("\n")
    out = []
    group = None
    cur = None
    for idx, line in enumerate(lines):
        s = line.strip()
        if not s:
            continue
        mg0 = HEADER_RE2.match(s)
        in_ru = side_of_group(group) == "ru"
        if GROUP_RE.match(s) and len(s) < 90 and not (mg0 and (not mg0.group("name").isupper() or (in_ru and not GROUP_RE.match(s).group(0).lower().startswith("злочин")))):
            mg = mg0
            group = mg.group("name").strip() if mg else s
            cur = None
            if mg:
                out.append({"line": idx, "original": group, "count": int(mg.group("n")), "key": "group_total",
                            "normalized": "Підсумок групи", "kind": "group_total", "method_cat": None,
                            "group": group, "side_by_group": side_of_group(group), "fragment": s, "items": []})
            continue
        m = HEADER_RE2.match(s) or HEADER_RE3.match(s)
        if m and len(m.group("name")) < 140:
            key, label, kind, mcat = norm_cat(m.group("name"))
            if key:
                if key == "crimea" and group is None:
                    pass
                cur = {"line": idx, "original": m.group("name").strip(), "count": int(m.group("n")),
                       "key": key, "normalized": label, "kind": kind, "method_cat": mcat,
                       "group": group, "side_by_group": side_of_group(group), "fragment": s,
                       "items": []}
                out.append(cur)
                continue
            elif len(m.group("name")) < 80 and not re.search(r"[.:;,]$", m.group("name")):
                out.append({"line": idx, "original": m.group("name").strip(), "count": int(m.group("n")),
                            "key": None, "normalized": None, "kind": "unknown", "group": group,
                            "side_by_group": side_of_group(group), "fragment": s, "items": []})
                cur = out[-1]
                continue
        mi = re.match(r"^(\d{1,3})\s*\.\s*(?=\S)", s)
        if mi and cur is not None and not re.match(r"^\d{1,2}\.\d{1,2}\.", s):
            cur["items"].append(int(mi.group(1)))
            nxt = lines[idx + 1].strip() if idx + 1 < len(lines) else ""
            md = re.match(r"^(\d{2}\.\d{2}\.\d{4})", nxt)
            cur.setdefault("item_rows", []).append({"n": int(mi.group(1)), "title": re.sub(r"^\d{1,3}\s*\.\s*", "", s)[:300],
                                                     "date": md.group(1) if md else None, "line": idx})
    for h in out:
        it = h["items"]
        h["items_count"] = len(it)
        h["items_max"] = max(it) if it else 0
        h["items_seq_ok"] = it == list(range(1, len(it) + 1)) if it else None
        h.setdefault("item_rows", [])
        del h["items"]
    return out


# ---------- загальні показники ----------

TOTAL_PATTERNS = [
    r"зафіксува\w*\s+(?:[^\d\s.–—]+\s+){0,7}?" + NUM_RE + r"\s+(?:випад\w*\s+)?порушен\w*\s+(?:свободи слова|прав журналістів)",
    r"(?:^|\n)" + NUM_RE + r"\s+випад\w*\s+порушен\w*\s+свободи слова\s+зафіксува",
    r"(?:було|загалом|всього)\s+(?:відзначено|зафіксовано|зареєстровано)\s+" + NUM_RE + r"\s+(?:випад\w*\s+)?порушен\w*\s+(?:прав журналістів|свободи слова)",
    r"кількість порушень свободи слова[^.–—]{0,40}[–—]\s*" + NUM_RE + r"\s+випад",
    r"зафіксува\w*\s+(?:[^\d\s.–—]+\s+){0,6}?" + NUM_RE + r"\s+злочин\w*\s+(?:в Україні|проти свободи слова)",
    r"(?:^|\n)" + NUM_RE + r"\s+злочин\w*\s+проти свободи слова\s+в Україні\s+зафіксува",
]
CUMULATIVE_RE = re.compile(r"(з початку (?:року|20\d\d|повномасштабн|вторгнення)|за (?:\w+ )?місяц\w* 20\d\d|загалом з|за рік|протягом року|у 20\d\d році)[^.]{0,80}$", re.I)
RU_PATTERNS = [
    r"[Зз]\s+них\s+" + NUM_RE + r"\s+(?:вчинила|скоїла)\s+(?:росія|Росія)",
    r"[Зз]\s+них\s+" + NUM_RE + r"\s+випад\w*,\s+які вчинила Росія",
    r"лише\s+" + NUM_RE + r"\s+випад\w*,\s+які вчинила Росія",
    r"ІМІ зафіксував\s+" + NUM_RE + r"\s+злочин\w*,\s+які скоїла росія",
    r"" + NUM_RE + r"\s+(?:з|із)\s+них\s+(?:були\s+)?пов[’'ʼ]язан\w*\s+(?:з|із)\s+(?:російською\s+)?агресі",
    r"[Зз]\s+них\s+" + NUM_RE + r"\s+вчинила\s+Росія",
    r"[Зз]\s+них\s+" + NUM_RE + r"\s+(?:—|–|-)?\s*злочин\w* Росії",
    r"з яких\s+" + NUM_RE + r"\s+(?:—|–|-)\s+злочини Росії",
    r"ІМІ зафіксував\s+" + NUM_RE + r"\s+злочин\w*\s+проти медіа та журналістів,\s+які скоїла Росія",
    r"" + NUM_RE + r"\s+(?:з|із)\s+них\s+становили\s+російські злочини",
    r"Серед російських злочинів(?:\s+у\s+\S+\s+\d{4}\s+року)?\s+[–—-]\s+" + NUM_RE + r"\s+випад",
    r"російські злочини\s+[–—-]\s+" + NUM_RE + r"\s+випад",
    r":\s*" + NUM_RE + r"\s+пов[’'ʼ]язан\w*\s+з\s+агресією РФ",
]
UA_PATTERNS = [
    r"Водночас ІМІ зафіксував\s+" + NUM_RE + r"\s+(?:випад\w*\s+)?порушен\w*\s+свободи слова,\s+за які відповідальн",
    r"ще\s+" + NUM_RE + r"\s*(?:—|–|-)\s*(?:це\s+)?(?:порушення|із діями)",
    r"ще\s+" + NUM_RE + r"\s*(?:—|–|-)\s*з тиском",
    r"а\s+" + NUM_RE + r"\s*(?:—|–|-)\s*це порушення, за які відповідальні",
]


def sentence_around(text, start, end, pad=220):
    a = max(0, start - pad)
    b = min(len(text), end + pad)
    frag = text[a:b]
    # обрізаємо до меж речень
    left = max(frag.rfind(". ", 0, start - a), frag.rfind("\n", 0, start - a))
    frag2 = frag[left + 1:] if left >= 0 else frag
    rel_end = end - a - (left + 1 if left >= 0 else 0)
    m = re.search(r"[.!?\n]", frag2[rel_end:])
    if m:
        frag2 = frag2[:rel_end + m.start() + 1]
    return frag2.strip().replace("\n", " ")


def first_match(patterns, text, limit=None):
    zone = text[:limit] if limit else text
    best = None
    for p in patterns:
        for m in re.finditer(p, zone, re.I):
            if CUMULATIVE_RE.search(zone[max(0, m.start() - 120):m.start()]):
                continue
            sent_start = max(zone.rfind(". ", 0, m.start()), zone.rfind("\n", 0, m.start()))
            if re.search(r"Крим|окупован|ОРДЛО|ДНР|ЛНР", zone[sent_start + 1:m.start()]):
                continue
            tail = re.split(r"[.!?\n]", zone[m.end():m.end() + 200])[0]
            if patterns is TOTAL_PATTERNS and re.search(r"Крим|окупован|ДНР|ЛНР|вибор|карантин|за які відповідальн|які скоїла росія", tail, re.I):
                continue
            if patterns is TOTAL_PATTERNS and re.search(r"Водночас\s*$", zone[max(0, m.start() - 40):m.start()]):
                continue
            g = [x for x in m.groups() if x][0]
            v = num(g)
            if v is None:
                continue
            if best is None or m.start() < best[1]:
                best = (v, m.start(), m.end(), p)
            break
    if not best:
        return None
    v, s, e, p = best
    return {"value": v, "fragment": sentence_around(zone, s, e), "pos": s}


NOTE_RE = re.compile(r"^(доповнено|оновлено|виправлено|upd|оновлення|оновлено:|примітка|\*)[^\n]{0,400}", re.I | re.M)


def notes_of(text):
    out = []
    for m in NOTE_RE.finditer(text[:6000]):
        s = m.group(0).strip()
        if len(s) > 12:
            out.append(s)
    return out


def correction_flag(title):
    tl = (title or "").lower()
    for w in ("оновлено", "виправлено", "доповнено"):
        if w in tl:
            return w
    return None


def regions_of(text):
    m = re.search(r"Порушення (?:сталися|зафіксовано|свободи слова ІМІ зафіксував)[^\n]{0,40}?у\s+(\d+|[а-яії’']+)\s+(?:регіон|област)", text)
    return m.group(0) if m else None


def main():
    inv = {i["url"]: i for i in json.loads((DATA / "inventory.json").read_text(encoding="utf-8"))["items"]}
    docs = json.loads((DATA / "documents.json").read_text(encoding="utf-8"))
    ov_path = ROOT / "tools" / "overrides.json"
    overrides = json.loads(ov_path.read_text(encoding="utf-8")) if ov_path.exists() else {}
    out = []
    for d in docs:
        u = d["url"]
        it = inv.get(u, {})
        title = re.sub(r"[\u00a0\s]+", " ", d.get("title") or it.get("title") or "").strip()
        text = d.get("text") or ""
        pub = d.get("visible_date") or it.get("listing_datetime")
        typ, sub = classify(title, text)
        ov = overrides.get(u, {})
        typ = ov.get("type", typ)
        sub = ov.get("subtype", sub)
        y, m = period_from_title(title, pub)
        if "year" in ov:
            y, m = ov["year"], ov.get("month")
        rec = {
            "url": u, "wp_id": d.get("wp_id"), "title": title, "type": typ, "subtype": sub,
            "year": y, "month": m, "published": pub, "modified": d.get("modified"),
            "listing_datetime": it.get("listing_datetime"), "listing_page": it.get("listing_page"),
            "lang": "uk", "en_url": next((a["href"] for a in d.get("alternates", []) if a.get("hreflang") == "en"), None),
            "translated_icon": d.get("translated_icon") or it.get("translated_icon"),
            "text_len": len(text), "og_description": d.get("og_description"),
            "correction_in_title": correction_flag(title), "notes": notes_of(text),
            "images": d.get("images", []), "og_image": d.get("og_image"),
            "links_external": [l for l in d.get("links", []) if "imi.org.ua" not in l["href"]][:200],
            "links_internal": [l for l in d.get("links", []) if "imi.org.ua" in l["href"]][:400],
            "override": ov or None,
        }
        if typ in ("monthly_report", "annual_report", "quarterly_report", "interim_report", "historical_report", "related_publication"):
            lim = 4000 if typ == "monthly_report" else 6000
            rec["total_stated"] = first_match(TOTAL_PATTERNS, text, lim)
            rec["ru_stated"] = first_match(RU_PATTERNS, text, lim)
            rec["ua_stated"] = first_match(UA_PATTERNS, text, lim)
            rec["headers"] = find_headers(text)
            rec["regions_fragment"] = regions_of(text)
        if typ == "russian_crimes_monitoring":
            mm = re.search(r"(\d{3,4})\s+(?:[а-яіїєґ’]+\s+)?злочин", title or "")
            rec["rc_total_title"] = int(mm.group(1)) if mm else None
            rec["rc_first_para"] = text[:600]
        out.append(rec)
    (DATA / "extracted.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    c = Counter(r["type"] for r in out)
    print(dict(c))


if __name__ == "__main__":
    main()
