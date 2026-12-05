import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import { GOETHE, type GoetheReading } from "../data/germanGoethe";

function Reading({ r }: { r: GoetheReading }) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [showZh, setShowZh] = useState(false);
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center gap-2">
        <h4 className="font-bold text-gray-900 dark:text-gray-50 flex-1">{r.title}</h4>
        <SpeakButton text={r.text} lang="de" />
      </div>
      <p className="mt-2 text-base leading-relaxed text-gray-800 dark:text-gray-200">{r.text}</p>
      <button onClick={() => setShowZh((v) => !v)} className="mt-1 text-xs text-blue-500">
        {showZh ? "隱藏翻譯" : "看翻譯"}
      </button>
      {showZh && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{r.zh}</p>}
      <div className="mt-3 space-y-3">
        {r.questions.map((q, i) => {
          const a = answers[i];
          return (
            <div key={i} className="border-t border-gray-100 dark:border-gray-700 pt-3">
              <div className="text-base text-gray-900 dark:text-gray-50">{q.q}</div>
              {a !== undefined && <div className="text-sm text-gray-500 dark:text-gray-400">{q.zh}</div>}
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[true, false].map((v) => {
                  const style =
                    a === undefined
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                      : v === q.answer
                      ? "bg-emerald-500 text-white"
                      : v === a
                      ? "bg-orange-400 text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-400";
                  return (
                    <button
                      key={String(v)}
                      disabled={a !== undefined}
                      onClick={() => setAnswers((x) => ({ ...x, [i]: v }))}
                      className={`py-2 rounded-xl font-bold tap-active ${style}`}
                    >
                      {v ? "Richtig 對" : "Falsch 錯"}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function GermanGoethePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const level = (params.get("level") ?? "A1").toUpperCase();
  const g = GOETHE.find((x) => x.level === level) ?? GOETHE[0];
  const [showModel, setShowModel] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level]);

  const card = "bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4";
  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">📝 歌德檢定模擬</h2>
      <div className="mt-4 grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {GOETHE.map((x) => (
          <button
            key={x.level}
            onClick={() => {
              setShowModel(false);
              setParams({ level: x.level }, { replace: true });
            }}
            className={`py-2 rounded-xl text-base font-bold tap-active ${
              x.level === g.level ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {x.level}
          </button>
        ))}
      </div>

      <div className="mt-4 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-2xl p-4">
        <div className="font-bold">{g.exam}</div>
        <div className="text-sm opacity-90 mt-1">{g.pass}</div>
        <div className="text-[11px] opacity-75 mt-1">考試細節以歌德學院官網公告為準</div>
      </div>

      <h3 className="mt-6 mb-2 text-lg font-bold text-gray-900 dark:text-gray-50">四科題型</h3>
      <div className="grid grid-cols-2 gap-3">
        {g.parts.map((p) => (
          <div key={p.name} className={card}>
            <div className="text-2xl">{p.emoji}</div>
            <div className="font-bold text-gray-900 dark:text-gray-50 mt-1">
              {p.name} <span className="text-sm font-normal text-gray-500">{p.zh}</span>
            </div>
            <div className="text-xs text-gray-400">{p.time}</div>
            <ul className="mt-2 space-y-1 text-xs text-gray-600 dark:text-gray-300">
              {p.tasks.map((t) => (
                <li key={t}>• {t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <h3 className="mt-6 mb-2 text-lg font-bold text-gray-900 dark:text-gray-50">🗣️ 口說必備句</h3>
      <div className={`${card} divide-y divide-gray-100 dark:divide-gray-700 !p-0`}>
        {g.speaking.map((s) => (
          <div key={s.de} className="flex items-start gap-2 px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="text-base text-gray-900 dark:text-gray-50">{s.de}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{s.zh}</div>
            </div>
            <SpeakButton text={s.de} lang="de" />
          </div>
        ))}
      </div>
      <button
        onClick={() => navigate(`/drill/session?lang=de&level=${g.level}&topic=gt-${g.level.toLowerCase()}&mode=speak`)}
        className="mt-3 w-full py-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active"
      >
        🗣️ 用短句特訓把這些句子練到會說
      </button>

      <h3 className="mt-6 mb-2 text-lg font-bold text-gray-900 dark:text-gray-50">✍️ 寫作題</h3>
      <div className={card}>
        <p className="text-base text-gray-800 dark:text-gray-200">{g.writing.task}</p>
        <button onClick={() => setShowModel((v) => !v)} className="mt-3 w-full py-2.5 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">
          {showModel ? "收起範文" : "先自己寫，再看範文"}
        </button>
        {showModel && (
          <div className="mt-3 space-y-2">
            <div className="flex items-start gap-2 bg-gray-50 dark:bg-gray-900/40 rounded-xl p-3">
              <p className="flex-1 whitespace-pre-line text-base text-gray-900 dark:text-gray-50">{g.writing.model}</p>
              <SpeakButton text={g.writing.model} lang="de" />
            </div>
            <p className="whitespace-pre-line text-sm text-gray-500 dark:text-gray-400">{g.writing.zh}</p>
          </div>
        )}
      </div>

      <h3 className="mt-6 mb-2 text-lg font-bold text-gray-900 dark:text-gray-50">📖 閱讀練習</h3>
      <div className="space-y-3">
        {g.reading.map((r) => (
          <Reading key={`${g.level}-${r.title}`} r={r} />
        ))}
      </div>
    </div>
  );
}
