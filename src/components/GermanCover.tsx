import { useState, type ReactNode } from "react";
import { useHideGerman, useHideGermanEpoch } from "../lib/hideGerman";

/** German without its own 🔊/👁️ row (verb forms, plurals): covered by 一鍵遮住所有德文, tap to see it */
export default function GermanCover({ children }: { children: ReactNode }) {
  const hide = useHideGerman();
  const epoch = useHideGermanEpoch();
  const [opened, setOpened] = useState(-1);
  if (!hide || opened === epoch) return children;
  return (
    <button onClick={() => setOpened(epoch)} className="w-full rounded-xl py-3 text-sm bg-slate-400/20 text-gray-500 dark:text-gray-400 tap-active">
      👁️ 按一下看德文
    </button>
  );
}
