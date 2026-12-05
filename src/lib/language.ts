import { useSyncExternalStore } from "react";

export type Lang = "ja" | "de";

const KEY = "jp-learner:language";
const EVT = "jp-learner:language-change";

export const LANG_META: Record<Lang, { flag: string; label: string; title: string }> = {
  ja: { flag: "🇯🇵", label: "日文", title: "Chris 每日日文學習" },
  de: { flag: "🇩🇪", label: "德文", title: "Chris 每日德文學習" },
};

function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "de" ? "de" : "ja";
  } catch {
    return "ja";
  }
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function setLanguage(lang: Lang): void {
  try {
    localStorage.setItem(KEY, lang);
  } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVT));
}

export function useLanguage(): Lang {
  return useSyncExternalStore(subscribe, read, () => "ja");
}
