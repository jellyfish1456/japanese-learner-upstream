import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import { findWriting } from "../data/goethe";
import type { WritingTask } from "../data/goethe/types";
import { loadWriting, saveWriting } from "../lib/goetheProgress";
import { recordAction } from "../lib/streak";

function gptPrompt(w: WritingTask, text: string): string {
  return [
    `你是歌德學院 Goethe-Zertifikat ${w.level} Schreiben 的閱卷老師。`,
    `題目（Teil ${w.teil}）：${w.situation}`,
    w.points ? `必須寫到的內容點：\n${w.points.map((p) => `- ${p}`).join("\n")}` : "",
    w.words ? `字數約 ${w.words} 字，${w.formal ? "正式（Sie）" : "非正式（du）"}語氣。` : "",
    "",
    "以下是我的答案：",
    text.trim() || "（我還沒寫，請先給我一篇示範並解釋結構）",
    "",
    "請用繁體中文回覆：",
    "1. 依歌德評分標準（任務完成度：每個內容點都有寫到嗎？／溝通設計：開頭結尾、連接詞／詞彙／文法）逐項評語，並估計分數",
    "2. 逐句列出錯誤，寫出正確德文並簡短解釋（冠詞、格位、動詞位置特別注意）",
    `3. 最後給一篇修改後、符合 ${w.level} 程度的完整範文`,
  ]
    .filter(Boolean)
    .join("\n");
}

function FormTask({ w }: { w: WritingTask }) {
  const [vals, setVals] = useState<string[]>(() => (w.fields ?? []).map(() => ""));
  const [checked, setChecked] = useState(false);
  const ok = (i: number) => (w.fields ?? [])[i].answers.some((a) => vals[i].trim().toLowerCase().includes(a));
  return (
    <div>
      <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 text-base leading-relaxed text-gray-900 dark:text-gray-50">
        {w.source}
      </div>
      <div className="mt-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
        <div className="text-sm font-bold text-gray-500 dark:text-gray-400">Anmeldeformular</div>
        {(w.fields ?? []).map((f, i) => (
          <div key={f.label}>
            <label className="text-sm text-gray-600 dark:text-gray-300">
              {i + 1}. {f.label}
            </label>
            <input
              value={vals[i]}
              onChange={(e) => setVals((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
              disabled={checked}
              className={`mt-1 w-full px-3 py-2 rounded-xl border bg-white dark:bg-gray-900 text-base text-gray-900 dark:text-gray-50 ${
                checked ? (ok(i) ? "border-emerald-500" : "border-orange-400") : "border-gray-200 dark:border-gray-700"
              }`}
            />
            {checked && !ok(i) && <div className="text-xs text-orange-500 mt-0.5">答案：{f.answers[0]}</div>}
          </div>
        ))}
      </div>
      {!checked ? (
        <button
          onClick={() => {
            setChecked(true);
            recordAction();
          }}
          className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active"
        >
          對答案
        </button>
      ) : (
        <div className="mt-4 text-center font-bold text-gray-900 dark:text-gray-50">
          {(w.fields ?? []).filter((_, i) => ok(i)).length} / {(w.fields ?? []).length} 正確
        </div>
      )}
    </div>
  );
}

function TextTask({ w }: { w: WritingTask }) {
  const [text, setText] = useState(() => loadWriting(w.id));
  const [showModel, setShowModel] = useState(false);
  const [copied, setCopied] = useState(false);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const target = w.words ?? 30;

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="text-sm font-bold text-gray-500 dark:text-gray-400">寫到這 {w.points?.length} 點：</div>
        <ul className="mt-1 space-y-1">
          {w.points?.map((p) => (
            <li key={p} className="text-base text-gray-900 dark:text-gray-50">
              ☐ {p}
            </li>
          ))}
        </ul>
        <div className="mt-2 text-xs text-gray-400">
          約 {target} 字・{w.formal ? "正式信件（Sie、Sehr geehrte…、Mit freundlichen Grüßen）" : "朋友之間（du、Liebe/r…、Viele Grüße）"}
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          saveWriting(w.id, e.target.value);
        }}
        rows={8}
        placeholder="在這裡用德文寫…（會自動儲存）"
        className="mt-3 w-full px-4 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-base text-gray-900 dark:text-gray-50"
      />
      <div className={`text-right text-sm tabular-nums ${words >= target * 0.8 ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400"}`}>
        {words} / 約 {target} 字
      </div>

      <button
        onClick={async () => {
          await navigator.clipboard.writeText(gptPrompt(w, text));
          setCopied(true);
          recordAction();
        }}
        className="mt-3 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-white tap-active"
      >
        {copied ? "✅ 已複製！貼到 ChatGPT 請它批改" : "🤖 複製 ChatGPT 批改指令（含我的答案）"}
      </button>

      {w.redemittel && (
        <div className="mt-5">
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">常用句 Redemittel</h3>
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            {w.redemittel.map((r) => (
              <div key={r.de} className="flex items-center gap-2 px-4 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-base text-gray-900 dark:text-gray-50">{r.de}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{r.zh}</div>
                </div>
                <SpeakButton text={r.de} lang="de" />
              </div>
            ))}
          </div>
        </div>
      )}

      <button onClick={() => setShowModel((v) => !v)} className="mt-5 w-full py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">
        {showModel ? "收起範文" : "📄 看範文（先自己寫完再看！）"}
      </button>
      {showModel && w.model && (
        <div className="mt-3 space-y-2">
          <div className="flex items-start gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
            <p className="flex-1 whitespace-pre-line text-base text-gray-900 dark:text-gray-50">{w.model}</p>
            <SpeakButton text={w.model} lang="de" keepShown />
          </div>
          <p className="whitespace-pre-line text-sm text-gray-500 dark:text-gray-400 px-1">{w.modelZh}</p>
        </div>
      )}
    </div>
  );
}

export default function GoetheWritingPage() {
  const { taskId = "" } = useParams<{ taskId: string }>();
  const w = findWriting(taskId);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [taskId]);

  if (!w) return <div className="text-center py-16 text-gray-400">找不到題目</div>;

  return (
    <div className="pb-12">
      <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
        Goethe {w.level} · Schreiben Teil {w.teil}
      </div>
      <h2 className="mt-1 text-lg font-bold text-gray-900 dark:text-gray-50">{w.task}</h2>
      <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4">
        <p className="text-base text-gray-900 dark:text-gray-50">{w.situation}</p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{w.situationZh}</p>
      </div>
      <div className="mt-3">{w.kind === "form" ? <FormTask w={w} /> : <TextTask key={w.id} w={w} />}</div>
    </div>
  );
}
