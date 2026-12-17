import { useSyncExternalStore } from "react";

/**
 * 🙈 一鍵遮住所有德文: one switch (header + German home) that closes the 👁️ of every German
 * sentence; each sentence can still be opened on its own. `epoch` changes on every switch, so
 * the single eyes opened before are forgotten.
 */
const KEY = "jp-learner:hide-german";

interface State {
  on: boolean;
  epoch: number;
  /** German sentences with an eye on the current screen */
  eyes: number;
}

function load(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

let state: State = { on: load(), epoch: 0, eyes: 0 };
const subs = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  subs.forEach((f) => f());
}

export function setHideGerman(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch { /* ignore */ }
  set({ on, epoch: state.epoch + 1 });
}

/** called by each German eye while it is on screen → returns the un-register function */
export function registerGermanEye(): () => void {
  set({ eyes: state.eyes + 1 });
  return () => set({ eyes: state.eyes - 1 });
}

const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => void subs.delete(cb);
};

export const useHideGerman = () => useSyncExternalStore(subscribe, () => state.on);
export const useHideGermanEpoch = () => useSyncExternalStore(subscribe, () => state.epoch);
export const useHasGermanEyes = () => useSyncExternalStore(subscribe, () => state.eyes > 0);
