import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Furigana from "../components/Furigana";
import SpeakButton from "../components/SpeakButton";
import { CHAT_GROUP, loadNoteStars, noteGroups, removeChatNote, toggleNoteStar, type NoteItem, type NoteLang } from "../data/notes";
import { useDatasets } from "../hooks/useDatasets";
import { REVIEW_GROUP, reviewDatasetId, reviewGroup } from "../lib/reviewVocab";
import { toggleReviewItem } from "../lib/storage";

const PER_PAGE = 20;

/** First 3 pages, the current page, and the last page; -1 marks a gap ("…"). */
function pageList(page: number, pages: number): number[] {
  const keep = [...new Set([0, 1, 2, page, pages - 1])].filter((p) => p >= 0 && p < pages).sort((a, b) => a - b);
  const out: number[] = [];
  keep.forEach((p, i) => {
    if (i > 0 && p - keep[i - 1] > 1) out.push(-1);
    out.push(p);
  });
  return out;
}

function Pager({ page, pages, go }: { page: number; pages: number; go: (p: number) => void }) {
  if (pages <= 1) return null;
  const btn = "min-w-[30px] h-9 px-1 rounded-lg text-sm font-bold tap-active";
  return (
    <div className="mt-4 flex items-center justify-center gap-1 flex-wrap">
      <button disabled={page === 0} onClick={() => go(page - 1)} className={`${btn} bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-30`}>
        ‹
      </button>
      {pageList(page, pages).map((p, i) =>
        p < 0 ? (
          <span key={`gap${i}`} className="px-1 text-gray-400">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => go(p)}
            className={`${btn} ${p === page ? "bg-blue-500 text-white" : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200"}`}
          >
            {p + 1}
          </button>
        ),
      )}
      <button disabled={page === pages - 1} onClick={() => go(page + 1)} className={`${btn} bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-30`}>
        ›
      </button>
    </div>
  );
}

function ItemRow({ it, lang, starred, onStar, onDelete }: { it: NoteItem; lang: NoteLang; starred: boolean; onStar: () => void; onDelete?: () => void }) {
  return (
    <div className={`px-4 py-3 ${starred ? "bg-amber-50/60 dark:bg-amber-900/10" : ""}`}>
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          {it.tag && <span className="inline-block mb-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">{it.tag}</span>}
          <div className="text-lg font-bold text-gray-900 dark:text-gray-50 leading-loose">
            {lang === "ja" && !it.reading ? <Furigana text={it.text} /> : it.text}
          </div>
          {it.reading && <div data-hide-with className="text-sm text-gray-500 dark:text-gray-400">{it.reading}</div>}
          <div className="text-base text-gray-700 dark:text-gray-200">{it.zh}</div>
          {it.note && <div className="mt-1 text-sm text-amber-700 dark:text-amber-300 whitespace-pre-line">💡 {it.note}</div>}
        </div>
        <button
          onClick={onStar}
          aria-label={starred ? "取消星號" : "加星號"}
          title={starred ? "取消星號" : "還不熟，加星號多複習"}
          className={`p-1.5 text-xl leading-none tap-active ${starred ? "text-amber-400" : "text-gray-300 dark:text-gray-600"}`}
        >
          {starred ? "★" : "☆"}
        </button>
        <SpeakButton text={it.text} lang={lang} noStar />
        {onDelete && (
          <button onClick={onDelete} aria-label="刪除" className="p-1.5 text-base leading-none text-gray-300 dark:text-gray-600 tap-active">
            🗑
          </button>
        )}
      </div>
      {it.ex && (
        <div className="mt-2 flex items-start gap-2 bg-gray-50 dark:bg-gray-900/40 rounded-xl px-3 py-2">
          <div className="flex-1 min-w-0">
            <div className="text-base text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={it.ex} /> : it.ex}</div>
            {it.exZh && <div className="text-sm text-gray-500 dark:text-gray-400">{it.exZh}</div>}
          </div>
          <SpeakButton text={it.ex} lang={lang} noStar />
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
  // Each upload (one photo set / video / playlist) is its own section — never mixed.
  const [chatRev, setChatRev] = useState(0);
  const datasets = useDatasets();
  const groups = useMemo(() => {
    const review = lang === "ja" ? reviewGroup(datasets) : null;
    return review ? [...noteGroups(lang), review] : noteGroups(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, chatRev, datasets]);
  const gKey = params.get("g");
  const group = useMemo(() => groups.find((g) => g.key === gKey) ?? groups[0], [groups, gKey]);
  const isReview = group?.key === REVIEW_GROUP;
  const batches = useMemo(() => group?.batches ?? [], [group]);
  const total = group?.count ?? 0;

  const [page, setPage] = useState(0);
  const [stars, setStars] = useState(() => loadNoteStars());
  const [starFilter, setOnlyStar] = useState(false);
  const onlyStar = starFilter && !isReview;
  const starCount = useMemo(() => batches.reduce((n, b) => n + b.items.filter((it) => stars.has(it.id)).length, 0), [batches, stars]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [lang, page, group?.key]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s && !onlyStar) return batches;
    return batches
      .map((b) => ({
        ...b,
        items: b.items.filter(
          (it) => (!onlyStar || stars.has(it.id)) && (!s || [it.text, it.reading, it.zh, it.note, it.ex, it.exZh, it.tag].some((x) => x?.toLowerCase().includes(s))),
        ),
      }))
      .filter((b) => b.items.length > 0);
  }, [batches, q, onlyStar, stars]);

  // Flatten to (batch, item) so pages hold exactly PER_PAGE items, then regroup by batch for display.
  const flat = useMemo(() => shown.flatMap((b) => b.items.map((it, i) => ({ b, it, n: i + 1 }))), [shown]);
  const pages = Math.max(1, Math.ceil(flat.length / PER_PAGE));
  const cur = Math.min(page, pages - 1);
  const pageGroups = useMemo(() => {
    const out: { b: (typeof shown)[number]; rows: { it: NoteItem; n: number }[] }[] = [];
    for (const r of flat.slice(cur * PER_PAGE, (cur + 1) * PER_PAGE)) {
      const last = out[out.length - 1];
      if (last && last.b.id === r.b.id) last.rows.push(r);
      else out.push({ b: r.b, rows: [r] });
    }
    return out;
  }, [flat, cur]);

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">📒 我的筆記</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">把手寫筆記拍照／錄影傳給 Claude，整理成一條一條放這裡，新的筆記會接在最上面</p>

      <div className="mt-4 grid grid-cols-2 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {(["ja", "de"] as NoteLang[]).map((l) => (
          <button
            key={l}
            onClick={() => {
              setParams({ lang: l }, { replace: true });
              setQ("");
              setPage(0);
            }}
            className={`py-2 rounded-xl text-base font-bold tap-active ${l === lang ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"}`}
          >
            {l === "ja" ? "🇯🇵 日文" : "🇩🇪 德文"}
          </button>
        ))}
      </div>

      {groups.length > 1 && (
        <div className="mt-3 space-y-1.5">
          {groups.map((g) => (
            <button
              key={g.key}
              onClick={() => {
                setParams({ lang, g: g.key }, { replace: true });
                setPage(0);
                setQ("");
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left tap-active border ${g.key === group?.key ? "bg-blue-500 border-blue-500 text-white" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100"}`}
            >
              <span className="text-lg">{g.key === REVIEW_GROUP ? "⭐" : g.key === CHAT_GROUP ? "💬" : g.label.startsWith("YouTube") ? "📺" : "📝"}</span>
              <span className="flex-1 min-w-0 font-bold text-sm truncate">{g.label}</span>
              <span className={`text-xs tabular-nums whitespace-nowrap ${g.key === group?.key ? "text-blue-100" : "text-gray-400"}`}>
                {g.key === REVIEW_GROUP ? `${g.count} 個單字` : `${g.uploaded.slice(5, 10).replace("-", "/")} 上傳・${g.count} 條`}
              </span>
            </button>
          ))}
        </div>
      )}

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
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              placeholder={`搜尋 ${total} ${isReview ? "個單字" : "條筆記"}⋯`}
              className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            />
            {!isReview && (
              <button
                onClick={() => navigate(`/drill/session?lang=${lang}&level=${lang === "ja" ? "N5" : "A1"}&topic=note-${lang}&mode=speak`)}
                className="px-3 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active whitespace-nowrap"
              >
                🗣️ 特訓
              </button>
            )}
          </div>
          {isReview && (
            <>
              <div className="mt-2 flex flex-wrap gap-2">
                {batches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => navigate(`/learn/${reviewDatasetId(b.id)}/session`, { state: { planType: "all", reviewOnly: true } })}
                    className="px-3 py-1.5 rounded-full text-sm font-bold tap-active bg-gradient-to-r from-amber-400 to-orange-500 text-white"
                  >
                    🃏 {b.title}卡片複習（{b.items.length}）
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-400">記住了就按 ★，單字會從這裡移除</p>
            </>
          )}
          <div className={`mt-2 items-center gap-2 ${isReview ? "hidden" : "flex"}`}>
            <button
              onClick={() => {
                setOnlyStar((v) => !v);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-full text-sm font-bold tap-active border ${onlyStar ? "bg-amber-400 border-amber-400 text-white" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"}`}
            >
              ★ 只看星號 {starCount}
            </button>
            {starCount > 0 && (
              <button
                onClick={() => navigate(`/drill/session?lang=${lang}&level=${lang === "ja" ? "N5" : "A1"}&topic=note-star-${lang}&mode=speak`)}
                className="px-3 py-1.5 rounded-full text-sm font-bold tap-active bg-gradient-to-r from-amber-400 to-orange-500 text-white"
              >
                ⭐ 複習星號
              </button>
            )}
            {starCount === 0 && <span className="text-xs text-gray-400">還不熟的按 ☆ 加星號，就能集中複習</span>}
          </div>
          {flat.length === 0 && <p className="mt-8 text-center text-gray-400">{onlyStar && !q.trim() ? "還沒有星號筆記，按 ☆ 加入" : "找不到符合的筆記"}</p>}
          {pages > 1 && (
            <p className="mt-3 text-xs text-center text-gray-400 tabular-nums">
              第 {cur + 1} / {pages} 頁・第 {cur * PER_PAGE + 1}–{Math.min((cur + 1) * PER_PAGE, flat.length)} 條（共 {flat.length} 條）
            </p>
          )}
          {pageGroups.map(({ b, rows }) => (
            <div key={b.id} className="mt-4">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="font-bold text-gray-900 dark:text-gray-50">{b.title}</span>
                <span className="text-xs text-gray-400 tabular-nums">
                  {b.date}・第 {rows[0].n}–{rows[rows.length - 1].n} 條 / {b.items.length}
                </span>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                {rows.map(({ it }) => (
                  <ItemRow key={it.id} it={it} lang={lang} starred={isReview || stars.has(it.id)}
                    onStar={() => {
                      if (isReview) {
                        toggleReviewItem(reviewDatasetId(b.id), it.id);
                        setChatRev((r) => r + 1);
                      } else setStars(toggleNoteStar(it.id));
                    }}
                    onDelete={
                      b.id === "chat"
                        ? () => {
                            removeChatNote(it.id);
                            setChatRev((r) => r + 1);
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          ))}
          <Pager page={cur} pages={pages} go={setPage} />
        </>
      )}
    </div>
  );
}
