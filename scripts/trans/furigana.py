"""Readings for the Japanese in src/data/trans/de-ja.json: 漢字 → [漢字|かんじ].
Write new values in plain Japanese and run `npm run trans:furigana`. Values that already have
readings stay as they are (so hand corrections survive); `--all` redoes every one.
Requires: pip install fugashi unidic-lite
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts", "furigana"))
from generate import KANJI, furigana  # noqa: E402

FILE = os.path.join(ROOT, "src", "data", "trans", "de-ja.json")
MARK = re.compile(r"\[([^|\]]+)\|[^\]]+\]")
data = json.load(open(FILE, encoding="utf-8"))
n = 0
for k, v in data.items():
    if not KANJI.search(v) or ("[" in v and "--all" not in sys.argv):
        continue
    plain = MARK.sub(r"\1", v)
    lines = [html.unescape(re.sub(r"<ruby>(.*?)<rt>(.*?)</rt></ruby>", r"[\1|\2]", furigana(x))) if x else "" for x in plain.split("\n")]
    out = "\n".join(lines)
    assert MARK.sub(r"\1", out) == plain, (plain, out)
    data[k] = out
    n += 1
json.dump(data, open(FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=0, separators=(",", ":"))
print(f"readings added to {n} of {len(data)}")
