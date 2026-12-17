import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import Furigana from "../components/Furigana";
import { Block, ConfidenceButtons, DuoStar, OutcomeBanner, RoleLegend, SegLine, Zone } from "../components/DuoParts";
import { deText, jaText, type Seg } from "../data/duo";
import { buildSession, gradeDuo, itemKey, keyLabel, loadDuo, type DuoCard, type DuoLang, type DuoMode, type Outcome } from "../lib/duoSrs";
import { canRecognize, listenOnce, stopSpeaking } from "../lib/speech";
import { getFuriganaHtml, loadFuriganaMap } from "../lib/furigana";
import { recordAction } from "../lib/streak";
import GermanHelp from "../components/GermanHelp";

const MODE_TITLE: Record<DuoMode, string> = {
  daily: "📅 今日雙語混合複習",
  case: "🧱 格位積木",
  trap: "🪤 陷阱題",
  verb: "⏩ 動詞放句尾",
  ff: "🎭 借字雷達",
  polite: "🎚️ 敬語切換",
  word: "🔤 雙語單字",
  star: "⭐ 星號複習",
};

const MODES = Object.keys(MODE_TITLE) as DuoMode[];

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

// ── 格位積木 ─────────────────────────────────────────────────────────────────

/** Tap blocks in order (levels 0–1) — colours fade away at level 1. */
function BlockBuilder({ segs, lang, color, value, onChange, locked }: { segs: Seg[]; lang: DuoLang; color: boolean; value: number[]; onChange: (v: number[]) => void; locked: boolean }) {
  const order = useMemo(() => shuffle(segs.map((_, i) => i)), [segs]);
  return (
    <>
      <div className="min-h-[2.75rem] flex flex-wrap gap-1 border-b border-dashed border-gray-300 dark:border-gray-600 pb-2">
        {value.length === 0 && <span className="text-sm text-gray-400 py-1.5">點下面的積木排出句子</span>}
        {value.map((i, k) => (
          <Block key={k} seg={segs[i]} lang={lang} color={color} furigana={color} onClick={locked ? undefined : () => onChange(value.filter((_, j) => j !== k))} />
        ))}
      </div>
      {!locked && (
        <div className="mt-2 flex flex-wrap gap-1">
          {order.map((i) => (
            <Block key={i} seg={segs[i]} lang={lang} color={color} furigana={color} dim={value.includes(i)} onClick={() => onChange([...value, i])} />
          ))}
        </div>
      )}
    </>
  );
}

/** Free recall (level ≥ 2): type or say it. */
function RecallInput({ lang, value, onChange, locked }: { lang: DuoLang; value: string; onChange: (v: string) => void; locked: boolean }) {
  const [listening, setListening] = useState(false);
  const mic = () => {
    stopSpeaking();
    setListening(true);
    listenOnce(lang)
      .result.then((alts) => alts[0] && onChange(alts[0]))
      .catch(() => {})
      .finally(() => setListening(false));
  };
  return (
    <div className="flex gap-2">
      <input
        value={value}
        disabled={locked}
        onChange={(e) => onChange(e.target.value)}
        placeholder={lang === "ja" ? "用日文打出整句（或按 🎤 說）" : "Auf Deutsch tippen（或按 🎤 說）"}
        className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
      />
      {canRecognize() && !locked && (
        <button onClick={mic} className={`w-11 shrink-0 rounded-xl text-lg tap-active ${listening ? "bg-red-500 text-white animate-pulse" : "bg-orange-100 dark:bg-orange-900/40"}`}>
          🎤
        </button>
      )}
    </div>
  );
}

/** reading of a Japanese sentence from the furigana map (漢字 → かな), if known */
function reading(text: string): string | null {
  const html = getFuriganaHtml(text);
  return html ? html.replace(/<ruby>.*?<rt>(.*?)<\/rt><\/ruby>/g, "$1").replace(/<[^>]+>/g, "") : null;
}

const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s\p{P}\p{S}]/gu, "");

/**
 * Exact match (after normalising): the case endings and particles ARE the point here, so
 * "den Freund" for "dem Freund" or を for に must not pass as "close enough".
 * Japanese also accepts all-kana and dropping 「私は」.
 */
function recallOk(input: string, segs: Seg[], lang: DuoLang): boolean {
  const got = norm(input);
  if (lang === "de") return got === norm(deText(segs));
  const full = jaText(segs);
  const variants = [full];
  const r = reading(full);
  if (r) variants.push(r);
  if (segs[0]?.[0] === "私は") {
    variants.push(jaText(segs.slice(1)));
    if (r?.startsWith("わたしは")) variants.push(r.slice(4));
  }
  return variants.some((v) => norm(v) === got);
}

function CaseCard({ card, onDone }: { card: Extract<DuoCard, { kind: "case" }>; onDone: (correct: boolean, confident: boolean) => Outcome }) {
  const it = card.item;
  // frozen for this card (grading changes the level while the answer is shown)
  const [level] = useState(() => loadDuo()[card.key]?.level ?? 0);
  const stage = level >= 2 ? "recall" : level === 1 ? "plain" : "color";
  const [first] = useState<DuoLang>(() => (Math.random() < 0.5 ? "de" : "ja"));
  const langs: DuoLang[] = first === "de" ? ["de", "ja"] : ["ja", "de"];
  const [built, setBuilt] = useState<Record<DuoLang, number[]>>({ ja: [], de: [] });
  const [typed, setTyped] = useState<Record<DuoLang, string>>({ ja: "", de: "" });
  const [res, setRes] = useState<{ ok: Record<DuoLang, boolean>; outcome?: Outcome; confident: boolean } | null>(null);

  const segsOf = (l: DuoLang) => (l === "ja" ? it.ja : it.de);
  const okFor = (l: DuoLang) => (stage === "recall" ? recallOk(typed[l], segsOf(l), l) : built[l].length === segsOf(l).length && built[l].every((v, k) => segsOf(l)[v][0] === segsOf(l)[k][0]));
  const ready = stage === "recall" ? typed.ja.trim() && typed.de.trim() : built.ja.length === it.ja.length && built.de.length === it.de.length;

  const check = (confident: boolean) => {
    const ok = { ja: okFor("ja"), de: okFor("de") };
    // free recall that didn't match: let the learner confirm first (recognition / spelling can differ)
    if (stage === "recall" && !(ok.ja && ok.de)) setRes({ ok, confident });
    else setRes({ ok, confident, outcome: onDone(ok.ja && ok.de, confident) });
  };

  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-400">
        {it.cat === "trap" ? "🪤 陷阱題：小心兩種語言不一樣！" : it.cat === "verb" ? "⏩ 注意動詞的位置" : "🧱 用兩種語言說出同一句"}
        ・{stage === "color" ? "提示：同色積木" : stage === "plain" ? "提示減少：沒有顏色" : "不給提示：自己打或說出來"}
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-gray-50">{it.zh}</div>
      {stage === "color" && !res && <RoleLegend />}
      {langs.map((l) => (
        <Zone key={l} lang={l} title={res ? (res.ok[l] ? "✓" : "✗") : undefined}>
          {stage === "recall" ? (
            <RecallInput lang={l} value={typed[l]} onChange={(v) => setTyped({ ...typed, [l]: v })} locked={!!res} />
          ) : (
            <BlockBuilder segs={segsOf(l)} lang={l} color={stage === "color"} value={built[l]} onChange={(v) => setBuilt({ ...built, [l]: v })} locked={!!res} />
          )}
          {res && (res.ok[l] && stage !== "recall" ? (
            <div className="mt-1 flex items-center gap-1 text-xs text-gray-400 font-sans -ml-1.5">
              <SpeakButton text={l === "ja" ? jaText(it.ja) : deText(it.de)} lang={l} noStar noTrans keepShown /> 聽一次
            </div>
          ) : (
            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="text-[11px] text-gray-400 font-sans">正確答案</div>
              <div className="flex items-start gap-1">
                <SegLine segs={segsOf(l)} lang={l} />
                <SpeakButton text={l === "ja" ? jaText(it.ja) : deText(it.de)} lang={l} noStar noTrans keepShown />
              </div>
            </div>
          ))}
          {res && l === "de" && (
            <div className="mt-1.5">
              <GermanHelp text={deText(it.de)} segs={it.de} />
            </div>
          )}
        </Zone>
      ))}
      {res ? (
        <>
          {it.note && <div className="text-sm bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-100">💡 {it.note}</div>}
          <RoleLegend />
          {res.outcome ? (
            <OutcomeBanner outcome={res.outcome} />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setRes({ ...res, outcome: onDone(false, res.confident) })} className="py-3 rounded-xl font-bold bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-200 tap-active">
                ✗ 確認答錯
              </button>
              <button onClick={() => setRes({ ...res, ok: { ja: true, de: true }, outcome: onDone(true, res.confident) })} className="py-3 rounded-xl font-bold bg-emerald-500 text-white tap-active">
                ✓ 我其實答對了
              </button>
            </div>
          )}
        </>
      ) : (
        <ConfidenceButtons onPick={check} disabled={!ready} label="檢查" />
      )}
    </div>
  );
}

// ── 借字雷達 ────────────────────────────────────────────────────────────────

function FFCard({ card, onDone }: { card: Extract<DuoCard, { kind: "ff" }>; onDone: (correct: boolean, confident: boolean) => Outcome }) {
  const f = card.item;
  const opts = useMemo(() => shuffle(f.options.map((o, i) => ({ o, i }))), [f]);
  const [sel, setSel] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-400">🎭 借字雷達：日文裡的德文外來語</div>
      <div className="text-xl font-bold text-gray-900 dark:text-gray-50">{f.q}</div>
      <div className="space-y-2">
        {opts.map(({ o, i }) => {
          const show = outcome !== null;
          const cls = show
            ? i === f.answer
              ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30"
              : i === sel
                ? "border-red-400 bg-red-50 dark:bg-red-900/30"
                : "border-gray-200 dark:border-gray-700 opacity-60"
            : i === sel
              ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
              : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800";
          return (
            <button key={i} disabled={show} onClick={() => setSel(i)} className={`w-full text-left px-3 py-2.5 rounded-xl border text-gray-900 dark:text-gray-50 tap-active ${cls}`}>
              {o}
            </button>
          );
        })}
      </div>
      {outcome ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Zone lang="de">
              <div className="flex items-center gap-1 font-bold text-lg">
                {f.de} <SpeakButton text={f.de} lang="de" noStar noTrans keepShown />
              </div>
              <div className="text-sm font-sans">{f.deMean}</div>
              <div className="mt-1">
                <GermanHelp text={f.de} />
              </div>
            </Zone>
            <Zone lang="ja">
              <div className="flex items-center gap-1 font-bold text-lg">
                {f.ja} <SpeakButton text={f.ja} lang="ja" noStar noTrans keepShown />
              </div>
              <div className="text-sm font-sans">{f.jaMean}</div>
            </Zone>
          </div>
          <div className="text-sm bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-100">
            {f.kind === "shift" ? "⚠️ 意思變了：" : "🔊 意思一樣、發音不同："}
            {f.tip}
          </div>
          <OutcomeBanner outcome={outcome} />
        </>
      ) : (
        <ConfidenceButtons onPick={(c) => setOutcome(onDone(sel === f.answer, c))} disabled={sel === null} label="確定" />
      )}
    </div>
  );
}

// ── self-graded recall (敬語 / 單字) ─────────────────────────────────────────

function SelfGrade({ onGrade }: { onGrade: (ok: boolean) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button onClick={() => onGrade(true)} className="py-3 rounded-xl font-bold bg-emerald-500 text-white tap-active">
        ✓ 我說對了
      </button>
      <button onClick={() => onGrade(false)} className="py-3 rounded-xl font-bold bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-200 tap-active">
        ✗ 沒說對
      </button>
    </div>
  );
}

function PoliteCard({ card, onDone }: { card: Extract<DuoCard, { kind: "polite" }>; onDone: (correct: boolean, confident: boolean) => Outcome }) {
  const p = card.item;
  const polite = card.reg === "polite";
  const [confident, setConfident] = useState<boolean | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const de = polite ? p.sie : p.du;
  const ja = polite ? p.polite : p.casual;
  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-400">🎚️ 敬語切換：du／Sie ↔ 常體／敬體</div>
      <div className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${polite ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200" : "bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200"}`}>
        {polite ? "🙇 對長輩／陌生人說（Sie・です・ます）" : "👫 對朋友說（du・常體）"}
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-gray-50">{p.zh}</div>
      <p className="text-sm text-gray-500 dark:text-gray-400">先在心裡（或小聲）用德文和日文各說一次，再看答案。</p>
      {confident === null ? (
        <ConfidenceButtons onPick={setConfident} />
      ) : (
        <>
          <Zone lang="de">
            <div className="flex items-center gap-1 text-lg font-bold">
              {de} <SpeakButton text={de} lang="de" noStar noTrans keepShown />
            </div>
            <div className="text-xs text-gray-400 font-sans">{polite ? `對朋友：${p.du}` : `對長輩：${p.sie}`}</div>
            <div className="mt-1">
              <GermanHelp text={`${p.du} ${p.sie}`} />
            </div>
          </Zone>
          <Zone lang="ja">
            <div className="flex items-center gap-1 text-lg font-bold">
              <Furigana text={ja} /> <SpeakButton text={ja} lang="ja" noStar noTrans keepShown />
            </div>
            <div className="text-xs text-gray-400 font-sans">{polite ? `對朋友：${p.casual}` : `對長輩：${p.polite}`}</div>
          </Zone>
          {outcome ? <OutcomeBanner outcome={outcome} /> : <SelfGrade onGrade={(ok) => setOutcome(onDone(ok, confident))} />}
        </>
      )}
    </div>
  );
}

function WordCard({ card, onDone }: { card: Extract<DuoCard, { kind: "word" }>; onDone: (correct: boolean, confident: boolean) => Outcome }) {
  const w = card.item;
  const [confident, setConfident] = useState<boolean | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [peek, setPeek] = useState(false);
  const answer = card.lang === "ja" ? w.ja : w.de;
  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-400">{card.via === "zh" ? "🔤 看中文，說出外語" : "🪜 直連模式：不經過中文，直接換成另一個外語"}</div>
      {card.via === "zh" ? (
        <div className="text-3xl font-bold text-gray-900 dark:text-gray-50">{w.zh}</div>
      ) : (
        <Zone lang={card.via}>
          <div className="text-3xl font-bold flex items-center gap-1">
            {card.via === "ja" ? <Furigana text={w.ja} /> : w.de}
            <SpeakButton text={card.via === "ja" ? w.ja : w.de} lang={card.via} noStar noTrans keepShown />
          </div>
          <button onClick={() => setPeek(true)} className="mt-1 text-xs text-gray-400 font-sans underline">
            {peek ? w.zh : "卡住了？偷看中文"}
          </button>
          {card.via === "de" && (
            <div className="mt-1">
              <GermanHelp text={w.de} />
            </div>
          )}
        </Zone>
      )}
      <div className="text-lg font-bold text-gray-700 dark:text-gray-200">→ 用 {card.lang === "ja" ? "🗼 日文" : "🐻 德文"} 怎麼說？</div>
      {confident === null ? (
        <ConfidenceButtons onPick={setConfident} />
      ) : (
        <>
          <Zone lang={card.lang}>
            <div className="text-3xl font-bold flex items-center gap-1">
              {card.lang === "ja" ? <Furigana text={answer} /> : answer}
              <SpeakButton text={answer} lang={card.lang} noStar noTrans keepShown />
            </div>
            {card.via !== "zh" && <div className="text-xs text-gray-400 font-sans">{w.zh}</div>}
            {card.lang === "de" && (
              <div className="mt-1">
                <GermanHelp text={w.de} />
              </div>
            )}
          </Zone>
          {outcome ? <OutcomeBanner outcome={outcome} /> : <SelfGrade onGrade={(ok) => setOutcome(onDone(ok, confident))} />}
        </>
      )}
    </div>
  );
}

// ── page ─────────────────────────────────────────────────────────────────────

/** A fresh session whenever the mode in the URL changes. */
export default function DuoSessionPage() {
  const { mode: m } = useParams();
  const mode: DuoMode = MODES.includes(m as DuoMode) ? (m as DuoMode) : "daily";
  return <Session key={mode} mode={mode} />;
}

function Session({ mode }: { mode: DuoMode }) {
  const navigate = useNavigate();
  const [queue, setQueue] = useState<DuoCard[]>(() => buildSession(mode));
  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [tally, setTally] = useState<Record<Outcome, number>>({ levelUp: 0, notYet: 0, guessed: 0, risk: 0, wrong: 0 });
  const [requeued, setRequeued] = useState<Set<string>>(new Set());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => stopSpeaking();
  }, [idx]);
  useEffect(() => {
    loadFuriganaMap(); // readings are needed to accept all-kana answers
  }, []);

  const card = queue[idx];

  const onDone = (correct: boolean, confident: boolean): Outcome => {
    const out = gradeDuo(card.key, correct, confident);
    recordAction();
    setAnswered(true);
    setTally((t) => ({ ...t, [out]: t[out] + 1 }));
    // wrong → once more at the end of this session
    if (!correct && !requeued.has(card.key)) {
      setRequeued(new Set(requeued).add(card.key));
      setQueue((q) => [...q, card]);
    }
    return out;
  };

  const next = () => {
    setAnswered(false);
    setIdx((i) => i + 1);
  };

  if (queue.length === 0)
    return (
      <div className="text-center mt-12">
        <div className="text-5xl">{mode === "star" ? "☆" : "🎉"}</div>
        <p className="mt-3 text-lg font-bold text-gray-900 dark:text-gray-50">{mode === "star" ? "還沒有加星號的練習" : "今天要複習的都完成了！"}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          {mode === "star" ? "練習時按題目右上角的 ☆，就會收進這裡。" : "刻意留一點遺忘期，明天再來效果最好。"}
        </p>
        <button onClick={() => navigate("/")} className="mt-5 px-5 py-2.5 rounded-xl font-bold bg-blue-500 text-white tap-active">
          回雙語專區
        </button>
      </div>
    );

  if (!card) {
    const total = Object.values(tally).reduce((a, b) => a + b, 0);
    const ok = tally.levelUp + tally.notYet + tally.guessed;
    return (
      <div className="pb-12">
        <div className="text-center mt-8">
          <div className="text-5xl">{tally.risk ? "🧠" : "🏁"}</div>
          <h2 className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-50">
            {MODE_TITLE[mode]}・完成 {ok}/{total}
          </h2>
        </div>
        <div className="mt-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 space-y-1.5 text-sm text-gray-700 dark:text-gray-200">
          <div>⬆️ 隔天還記得、真正升級：<b>{tally.levelUp}</b></div>
          <div>✓ 今天答對（明天再考才算數）：<b>{tally.notYet}</b></div>
          <div>🤔 用猜的答對（不加分）：<b>{tally.guessed}</b></div>
          <div className="text-red-600 dark:text-red-400">⚠️ 錯覺點（有把握卻答錯）：<b>{tally.risk}</b></div>
          <div>✗ 答錯：<b>{tally.wrong}</b></div>
          <p className="pt-2 text-xs text-gray-400">
            「當下答對」很容易只是短期記憶（流暢性錯覺），所以這裡要隔天再答對才升級；錯覺點會優先排進明天的複習。
          </p>
        </div>
        <div className="mt-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="font-bold text-gray-900 dark:text-gray-50">這一輪的題目</div>
          <p className="text-xs text-gray-500 dark:text-gray-400">按 ☆ 收進「⭐ 星號複習」，之後集中複習</p>
          <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-700">
            {[...new Set(queue.map((c) => itemKey(c.key)))].map((k) => (
              <li key={k} className="flex items-center gap-2 py-1.5 text-sm text-gray-700 dark:text-gray-200">
                <span className="flex-1 min-w-0">{keyLabel(k)}</span>
                <DuoStar k={k} />
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => {
              setQueue(buildSession(mode));
              setIdx(0);
              setTally({ levelUp: 0, notYet: 0, guessed: 0, risk: 0, wrong: 0 });
              setRequeued(new Set());
            }}
            className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-500 to-blue-500 text-white tap-active"
          >
            再來一輪
          </button>
          <button onClick={() => navigate("/")} className="flex-1 py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 tap-active">
            回雙語專區
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <div className="flex items-center gap-2 mb-3">
        <button onClick={() => navigate("/")} className="text-sm text-blue-600 dark:text-blue-400 tap-active">
          ‹ 雙語專區
        </button>
        <span className="ml-auto text-sm text-gray-500 dark:text-gray-400 tabular-nums">
          {MODE_TITLE[mode]}・{idx + 1}/{queue.length}
        </span>
        <DuoStar k={card.key} />
      </div>
      <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden mb-4">
        <div className="h-full bg-gradient-to-r from-red-400 via-amber-400 to-slate-500 transition-all" style={{ width: `${(idx / queue.length) * 100}%` }} />
      </div>
      <div key={`${idx}-${card.key}`}>
        {card.kind === "case" ? (
          <CaseCard card={card} onDone={onDone} />
        ) : card.kind === "ff" ? (
          <FFCard card={card} onDone={onDone} />
        ) : card.kind === "polite" ? (
          <PoliteCard card={card} onDone={onDone} />
        ) : (
          <WordCard card={card} onDone={onDone} />
        )}
      </div>
      {answered && (
        <div className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-800 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="max-w-2xl mx-auto">
            <button onClick={next} className="w-full py-3.5 rounded-xl font-bold bg-gray-900 dark:bg-gray-50 text-white dark:text-gray-900 tap-active">
              下一題 →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
