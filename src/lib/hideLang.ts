import { useSyncExternalStore } from "react";
import type { Lang } from "./language";

/**
 * 🙈 一鍵遮住所有日文 / 德文: one switch per language (header + that language's home) that closes
 * the 👁️ of every sentence in it; each sentence can still be opened on its own. `epoch` changes
 * on every switch, so the single eyes opened before are forgotten.
 */
const KEY: Record<Lang, string> = { ja: "jp-learner:hide-japanese", de: "jp-learner:hide-german" };

interface State {
  on: boolean;
  epoch: number;
  /** sentences with an eye on the current screen */
  eyes: number;
}

function load(lang: Lang): boolean {
  try {
    return localStorage.getItem(KEY[lang]) === "1";
  } catch {
    return false;
  }
}

const state: Record<Lang, State> = {
  ja: { on: load("ja"), epoch: 0, eyes: 0 },
  de: { on: load("de"), epoch: 0, eyes: 0 },
};
const subs = new Set<() => void>();
function set(lang: Lang, next: Partial<State>) {
  state[lang] = { ...state[lang], ...next };
  subs.forEach((f) => f());
}

export function setHideLang(lang: Lang, on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY[lang], "1");
    else localStorage.removeItem(KEY[lang]);
  } catch { /* ignore */ }
  set(lang, { on, epoch: state[lang].epoch + 1 });
}

/** called by each eye while it is on screen → returns the un-register function */
export function registerEye(lang: Lang): () => void {
  set(lang, { eyes: state[lang].eyes + 1 });
  return () => set(lang, { eyes: state[lang].eyes - 1 });
}

const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => void subs.delete(cb);
};

export const useHideLang = (lang: Lang) => useSyncExternalStore(subscribe, () => state[lang].on);
export const useHideEpoch = (lang: Lang) => useSyncExternalStore(subscribe, () => state[lang].epoch);
export const useHasEyes = (lang: Lang) => useSyncExternalStore(subscribe, () => state[lang].eyes > 0);
