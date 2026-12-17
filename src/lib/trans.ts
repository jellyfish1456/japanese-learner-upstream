import { useEffect, useSyncExternalStore } from "react";
import type { SpeechLang } from "./speech";

/**
 * D / J buttons: the German of every Japanese sentence and the Japanese of every German one.
 * `ja-de.json` / `de-ja.json` (src/data/trans): transKey(sentence) → translation. "" = the original
 * is not a meaningful sentence, so there is no button. Japanese values carry their readings as
 * [漢字|かんじ]. Loaded on the first sentence of that language.
 */
export function transKey(lang: SpeechLang, text: string): string {
  return lang === "ja"
    ? text.replace(/《[^》]*》/g, "").replace(/[\s|【】。、！？!?.,，「」『』…・]/g, "")
    : text.replace(/[|.,!?…„“"»«;:]/g, "").replace(/\s+/g, " ").trim();
}

/** exact text first: 「元気？」 (Wie geht's?) is not the word 元気 (gesund) although both have the same key */
export const lookup = (map: Record<string, string>, lang: SpeechLang, text: string): string | undefined =>
  map[text.trim()] ?? map[transKey(lang, text)];

const maps: Partial<Record<SpeechLang, Record<string, string>>> = {};
const loading: Partial<Record<SpeechLang, Promise<void>>> = {};
const subs = new Set<() => void>();

export function loadTrans(lang: SpeechLang): Promise<void> {
  return (loading[lang] ??= (lang === "ja" ? import("../data/trans/ja-de.json") : import("../data/trans/de-ja.json"))
    .then((m) => {
      maps[lang] = m.default as Record<string, string>;
      subs.forEach((f) => f());
    })
    .catch(() => {
      delete loading[lang]; // offline before it was cached → try again at the next sentence
    }));
}

/** translation of a sentence into the other language, "" while loading or if there is none */
export function useTrans(lang: SpeechLang, text: string, enabled: boolean): string {
  const map = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => maps[lang],
  );
  useEffect(() => {
    if (enabled) loadTrans(lang);
  }, [lang, enabled]);
  return (enabled && map && lookup(map, lang, text)) || "";
}

const RUBY = /\[([^|\]]+)\|([^\]]+)\]/g;
/** [漢字|かんじ] → 漢字 */
export const transPlain = (t: string) => t.replace(RUBY, "$1");
/** split into plain parts and parts with a reading */
export function transParts(t: string): { text: string; reading?: string }[] {
  const out: { text: string; reading?: string }[] = [];
  let last = 0;
  for (const m of t.matchAll(RUBY)) {
    if (m.index > last) out.push({ text: t.slice(last, m.index) });
    out.push({ text: m[1], reading: m[2] });
    last = m.index + m[0].length;
  }
  if (last < t.length) out.push({ text: t.slice(last) });
  return out;
}
