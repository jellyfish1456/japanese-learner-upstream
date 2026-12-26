import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDatasetMetas, useDatasets } from "../hooks/useDatasets";
import { useDialogueDatasets } from "../hooks/useDialogues";
import { getArticlesByLevel } from "../data/shadowing";
import DatasetCard from "../components/DatasetCard";
import FilterBar from "../components/FilterBar";
import { loadReviewList } from "../lib/storage";
import StreakBar from "../components/StreakBar";
import DailyGrammar from "../components/DailyGrammar";
import GymEntry from "../components/GymEntry";
import HideLangCard from "../components/HideLangToggle";
import DramaEntry from "../components/DramaEntry";
import ScenesEntry from "../components/ScenesEntry";
import StarsEntry from "../components/StarsEntry";

export default function JapaneseHomePage() {
  const [categoryFilter, setCategoryFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const datasets = useDatasets();
  const metas = useDatasetMetas(categoryFilter || undefined, levelFilter || undefined);
  const navigate = useNavigate();

  // Review list counts per vocab dataset
  const vocabReviews = useMemo(() => [
    { level: "N5", datasetId: "n5_vocab", count: loadReviewList("n5_vocab").length },
    { level: "N4", datasetId: "n4_vocab", count: loadReviewList("n4_vocab").length },
    { level: "N3", datasetId: "n3_vocab", count: loadReviewList("n3_vocab").length },
  ].filter((r) => r.count > 0), []);

  // Extract unique categories and levels for filter bar
  const dialogueDatasets = useDialogueDatasets();

  const categories = useMemo(
    () => [...new Set(datasets.map((d) => d.category))],
    [datasets],
  );
  const levels = useMemo(
    () => [...new Set(datasets.map((d) => d.level))].sort(),
    [datasets],
  );

  return (
    <div>
      {/* Streak + Daily Grammar + Quick Quiz */}
      <StreakBar />

      {/* Beginner path */}
      <div className="bg-gradient-to-r from-amber-50 to-red-50 dark:from-amber-900/20 dark:to-red-900/20 rounded-2xl border border-amber-200 dark:border-amber-800 p-4 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">💡</span>
          <span className="text-sm font-bold text-amber-700 dark:text-amber-300">建議學習順序</span>
        </div>
        <ol className="mt-2 space-y-1.5 text-sm text-gray-700 dark:text-gray-200">
          {[
            { n: "1", t: "零基礎先學五十音", to: "/kana", b: "あ 五十音" },
            { n: "2", t: "每天短句特訓 10 句（上方）", to: "/drill", b: "🗣️ 開始" },
            { n: "3", t: "背 N5 單字、看 N5 文法辭典", to: "/grammar-lessons/n5", b: "📖 文法" },
          ].map((s) => (
            <li key={s.n} className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">{s.n}</span>
              <span className="flex-1">{s.t}</span>
              <button onClick={() => navigate(s.to)} className="text-xs font-bold px-2.5 py-1 rounded-full bg-white dark:bg-gray-800 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 tap-active">
                {s.b}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="mb-4">
        <HideLangCard lang="ja" />
      </div>

      <button
        onClick={() => navigate("/notes?lang=ja")}
        className="w-full mb-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 flex items-center gap-3 tap-active shadow-sm"
      >
        <span className="text-3xl">📒</span>
        <span className="text-left flex-1 min-w-0">
          <span className="block font-bold text-gray-900 dark:text-gray-50">我的筆記</span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">手寫筆記整理成一條一條，可聽、可複製、可特訓</span>
        </span>
        <span className="text-gray-400">›</span>
      </button>

      <DramaEntry />

      <DailyGrammar />

      {/* Quick Quiz */}
      <button
        onClick={() => navigate("/quick-quiz")}
        className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm mb-8"
      >
        <div className="text-4xl">⚡</div>
        <div className="text-left">
          <div className="text-lg font-bold">速測 5 題</div>
          <div className="text-xs opacity-80 mt-0.5">隨機單字 + 文法，30 秒搞定</div>
        </div>
        <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>

      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">學習集</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">選擇一個學習集開始複習</p>
      </div>

      {/* Create new dataset button */}
      <button
        onClick={() => navigate("/manage/new")}
        className="w-full mb-4 py-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 font-semibold hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors tap-active"
      >
        + 新增學習集
      </button>

      <FilterBar
        categories={categories}
        levels={levels}
        selectedCategory={categoryFilter}
        selectedLevel={levelFilter}
        onCategoryChange={setCategoryFilter}
        onLevelChange={setLevelFilter}
      />

      {metas.length === 0 ? (
        <div className="text-center py-12 text-gray-400 dark:text-gray-500">
          <div className="text-4xl mb-3">📚</div>
          <p>沒有找到符合條件的學習集</p>
        </div>
      ) : (
        <div className="space-y-3">
          {metas.map((meta) => (
            <DatasetCard key={meta.id} dataset={meta} />
          ))}
        </div>
      )}

      <GymEntry lang="ja" />

      {/* 每日練習 */}
      <div className="mt-8">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">每日練習</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">每天一組：10 題單字 + 10 題文法</p>
        </div>
        <button
          onClick={() => navigate("/daily-practice")}
          className="w-full bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
        >
          <div className="text-4xl">📝</div>
          <div className="text-left">
            <div className="text-lg font-bold">開始今日練習</div>
            <div className="text-xs opacity-80 mt-0.5">單字翻譯 + 文法克漏字，每天題目不同</div>
          </div>
          <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* 短語搜尋 */}
      <div className="mt-8">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">短語搜尋</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">搜尋日文短語，找出跟讀文章和對話中的用法</p>
        </div>
        <button
          onClick={() => navigate("/phrase-search")}
          className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
        >
          <div className="text-4xl">🔍</div>
          <div className="text-left">
            <div className="text-lg font-bold">搜尋日文短語</div>
            <div className="text-xs opacity-80 mt-0.5">從跟讀文章、對話中找到真實用法</div>
          </div>
          <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* 再複習詞彙 */}
      {vocabReviews.length > 0 && (
        <div className="mt-8">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">⭐ 再複習詞彙</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">已標記待複習的單字</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {vocabReviews.map(({ level, datasetId, count }) => {
              const colors: Record<string, string> = {
                N5: "bg-amber-400 hover:bg-amber-500",
                N4: "bg-amber-500 hover:bg-amber-600",
                N3: "bg-amber-600 hover:bg-amber-700",
              };
              return (
                <button
                  key={level}
                  onClick={() => navigate(`/learn/${datasetId}/session`, { state: { planType: "all", reviewOnly: true } })}
                  className={`${colors[level] ?? "bg-amber-500"} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
                >
                  <div className="text-2xl mb-1">⭐</div>
                  <div className="text-lg font-bold">{level}</div>
                  <div className="text-xs opacity-90 mt-0.5">{count} 個單字</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Daily Dialogue + Listening sections */}
      {dialogueDatasets.length > 0 && (
        <>
          {/* 日常對話 */}
          <div className="mt-10">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">日常對話</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">情境會話練習，每句附日文發音</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {dialogueDatasets.map((ds) => {
                const dialogueColors: Record<string, { bg: string; icon: string }> = {
                  N5: { bg: "bg-green-500 hover:bg-green-600", icon: "🌱" },
                  N4: { bg: "bg-blue-500 hover:bg-blue-600", icon: "📗" },
                  N3: { bg: "bg-purple-500 hover:bg-purple-600", icon: "📘" },
                };
                const s = dialogueColors[ds.level] ?? { bg: "bg-gray-500 hover:bg-gray-600", icon: "💬" };
                return (
                  <button
                    key={ds.level}
                    onClick={() => navigate(`/dialogue/${ds.level.toLowerCase()}`)}
                    className={`${s.bg} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
                  >
                    <div className="text-3xl mb-2">{s.icon}</div>
                    <div className="text-lg font-bold">{ds.level}</div>
                    <div className="text-xs opacity-80 mt-0.5">{ds.dialogues.length} 個對話</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8">
            <ScenesEntry show="ja" />
            <StarsEntry lang="ja" />
          </div>

          {/* AI 口說陪練 */}
          <div className="mt-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">AI 口說陪練</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">跟 AI 用日文聊天・32 個情境（含遊日本）・⭐ 星號短句</p>
            </div>
            <button
              onClick={() => navigate("/speaking")}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
            >
              <div className="text-4xl">🎙️</div>
              <div className="text-left">
                <div className="text-lg font-bold">情境口說練習</div>
                <div className="text-xs opacity-80 mt-0.5">AI 聊天・情境短句・點餐問路看醫生⋯⋯</div>
              </div>
              <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>

          {/* 動詞變化 */}
          <div className="mt-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">動詞變化</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">三類動詞活用規則、常用單字與完整變化表</p>
            </div>
            <button
              onClick={() => navigate("/verb-conjugation")}
              className="w-full bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
            >
              <div className="text-4xl">🔄</div>
              <div className="text-left">
                <div className="text-lg font-bold">動詞活用表</div>
                <div className="text-xs opacity-80 mt-0.5">第一類・第二類・第三類，共 28 個常用動詞</div>
              </div>
              <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>

          {/* 跟讀練習 Shadowing */}
          <div className="mt-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">跟讀練習</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">逐句跟讀，加強口說與聽力</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {/* YouTube 自由跟讀 */}
              <button
                onClick={() => navigate("/shadowing/youtube")}
                className="col-span-2 bg-red-500 hover:bg-red-600 text-white rounded-2xl p-4 flex items-center gap-4 transition-colors tap-active shadow-sm"
              >
                <span className="text-3xl">📺</span>
                <div className="text-left">
                  <div className="text-lg font-bold">YouTube 自由跟讀</div>
                  <div className="text-xs opacity-80">貼上有日文 CC 的 YouTube 影片</div>
                </div>
              </button>
              {(["N5", "N4", "N3"] as const).map((lvl) => {
                const shadowColors: Record<string, { bg: string; icon: string }> = {
                  N5: { bg: "bg-green-500 hover:bg-green-600", icon: "🎙️" },
                  N4: { bg: "bg-blue-500 hover:bg-blue-600", icon: "🎤" },
                  N3: { bg: "bg-purple-500 hover:bg-purple-600", icon: "🔊" },
                };
                const s = shadowColors[lvl];
                const count = getArticlesByLevel(lvl).length;
                return (
                  <button
                    key={lvl}
                    onClick={() => navigate(`/shadowing/${lvl.toLowerCase()}`)}
                    className={`${s.bg} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
                  >
                    <div className="text-3xl mb-2">{s.icon}</div>
                    <div className="text-lg font-bold">{lvl}</div>
                    <div className="text-xs opacity-80 mt-0.5">{count} 篇文章</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 克漏字測驗 */}
          <div className="mt-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">克漏字測驗</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">選出正確文法填入空格，每回 20 題</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(["N5", "N4", "N3"] as const).map((lvl) => {
                const grammarColors: Record<string, { bg: string; icon: string }> = {
                  N5: { bg: "bg-green-500 hover:bg-green-600", icon: "✏️" },
                  N4: { bg: "bg-blue-500 hover:bg-blue-600", icon: "📝" },
                  N3: { bg: "bg-purple-500 hover:bg-purple-600", icon: "🖊️" },
                };
                const s = grammarColors[lvl];
                return (
                  <button
                    key={lvl}
                    onClick={() => navigate(`/grammar/${lvl.toLowerCase()}`)}
                    className={`${s.bg} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
                  >
                    <div className="text-3xl mb-2">{s.icon}</div>
                    <div className="text-lg font-bold">{lvl}</div>
                    <div className="text-xs opacity-80 mt-0.5">20 題克漏字</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 文法辭典 */}
          <div className="mt-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">文法辭典</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">JLPT 各級文法整理，含例句與解釋</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(["N5", "N4", "N3"] as const).map((lvl) => {
                const dictColors: Record<string, { bg: string; icon: string; count: string }> = {
                  N5: { bg: "bg-green-500 hover:bg-green-600", icon: "📖", count: "78" },
                  N4: { bg: "bg-blue-500 hover:bg-blue-600", icon: "📗", count: "128" },
                  N3: { bg: "bg-purple-500 hover:bg-purple-600", icon: "📘", count: "181" },
                };
                const s = dictColors[lvl];
                return (
                  <button
                    key={lvl}
                    onClick={() => navigate(`/grammar-lessons/${lvl.toLowerCase()}`)}
                    className={`${s.bg} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
                  >
                    <div className="text-3xl mb-2">{s.icon}</div>
                    <div className="text-lg font-bold">{lvl}</div>
                    <div className="text-xs opacity-80 mt-0.5">{s.count} 個文法</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 聽力練習 */}
          <div className="mt-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">聽力練習</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">聽日文選出正確中文，訓練聽解力</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {dialogueDatasets.map((ds) => {
                const listeningColors: Record<string, { bg: string; icon: string }> = {
                  N5: { bg: "bg-teal-500 hover:bg-teal-600", icon: "👂" },
                  N4: { bg: "bg-cyan-500 hover:bg-cyan-600", icon: "🎧" },
                  N3: { bg: "bg-indigo-500 hover:bg-indigo-600", icon: "🎵" },
                };
                const s = listeningColors[ds.level] ?? { bg: "bg-gray-500 hover:bg-gray-600", icon: "🔊" };
                return (
                  <button
                    key={ds.level}
                    onClick={() => navigate(`/listening/${ds.level.toLowerCase()}`)}
                    className={`${s.bg} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
                  >
                    <div className="text-3xl mb-2">{s.icon}</div>
                    <div className="text-lg font-bold">{ds.level}</div>
                    <div className="text-xs opacity-80 mt-0.5">100 題聽力</div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* JLPT 模擬練習 */}
      <div className="mt-8 mb-8">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">JLPT 模擬練習</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">文字語彙・文法・読解，模擬正式考題型</p>
        </div>
        <button
          onClick={() => navigate("/jlpt")}
          className="w-full bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
        >
          <div className="text-4xl">📝</div>
          <div className="text-left">
            <div className="text-lg font-bold">JLPT 考古練習</div>
            <div className="text-xs opacity-80 mt-0.5">N5 / N4 / N3 — 開源題庫</div>
          </div>
          <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* 日本旅遊推薦 — 移到最下面 */}
      <div className="mt-12 mb-8">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">日本旅遊推薦</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">點擊都道府縣，探索日本各地旅遊資訊</p>
        </div>
        <div className="space-y-3">
          <button
            onClick={() => navigate("/japan-travel")}
            className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
          >
            <div className="text-4xl">🗾</div>
            <div className="text-left">
              <div className="text-lg font-bold">日本地圖</div>
              <div className="text-xs opacity-80 mt-0.5">47 都道府縣・景點・美食・最佳季節</div>
            </div>
            <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
          <button
            onClick={() => navigate("/sengoku-timeline")}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-2xl p-5 flex items-center gap-4 transition-colors tap-active shadow-sm"
          >
            <div className="text-4xl">⏰</div>
            <div className="text-left">
              <div className="text-lg font-bold">戦国時代の時間線</div>
              <div className="text-xs opacity-80 mt-0.5">1467～1615 年の重要事件・戦役</div>
            </div>
            <svg className="w-5 h-5 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
