import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Furigana from "../components/Furigana";
import SpeakButton from "../components/SpeakButton";
import YouTubePlayer, { type YTPlayer } from "../components/YouTubePlayer";
import { DRAMA_CLIPS, dramaTopicId, type DramaClip } from "../data/drama";
import { getReadState, markRead } from "../lib/lastRead";

const LEVEL_COLOR = { N5: "bg-green-500", N4: "bg-blue-500", N3: "bg-purple-500" } as const;
const SPEEDS = [0.5, 0.75, 1];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function ClipList() {
  const navigate = useNavigate();
  const read = getReadState("drama");
  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🎥 Learn from Drama</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">看官方日劇片段，學場景裡用得到的日文。{DRAMA_CLIPS.length} 段，每段 1〜6 分鐘</p>
      <div className="mt-4 space-y-3">
        {DRAMA_CLIPS.map((c, i) => (
          <button
            key={c.id}
            onClick={() => navigate(`/drama/${c.id}`)}
            className="w-full text-left bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-3 flex gap-3 items-center tap-active shadow-sm"
          >
            <span className="relative w-28 flex-shrink-0 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700" style={{ aspectRatio: "16/9" }}>
              <img src={`https://i.ytimg.com/vi/${c.videoId}/mqdefault.jpg`} alt="" loading="lazy" className="w-full h-full object-cover" />
              <span className="absolute bottom-1 right-1 text-[10px] font-bold px-1 rounded bg-black/75 text-white tabular-nums">{mmss(c.seconds)}</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span className={`px-1.5 rounded text-white font-bold ${LEVEL_COLOR[c.level]}`}>{c.level}</span>
                <span className="truncate">{c.dramaZh}</span>
              </span>
              <span className="block mt-0.5 font-bold text-gray-900 dark:text-gray-50 leading-snug">
                {c.emoji} {c.title} <span className="text-orange-500 tabular-nums">{i + 1}</span>
              </span>
              {read.read.has(c.id) && <span className="text-xs text-emerald-600 dark:text-emerald-400">✓ 看過了</span>}
            </span>
          </button>
        ))}
      </div>
      <button onClick={() => navigate("/shadowing/youtube")} className="mt-4 w-full py-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-600 dark:text-gray-300 tap-active">
        📺 想看別的片段？貼上 YouTube 連結
      </button>
    </div>
  );
}

/** own controls: slower, 5 s back, repeat from A to B */
function Player({ clip }: { clip: DramaClip }) {
  const player = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const loop = a !== null && b !== null;

  const onLoop = () => {
    const t = player.current?.getCurrentTime() ?? 0;
    if (a === null) setA(t);
    else if (b === null) {
      if (t > a + 0.5) {
        setB(t);
        player.current?.seekTo(a, true);
      } else setA(t);
    } else {
      setA(null);
      setB(null);
    }
  };
  // the player keeps the first callback it was given → read the newest marks through a ref
  const marks = useRef({ a, b });
  useEffect(() => {
    marks.current = { a, b };
  }, [a, b]);

  const btn = "py-2 rounded-xl text-sm font-bold tap-active disabled:opacity-40";
  const idle = "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200";
  const url = `https://www.youtube.com/watch?v=${clip.videoId}`;
  return (
    <div>
      <YouTubePlayer
        videoId={clip.videoId}
        onPlayer={(p) => {
          player.current = p;
          setReady(!!p);
        }}
        onTimeUpdate={(t) => {
          const m = marks.current;
          if (m.a !== null && m.b !== null && t >= m.b) player.current?.seekTo(m.a, true);
        }}
        fallback={
          <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-xl bg-gray-100 dark:bg-gray-800 p-8 text-center text-sm font-bold text-blue-600 dark:text-blue-400">
            這段影片現在不能在這裡播放，按這裡到 YouTube 看
          </a>
        }
      />
      <div className="mt-2 grid grid-cols-5 gap-1.5">
        {SPEEDS.map((s) => (
          <button
            key={s}
            disabled={!ready}
            onClick={() => {
              setSpeed(s);
              player.current?.setPlaybackRate(s);
            }}
            className={`${btn} ${speed === s ? "bg-blue-500 text-white" : idle}`}
          >
            {s}x
          </button>
        ))}
        <button disabled={!ready} onClick={() => player.current?.seekTo(Math.max(0, player.current.getCurrentTime() - 5), true)} className={`${btn} ${idle}`}>
          ↺ 5 秒
        </button>
        <button disabled={!ready} onClick={onLoop} aria-pressed={loop} className={`${btn} ${loop ? "bg-emerald-500 text-white" : a !== null ? "bg-amber-400 text-gray-900" : idle}`}>
          {loop ? "🔁 停止" : a !== null ? "設終點" : "🔁 重播"}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
        {loop ? `正在重複 ${mmss(a)}〜${mmss(b)}` : a !== null ? `起點 ${mmss(a)}，播到句子結束時按「設終點」` : "聽不清楚？在句子開頭按「重播」，就能反覆聽同一句"}
      </p>
      <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
        影片：
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
          {clip.channel}（YouTube 官方頻道）
        </a>
      </p>
    </div>
  );
}

const CARD = "rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2";

function JaRow({ ja, zh, word = false }: { ja: string; zh: string; word?: boolean }) {
  return (
    <div className={CARD}>
      <div className="text-xs text-gray-500 dark:text-gray-400">{zh}</div>
      <div className="fl-row flex flex-wrap items-center gap-x-1 mt-0.5">
        <div className={`flex-1 text-lg font-semibold text-gray-900 dark:text-gray-50 font-serif ${word ? "min-w-fit" : "min-w-[60%]"}`}>
          <Furigana text={ja} />
        </div>
        <span className="ml-auto inline-flex items-center">
          <SpeakButton text={ja} />
        </span>
      </div>
    </div>
  );
}

function ClipView({ clip }: { clip: DramaClip }) {
  const navigate = useNavigate();
  const i = DRAMA_CLIPS.indexOf(clip);
  const go = (n: number) => navigate(`/drama/${DRAMA_CLIPS[n].id}`, { replace: true });
  useEffect(() => markRead("drama", clip.id), [clip.id]);
  const h3 = "mt-5 mb-2 text-lg font-bold text-gray-900 dark:text-gray-50";
  return (
    <div className="pb-12">
      <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <span className={`px-2 py-0.5 rounded-full text-xs text-white font-bold ${LEVEL_COLOR[clip.level]}`}>{clip.level}</span>
        {clip.dramaZh}
      </div>
      <h2 className="mt-1 mb-3 text-xl font-bold text-gray-900 dark:text-gray-50">
        {clip.emoji} {clip.title} <span className="text-orange-500 tabular-nums">{i + 1}</span>
        <span className="ml-1 text-sm font-medium text-gray-400 tabular-nums">/ {DRAMA_CLIPS.length}</span>
      </h2>
      <Player key={clip.id} clip={clip} />

      <p className="mt-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-sm text-amber-800 dark:text-amber-300 leading-relaxed">📍 {clip.scene}</p>

      <h3 className={h3}>🔤 先認識的單字</h3>
      <div className="space-y-2">
        {clip.words.map(([ja, zh]) => (
          <JaRow key={ja} ja={ja} zh={zh} word />
        ))}
      </div>

      <h3 className={h3}>💡 一個句型</h3>
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3">
        <div className="text-lg font-bold text-blue-800 dark:text-blue-300">{clip.point.ja}</div>
        <p className="mt-1 text-sm text-blue-700 dark:text-blue-400 leading-relaxed">{clip.point.zh}</p>
      </div>

      <div className="flex items-center justify-between">
        <h3 className={h3}>🗣️ 這種場景會說的話</h3>
        <button
          onClick={() => navigate(`/drill/session?${new URLSearchParams({ lang: "ja", level: "日劇", topic: dramaTopicId(clip.id), mode: "speak" })}`)}
          className="mt-3 px-3 py-1.5 rounded-lg text-sm font-bold bg-emerald-500 text-white tap-active"
        >
          🗣️ 特訓
        </button>
      </div>
      <p className="-mt-1 mb-2 text-xs text-gray-500 dark:text-gray-400">這些是配合場景另外寫的練習句，不是劇中的原台詞</p>
      <div className="space-y-2">
        {clip.lines.map(([zh, ja]) => (
          <JaRow key={ja} ja={ja} zh={zh} />
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button disabled={i === 0} onClick={() => go(i - 1)} className="py-3 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-40 tap-active">
          ← 上一段
        </button>
        <button disabled={i === DRAMA_CLIPS.length - 1} onClick={() => go(i + 1)} className="py-3 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-40 tap-active">
          下一段 →
        </button>
      </div>
    </div>
  );
}

/** 🎥 Learn from Drama: /drama (list) and /drama/:clipId */
export default function DramaPage() {
  const { clipId } = useParams<{ clipId: string }>();
  const clip = DRAMA_CLIPS.find((c) => c.id === clipId);
  return clip ? <ClipView clip={clip} /> : <ClipList />;
}
