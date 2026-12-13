"""Add furigana (ruby HTML) for scripts/furigana/texts.json into src/lib/furigana-map.json.
Every collected sentence is (re)generated — the analyzer is more accurate than the
older map entries. Other keys in the map (vocab cards, articles) are left untouched.
Requires: pip install fugashi unidic-lite
"""
import json
import os
import re

import fugashi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MAP = os.path.join(ROOT, "src", "lib", "furigana-map.json")
TEXTS = os.path.join(ROOT, "scripts", "furigana", "texts.json")
KANJI = re.compile(r"[㐀-䶿一-鿿豈-﫿々]")
tagger = fugashi.Tagger()


def hira(s):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


# Readings learners expect where the analyzer picks a rarer one.
OVERRIDE = {"私": "わたし", "明日": "あした", "日本": "にほん", "日本語": "にほんご"}
POST = [
    (re.compile(r"<ruby>(.)曜<rt>([^<]+)よう</rt></ruby><ruby>日<rt>ひ</rt></ruby>"), r"<ruby>\1曜日<rt>\2ようび</rt></ruby>"),
    (re.compile(r"<ruby>何<rt>なん</rt></ruby>(?=[をがかもへ])"), "<ruby>何<rt>なに</rt></ruby>"),
    (re.compile(r"<ruby>言<rt>ゆ</rt></ruby>"), "<ruby>言<rt>い</rt></ruby>"),
    # 来る read as 文語「きたる」 when the text starts with it (e.g. the block 「来ることを」)
    (re.compile(r"<ruby>来<rt>きた</rt></ruby>(?=る)"), "<ruby>来<rt>く</rt></ruby>"),
    (re.compile(r"<ruby>中<rt>なか</rt></ruby>（(じゅう|ちゅう)）"), r"<ruby>中<rt>\1</rt></ruby>（\1）"),
    (re.compile(r"<ruby>一<rt>いち</rt></ruby><ruby>日<rt>にち</rt></ruby><ruby>中<rt>ちゅう</rt></ruby>"), "<ruby>一日中<rt>いちにちじゅう</rt></ruby>"),
    # scene phrases (2026-12-12): unidic picks literary / wrong readings
    (re.compile(r"<ruby>何時<rt>いつ</rt></ruby>"), "<ruby>何時<rt>なんじ</rt></ruby>"),
    (re.compile(r"(?<=い)<ruby>一日<rt>ついたち</rt></ruby>"), "<ruby>一日<rt>いちにち</rt></ruby>"),
    (re.compile(r"<ruby>辛<rt>つら</rt></ruby>さ"), "<ruby>辛<rt>から</rt></ruby>さ"),
    (re.compile(r"<ruby>十<rt>じゅう</rt></ruby><ruby>分<rt>ふん</rt></ruby>"), "<ruby>十分<rt>じゅっぷん</rt></ruby>"),
    (re.compile(r"(?<=<rt>だいひょう</rt></ruby>)<ruby>処<rt>ところ</rt></ruby>"), "<ruby>処<rt>しょ</rt></ruby>"),
    (re.compile(r"<ruby>一<rt>いち</rt></ruby><ruby>週間<rt>しゅうかん</rt></ruby>"), "<ruby>一週間<rt>いっしゅうかん</rt></ruby>"),
    (re.compile(r"<ruby>何<rt>なん</rt></ruby>(?=する)"), "<ruby>何<rt>なに</rt></ruby>"),
    # ついたち only after a month (「四月一日」); otherwise 一日 = いちにち (「一日三回」, 2026-12-13)
    (re.compile(r"(?<!がつ</rt></ruby>)(?<!月)<ruby>一日<rt>ついたち</rt></ruby>"), "<ruby>一日<rt>いちにち</rt></ruby>"),
]


def ruby_word(surface, reading):
    """Put the reading only over the kanji part, keeping okurigana outside the ruby."""
    reading = OVERRIDE.get(surface, reading)
    if not KANJI.search(surface) or not reading:
        return esc(surface)
    # strip shared kana prefix/suffix
    pre = 0
    while pre < len(surface) and pre < len(reading) and not KANJI.match(surface[pre]) and hira(surface[pre]) == reading[pre]:
        pre += 1
    suf = 0
    while (suf < len(surface) - pre and suf < len(reading) - pre and not KANJI.match(surface[-1 - suf])
           and hira(surface[-1 - suf]) == reading[-1 - suf]):
        suf += 1
    core = surface[pre:len(surface) - suf]
    core_r = reading[pre:len(reading) - suf]
    if not core_r or core_r == hira(core):
        return esc(surface)
    return esc(surface[:pre]) + f"<ruby>{esc(core)}<rt>{core_r}</rt></ruby>" + esc(surface[len(surface) - suf:])


def furigana(text):
    out = []
    for w in tagger(text):
        kana = getattr(w.feature, "kana", None) or ""
        if kana == "*":
            kana = ""
        out.append(ruby_word(w.surface, hira(kana)))
        if w.white_space:
            out.append(w.white_space)
    html = "".join(out)
    for pat, rep in POST:
        html = pat.sub(rep, html)
    return html


READINGS = os.path.join(ROOT, "scripts", "furigana", "readings.json")
readings = json.load(open(READINGS, encoding="utf-8")) if os.path.exists(READINGS) else {}
fmap = json.load(open(MAP, encoding="utf-8"))
texts = json.load(open(TEXTS, encoding="utf-8"))
added = changed = 0
for t in texts:
    if not KANJI.search(t):
        continue
    html = ruby_word(t, readings[t]) if t in readings else furigana(t)
    if t not in fmap:
        added += 1
    elif fmap[t] != html:
        changed += 1
    fmap[t] = html
json.dump(fmap, open(MAP, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"added {added}, updated {changed}; map now {len(fmap)}")
