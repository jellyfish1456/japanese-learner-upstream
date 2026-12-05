import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import CopyButton from "../components/CopyButton";
import Furigana from "../components/Furigana";
import SpeakButton from "../components/SpeakButton";
import { notesFor, type NoteItem, type NoteLang } from "../data/notes";

function ItemRow({ it, lang }: { it: NoteItem; lang: NoteLang }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          {it.tag && <span className="inline-block mb-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">{it.tag}</span>}
          <div className="text-lg font-bold text-gray-900 dark:text-gray-50 leading-loose">
            {lang === "ja" && !it.reading ? <Furigana text={it.text} /> : it.text}
          </div>
          {it.reading && <div className="text-sm text-gray-500 dark:text-gray-400">{it.reading}</div>}
          <div className="text-base text-gray-700 dark:text-gray-200">{it.zh}</div>
          {it.note && <div className="mt-1 text-sm text-amber-700 dark:text-amber-300 whitespace-pre-line">💡 {it.note}</div>}
        </div>
        <SpeakButton text={it.text} lang={lang} />
        {lang === "ja" && <CopyButton text={it.text} />}
      </div>
      {it.ex && (
        <div className="mt-2 flex items-start gap-2 bg-gray-50 dark:bg-gray-900/40 rounded-xl px-3 py-2">
          <div className="flex-1 min-w-0">
            <div className="text-base text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={it.ex} /> : it.ex}</div>
            {it.exZh && <div className="text-sm text-gray-500 dark:text-gray-400">{it.exZh}</div>}
          </div>
          <SpeakButton text={it.ex} lang={lang} />
          {lang === "ja" && <CopyButton text={it.ex} />}
        </div>
      )}
    </div>
  );
}

export default function NotesPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const lang: NoteLang = params.get("lang") === "de" ? "de" : "ja";
  const [q, setQ] = useState("");
  const batches = notesFor(lang);
  const total = batches.reduce((n, b) => n + b.items.length, 0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [lang]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return batches;
    return batches
      .map((b) => ({ ...b, items: b.items.filter((it) => [it.text, it.reading, it.zh, it.note, it.ex, it.exZh, it.tag].some((x) => x?.toLowerCase().includes(s))) }))
      .filter((b) => b.items.length > 0);
  }, [batches, q]);

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">📒 我的筆記</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">把手寫筆記拍照／錄影傳給 Claude，整理成一條一條放這裡，新的筆記會接在最上面</p>

      <div className="mt-4 grid grid-cols-2 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {(["ja", "de"] as NoteLang[]).map((l) => (
          <button
            key={l}
            onClick={() => setParams({ lang: l }, { replace: true })}
            className={`py-2 rounded-xl text-base font-bold tap-active ${l === lang ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"}`}
          >
            {l === "ja" ? "🇯🇵 日文" : "🇩🇪 德文"}
          </button>
        ))}
      </div>

      {total === 0 ? (
        <div className="mt-10 text-center text-gray-400">
          <div className="text-5xl">📝</div>
          <p className="mt-3">還沒有{lang === "ja" ? "日文" : "德文"}筆記</p>
          <p className="text-sm mt-1">把筆記的照片或影片傳給 Claude 就會整理進來</p>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`搜尋 ${total} 條筆記⋯`}
              className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            />
            <button
              onClick={() => navigate(`/drill/session?lang=${lang}&level=${lang === "ja" ? "N5" : "A1"}&topic=note-${lang}&mode=speak`)}
              className="px-3 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active whitespace-nowrap"
            >
              🗣️ 特訓
            </button>
          </div>
          {shown.map((b) => (
            <div key={b.id} className="mt-5">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="font-bold text-gray-900 dark:text-gray-50">{b.title}</span>
                <span className="text-xs text-gray-400">
                  {b.date}・{b.items.length} 條
                </span>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                {b.items.map((it) => (
                  <ItemRow key={it.id} it={it} lang={lang} />
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
