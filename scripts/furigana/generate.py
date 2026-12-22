"""Add furigana (ruby HTML) for scripts/furigana/texts.json into src/lib/furigana-map.json.
Every collected sentence is (re)generated — the analyzer is more accurate than the
older map entries. Other keys in the map (vocab cards, articles) are left untouched.
Requires: pip install fugashi unidic-lite
"""
import json
import os
import re

import fugashi

import numbers_ja as numbers
import phrases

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
    (re.compile(r"(?<!がつ</rt></ruby>)(?<!まいつき</rt></ruby>)(?<!月)<ruby>一日<rt>ついたち</rt></ruby>"), "<ruby>一日<rt>いちにち</rt></ruby>"),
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


def text_after(words, i):
    return "".join(x.surface for x in words[i:])


def rubies(words, before=""):
    """Analyser words → ruby html, with number + counter read as one unit: 3日 みっか, 六本 ろっぽん."""
    out = []
    i = 0
    while i < len(words):
        w = words[i]
        k = i
        while k < len(words) and (numbers.NUM.match(words[k].surface) or (k == i and words[k].surface in "何数")):
            k += 1
            if words[k - 1].surface in "何数":
                break
        if i < k < len(words):
            num = "".join(x.surface for x in words[i:k])
            best = None
            for m in (2, 1):  # longest counter first: か|月, 番|線, 回|目
                c = "".join(x.surface for x in words[k:k + m])
                if len(words[k:k + m]) == m and c in numbers.COUNTERS:
                    best = (m, c)
                    break
            rest = text_after(words, k + (best[0] if best else 0))
            fraction = best and best[1] == "分" and re.match(r"の[一二三四五六七八九0-9]", rest)
            if best and not fraction:
                prev = before + "".join(x.surface for x in words[:i])
                r = numbers.reading(num, best[1], prev.endswith("月"), bool(re.search(r"[0-9０-９一二三四五六七八九]、$", prev)))
                if r:
                    tail = best[1] if best[1] == "パーセント" else ""  # katakana needs no ruby
                    r = r[:-len(tail)] if tail else r
                    out.append(f"<ruby>{num}{'' if tail else best[1]}<rt>{r}</rt></ruby>{tail}" + "")
                    i = k + best[0]
                    continue
        kana = getattr(w.feature, "kana", None) or ""
        if kana == "*":
            kana = ""
        out.append(ruby_word(w.surface, hira(kana)))
        i += 1
    return "".join(out)


# Chinese explanations in grammar cards 「もらう（得到）」 get no Japanese readings (到 いたる was shown until
# 2026-12-22). Keep in step with NOTE in scripts/ja-audio/collect.ts, which leaves them unspoken.
NOTE = re.compile(r"((?<!残業)(?<!医療)（(?!＝|人・物|兄・弟|姉・妹|男性|笑|\d+分)[^）ぁ-んァ-ヶ]*[一-鿿][^）ぁ-んァ-ヶ]*）)")


def furigana(text):
    """Ruby html for a sentence, Chinese notes left plain."""
    return "".join(esc(x) if i % 2 else furigana_ja(x) for i, x in enumerate(NOTE.split(text)) if x)


def furigana_ja(text):
    """【】 marks the grammar point and often cuts a word (寒【くなる】 was read かん until 2026-12-22):
    read the sentence without the brackets, then put them back."""
    if "【" not in text:
        return furigana_plain(text)
    marks, plain = {}, ""
    for c in text:
        if c in "【】":
            marks[len(plain)] = marks.get(len(plain), "") + c
        else:
            plain += c
    out, n = "", 0
    for tok in re.findall(r"<ruby>.*?</ruby>|&[a-z]+;|.", furigana_plain(plain), re.S):
        size = len(re.match(r"<ruby>(.*?)<rt>", tok)[1]) if tok.startswith("<ruby>") else 1
        out += marks.pop(n, "")
        if any(n < k < n + size for k in marks):  # a bracket inside one reading: keep the text as it is cut
            return furigana_plain(text)
        out += tok
        n += size
    return out + marks.pop(n, "")


def furigana_plain(text):
    """Its plain text is always exactly `text` (also spaces)."""
    words, pos = [], 0
    for w in tagger(text):
        at = text.index(w.surface, pos)
        words.append((at, at + len(w.surface), w))
        pos = at + len(w.surface)
    fixed = phrases.find(text)
    out, pos = "", 0
    for a, b, r in fixed + [(len(text), len(text), "")]:
        # analyser words between two fixed spans; a word cut by a span is analysed again on its own
        inside = [(s, e, w) for s, e, w in words if s >= pos and e <= a]
        p = pos
        run = []
        for s, e, w in inside + [(a, a, None)]:
            if s > p:
                if run:
                    out += rubies(run, text[:pos])
                    run = []
                gap = text[p:s]
                core = gap.strip()
                lead = gap[:len(gap) - len(gap.lstrip())]
                out += gap if not core else lead + rubies(list(tagger(core)), text[:p]) + gap[len(lead) + len(core):]
            if w:
                run.append(w)
            p = max(p, e)
        if run:
            out += rubies(run, text[:pos])
        if r:
            out += ruby_word(text[a:b], r)
        pos = b
    for pat, rep in POST:
        out = pat.sub(rep, out)
    return out


READINGS = os.path.join(ROOT, "scripts", "furigana", "readings.json")
readings = json.load(open(READINGS, encoding="utf-8"))


def card_ruby(word, reading):
    """A vocab word with the reading printed on its card, or None if the two don't line up."""
    parts = re.findall(r"[一-鿿々]+|[^一-鿿々]+", word)
    m = re.fullmatch("".join("(.+?)" if KANJI.search(x) else re.escape(hira(x)) for x in parts), reading)
    if not m:
        return None
    got = iter(m.groups())
    return "".join(f"<ruby>{x}<rt>{next(got)}</rt></ruby>" if KANJI.search(x) else x for x in parts)


if __name__ == "__main__":
    fmap = json.load(open(MAP, encoding="utf-8"))
    texts = json.load(open(TEXTS, encoding="utf-8"))
    added = changed = 0
    for t in texts:
        if not KANJI.search(t):
            continue
        html = (card_ruby(t, readings[t]) if t in readings else None) or furigana(t)
        if t not in fmap:
            added += 1
        elif fmap[t] != html:
            changed += 1
        fmap[t] = html
    json.dump(fmap, open(MAP, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"added {added}, updated {changed}; map now {len(fmap)}")
