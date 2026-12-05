/** 五十音 data. Rows are laid out a-i-u-e-o; "" = empty cell in the chart. */
export interface Kana {
  h: string; // hiragana
  k: string; // katakana
  r: string; // romaji
}

const row = (h: string, k: string, r: string): (Kana | null)[] => {
  const hs = [...h];
  const ks = [...k];
  const rs = r.split(" ");
  return hs.map((c, i) => (c === "・" ? null : { h: c, k: ks[i], r: rs[i] }));
};

export const SEION: (Kana | null)[][] = [
  row("あいうえお", "アイウエオ", "a i u e o"),
  row("かきくけこ", "カキクケコ", "ka ki ku ke ko"),
  row("さしすせそ", "サシスセソ", "sa shi su se so"),
  row("たちつてと", "タチツテト", "ta chi tsu te to"),
  row("なにぬねの", "ナニヌネノ", "na ni nu ne no"),
  row("はひふへほ", "ハヒフヘホ", "ha hi fu he ho"),
  row("まみむめも", "マミムメモ", "ma mi mu me mo"),
  row("や・ゆ・よ", "ヤ・ユ・ヨ", "ya - yu - yo"),
  row("らりるれろ", "ラリルレロ", "ra ri ru re ro"),
  row("わ・・・を", "ワ・・・ヲ", "wa - - - wo"),
  row("ん・・・・", "ン・・・・", "n - - - -"),
];

export const DAKUON: (Kana | null)[][] = [
  row("がぎぐげご", "ガギグゲゴ", "ga gi gu ge go"),
  row("ざじずぜぞ", "ザジズゼゾ", "za ji zu ze zo"),
  row("だぢづでど", "ダヂヅデド", "da ji zu de do"),
  row("ばびぶべぼ", "バビブベボ", "ba bi bu be bo"),
  row("ぱぴぷぺぽ", "パピプペポ", "pa pi pu pe po"),
];

const yo = (base: string, kbase: string, r: string): Kana[] =>
  ["ゃ", "ゅ", "ょ"].map((s, i) => ({
    h: base + s,
    k: kbase + ["ャ", "ュ", "ョ"][i],
    r: r + ["a", "u", "o"][i],
  }));

export const YOUON: Kana[][] = [
  yo("き", "キ", "ky"),
  [{ h: "しゃ", k: "シャ", r: "sha" }, { h: "しゅ", k: "シュ", r: "shu" }, { h: "しょ", k: "ショ", r: "sho" }],
  [{ h: "ちゃ", k: "チャ", r: "cha" }, { h: "ちゅ", k: "チュ", r: "chu" }, { h: "ちょ", k: "チョ", r: "cho" }],
  yo("に", "ニ", "ny"),
  yo("ひ", "ヒ", "hy"),
  yo("み", "ミ", "my"),
  yo("り", "リ", "ry"),
  yo("ぎ", "ギ", "gy"),
  [{ h: "じゃ", k: "ジャ", r: "ja" }, { h: "じゅ", k: "ジュ", r: "ju" }, { h: "じょ", k: "ジョ", r: "jo" }],
  yo("び", "ビ", "by"),
  yo("ぴ", "ピ", "py"),
];

export type KanaSet = "seion" | "dakuon" | "youon";

export function kanaList(set: KanaSet): Kana[] {
  if (set === "seion") return SEION.flat().filter((x): x is Kana => !!x);
  if (set === "dakuon") return DAKUON.flat().filter((x): x is Kana => !!x);
  return YOUON.flat();
}

// ── progress: correct streak per character (≥2 = 已記住) ─────────────────────
const KEY = "jp-learner:kana";

export function loadKana(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function gradeKana(ch: string, ok: boolean): void {
  const p = loadKana();
  p[ch] = ok ? (p[ch] ?? 0) + 1 : 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
