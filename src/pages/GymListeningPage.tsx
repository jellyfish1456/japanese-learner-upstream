import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Furigana from "../components/Furigana";
import { getDrillLevels, topicGroup } from "../data/drill";
import { SCENES, sceneTopicId } from "../data/scenePhrases";
import { starredSentences } from "../data/starPool";
import { buildTrack, itemAt, type GymLang, type GymMode, type GymSentence, type GymTrack } from "../lib/gymTrack";
import { useLanguage } from "../lib/language";
import { isSentenceStarred, toggleSentenceStar } from "../lib/sentenceStars";
import { stopSpeaking } from "../lib/speech";
import { recordAction } from "../lib/streak";

const prefKey = (lang: GymLang) => (lang === "ja" ? "jp-learner:gym" : "jp-learner:gym-de");

interface Prefs {
  source: string;
  mode: GymMode;
  minutes: number;
  rate: number;
}

const NAME: Record<GymLang, string> = { ja: "日文", de: "德文" };
const modes = (l: string): { id: GymMode; label: string; desc: string }[] => [
  { id: "listen", label: "🎧 輕鬆聽", desc: `${l} → 中文 → ${l}（跑步、飛輪）` },
  { id: "recall", label: "🧠 先想再聽", desc: `中文 → 留時間想 → ${l}兩次（重訓組間）` },
  { id: "shadow", label: "🗣️ 跟著唸", desc: `中文 → ${l} → 留時間跟唸，兩次` },
];
const MINUTES = [10, 20, 30, 45];
const RATES = [0.8, 0.9, 1, 1.15];
const LEVELS: Record<GymLang, string[]> = { ja: ["N5", "N4", "N3"], de: ["A1", "A2", "B1"] };

function loadPrefs(lang: GymLang): Prefs {
  const d: Prefs = { source: "scenes", mode: "listen", minutes: 20, rate: 0.9 };
  try {
    const v = JSON.parse(localStorage.getItem(prefKey(lang)) ?? "{}") as Partial<Prefs>;
    return {
      source: typeof v.source === "string" ? v.source : d.source,
      mode: modes("").some((m) => m.id === v.mode) ? v.mode! : d.mode,
      minutes: MINUTES.includes(v.minutes ?? 0) ? v.minutes! : d.minutes,
      rate: RATES.includes(v.rate ?? 0) ? v.rate! : d.rate,
    };
  } catch {
    return d;
  }
}

function shuffle<T>(a: T[]): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Topics in random order (a different set every workout), lines inside a topic in their own order. */
function sentencesFor(lang: GymLang, source: string): GymSentence[] {
  if (source === "stars") return shuffle(starredSentences(lang));
  const topics = getDrillLevels(lang).flatMap((l) => l.topics.map((t) => ({ t, level: l.level, group: topicGroup(t.id) })));
  const pick = topics.filter(({ t, level, group }) =>
    source === "scenes" ? group === "scene" : source === "speak" || source === "life" ? group === source : source.startsWith("dlg-") ? group === "dialogue" && level === source.slice(4) : t.id === source,
  );
  return shuffle(pick).flatMap((x) => x.t.sentences);
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const chip = (on: boolean) =>
  `rounded-xl font-bold tap-active border ${on ? "bg-orange-500 border-orange-500 text-white" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200"}`;

/** 🏋️ 健身聽力: pick once, then no need to touch or look at the phone (one long track, see lib/gymTrack). */
export default function GymListeningPage() {
  const appLang = useLanguage();
  const [params, setParams] = useSearchParams();
  const p = params.get("lang");
  const lang: GymLang = p === "de" || p === "ja" ? p : appLang;
  return <Gym key={lang} lang={lang} setLang={(l) => setParams({ lang: l }, { replace: true })} />;
}

function Gym({ lang, setLang }: { lang: GymLang; setLang: (l: GymLang) => void }) {
  const [prefs, setPrefs] = useState(() => loadPrefs(lang));
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [track, setTrack] = useState<(GymTrack & { url: string }) | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!track) return;
    return () => URL.revokeObjectURL(track.url);
  }, [track]);

  const set = (p: Partial<Prefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    try {
      localStorage.setItem(prefKey(lang), JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const setRate = (rate: number) => set({ rate });

  const stars = starredSentences(lang).length;
  // a remembered ⭐ choice is useless once every star is gone
  const source = prefs.source === "stars" && !stars ? "scenes" : prefs.source;

  const prepare = async () => {
    stopSpeaking();
    setErr("");
    setProgress(0);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const t = await buildTrack(lang, sentencesFor(lang, source), prefs.mode, prefs.minutes * 60 * prefs.rate, setProgress, ctl.signal);
      setTrack({ ...t, url: URL.createObjectURL(t.blob) });
    } catch (e) {
      if (!ctl.signal.aborted) setErr((e as Error).message === "empty" ? "這個內容沒有錄音，換一個試試" : "下載失敗，檢查網路再按一次");
    } finally {
      if (!ctl.signal.aborted) setProgress(null);
    }
  };

  if (track) return <Player lang={lang} track={track} rate={prefs.rate} setRate={setRate} onBack={() => setTrack(null)} />;

  const sources = [
    { id: "scenes", label: "🎬 全部場景" },
    { id: "speak", label: "🎙️ 口說情境" },
    ...(lang === "de" ? [{ id: "life", label: "🌱 生活短句" }] : []),
    ...LEVELS[lang].map((l) => ({ id: `dlg-${l}`, label: `💬 ${l} 對話` })),
    ...(stars ? [{ id: "stars", label: `⭐ 我的星號 ${stars}` }] : []),
  ];
  const oneScene = sources.some((s) => s.id === source) ? "" : source;

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🏋️ 健身聽力</h2>
      <div className="mt-3 flex gap-1.5">
        {(["ja", "de"] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={`flex-1 py-2 rounded-lg text-sm font-bold tap-active ${lang === l ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"}`}
          >
            {l === "ja" ? "🇯🇵" : "🇩🇪"} {NAME[l]}
          </button>
        ))}
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">選好按一次，手機鎖屏放口袋就能一直聽。</p>

      <h3 className="mt-5 mb-2 font-bold text-gray-900 dark:text-gray-50">聽什麼</h3>
      <div className="grid grid-cols-2 gap-2">
        {sources.map((s) => (
          <button key={s.id} onClick={() => set({ source: s.id })} aria-pressed={source === s.id} className={`py-3 ${chip(source === s.id)}`}>
            {s.label}
          </button>
        ))}
      </div>
      <select
        value={oneScene}
        onChange={(e) => set({ source: e.target.value || "scenes" })}
        aria-label="只聽一個場景"
        className={`mt-2 w-full px-3 py-3 ${chip(!!oneScene)}`}
      >
        <option value="">或只聽一個場景⋯</option>
        {SCENES.map((s) => (
          <option key={s.id} value={sceneTopicId(lang, s.id)}>
            {s.emoji} {s.title}
          </option>
        ))}
      </select>

      <h3 className="mt-5 mb-2 font-bold text-gray-900 dark:text-gray-50">怎麼聽</h3>
      <div className="space-y-2">
        {modes(NAME[lang]).map((m) => (
          <button key={m.id} onClick={() => set({ mode: m.id })} aria-pressed={prefs.mode === m.id} className={`w-full px-4 py-3 text-left ${chip(prefs.mode === m.id)}`}>
            {m.label}
            <span className="block text-xs font-normal opacity-80">{m.desc}</span>
          </button>
        ))}
      </div>

      <h3 className="mt-5 mb-2 font-bold text-gray-900 dark:text-gray-50">運動多久</h3>
      <div className="grid grid-cols-4 gap-2">
        {MINUTES.map((m) => (
          <button key={m} onClick={() => set({ minutes: m })} aria-pressed={prefs.minutes === m} className={`py-3 ${chip(prefs.minutes === m)}`}>
            {m} 分
          </button>
        ))}
      </div>

      <button onClick={prepare} disabled={progress !== null} className="mt-6 w-full py-4 rounded-2xl text-lg font-bold text-white bg-gradient-to-r from-orange-500 to-red-500 tap-active disabled:opacity-70">
        {progress !== null ? `下載語音中⋯ ${Math.round(progress * 100)}%` : "準備語音"}
      </button>
      {err && <p className="mt-2 text-center text-sm text-red-500">{err}</p>}
      <p className="mt-2 text-center text-xs text-gray-400">準備好之後不用網路，健身房訊號差也能聽</p>
    </div>
  );
}

function Player({ lang, track, rate, setRate, onBack }: { lang: GymLang; track: GymTrack & { url: string }; rate: number; setRate: (r: number) => void; onBack: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [i, setI] = useState(0);
  const [sec, setSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [, setStarTick] = useState(0);
  const { items, duration, url } = track;
  const item = items[i];

  const play = useCallback(() => void audio.current?.play().catch(() => setPlaying(false)), []);
  const jump = useCallback(
    (d: 1 | -1) => {
      const a = audio.current;
      if (!a) return;
      const k = itemAt(items, a.currentTime);
      // ⏮ replays the current sentence first; pressed again right away it goes one back
      const to = d === 1 ? k + 1 : a.currentTime - items[k].start > 2.5 ? k : k - 1;
      if (to >= items.length) return;
      a.currentTime = items[Math.max(0, to)].start;
      play();
    },
    [items, play],
  );

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.defaultPlaybackRate = rate;
    a.playbackRate = rate;
  }, [rate, url]);

  // earphone buttons + lock screen: next / previous = one sentence
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms) return;
    const handlers: [MediaSessionAction, () => void][] = [
      ["play", play],
      ["pause", () => audio.current?.pause()],
      ["nexttrack", () => jump(1)],
      ["previoustrack", () => jump(-1)],
    ];
    const on = (a: MediaSessionAction, h: (() => void) | null) => {
      try {
        ms.setActionHandler(a, h);
      } catch {
        /* action not supported */
      }
    };
    handlers.forEach(([a, h]) => on(a, h));
    return () => {
      handlers.forEach(([a]) => on(a, null));
      ms.metadata = null;
    };
  }, [jump, play]);

  // the lock screen shows the sentence itself
  useEffect(() => {
    if (navigator.mediaSession && typeof MediaMetadata === "function")
      navigator.mediaSession.metadata = new MediaMetadata({ title: item.text, artist: item.zh, album: "🏋️ 健身聽力" });
  }, [item]);

  const starred = isSentenceStarred(lang, item.text);
  return (
    <div className="pb-12 text-center">
      <audio
        ref={audio}
        src={url}
        preload="auto"
        onPlay={() => {
          setPlaying(true);
          setEnded(false);
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setSec(t);
          setI(itemAt(items, t));
        }}
        onEnded={() => {
          setEnded(true);
          recordAction();
        }}
      />
      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
        <button onClick={onBack} className="py-2 pr-3 tap-active">
          ‹ 重新選
        </button>
        <span className="tabular-nums">剩 {clock(Math.max(0, duration - sec) / rate)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        <div className="h-full bg-orange-500" style={{ width: `${(sec / duration) * 100}%` }} />
      </div>

      <div className="mt-6 min-h-[12rem] flex flex-col items-center justify-center rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-5">
        <div className={`text-3xl leading-relaxed font-semibold text-gray-900 dark:text-gray-50 ${lang === "ja" ? "font-serif" : ""}`}>
          {lang === "ja" ? <Furigana text={item.text} /> : item.text}
        </div>
        <div className="mt-3 text-lg text-gray-500 dark:text-gray-400">{item.zh}</div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-5">
        <button onClick={() => jump(-1)} aria-label="再聽一次／上一句" className="w-20 h-20 rounded-full text-3xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 tap-active">
          ⏮&#xFE0E;
        </button>
        <button
          onClick={() => (playing ? audio.current?.pause() : play())}
          aria-label={playing ? "暫停" : "播放"}
          className="w-28 h-28 rounded-full text-5xl text-white bg-gradient-to-br from-orange-500 to-red-500 shadow-lg tap-active"
        >
          {playing ? "⏸︎" : "▶︎"}
        </button>
        <button onClick={() => jump(1)} aria-label="下一句" className="w-20 h-20 rounded-full text-3xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 tap-active">
          ⏭&#xFE0E;
        </button>
      </div>

      <button
        onClick={() => {
          toggleSentenceStar(lang, item.text);
          setStarTick((n) => n + 1);
        }}
        className={`mt-6 w-full py-4 rounded-2xl text-lg font-bold tap-active ${starred ? "bg-amber-400 text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200"}`}
      >
        {starred ? "★ 已收藏" : "☆ 這句不熟，回家複習"}
      </button>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {RATES.map((r) => (
          <button key={r} onClick={() => setRate(r)} aria-pressed={rate === r} className={`py-2.5 ${chip(rate === r)}`}>
            {r}x
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-400">{ended ? "🎉 聽完了！按 ▶ 可以再聽一次" : `${playing ? "可以鎖屏了。" : "按 ▶ 開始，之後就能鎖屏。"}耳機「下一首」＝下一句，「上一首」＝再聽一次`}</p>
    </div>
  );
}
