"""Readings of number + counter (3日 みっか, 六本 ろっぽん, 四時 よじ …). The morphological analyser reads
number and counter separately (さん|ふん), which is wrong for learners, so generate.py asks here first."""
import re

DIGITS = {c: i for i, c in enumerate("〇一二三四五六七八九")}
DIGITS.update({c: i for i, c in enumerate("0123456789")})
DIGITS.update({c: i for i, c in enumerate("０１２３４５６７８９")})
NUM = re.compile(r"^[0-9０-９〇一二三四五六七八九十百千万億]+$")
ONES = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"]


def value(s):
    """Kanji or arabic numeral (also mixed, 1万5000) → int, None if not a plain number."""
    if not NUM.match(s):
        return None
    total = section = cur = 0
    for c in s:
        if c in DIGITS:
            cur = cur * 10 + DIGITS[c]
        elif c in "十百千":
            section += (cur or 1) * {"十": 10, "百": 100, "千": 1000}[c]
            cur = 0
        else:
            total += (section + cur or 1) * {"万": 10**4, "億": 10**8}[c]
            section = cur = 0
    return total + section + cur


def _below_10000(n):
    out = ""
    th, h, t, o = n // 1000, n // 100 % 10, n // 10 % 10, n % 10
    if th:
        out += {1: "せん", 3: "さんぜん", 8: "はっせん"}.get(th, ONES[th] + "せん")
    if h:
        out += {1: "ひゃく", 3: "さんびゃく", 6: "ろっぴゃく", 8: "はっぴゃく"}.get(h, ONES[h] + "ひゃく")
    if t:
        out += ("" if t == 1 else ONES[t]) + "じゅう"
    return out + ONES[o]


def number(n):
    if n == 0:
        return "ぜろ"
    out = ""
    if n >= 10**8:
        m = n // 10**8
        out += ("いっせん" if m == 1000 else _below_10000(m)) + "おく"
        n %= 10**8
    if n >= 10**4:
        m = n // 10**4
        out += ("いっせん" if m == 1000 else _below_10000(m)) + "まん"
        n %= 10**4
    return out + _below_10000(n)


DAYS = {2: "ふつか", 3: "みっか", 4: "よっか", 5: "いつか", 6: "むいか", 7: "なのか", 8: "ようか", 9: "ここのか",
        10: "とおか", 14: "じゅうよっか", 20: "はつか", 24: "にじゅうよっか"}
TSU = {1: "ひとつ", 2: "ふたつ", 3: "みっつ", 4: "よっつ", 5: "いつつ", 6: "むっつ", 7: "ななつ", 8: "やっつ", 9: "ここのつ"}
# last digit read differently
SPECIAL = {"時": {4: "よ", 7: "しち", 9: "く"}, "時間": {4: "よ", 7: "しち", 9: "く"}, "月": {4: "し", 7: "しち", 9: "く"},
           "円": {4: "よ"}, "年": {4: "よ"}, "年間": {4: "よ"}, "人": {4: "よ"}, "人前": {4: "よ"}}
PLAIN = {"時": "じ", "時間": "じかん", "月": "がつ", "円": "えん", "年": "ねん", "年間": "ねんかん", "人": "にん", "人前": "にんまえ",
         "度": "ど", "枚": "まい", "番": "ばん", "番目": "ばんめ", "番線": "ばんせん", "名": "めい", "倍": "ばい", "台": "だい", "号": "ごう",
         "号室": "ごうしつ", "割": "わり", "パーセント": "ぱーせんと", "位": "い", "秒": "びょう", "話": "わ"}
K = {"回": "かい", "回目": "かいめ", "個": "こ", "か月": "かげつ", "ヶ月": "かげつ", "カ月": "かげつ", "ケ月": "かげつ", "箇月": "かげつ",
     "カ国": "かこく", "ヶ国": "かこく", "か国": "かこく", "階": "かい", "曲": "きょく"}
ST = {"歳": "さい", "才": "さい", "週間": "しゅうかん", "社": "しゃ", "冊": "さつ", "点": "てん", "着": "ちゃく", "足": "そく", "頭": "とう",
      "世紀": "せいき", "席": "せき", "周": "しゅう", "通": "つう"}
# h-row: (plain, p-form, b-form); which digits take which
H = {"本": ("ほん", "ぽん", "ぼん"), "杯": ("はい", "ぱい", "ばい"), "匹": ("ひき", "ぴき", "びき")}
P = {"分": ("ふん", "ぷん"), "分間": ("ふんかん", "ぷんかん"), "泊": ("はく", "ぱく"), "歩": ("ほ", "ぽ")}
COUNTERS = {"日", "日間", "つ"} | set(PLAIN) | set(K) | set(ST) | set(H) | set(P)


def _gem(n, hundred):
    """number reading with the final いち/はち/じゅう(/ろく/ひゃく) turned into っ"""
    r = number(n)
    for end, to in [("いち", "いっ"), ("はち", "はっ"), ("じゅう", "じゅっ")] + ([("ろく", "ろっ"), ("ひゃく", "ひゃっ")] if hundred else []):
        if r.endswith(end):
            return r[: -len(end)] + to, True
    return r, False


def reading(num, counter, after_month=False, listed=False):
    """Reading of e.g. ("3", "日"), or None when there is no rule. listed = 「２、３日」(に、さんにち)."""
    if num == "何" or num == "数":
        pre = "なん" if num == "何" else "すう"
        if counter == "日":
            return pre + ("にち" if num == "何" else "じつ")
        if counter == "日間":
            return pre + ("にちかん" if num == "何" else "じつかん")
        if num == "数":
            return None
        for t in (PLAIN, K, ST):
            if counter in t:
                return pre + t[counter]
        if counter in H:
            return pre + H[counter][2]
        if counter in P:
            return pre + P[counter][1]
        return None
    n = value(num)
    if n is None or counter not in COUNTERS:
        return None
    if counter in ("日", "日間"):
        tail = "かん" if counter == "日間" else ""
        if listed:
            return number(n) + "にち" + tail
        if n == 1:
            return "ついたち" if after_month and not tail else "いちにち" + tail
        if n in DAYS:
            return DAYS[n] + tail
        r = number(n)
        r = r[:-2] + "しち" if n % 10 == 7 else r[:-3] + "く" if n % 10 == 9 else r
        return r + "にち" + tail
    if counter == "つ":
        return TSU.get(n)
    if counter == "人" and n in (1, 2):
        return {1: "ひとり", 2: "ふたり"}[n]
    if counter in ("歳", "才") and n == 20:
        return "はたち"
    if counter in PLAIN:
        sp = SPECIAL.get(counter, {}).get(n % 10)
        if counter == "パーセント":
            r = number(n)
            return (r[:-3] + "じゅっ" if r.endswith("じゅう") else r) + PLAIN[counter]
        return (number(n - n % 10) if n >= 10 else "") + sp + PLAIN[counter] if sp else number(n) + PLAIN[counter]
    if counter in K:
        if counter == "階" and n % 10 == 3:
            return number(n) + "がい"
        return _gem(n, True)[0] + K[counter]
    if counter in ST:
        return _gem(n, False)[0] + ST[counter]
    if counter in H:
        r, g = _gem(n, True)
        return r + H[counter][1 if g else 2 if n % 10 == 3 or r.endswith(("せん", "まん")) else 0]
    r, g = _gem(n, True)
    return r + P[counter][1 if g or n % 10 in (3, 4) or r.endswith(("せん", "まん")) else 0]


if __name__ == "__main__":
    for q, want in {"3日": "みっか", "5日": "いつか", "14日": "じゅうよっか", "17日": "じゅうしちにち", "19日": "じゅうくにち", "21日": "にじゅういちにち",
                    "六本": "ろっぽん", "三本": "さんぼん", "10分": "じゅっぷん", "三分": "さんぷん", "十五分": "じゅうごふん", "45分": "よんじゅうごふん",
                    "四時": "よじ", "七時": "しちじ", "九時": "くじ", "2000円": "にせんえん", "1500円": "せんごひゃくえん", "7万円": "ななまんえん",
                    "四人": "よにん", "11人": "じゅういちにん", "三階": "さんがい", "一階": "いっかい", "二十歳": "はたち", "三十歳": "さんじゅっさい",
                    "4月": "しがつ", "一週間": "いっしゅうかん", "二泊": "にはく", "三泊": "さんぱく", "何分": "なんぷん", "何日": "なんにち", "百人": "ひゃくにん",
                    "1万5000人": "いちまんごせんにん", "六か月": "ろっかげつ", "八百円": "はっぴゃくえん", "三千円": "さんぜんえん", "19分": "じゅうきゅうふん"}.items():
        m = re.match(r"([何0-9〇一二三四五六七八九十百千万]+)(.+)", q)
        got = reading(m[1], m[2])
        assert got == want, (q, got, want)
    print("ok")
