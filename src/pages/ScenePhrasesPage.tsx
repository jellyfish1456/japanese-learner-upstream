import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Furigana from "../components/Furigana";
import SpeakButton from "../components/SpeakButton";
import { SCENES, sceneSentenceId, sceneTopicId } from "../data/scenePhrases";
import { useLanguage } from "../lib/language";
import { loadPhraseStars, togglePhraseStar } from "../lib/speakingProgress";

type Show = "ja" | "de" | "both";
const SHOW_KEY = "jp-learner:scene-show";

/** 🎬 場景短句: browse every scene in 日文 / 德文 / 對照, ⭐ star lines, jump into the drill. */
export default function ScenePhrasesPage() {
  const navigate = useNavigate();
  const appLang = useLanguage();
  const [params, setParams] = useSearchParams();
  const [show, setShow] = useState<Show>(() => {
    const p = params.get("show");
    if (p === "ja" || p === "de" || p === "both") return p;
    try {
      const s = localStorage.getItem(SHOW_KEY);
      if (s === "ja" || s === "de" || s === "both") return s;
    } catch {
      /* ignore */
    }
    return appLang;
  });
  const sceneId = params.get("scene") ?? SCENES[0].id;
  const sc = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];
  const [stars, setStars] = useState(() => loadPhraseStars());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [sceneId]);

  const pickShow = (s: Show) => {
    setShow(s);
    try {
      localStorage.setItem(SHOW_KEY, s);
    } catch {
      /* ignore */
    }
  };
  const drill = (lang: "ja" | "de", topic: string) => navigate(`/drill/session?${new URLSearchParams({ lang, level: "場景", topic, mode: "speak" })}`);
  const langs: ("ja" | "de")[] = show === "both" ? ["ja", "de"] : [show];
  const total = SCENES.reduce((n, s) => n + s.phrases.length, 0);

  const Star = ({ id }: { id: string }) => (
    <button
      onClick={() => setStars(new Set(togglePhraseStar(id)))}
      aria-label={stars.has(id) ? "取消星號" : "加星號"}
      className={`text-lg leading-none px-1 tap-active ${stars.has(id) ? "text-amber-400" : "text-gray-300 dark:text-gray-600"}`}
    >
      {stars.has(id) ? "★" : "☆"}
    </button>
  );

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🎬 場景短句</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        {SCENES.length} 個生活場景・{total} 句・每句都有日文和德文。🔊 聽、🎤 跟著說、☆ 收藏
      </p>

      <div className="mt-3 flex gap-1.5">
        {(
          [
            ["ja", "🇯🇵 日文"],
            ["de", "🇩🇪 德文"],
            ["both", "🇯🇵🇩🇪 對照"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => pickShow(id)}
            className={`flex-1 py-1.5 rounded-lg text-sm font-bold tap-active ${show === id ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SCENES.map((s) => (
          <button
            key={s.id}
            onClick={() => setParams({ scene: s.id }, { replace: true })}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold tap-active ${s.id === sc.id ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"}`}
          >
            {s.emoji} {s.title}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-50">
          {sc.emoji} {sc.title}
        </h3>
        <div className="flex gap-1.5">
          {langs.map((l) => (
            <button key={l} onClick={() => drill(l, sceneTopicId(l, sc.id))} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-white tap-active">
              🗣️ 特訓{show === "both" ? (l === "ja" ? "日" : "德") : ""}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 space-y-2">
        {sc.phrases.map((p, i) => (
          <div key={i} className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2">
            <div className="text-xs text-gray-500 dark:text-gray-400">{p.zh}</div>
            {langs.map((l) => (
              <div key={l} className="flex flex-wrap items-center gap-x-1 mt-0.5">
                <span className="text-xs w-5 flex-shrink-0">{l === "ja" ? "🇯🇵" : "🇩🇪"}</span>
                <div className={`flex-1 min-w-[60%] text-lg font-semibold text-gray-900 dark:text-gray-50 ${l === "ja" ? "font-serif" : ""}`}>
                  {l === "ja" ? <Furigana text={p.ja} /> : p.de}
                </div>
                <span className="ml-auto inline-flex items-center">
                  <SpeakButton text={l === "ja" ? p.ja : p.de} lang={l} />
                  <Star id={sceneSentenceId(l, sc.id, i)} />
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {langs.map((l) => (
          <button
            key={l}
            onClick={() => drill(l, "sp-star")}
            className="py-2 rounded-xl text-sm font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 tap-active"
          >
            ⭐ 複習星號短句（{l === "ja" ? "日" : "德"}）
          </button>
        ))}
        {(() => {
          const idx = SCENES.findIndex((s) => s.id === sc.id);
          const next = SCENES[(idx + 1) % SCENES.length];
          return (
            <button
              onClick={() => setParams({ scene: next.id }, { replace: true })}
              className="py-2 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 tap-active"
            >
              下一個：{next.emoji} {next.title} →
            </button>
          );
        })()}
      </div>
    </div>
  );
}
