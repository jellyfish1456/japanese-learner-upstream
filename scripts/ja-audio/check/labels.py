"""What a clip should sound like: furigana-map ruby → phonetic kana (particles は→わ / へ→え / を→お,
long vowels as ー, ず=づ, じ=ぢ), with the origin of every kana kept so a difference can be traced to a word."""
import html
import re

RUBY = re.compile(r"<ruby>([^<]*)<rt>([^<]*)</rt></ruby>")
VOW = {}
for row, v in [("あかさたなはまやらわがざだばぱゃぁ", "あ"), ("いきしちにひみりぎじぢびぴぃ", "い"), ("うくすつぬふむゆるぐずづぶぷゅぅゔ", "う"),
               ("えけせてねへめれげぜでべぺぇ", "え"), ("おこそとのほもよろをごぞどぼぽょぉ", "お")]:
    for c in row:
        VOW[c] = v
SAME = {"を": "お", "づ": "ず", "ぢ": "じ", "ゔ": "ぶ"}
KANA = set("あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわんがぎぐげござじずぜぞだでどばびぶべぼぱぴぷぺぽゃゅょっぁぃぅぇぉー")


def hira(s):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def label(text, ruby_html, tagger):
    """→ (phonetic kana list, origin list) or None if something in it has no kana (digits, latin)."""
    drop = re.compile(r"[【】|～〜~①-⑩＋+→⇒=＝⇔↔／/\s]|（\d{4}-\d{4}）|(?<![A-Za-z])[VNAB][0-9１２]?(?![A-Za-z])")
    text, ruby_html = drop.sub("", text), re.sub(r"(<[^>]*>)|" + drop.pattern, lambda m: m[1] or "", ruby_html)
    particle, pos = {}, 0
    for w in tagger(text):
        s = text.find(w.surface, pos)
        if s < 0:
            return None
        pos = s + len(w.surface)
        if w.feature.pos1 == "助詞" and w.surface in ("は", "へ"):
            particle[s] = "わ" if w.surface == "は" else "え"
        if w.surface in ("こんにちは", "こんばんは", "では", "または", "あるいは", "それでは"):
            particle[pos - 1] = "わ"
    segs, last, off = [], 0, 0  # (kana, origin word)
    for m in RUBY.finditer(ruby_html):
        segs.append((html.unescape(ruby_html[last:m.start()]), None))
        segs.append((m[2], html.unescape(m[1])))
        last = m.end()
    segs.append((html.unescape(ruby_html[last:]), None))
    out, org = [], []
    for s, base in segs:
        for i, c in enumerate(hira(s)):
            if base is None and off + i in particle:
                c = particle[off + i]
            c = SAME.get(c, c)
            if c in KANA:
                prev = VOW.get(out[-1], out[-1]) if out else ""
                if prev == "ー":
                    prev = next((VOW.get(x, "") for x in reversed(out) if x != "ー"), "")
                same_word = org and (org[-1][1] == id(s) or base is None)
                if same_word and (c == prev or (c == "う" and prev == "お") or (c == "い" and prev == "え")) and c in "あいうえお":
                    c = "ー"
                out.append(c)
                org.append((base or c, id(s)))
            elif re.match(r"[0-9０-９A-Za-zＡ-Ｚａ-ｚ一-鿿%℃＝=]", c):
                return None
        off += len(base) if base is not None else len(s)
    return out, [o[0] for o in org]
