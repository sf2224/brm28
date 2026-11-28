#!/usr/bin/env python3
"""Розпізнає текст на інфографіці (tesseract, ukr+eng) для звірки з текстом звітів.
Результат: data/infographics_ocr.json. Файли зображень не змінюються."""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
TESS = os.environ.get("TESSDATA_PREFIX", "/tmp/tessdata")


def ocr(path):
    im = Image.open(ROOT / path)
    if getattr(im, "n_frames", 1) > 1:
        im.seek(0)
    im = im.convert("L")
    w, h = im.size
    if w < 1600:
        f = 1600 / w
        im = im.resize((int(w * f), int(h * f)), Image.LANCZOS)
    elif w > 2500:
        f = 2500 / w
        im = im.resize((int(w * f), int(h * f)), Image.LANCZOS)
    outs = []
    for variant in (im, ImageOps.invert(im)):
        with tempfile.NamedTemporaryFile(suffix=".png") as t:
            variant.save(t.name)
            r = subprocess.run(["tesseract", t.name, "-", "-l", "ukr+eng", "--psm", "3"],
                               capture_output=True, text=True, env={**os.environ, "TESSDATA_PREFIX": TESS})
            outs.append(r.stdout)
    return path, outs


if __name__ == "__main__":
    mm = json.loads((ROOT / "media-manifest.json").read_text(encoding="utf-8"))
    paths = [i["repo_path"] for i in mm["items"] if i.get("repo_path")]
    res = {}
    with ProcessPoolExecutor(max_workers=int(sys.argv[1]) if len(sys.argv) > 1 else 4) as ex:
        for n, (p, outs) in enumerate(ex.map(ocr, paths), 1):
            res[p] = {"normal": outs[0], "inverted": outs[1]}
            if n % 10 == 0:
                print(n, flush=True)
    (ROOT / "data" / "infographics_ocr.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print("готово", len(res))
