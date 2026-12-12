import { useEffect, useState } from "react";
import SpeakButton from "./SpeakButton";
import JaText from "./JaText";
import { addChatNote, hasChatNote } from "../data/notes";
import { chat, isChinese, parseReply, stripRuby, type AiSettings, type ChatTopic } from "../lib/aiChat";
import { loadMemory, parseSummary, saveMemory, splitFix, summaryPrompt, usedPhrase, type SummaryAi } from "../lib/speakingCoach";

export interface SummaryTurn {
  role: "user" | "assistant";
  raw: string;
  fix?: string;
}

/** 📝 end-of-chat report: stats, corrections, phrases to learn, one-tap save to notes. */
export default function ChatSummary({
  turns,
  topic,
  settings,
  remember,
  onRestart,
  onBack,
}: {
  turns: SummaryTurn[];
  topic: ChatTopic;
  settings: AiSettings;
  /** free chat with a teacher → update the teacher's memory of the learner */
  remember: boolean;
  onRestart: () => void;
  onBack: () => void;
}) {
  const lang = topic.lang;
  const gemini = settings.backend === "gemini";
  const user = turns.filter((t) => t.role === "user");
  const said = user.map((t) => stripRuby(t.raw)).filter((t) => !isChinese(t, lang));
  const fixes = user.filter((t) => t.fix && !splitFix(t.fix).say).map((t) => ({ from: t.raw, ...splitFix(t.fix!) }));
  const says = user.filter((t) => t.fix && splitFix(t.fix).say).map((t) => ({ from: t.raw, ...splitFix(t.fix!) }));
  const good = user.filter((t) => t.fix === "").length;
  const targets = topic.targets ?? [];
  const used = targets.filter((p) => usedPhrase(p, said, lang));

  const [ai, setAi] = useState<SummaryAi | null>(null);
  const [aiErr, setAiErr] = useState("");
  const [loading, setLoading] = useState(gemini && user.length > 0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!gemini || user.length === 0) return;
    const transcript = turns
      .slice(-30)
      .map((t) => (t.role === "user" ? `Learner: ${stripRuby(t.raw)}` : `AI: ${parseReply(t.raw, lang).text}`))
      .join("\n");
    const memory = remember ? loadMemory(lang) : null;
    chat(settings, [{ role: "user", content: summaryPrompt(topic, transcript, memory) }], () => {}, 700, 0.3)
      .then((out) => {
        const s = parseSummary(out);
        setAi(s);
        if (remember && s.memory.length) saveMemory(lang, s.memory);
      })
      .catch((e) => setAiErr((e as Error).message))
      .finally(() => setLoading(false));
    // run once when the summary opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveAll = () => {
    const items = [
      ...fixes.map((f) => ({ text: f.sentence, zh: f.why.replace(/^[（(]|[）)]$/g, "") || "（AI 糾正）", tag: "AI 糾正" })),
      ...says.map((f) => ({ text: f.sentence, zh: f.why.replace(/^[（(]|[）)]$/g, "") || "（AI 教的說法）", tag: "AI 教的說法" })),
      ...(ai?.phrases ?? []).map((p) => ({ text: stripRuby(p.text), zh: p.zh || "（對話總結）", tag: "對話總結" })),
    ];
    for (const it of items) if (it.text && !hasChatNote(lang, it.text)) addChatNote(lang, it);
    setSaved(true);
  };
  const saveCount = fixes.length + says.length + (ai?.phrases.length ?? 0);

  const stat = (n: number | string, label: string, color: string) => (
    <div className="flex-1 text-center">
      <div className={`text-2xl font-bold tabular-nums ${color}`}>{n}</div>
      <div className="text-[11px] text-gray-500 dark:text-gray-400">{label}</div>
    </div>
  );

  return (
    <div className="mt-4 space-y-3">
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="font-bold text-lg text-gray-900 dark:text-gray-50">📝 這次對話的總結</div>
        <div className="mt-3 flex">
          {stat(user.length, "你說了幾句", "text-gray-900 dark:text-gray-50")}
          {gemini && stat(good, "✓ 說得很好", "text-emerald-600 dark:text-emerald-400")}
          {stat(fixes.length, "✏️ 可以更好", "text-amber-600 dark:text-amber-400")}
          {stat(says.length, "🗣️ 學到新說法", "text-blue-600 dark:text-blue-400")}
        </div>
        {targets.length > 0 && (
          <div className="mt-3 text-sm">
            <div className="font-bold text-gray-700 dark:text-gray-200">
              🎯 暖身句型用到 {used.length} / {targets.length}
            </div>
            <ul className="mt-1 space-y-0.5">
              {targets.map((p) => (
                <li key={p} className={used.includes(p) ? "text-emerald-700 dark:text-emerald-400" : "text-gray-400"}>
                  {used.includes(p) ? "✓" : "○"} {p}
                </li>
              ))}
            </ul>
          </div>
        )}
        {loading && <p className="mt-3 text-sm text-gray-400">AI 老師正在寫講評⋯</p>}
        {aiErr && <p className="mt-3 text-sm text-red-500">講評產生失敗（{aiErr}），下面的修正紀錄還是可以存。</p>}
        {ai?.comment && <p className="mt-3 text-sm text-gray-700 dark:text-gray-200 bg-blue-50 dark:bg-blue-900/20 rounded-xl px-3 py-2">💬 {ai.comment}</p>}
        {!gemini && <p className="mt-3 text-xs text-gray-400">用 Gemini 聊天的話，這裡還會有 AI 老師的講評和推薦句子。</p>}
      </div>

      {fixes.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-4">
          <div className="font-bold text-amber-800 dark:text-amber-200">✏️ 這些可以說得更好</div>
          <div className="mt-2 space-y-2.5">
            {fixes.map((f, i) => (
              <div key={i} className="text-sm">
                <div className="text-gray-400 line-through">{stripRuby(f.from)}</div>
                <div className="flex items-center gap-1">
                  <span className="text-base text-gray-900 dark:text-gray-50 leading-loose">
                    <JaText text={f.marked} lang={lang} />
                  </span>
                  <SpeakButton text={f.sentence} lang={lang} live />
                </div>
                {f.why && <div className="text-xs text-amber-800 dark:text-amber-200">{f.why}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {(says.length > 0 || (ai?.phrases.length ?? 0) > 0) && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-4">
          <div className="font-bold text-blue-800 dark:text-blue-200">📚 這次學到的說法</div>
          <div className="mt-2 space-y-2">
            {[...says.map((s) => ({ marked: s.marked, text: s.sentence, zh: `${stripRuby(s.from)} → ${s.why}` })), ...(ai?.phrases ?? []).map((p) => ({ marked: p.text, text: stripRuby(p.text), zh: p.zh }))].map((p, i) => (
              <div key={i} className="text-sm">
                <div className="flex items-center gap-1">
                  <span className="text-base text-gray-900 dark:text-gray-50 leading-loose">
                    <JaText text={p.marked} lang={lang} />
                  </span>
                  <SpeakButton text={p.text} lang={lang} live />
                </div>
                {p.zh && <div className="text-xs text-gray-500 dark:text-gray-400">{p.zh}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {remember && ai && ai.memory.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 text-sm">
          <div className="font-bold text-gray-900 dark:text-gray-50">🧠 老師記住了</div>
          <ul className="mt-1 ml-5 list-disc text-gray-600 dark:text-gray-300 space-y-0.5">
            {ai.memory.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-gray-400">下次聊天老師會記得這些（只存在這個瀏覽器）。</p>
        </div>
      )}

      {saveCount > 0 && (
        <button
          disabled={saved || loading}
          onClick={saveAll}
          className="w-full py-3 rounded-xl font-bold bg-emerald-500 text-white tap-active disabled:opacity-60"
        >
          {saved ? "✓ 已存進「我的筆記 → AI 聊天收藏」" : `📒 全部 ${saveCount} 句存進筆記`}
        </button>
      )}
      <div className="flex gap-2">
        <button onClick={onRestart} className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active">
          ↺ 再聊一次
        </button>
        <button onClick={onBack} className="flex-1 py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 tap-active">
          ‹ 回去
        </button>
      </div>
    </div>
  );
}
