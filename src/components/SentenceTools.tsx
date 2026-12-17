import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { registerGermanEye, useHideGerman, useHideGermanEpoch } from "../lib/hideGerman";
import { SENT_STAR_EVENT, isSentenceStarred, plainSentence, toggleSentenceStar } from "../lib/sentenceStars";
import type { SpeechLang } from "../lib/speech";

const norm = (t: string) => t.replace(/[\s。、！？!?.,，「」『』…・]/g, "");

/** visible text of an element, without furigana (<rt>) and without the 🔊 tool group */
function plainOf(el: Node, skip: Element): string {
  let out = "";
  const walk = (n: Node) => {
    if (n === skip) return;
    if (n.nodeType === Node.TEXT_NODE) out += n.nodeValue ?? "";
    else if (n.nodeType === Node.ELEMENT_NODE && !["RT", "RP"].includes((n as Element).tagName)) n.childNodes.forEach(walk);
  };
  walk(el);
  return out;
}

/**
 * Elements that show exactly this sentence (so the 中文 next to it stays visible).
 * null = the sentence is loose text in the line → hide the whole line instead.
 */
function findTargets(container: Element, group: Element, sentence: string): Element[] | null {
  const S = norm(plainSentence(sentence));
  if (!S) return null;
  const direct = [...container.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && norm(n.nodeValue ?? "").length > 0);
  if (direct) return null;
  const hits: Element[] = [];
  const visit = (node: Element) => {
    for (const child of [...node.children]) {
      if (child === group) continue;
      const T = norm(plainOf(child, group));
      if (!T) continue;
      if (!child.contains(group) && (T === S || (S.includes(T) && T.length >= S.length * 0.6))) hits.push(child);
      else if (T.includes(S)) {
        const before = hits.length;
        if (child.children.length) visit(child);
        // the sentence is loose text inside this element (e.g. 「sein <span>A1</span>」) → hide the element
        const loose = [...child.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && norm(n.nodeValue ?? "").length > 0);
        if (hits.length === before && loose && !child.contains(group)) hits.push(child);
      }
    }
  };
  visit(container);
  return hits.length ? hits : null;
}

/**
 * 👁️ hide the foreign sentence (self-test against the 中文), toggled per sentence.
 * Hides only the element(s) showing this sentence (`.fl-hide-el`); if the sentence is loose
 * text in its line, hides the line (`.fl-hidden`, the 🔊 tools stay visible).
 */
export function EyeButton({ text, lang, keepShown = false }: { text: string; lang: SpeechLang; keepShown?: boolean }) {
  const btn = useRef<HTMLButtonElement | null>(null);
  // 一鍵遮住所有德文 decides until this eye is tapped; switching it again resets every eye
  const follows = lang === "de" && !keepShown;
  const hideAll = useHideGerman() && follows;
  const epoch = useHideGermanEpoch();
  const [own, setOwn] = useState<{ epoch: number; hidden: boolean } | null>(null);
  const hidden = own && (own.epoch === epoch || !follows) ? own.hidden : hideAll;
  useEffect(() => (follows ? registerGermanEye() : undefined), [follows]);
  useLayoutEffect(() => {
    // own ref, not one from SpeakButton: a parent's ref is still empty in the first layout effect
    const group = btn.current?.closest(".fl-keep");
    let parent = group?.parentElement ?? null;
    // climb past wrappers that hold nothing but the 🔊 tools, up to the element with the sentence
    const own = group?.textContent ?? "";
    while (parent && parent.parentElement && (parent.textContent ?? "").trim() === own.trim()) parent = parent.parentElement;
    if (!parent || !group || !hidden) return;
    // tools in their own row under the sentence (AI chat): go up to the box that has the sentence
    const S = norm(plainSentence(text));
    for (let p: HTMLElement | null = parent, i = 0; p && i < 3; p = p.parentElement, i++)
      if (norm(plainOf(p, group)).includes(S)) {
        parent = p;
        break;
      }
    const targets = findTargets(parent, group, text);
    const els = [...(targets ?? [parent]), ...parent.querySelectorAll("[data-hide-with]")];
    const cls = targets ? "fl-hide-el" : "fl-hidden";
    els.forEach((e) => e.classList.add(cls));
    return () => els.forEach((e) => e.classList.remove(cls));
  });
  return (
    <button
      ref={btn}
      onClick={(e) => {
        e.stopPropagation();
        setOwn({ epoch, hidden: !hidden });
      }}
      aria-label={hidden ? "顯示句子" : "隱藏句子"}
      title={hidden ? "顯示句子" : "隱藏句子，先自己想"}
      className={`p-1.5 rounded-full tap-active flex-shrink-0 ${hidden ? "text-blue-500 bg-blue-50 dark:bg-blue-900/30" : "text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"}`}
    >
      {hidden ? (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
        </svg>
      ) : (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )}
    </button>
  );
}

/** ☆/★ on any sentence → reviewed in ⭐ 我的星號句子 (/stars) */
export function SentenceStar({ text, lang }: { text: string; lang: SpeechLang }) {
  const [on, setOn] = useState(() => isSentenceStarred(lang, text));
  useEffect(() => {
    const sync = () => setOn(isSentenceStarred(lang, text));
    sync();
    window.addEventListener(SENT_STAR_EVENT, sync);
    return () => window.removeEventListener(SENT_STAR_EVENT, sync);
  }, [lang, text]);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        setOn(toggleSentenceStar(lang, text));
      }}
      aria-label={on ? "取消星號" : "加星號（之後複習）"}
      className={`w-9 h-9 text-2xl leading-none tap-active flex-shrink-0 ${on ? "text-amber-400" : "text-gray-300 dark:text-gray-600"}`}
    >
      {on ? "★" : "☆"}
    </button>
  );
}
