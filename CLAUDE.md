# Japanese Learner App - Project Context

**Project**: 日文＋德文學習網站（Chris 每日日文學習 / 每日德文學習）  
**Tech Stack**: React + TypeScript + Vite + Tailwind CSS v4 + React Router v6  
**Hosted**: GitHub Pages `/japanese-learner-upstream/`  
**Repo**: https://github.com/jellyfish1456/japanese-learner-upstream

---

## ✅ MANDATORY AFTER EVERY TASK

1. **`npx tsc -b`** + **`npx eslint <changed files>`** — must pass (fast, ~10 s). Run the full `npm run build` only when vite.config / dependencies / PWA / data-loading change (build catches things tsc doesn't, e.g. Workbox size limits).
2. **`git push`** — **don't wait on CI** (`gh run watch` takes ~5 min because of e2e; the user finds it too slow, 2026-12-10). Tell the user it's pushed, then glance at `gh run list --limit 2` later (e.g. at the start of the next task) and fix immediately if red.

If tsc or lint fails → fix before pushing.

---

## ⚙️ Version Control Rule (AUTO-APPLY EVERY SESSION)

**File**: `src/pages/SettingsPage.tsx` → `const APP_VERSION = "CH{DATE}-{N}"`

- Format: `CH` + `YYYYMMDD` + `-` + sequence number starting at `1`
- **Increment rule**: Each commit that touches any source file must bump the version.
  - Same date → increment trailing number (`CH20260501-4` → `CH20260501-5`)
  - New date → reset to `-1`
- **Current version**: `CH20261205-16`
- Do this automatically — user will never need to ask.

---

## 🌐 Language Switch (日文 / 德文)

- `src/lib/language.ts`: `useLanguage()` (useSyncExternalStore) + `setLanguage()`, localStorage key `jp-learner:language` (`"ja"` | `"de"`)
- `src/pages/HomePage.tsx` = switcher + `JapaneseHomePage` or `GermanHomePage`; header title follows `LANG_META[lang].title`
- Japanese routes are unchanged (no prefix). German lives under `/de/...`
- `src/data/germanSections.ts` defines the German home (sections, planned items, A1/A2/B1). Unbuilt tiles go to `GermanComingSoonPage`. When a feature is built: add its real route in `App.tsx` **before** `/de/:section`, set `route` (single tile) or `ready: true` (byLevel tiles) on the section.
- Built so far: AI 口說陪練 (`/speaking`), 單字卡 (`/de/vocab/:level`), der/die/das (`/de/gender`), 文法辭典 (`/de/grammar-lessons/:level`), 動詞變化 (`/de/verbs`), 格變化 (`/de/cases`), 對話 (`/de/dialogue/:level[/:id]`, incl. 跟讀模式 — the shadowing tile routes here), 聽力 (`/de/listening/:level`), 克漏字 (`/de/grammar-quiz/:level`, data `data/german/quiz/*.json` from `de_quiz.txt`)
- 歌德檢定訓練 = real Goethe exam formats, data in `src/data/goethe/{types,a1,a2,b1,index}.ts`:
  - `teile` (Hören/Lesen Teil N, items with `audio` script / `text` / `opts` / `a` / `zh`, `plays` = times audio is played in the real exam, optional `shared` texts or `sharedAudio`) → `/de/goethe/run?level&module[&teil]` (`GoetheRunPage`; best % per Teil in `jp-learner:goethe-scores`; 60% = pass)
  - `writing` (form-filling or text with content points, model, Redemittel, ChatGPT marking prompt; drafts in `jp-learner:goethe-writing`) → `/de/goethe/write/:taskId`
  - `speaking` (random-draw cards, model, Redemittel, ChatGPT examiner prompt) → `/de/goethe/speak/:taskId`
  - All three levels are registered in `EXAMS`: A1 (Hören 3 / Lesen 3), A2 (Lesen 4 / Hören 4), B1 (Lesen 5 / Hören 4, incl. ad matching with "0 無" and "Wer sagt was?" discussion). Answer `a` must be a valid index in `opts`; options ≤8 chars with >3 choices render as a 4-column grid.
  - The German home page shows an `ExamBlock` (A1/A2/B1 tiles with passed-Teil counts) right under the study-order tip.
  - Hören audio = `speakScript()` in `speech.ts` (different neural voice per speaker, see German audio below)
  - `src/data/germanGoethe.ts` is now only the source of drill topics `gt-{level}` and 旅遊 (`/de/travel`, `src/data/germanTravel.ts`, 16 states + AT + CH; phrases → A2 drill topic `trv-de`)
- 文法表格 (`/de/tables?cat=`): `src/data/germanTables.ts` (`GRAMMAR_TABLES`, `LESSON_TABLES` maps lesson id → table ids shown inside the lesson); rendered by `GrammarTableView` (gender colours, `stem|ending` underlines the ending, 🙈 cover-and-recall mode). `GermanCasesPage` reuses these tables.
- **All German sections are built**; `GermanComingSoonPage` is now only a fallback for unknown `/de/*` routes
- `src/components/ClozeQuiz.tsx` = shared fill-in-the-blank quiz (`{s with ___, a, opts, why}`), used by cases + grammar-quiz

### German dialogues
- `data/german/dialogues/{a1,a2,b1}.json` (22 dialogues, source `scratchpad/gen/de_dialogues.txt`): `{id: dd-*, emoji, title, scene, lines[{speaker,de,zh}]}`
- Drill topic per dialogue (id = dialogue id, sentence ids `{dialogueId}-{lineIndex}`) → never reorder lines, only append
- Listening pool = dialogue lines + `de-*` sentence-bank topics (≥3 words)

### German grammar / verbs
- `data/german/grammar/{a1,a2,b1}.json` (37 lessons, source `scratchpad/gen/de_grammar.py`): `{id,title,point,explanation,examples[{de,zh}],tip}`; examples are drill topics `dgx-{lessonId}` (sentence ids `dgx-{lessonId}-{i}`)
- `data/german/verbs.json` (70 verbs, source `de_verbs.txt`): present[6], prateritum, aux (haben|sein|haben/sein), partizip; `—` = no form for that person
- `GermanCasesPage` keeps its tables and 30 cloze items inline

### German vocab (`data/german/vocab/{a1,a2,b1}.json`)
- 552 words: `{id, kind: noun|verb|adj|adv, word, zh, ex, exZh, article?, plural?, forms?}`; `article: null` = plural-only noun
- Source: `scratchpad/gen/de_vocab_{a1,a2,b1}.txt` (`type|word|forms|zh|example|exZh`) → `de_vocab.py`. IDs `dv-{level}-{slug}` are progress keys: append only.
- `src/data/germanVocab.ts`: `getGermanVocab`, `genderNouns`, `genderHint` (suffix rules), `ARTICLE_STYLE` (der 藍 / die 紅 / das 綠)
- Vocab SRS uses the drill Leitner logic with its own key `jp-learner:de-vocab` (`loadDrill(DE_VOCAB_KEY)`); gender-quiz misses in `jp-learner:de-gender-miss`
- Every vocab example sentence is also a drill sentence (`{wordId}-ex`, topics `dvx-{level}-{kind}-{n}`); `/drill/session?topic=dvx-a1-*` drills a prefix

---

## 🗣️ 短句特訓 (Phrase Drill) — user's top priority

- `src/data/drill.ts` `getDrillLevels(lang)` unifies sentence sources → levels → topics → sentences `{id,text,zh}`
- Modes: speak (中→外 + mic), listen (TTS → repeat), order (word chunks; ja via `Intl.Segmenter` + hiragana merge)
- `src/lib/speech.ts`: `speak(text, lang)`, `listenOnce(lang, locale?, onText?)` (Web Speech recognition; mobile-safe since 2026-12-13 after 「手機按麥克風沒反應」: interimResults on, stops itself 1.3 s after the last result, 10 s cap, resolves 1.2 s after stop() even if the browser never fires onend — iOS Safari often never finalises), `micErrorText(code)` (Chinese messages incl. iPhone 聽寫/LINE-browser hint for service-not-allowed), `scoreSpeech`, `chunkSentence`
- `src/lib/drillProgress.ts`: Leitner boxes (intervals 0/1/2/4/7/15/30 days), key `jp-learner:drill`
- **Sentence IDs are progress keys — never renumber/reorder existing German sentences; append new ones.**
- `DrillHero` sits right under the language switcher on both homes.
- Japanese sources per level: 口說情境 (N4, `sp-*`) → 文法句型 (`gx-{grammarId}-{i}` from `data/grammar-n*.json` examples, 【】 stripped, 15/topic) → dialogues → 單字例句 (`vx-{vocabId}`, text after last `例：` in `full_explanation`, 25/topic). Only sentences 4–30 chars.
- German sources: 口說情境 → `data/german/sentences/*.json` (生活短句) → vocab examples (`dvx-*`)
- `topicGroup(id)` derives the category from the id prefix; drill hub has category chips and `/drill/session?group=grammar` drills one category

---

## Data Loading Pattern

**ALWAYS use `import.meta.glob`** — never `fetch()` for local JSON data.

```ts
// ✅ Correct
const modules = import.meta.glob<MyType>("../../data/subdir/*.json", { eager: true });

// ❌ Wrong — fetch() doesn't work for static assets in this app
fetch(`${import.meta.env.BASE_URL}data/...`)
```

See `src/hooks/useDialogues.ts` and `src/hooks/useGrammarQuiz.ts` for reference.

---

## Core Features

| Feature | Route | Data |
|---|---|---|
| Vocab Flashcards | `/study/:id`, `/learn/:id` | `data/n{5,4,3}_vocab.json` |
| 日常對話 | `/dialogue/:level` | `data/dialogues/dialogue-n{5,4,3}.json` |
| 聽力練習 | `/listening/:level` | same dialogue JSON, 100q pool, 100/session |
| 跟讀練習 Shadowing | `/shadowing/:level/:id` | `src/data/shadowing.ts` |
| YouTube 跟讀 | `/shadowing/youtube` | YouTube CC via proxy |
| 動詞變化 | `/verb-conjugation` | `src/data/verbConjugation.ts` |
| **克漏字測驗** | `/grammar/:level` | `data/grammar-quiz/grammar-quiz-n{5,4,3}.json` |
| 速測五題 | `/quick-quiz` | random vocab+grammar, history in localStorage |
| **🎬 場景短句 (user request 2026-12-12 「多學短句」)** | `/scenes?scene&show=ja|de|both` | `src/data/scenePhrases.ts` `SCENES`: 24 scenes × 12 lines, each `{zh, ja, de}` (German may swap the place name, zh then shows both e.g. 京都（科隆）). Drill level 「場景」 (first level, both langs; topics `sc-{scene}` ja / `sc-de-{scene}` de, sentence ids `sc-…-{i}` / `sc-de-…-{i}`, group 🎬 場景短句). ☆ stars reuse `jp-learner:speaking-stars` → `topic=sp-star` drills `sp-*` + `sc-*`. Entry card `ScenesEntry` on 日文/德文/雙語 homes. Collectors pick lines up via `getDrillLevels`. Furigana POST rules added for 何時→なんじ, 良い一日→いちにち, 辛さ→から, 十分→じゅっぷん, 一週間→いっしゅうかん, 何する→なに. |
| **短句特訓 (both langs, top of home)** | `/drill`, `/drill/session?lang&level&topic&mode` | ja: dialogues (≤30 chars) + speaking phrases; de: `data/german/sentences/{a1,a2,b1}.json` |
| AI 口說陪練 (ja+de) | `/speaking`, `/speaking/:scenarioId` | ja: `src/data/speakingScenarios.ts` (24, N4); de: `speakingScenariosDe.ts` (16, A1–B1, ids prefixed `de-`); list follows `useLanguage()` |
| JLPT 模擬練習 | `/jlpt`, `/jlpt/:level`, `/jlpt/:level/:section` | `data/jlpt-questions/{n5,n4,n3}/*.json` (Open-JLPT) |
| Settings | `/settings` | — |

---

## Data Files

```
data/
  n5_vocab.json / n4_vocab.json / n3_vocab.json
  grammar-n5.json / grammar-n4.json / grammar-n3.json   ← vocab-style datasets (empty)
  dialogues/
    dialogue-n5.json   (100 dialogues, ~616 lines)
    dialogue-n4.json   (100 dialogues, ~625 lines)
    dialogue-n3.json   (100 dialogues, ~625 lines)
  grammar-quiz/
    grammar-quiz-n5.json   (50 questions)
    grammar-quiz-n4.json   (50 questions)
    grammar-quiz-n3.json   (50 questions)
```

### Grammar Quiz JSON Format
```json
{
  "name": "N5 克漏字",
  "level": "N5",
  "questions": [
    {
      "id": "n5-001",
      "sentence": "私は学校___行きます。",
      "answer": "に",
      "choices": ["に", "で", "を", "が"],
      "grammar": "に（方向）",
      "explanation": "「に」は移動の方向を表します。"
    }
  ]
}
```

---

## Key Technical Details

### ESLint Rules (CI enforced — fix before pushing)
- `react-hooks/refs`: never assign `ref.current` during render → use `useEffect`
  ```ts
  // ❌ speedRef.current = speed;  ← in render body
  // ✅ useEffect(() => { speedRef.current = speed; }, [speed]);
  ```
- `react-refresh/only-export-components`: never export non-component symbols from `.tsx`
- Type-only imports: use `import type { Foo }` not `import { Foo }` when `verbatimModuleSyntax` is on
- No unused `eslint-disable` directives

### German neural audio (pre-generated MP3s) — IMPORTANT
- Browser German voices sound robotic, so every German sentence is pre-recorded with Microsoft neural voices (edge-tts) into `public/audio/de/<hash>.mp3` (32 kbps mono).
- `src/lib/deAudio.ts`: filename = cyrb53(`voice|normalizeDe(text)`); `voiceForSpeaker(sp, speakers)` picks Tanja/Ingrid/Leni (female) or Christoph/Jonas/Jan (male; labels M, B, R, Brandt, Herr). One shared `<audio>` element (iOS autoplay). Missing file → falls back to browser TTS.
- `speak(text, "de", rate, onEnd, voice?)` and `speakScript()` use it automatically; `stopSpeaking()` stops both audio and TTS — use it instead of `speechSynthesis.cancel()` on German pages.
- **After adding or changing any German text, regenerate audio before pushing:** `npm run audio:collect && npm run audio:generate` (needs `pip install edge-tts` + ffmpeg; skips existing files, deletes stale ones). `scripts/de-audio/collect.ts` walks all German data modules + dynamic strings (gender "der Tisch", verb quiz "du gehst / ich bin gegangen", cloze full sentences, script lines per speaker). If you add a new German data module or a new dynamically built spoken string, add it to the collector. German has its own `scripts/de-audio/respell.json` ([regex on the shown text, text to send]) and `said.json` (changed text → re-recorded): grammar notation such as "+ Akk.", "-(e)n", "a→ä" is read aloud as "plus Akkusativ", "Endung en", "a wird zu ä", and the name Chen as "Tschen". **Checking German pronunciation (2026-12-21):** every clip was transcribed with Whisper (mlx-whisper, whisper-large-v3-turbo, `language='de'`) and compared with its text (lower-case, digits via num2words, spaces ignored); single words are unreliable alone, so mismatches are re-heard behind a carrier clip ("Das nächste Wort heißt:" + the clip). Of 14,468 clips only the notation above was really misread; the rest were the recogniser's own errors (Café→Kaffee, fährt→Pferd). Running it takes ~0.75 s a clip on an M1 Pro and ~3 GB RAM: run one process only.
- Workbox caches `/audio/de/` CacheFirst at runtime (not precached).
- Scrolling (user request 2026-12-13): `Layout` scrolls to top on every PUSH/REPLACE navigation (`useNavigationType`; POP/back keeps the browser-restored position) — pages no longer need their own scrollTo. 拉 bar: `FastScroll` (keyed by pathname in Layout) = draggable fast-scroll thumb on the right edge, shown while scrolling on pages taller than 2.5 screens, fades after 1.5 s; pointer drag maps the thumb position to window scroll.
- Review pass 2026-12-13 (user: 「重新檢驗」): `SpeakButton` props `tools={false}` (only 🔊📋 — used in `Flashcard`, the whole card must stay tappable to flip; e2e clicks the card centre, and in `ChatWarmup` which has its own SayCheck) and `noStar` (pages with their own star system: duo pages, NotesPage, SpeakingPracticePage). 👁️ targets precisely: `findTargets()` hides only the descendant(s) whose visible text (minus <rt>, minus the tool group) equals/contains the sentence (`.fl-hide-el`), so a 中文 line in the same container stays visible; falls back to the whole line only when the sentence is loose text there. Phones (<640px): `.fl-tools` group wraps into 2 compact rows, fixed 5.75rem width, so sentences in dialogue bubbles keep their width. 短句特訓 cards also show ☆ (`SentenceStar`). Duo polite browse lost its separate SayCheck (the 🎤 in SpeakButton replaces it).
- 👁️ + ☆ on every sentence (user request 2026-12-12): `SpeakButton` group (class `fl-keep`) = 🔊 🎤 👁️ 📋 ☆. `EyeButton` (src/components/SentenceTools.tsx) toggles `.fl-hidden` (index.css: text transparent, tools stay) on the nearest ancestor that holds more than the tools (climbs past icon-only wrappers) — so the foreign line hides while the 中文 (in a separate element) stays. `SentenceStar` stores `{lang,text}` in `jp-learner:sentence-stars` (`src/lib/sentenceStars.ts`, key = lang + text without 《》【】); `/stars` page (`StarredSentencesPage`, entry `StarsEntry` on all three homes) + drill topic `star-{lang}` (`starredSentences()` in `src/data/starPool.ts` finds 中文 from all drill sources + duo data). Settings toggles `showEyeButton` / `showStarButton` (default on). Scene page no longer has its own ☆. Google 雲端同步 section removed from 設定 (user request 2026-12-12; SyncSection component still exists, unused there; its e2e specs sync.spec / sync-integration.spec were deleted 2026-12-13). `SpeakButton tools={false}` returns the bare 🔊 button with no wrapper/📋 — flashcard e2e taps the card centre and pronunciation.spec reads the speaker's parent row.
- **📍 讀到哪裡 (user request 2026-12-15, 「約朋友出去 10」):** numbered lessons show their number after the title everywhere (dialogue list/page ja + de, drill topic list + session via `topicNumber()` — same number as in the dialogue list). `src/lib/lastRead.ts` (`jp-learner:last-read`, keys `dlg-n5`, `dlg-de-a1`, `drill-{lang}-{level}`) remembers opened + last lesson → 📍 繼續 card, ✓ 看過, and `PrevNext` at the end of a dialogue (`src/components/ReadingPosition.tsx`). Numbers are positions, so append new dialogues at the end of the file.
- **🏋️ 健身聽力 `/gym?lang=ja|de` (user request 2026-12-15; entry card `GymEntry` on the Japanese and German homes):** eyes-free listening. Pick a source (all scenes / one scene / 口說 / 生活短句 (de) / dialogues per level / ⭐ stars), a mode (listen ja→zh→ja, recall zh→pause→ja×2, shadow zh→ja→pause ×2) and minutes; `src/lib/gymTrack.ts` downloads the clips and joins the raw MP3 frames + synthetic silent frames into ONE Blob played by one `<audio>` — that is what makes it survive a locked phone and no network, so don't turn it back into clip-by-clip playback with timers. One track = one format: ja + `audio/zh/` are 24 kbps (72-byte frames), de + `audio/zh-de/` 32 kbps (96-byte), all 24 kHz mono. Media Session: lock screen shows the sentence, earphone next/previous = sentence. Prefs `jp-learner:gym` / `-de`. Chinese clips cover all drill `zh` texts of both languages; after adding drill sentences also run `npm run audio:zh:collect && npm run audio:zh:generate` (missing zh clip = that sentence plays without Chinese).
- **Re-recorded clips keep their file name**, and the service worker serves audio CacheFirst: after re-recording, bump `cacheName` (now `ja-audio-v4` / `de-audio-v3`) in vite.config.ts and delete the old name in main.tsx, otherwise phones keep playing the old recording.
- 🎤 跟著說 everywhere (user request 2026-12-12): `SpeakButton` also renders `FollowSayButton` (mic → `listenOnce` + `scoreSpeech`, fixed-position score bubble with missed parts red via `markHeard`, closes on scroll/tap; strips 《》 furigana markup from the target) while listening the bubble shows 🎤 請說… + live text; only a real scroll (>80px) closes it — phones fire tiny scrolls when the mic starts) unless `live` or the setting `showFollowSay` (設定「🎤 跟著說按鈕」, default on, in `AppSettings`) is off. Hidden when the browser can't recognise speech.
- **🔠 字體大小 in 設定 (user request 2027-01-01):** switch + 小/中/大 (`settings.fontSize`, off = `default`). `applyFontSize` (`src/lib/fontSize.ts`) sets `html[data-font-size]`, `src/index.css` multiplies every Tailwind `--text-*` size by `--font-scale`. Never use `text-[11px]`: use `text-2xs` (11px) / `text-3xs` (10px). SVG map labels do not scale.
- **Japanese home tidied (user request 2026-12-26):** 建議學習順序 removed; the whole 學習集 section (card sets + 新增學習集) is hidden by default, switch `showDatasets` in 設定 (e2e turns it on with `VITE_SHOW_DATASETS=1` in playwright.config.ts). ⭐ 再複習詞彙 is no longer on the home: words marked on the vocab cards are one group in 我的筆記 (`src/lib/reviewVocab.ts`), with card review per level; ★ there removes the word from the list.
- **🎥 Learn from Drama (user request 2026-12-26):** `/drama` (list) + `/drama/:clipId`, card `DramaEntry` on the Japanese home, data `src/data/drama.ts` (10 clips), drill level 「日劇」 (topics `dr-{id}`). Videos are YouTube embeds from the rights holder's own channel only (Netflix Japan, TBS); never add stills, GIFs, video files or re-uploads. The sentences are written for the scene, NOT the script — keep the note on the page. Player controls (0.5x/0.75x, ↺5 秒, A–B 重播) use `YouTubePlayer onPlayer`. New clip: check uploader and embedding (oEmbed + play it in the page; TV Tokyo's own channel blocks embedding), add German to `ja-de.json` (`npm run trans:missing`), run the ja / de / zh audio + furigana chain, then re-hear the new clips with `scripts/ja-audio/check`. If a clip disappears from YouTube the page shows a link instead.
- **🙈 一鍵遮住所有德文 / 日文 (user requests 2026-12-17, 2026-12-26):** header pills 「日」「德」 (`HideLangHeaderButton lang`, shown while learning that language or on any screen with an eye in it) + `HideLangCard` on both homes. Two independent switches in `src/lib/hideLang.ts` (`jp-learner:hide-german`, `jp-learner:hide-japanese`, not synced). Every `EyeButton` follows its language's switch until tapped; switching again resets all (`epoch`). Text without a 🔊 row → wrap in `HideCover lang` (tap to see; `inline` for running text and table cells); extra text in the same row → `data-hide-with`; German grammar tables start in 遮住背 mode. Quiz answers / flashcards / 看範例 pass `keepShown` to `SpeakButton`. Not covered: grammar titles, article titles, 五十音, Japanese words inside Chinese explanations. E2E tests must find header buttons by name (never `.first()`), open pages from the home (`goto("/notes")` leaves the site's base path; only `goto("/")` works), and header buttons stay ≥ 32px high.
- **❗ 德文詞性 (user request 2026-12-17):** every German `SpeakButton` (plus drill result, 聽寫, Goethe transcripts) has `GenderButton` → popup with der/die/das, plural and 中文 of each noun; hidden when the text has no noun; toggle `showGenderButton` in 設定. Data: vocab nouns + `data/german/nouns.json` (rows `Lemma|gender|Plural|中文|extra forms`), lookup in `src/data/germanNouns.ts` (`nounsIn`, compounds take the last part's gender, suffix rules only for unknown words e.g. AI chat). All genders were checked against de.wiktionary. **New German content with a new noun fails `germanNouns.test.ts` → add a row to nouns.json (or a person's name to `NOT_NOUNS`).**
- **Ｄ／Ｊ 日德對照 (user request 2026-12-17):** every Japanese sentence / word has a **D** button (its German), every German one a **J** button (its Japanese with readings + 🔊 + 📋, copied without the readings) — `TransButton` inside `SpeakButton` (plus drill result, 聽寫, Goethe transcripts). Data: `src/data/trans/ja-de.json` and `de-ja.json`, key = `transKey()` in `src/lib/trans.ts` (text without punctuation), lazy-loaded on first use; Japanese values carry readings as `[漢字|かんじ]`. `lookup()` tries the exact text before the key (「元気？」 ≠ 元気). Value `""` = only a pattern → no button (one entry). **2026-12-18 (user request): every N5/N4/N3 vocab example was proofread** — 1,817 machine-made sentences (「弟から春をもらいました」) rewritten in `data/n*_vocab.json` with new `example_chinese` (2,349, many old ones did not match the sentence), German and recordings; keep new examples natural, with the card's word in its real use and the three languages saying the same. All D / J entries were read through in the same pass. No button for `live` (AI chat) text or with `noTrans` (both languages already side by side: 日德並排, 場景短句 對照; conjugated forms). **New content fails `trans.test.ts` → `npm run trans:missing` lists the texts; add them by hand to the JSON (plain Japanese), then `npm run trans:furigana` (ttsenv python with fugashi) and proofread the readings.** New sources of sentences go into `scripts/trans/texts.ts`. **The translations have recordings too (user request 2026-12-18):** `audio:collect` adds every ja-de value (D, German voice), `audio:ja:collect` every de-ja value without its marks (J); after changing translations rerun both chains. J clips were checked with the recogniser against the [漢字|かな] marks (prep with `h` = the marks as ruby) — fix wrong marks in de-ja.json, misread words in respell.json. Toggle `showTransButton`. ❗ / D / J share `SentencePopup` (opens below the button, or above the whole tool group, so the sentence stays readable).
- Tool buttons are 36 px with 24 px icons; phones wrap them 3 per row (`.fl-tools` in index.css), one line inside `.fl-row`.
- `SpeakButton` (German AND Japanese since 2026-12-12) also renders a `CopyButton` (tap to copy, ✓ feedback) — don't put a separate CopyButton next to a SpeakButton. `CopyButton` is used in drill, listening, Goethe transcripts.

### Speaking scenarios: 🗾 台灣人遊日本 category
- `trip` category (first tab, added 2026-12-10 at user request): ramen (麺かため・濃いめ・味玉・替え玉), kaiten-sushi, yakiniku 食べ放題, drugstore 免税, train-suica, taxi, ryokan, sightseeing. 32 JA scenarios total. Add more travel situations here in the same shape (phrases get neural audio via `audio:ja:collect/generate`; the edge-tts venv may need recreating: `python3 -m venv ttsenv && ttsenv/bin/pip install edge-tts`, then run generate with that venv on PATH).

### Japanese neural audio (pre-generated MP3s) — IMPORTANT
- Browser Japanese voices sound robotic, so every Japanese sentence/word in the app data is pre-recorded with `ja-JP-NanamiNeural` (edge-tts) into `public/audio/ja/<hash>.mp3` (24 kbps mono, ~13k files, ~100 MB).
- Runtime: `speak(text, "ja", rate, onEnd)` → `playJaAudio` (`src/lib/deAudio.ts`, filename = cyrb53(`voice|normalizeJa(text)`), normalizeJa strips 【】 and |) → falls back to browser TTS if the file is missing. **All Japanese playback must go through `speak()`** (SpeakButton, drill, kana, DailyGrammar, DailyPractice, listening session, shadowing, news reader already do) — never `new SpeechSynthesisUtterance` directly. Stop with `stopSpeaking()`.
- **After adding or changing Japanese text, regenerate before pushing (in this order):** `npm run audio:ja:collect && npm run furigana && npm run audio:ja:collect && npm run audio:ja:generate`. **Voice ↔ furigana alignment (user reports 2026-12-13 「一日三回」, 2026-12-15 「在郵局」 3日から5日):** every recorded text has an exact furigana-map entry. Readings come from, in order: the vocab card's `hiragana` when it fits the word's own kana, `scripts/furigana/phrases.py` (regex → reading for words unidic gets wrong: 船便 ふなびん, 日本人 じん, お父さん とう, 誕生日 び…), `scripts/furigana/numbers_ja.py` (number + counter as ONE ruby: 3日 みっか, 六本 ろっぽん; run it for its self-test), then fugashi. The voice gets the normal kanji text (natural accent) except words in `scripts/ja-audio/respell.json` ([regex, kana]) that it was HEARD misreading. Wrong furigana → fix phrases.py; wrong voice → add to respell.json; then rerun the chain. **2026-12-22 (user request, whole site re-heard):** (1) Chinese notes in grammar cards 「…【と思う】（剛想到）」 were read aloud in Japanese and shown with Japanese readings; `NOTE` in `scripts/ja-audio/collect.ts`, `scripts/furigana/generate.py` and `check/prep.py` (keep the three in step) leaves them unspoken and plain. (2) The voice often takes the ON reading of a lone common kanji (町 ちょう, 北 ほく, 薬 やく, ご飯行 ごめし, 今来た こんらい, 家から けから) — confirm a suspect by re-speaking the sentence with that word in kana: if both folds' nets then hear the expected reading better, it was misread → respell.json. (3) 【】 cut words and gave wrong readings (寒【くなる】 かん): sentences are analysed without the brackets. J-only sentences carry `j` in jobs.json and stay out of the bundled furigana map. **Never trust text analysis or a spot check for this — listen:** `scripts/ja-audio/check/` (`prep.py N files.json` checks only the listed mp3s) (needs torch + librosa; for new clips only, limit prep.py to their files and run hear/diff/candidates with the trained nets — 2026-12-18: 1,818 new clips, 8 re-recorded; run from repo root: `prep.py`, `train.py 0 14`, `train.py 1 14`, `hear.py A`, `diff.py A`, `candidates.py A`) trains a small kana recogniser on the clips and lists words whose sound differs from the furigana. After the 2026-12-15 pass only recogniser noise was left; ~276 texts with Latin letters/Chinese notes are not covered. `scripts/ja-audio/said.json` records what text each clip was spoken from — a clip is re-recorded when its job text changes. Earlier note: (skips existing files, deletes stale ones). `scripts/ja-audio/collect.ts` gathers drill, grammar lessons, notes, kana, vocab (word, reading, 例： example), grammar cards, dialogues, shadowing/news, speaking scenarios, verb forms. If a new screen speaks a new data field, add it to the collector. The voice reads `ttsText()` (drops ～, V/N placeholders, ＋→ etc.) while the filename hashes the displayed text.
- Workbox caches `/audio/ja/` CacheFirst at runtime (cache `ja-audio-v4`). Pushing needs `git config http.postBuffer 524288000`.

### 🎙️ AI 口說陪練 page (`/speaking`)
- Contains: 自由聊天 (AI chat), ⭐ 星號短句, then the scenarios. 日常對話 stays on the home pages (ja home section, de 聽・說 group) — the user tried moving it into /speaking and asked to move it back (2026-12-10).
- ⭐ scenario phrases: ☆/★ per 必背短句, stored as drill sentence ids `sp-{scenario}-{i}` in localStorage `jp-learner:speaking-stars` (`loadPhraseStars`/`togglePhraseStar` in speakingProgress.ts). 「🗣️ 複習」 → drill `topic=sp-star` (buildQueue collects all `sp-*` topics of the language and filters by stars).

### 💬 AI 口說聊天 (free on-device LLM) — `/speaking/chat/:scenarioId` (`free?lang=&topic=` for free topics)
- **Default backend `gemini`** (added 2026-12-09 because the on-device 4B model talked nonsense — role confusion, repeated lines, invented words): Google Gemini API free tier with the user's own key from https://aistudio.google.com/apikey, stored only in localStorage (`geminiKey`), called directly from the browser (non-streaming `generateContent` with a 15 s per-model AbortController timeout and `thinkingConfig.thinkingBudget: 0` — retried without it if the model rejects it; streaming + thinking made the chat hang silently; header `x-goog-api-key`; CORS works). Model list comes from `GET /v1beta/models` filtered to `gemini-*flash*` (`listGeminiModels`, `pickGeminiModel` prefers full Flash over Lite, stable over preview) — don't hard-code model ids, they change. Variety (Gemini only, user request 2026-12-10): temperature 0.9 (local models stay 0.4); each session `rollFlavor()` picks a persona (shown: 這次的個性) and a hidden twist (sold out / wait / special offer / misunderstanding / mix-up / extra info / personal question) added to `systemPrompt(t, withFix, flavor)`; ↺ 重新開始 re-rolls. Furigana in chat (user request 2026-12-10): for ja + Gemini the prompt asks for `漢字《かな》` readings in the JA line and FIX sentence; `parseReply` returns `text` (plain, `stripRuby`) + `marked`; `JaText` renders `rubyFromMarkup(marked)` or falls back to `<Furigana>` (dictionary guess) — also for the user's bubble and hints. Always strip the markup before speaking/saving/comparing. Scenario phrases use `<Furigana>`; `scripts/furigana/collect.ts` now includes SPEAKING_SCENARIOS phrases (`npm run furigana` needs fugashi + unidic-lite). Chat TTS uses `speakLive` (browser voice directly — AI text never has a recording; the failed /audio/ja lookup first made mobile browsers block the later speech) + `unlockSpeech()` in the start/send/mic taps (iOS); `browserSpeak` keeps a ref to the utterance, resume()s, and waits 80 ms after cancel() if something was speaking (Chrome swallow bug). Mic errors (not-allowed / audio-capture / network / nothing heard) are shown in Chinese. Mic in chat uses `listenLong` (continuous + interim, auto-restarts when the browser ends on a pause, live text in the input, 🎤 turns into 「完成」 and the learner taps it to send; 2-min cap) — the one-shot `listenOnce` cut the learner off at the first pause (user complaint 2026-12-10). The drill page still uses `listenOnce`. Chinese questions (Gemini only): the learner may type or speak Chinese (mic toggle 日/中 → `listenOnce(lang, "zh-TW")`); the prompt then answers `FIX: SAY: <sentence>（說明）` and FixBox shows it as 🗣️「日文可以這樣說」; `isChinese()` skips the local-model correction call for Chinese input. Tested with a real free key 2026-12-10: gemini-3-flash-preview (~2 s, good corrections) and the Flash-Lite models answer; full Flash 3.5–3.8 / flash-latest HANG (no reply in 40 s+) and omni models are `limit: 0` → `GEMINI_PREFERRED` order + 15 s per-model timeout (GeminiError 408) + max 4 tries; 429/404/408/5xx ("high demand" 503) all fall through to the next model. Free-tier quota differs per model (some are `limit: 0`): on 429/404 `geminiChat` automatically tries the next model in `geminiModels` (ranked by `rankGeminiModels`) and saves the one that works. Gemini gets ONE request per turn: `systemPrompt(topic, true)` adds a `FIX:` line (reply + 中文 + correction together) to save free quota; 429 → friendly 「額度用完」 message. A Google AI Pro/Gemini app subscription does NOT add API quota.
- Free backends otherwise: `src/lib/aiChat.ts`: backend `webllm` = `@mlc-ai/web-llm` in the browser via WebGPU (lazy `import()`, own chunk `web-llm-*.js`, excluded from Workbox precache via `globIgnores` + `manualChunks` in vite.config.ts); weights download once from Hugging Face and are cached by the browser. Optional backend `ollama` = user's own Ollama on the Mac (OpenAI-compatible `/v1/chat/completions`, needs `OLLAMA_ORIGINS`).
- Models (`WEBLLM_MODELS`): Qwen3-4B (default, `canCorrect`) and Qwen3-1.7B (phone trial, no correction). Tested 2026-12-09 in the preview: Qwen2.5-3B and Qwen3-1.7B gave wrong corrections; gemma-2-2b-jpn download stalled — don't re-add without testing.
- Each user turn = 2 calls: role-play reply (format `JA:`/`ZH:` lines, `parseReply`, temp 0.4) then a separate single-task grammar check (`correctionMessages`, temp 0, few-shot; `cleanCorrection` → "" when fine) shown under the user's bubble. Small models are far more reliable with one job per call. The hidden first user turn is `startMessage()` (otherwise the AI speaks the learner's lines). 💡 提示 = `hintPrompt` + `parseHints` (accepts `x｜中文` lines or JA:/ZH: pairs). History trimmed to last 10 turns (4k context).
- AI replies are spoken with `speak()` → no pre-generated MP3 exists, so it falls back to browser TTS (expected).
- **🇯🇵🇩🇪 雙語同步 zone (user request 2026-12-12, from their Gemini chat 「雙語言演算法」— 對比階梯與抑制切換法):** third home tab (HomePage `jp-learner:home-duo`, does NOT change `Lang`) → `DuoHomePage`. Content `src/data/duo.ts`: `CASE_ITEMS` (cat case/trap/verb; `Seg = [chunk, role?]`, roles nom🔵 akk🟢 dat🟠 verb🟣 shared across DE/JA, `deText`/`jaText` join), `FALSE_FRIENDS` (Arbeit/アルバイト, Karte/カルテ, Bombe/ボンベ…), `POLITE_ITEMS` (du/Sie ↔ 常體/敬體), `DUO_WORDS`. Scheduling `src/lib/duoSrs.ts` (`jp-learner:duo-srs`) against the fluency illusion: answer buttons ask 😎有把握/🤔用猜的 first; confident+wrong → `risk` (錯覺點, 5-min due, listed on home); guessed+right → no credit; a correct answer only levels up if the last counted success was ≥ 20 h ago; level 0 = coloured blocks, 1 = plain blocks, ≥ 2 = free recall (type/🎤, exact match after normalising — German endings and Japanese particles must be exact; Japanese also accepts the furigana-map reading and dropping 私は; unmatched → learner confirms ✗ / 「我其實答對了」); words are staggered: anchor language first (`jp-learner:duo-anchor`, default ja), the other unlocks 48 h after first seen; daily session = due (risk first) + 10 new round-robin by kind, interleaved; wrong cards come back once at the end. Pages: `/duo/session/:mode` (daily/case/trap/verb/ff/polite/word; keyed by mode), `/duo/sprint` (⚡ 東京／柏林 3/5/8-s switching drill, optional 🎤 auto-judge, 🪜 direct DE⇄JA prompts; records only unlocked langs), `/duo/learn/blocks|radar|polite` (browse; polite has the social-distance slider). Domain separation: `Zone` = warm Tokyo panel + serif for ja, cool Berlin panel + sans for de (`src/components/DuoParts.tsx`). ⭐ Stars (user request 2026-12-12): every duo item has a `DuoStar` (☆/★) — session header, sprint round + misses, browse cards, session end list; stored per ITEM in `jp-learner:duo-stars` (`itemKey()`: "case:c1", "ff:f1", "polite:p1" = both registers, "word:w1" = both languages, ignoring the 48 h lock); `/duo/session/star` reviews all starred (due first, max 20); home shows ⭐ 星號複習 + list (live via the `jp-learner:duo-stars` window event). Sprint misses are graded not-confident (never 錯覺點). 📖 德文文法 (user request 2026-12-12): every German line in the duo zone has `GermanHelp` (collapsible): case of each role block (+ preposition reason), each noun with der/die/das colour chip + plural, each verb ← infinitive + person + valency note, article/pronoun forms explained; lexicon `src/data/duoGerman.ts` (`DE_LEX`, `lookupDe` case-sensitive then lower-case) must cover every German token in duo.ts — add entries when adding sentences. `DUO_WORDS` nouns carry their article ("das Wasser"); sprint mic also accepts the bare noun. Duo sentences are in the de/ja audio + furigana collectors; furigana POST rule fixes 来《きた》る → く.
- **Speak/Praktika-style coach (user request 2026-12-12, `src/lib/speakingCoach.ts`):** (1) 暖身 `ChatWarmup`: scenario chats first drill `phrases.slice(0, 4)` (🔊 + 🎤 跟著說); they become `ChatTopic.targets`, the prompt tells the AI to create chances to use them, and chips above the chat turn ✓ when `usedPhrase()` (LCS ≥ 60 %) matches a user message. (2) 發音評分 `SayCheck` (listenOnce + `scoreSpeech`, pass = `passScore()` ja 75 / de 85; below that `markHeard()` LCS-aligns target vs heard and shows missed parts red) — in warm-up and in every ✏️/🗣️ FixBox. (3) 📝 結束 → `ChatSummary`: local stats (sentences, ✓, ✏️ fixes, 🗣️ SAY, targets used) + for Gemini one extra request `summaryPrompt` → `COMMENT:/PHRASE:/MEMORY:` lines (`parseSummary`); 「全部存進筆記」 adds fixes/SAY/phrases via `addChatNote`; marks the scenario done. (4) Daily goal: each sentence sent → `addSpokenSentence()` (`jp-learner:speaking-daily` {YYYY-MM-DD: n}); `SpeakingGoal` card on /speaking (goal 5/10/20/30, `jp-learner:speaking-goal`, streak, week dots) and compact bar in chat. (5) Free chat = fixed teacher (`TEACHERS` ja: ゆい/けんた/佐藤先生, de: Lena/Max/Frau Weber, picked in FreeTopic, `jp-learner:ai-teacher`), avatar on AI bubbles; teacher memory `jp-learner:ai-memory` {lang: string[] ≤ 10, Traditional Chinese} is updated by the summary (MEMORY lines, Gemini only) and injected via `ChatTopic.extra = memoryPrompt()`; viewable/clearable on /speaking. `JaText` moved to `src/components/JaText.tsx`; `splitFix()` parses FIX/SAY values.
- `cleanCorrection` also drops "fixes" that are only a substring of the learner's message or whose （說明） only praises (完美/很自然/正確… without 改/應該/不是…) — Gemini sometimes echoes correct sentences. `rubyFromMarkup` strips stray 《》 after kana-only words (Gemini wrote いらっしゃいませ《いらっしゃいませ》). Summary prompt: address the learner as 你 (never 妳), MEMORY notes in Chinese.
- `browserSpeak` must not call `utt.addEventListener` — the e2e speech mock's utterance has only onend/onerror (broke pronunciation.spec CI on 2026-12-10).
- 📒 收藏 saves to localStorage `jp-learner:chat-notes`; `noteGroups()` adds it as the 「AI 聊天收藏」 upload group on /notes (🗑 delete per item).

### 筆記整理專區 (user's own notes) — `/notes?lang=ja|de`
- The user sends photos/videos of handwritten notes; Claude turns them into items and **appends** a new batch file. Never rewrite or renumber old batches.
- Video → frames: `ffmpeg -i note.mov -vf "fps=1/2,scale=1280:-1" frames/%03d.jpg`, read frames, dedupe items that appear in several frames.
- One file per batch: `data/notes/{YYYYMMDD}-{n}.json` = `{ id, date, lang: "ja"|"de", title, source?, items: [{ id, text, reading?, zh, note?, ex?, exZh?, tag? }] }` (`src/data/notes.ts`). Item ids `{batchId}-{n}`, permanent. Keep the user's own wording; fix obvious typos, add 繁中 `zh`, a short `note` if the notebook has an explanation, and an example sentence when helpful. `tag`: 單字 / 文法 / 句型 / 片語 / 發音…
- A notebook organised by week → one batch per week (`20261205-1` 第1週 … `-4` 第4週); numbering continues from the user's notebook. Done so far: IMG_3970 (Japanese, weeks 1–4, 156 items; week 1 item 19 was hidden by a hand — ask the user if they resend it).
- **Uploads are never mixed**: every batch has `group` (label of the upload it came from, e.g. 「YouTube｜N4文法 考前快速複習」 or 「日語課筆記（筆記影片 IMG_3970）」) and `uploaded` (`"YYYY-MM-DD HH:mm"`). `/notes` shows one button per upload (newest first, `noteGroups()` in notes.ts, selected via `?g=`); search, ★ filter and paging work inside the selected upload only. A new upload = new `group` value + `uploaded` time on all its batch files.
- `/notes` is paginated: 20 items per page (`PER_PAGE` in NotesPage.tsx), batch header repeats with the item range when a batch spans pages; page resets on search / language / upload switch and scrolls to top. The pager shows only `‹ 1 2 3 … (current) … last ›` (`pageList()`), never every page number.
- ⭐ stars: ☆/★ per item, stored as item ids in localStorage `jp-learner:note-stars` (`loadNoteStars`/`toggleNoteStar` in notes.ts). 「★ 只看星號」 filter; 「⭐ 複習星號」 → drill `topic=note-star-{lang}` (buildQueue in DrillSessionPage filters the note topic to starred items + their examples).
- Notes automatically become drill topic `note-{lang}` (📒 我的筆記, first level, group "speak").
- **YouTube → notes** (e.g. a lecture playlist with a blackboard): `yt-dlp` needs a recent Python — make a venv with `/opt/homebrew/bin/python3.14 -m venv ytenv && ytenv/bin/pip install yt-dlp numpy pillow scipy`, download with `--js-runtimes node -f "best[height<=720]"`. Extract a frame every 5 s; per minute take a per-pixel nanmedian with the teacher masked out (dark or skin-coloured pixels, dilated) so the board is clean; drop minutes whose ink is mostly contained in the next minute; stack 2 boards per image and read them. Red/pink chalk answers are often lost — fill blanks with the standard answer.
- One batch per video: `data/notes/{date}-yt{NN}.json`, title `YouTube｜<playlist> N`, `source` = video URL, and `order: N` so episode 1 is listed first (sort = date desc → `order` asc → id desc).
- Changed Chinese of vocab examples also needs `npm run audio:zh:collect && npm run audio:zh:generate` (/gym).
- After adding: German → `npm run audio:collect && npm run audio:generate`. Japanese → `npm run furigana`.

### Japanese learner experience
- `/kana` (`KanaPage`, data `src/data/kana.ts`): 五十音 chart (清音/濁音/拗音, hiragana/katakana), tap to hear, 10-question quiz; progress per character in `jp-learner:kana` (≥2 correct in a row = learned, green).
- Japanese home starts with a 建議學習順序 box (五十音 → 短句特訓 → N5 單字/文法).
- Grammar dictionary (`data/grammar-lessons/*.json`): every lesson has `meaningZh` and each example a `zh` (Traditional Chinese). UI shows Chinese first, English meaning small. Always fill `meaningZh`/`zh` when adding lessons.
- Furigana: `src/components/Furigana.tsx` (exact map entry → word-by-word fallback). Used in drill (ja), grammar dictionary, 今日一文法. `npm run furigana` regenerates readings with fugashi + unidic-lite for all drill + grammar-lesson sentences (overwrites those keys in `src/lib/furigana-map.json`; has overrides like 私→わたし, 明日→あした, X曜日, 一日中→いちにちじゅう, 言→い not ゆ, ～中（じゅう/ちゅう）). Run it after adding Japanese sentences (needs `pip install fugashi unidic-lite`).
- Japanese TTS: every page goes through `pickBestVoice()` (`ttsVoice.ts`), which honours the user's saved voice and never auto-picks Apple novelty voices (Eddy, Flo, Grandma…).

### TTS (Web Speech API)
- `src/lib/tts.ts`: `getBestJapaneseVoice()` — priority: Kyoko > Google 日本語 > any `ja`
- `src/lib/ttsVoice.ts`: `pickBestVoice()` — score-based voice ranking (cloud/premium preferred), user-selectable voice saved in localStorage
- `src/components/SpeakButton.tsx`: reads `speechRate` from `loadSettings()`
- Listening session speed: `useListeningSession(level, 100, speed)` — speedRef updated via `useEffect`
- Voice picker in `ListeningSessionPage.tsx` — collapsible list, preview on select

### YouTube Caption Sync
- Primary: `api/captions.js` Vercel serverless function
- Browser fallback: `getPlayerResponse()` from YouTube IFrame API → signed URL → `credentials: 'include'`
- `VITE_CAPTION_PROXY_URL` env var → GitHub Actions secret

### Furigana (Ruby Text)
- `src/lib/furigana-map.json` (501KB)
- `src/components/RubyText.tsx` — exact-match lookup
- `src/components/RubyTextAuto.tsx` — greedy word-level scan via `getFuriganaHtmlAuto()`

### Routing (`src/App.tsx`)
```
/                           → HomePage
/grammar/:level             → GrammarQuizPage
/listening/:level           → ListeningSessionPage
/dialogue/:level            → DialogueListPage
/shadowing/youtube          → ShadowingPage
/shadowing/:level           → ShadowingListPage
/shadowing/:level/:id       → ShadowingPage
/verb-conjugation           → VerbConjugationPage
/quick-quiz                 → QuickQuizPage
/speaking[/:scenarioId]     → SpeakingPracticePage
/de/:section[/:level]       → GermanComingSoonPage (placeholder)
/jlpt                       → JlptPracticePage
/jlpt/:level                → JlptPracticePage
/jlpt/:level/:section       → JlptPracticePage
/settings                   → SettingsPage
```

### Storage (`src/lib/storage.ts`)
- `AppSettings`: `{ defaultSessionSize, showSwipeAssist, speechRate }`
- Defaults: `{ defaultSessionSize: 20, showSwipeAssist: true, speechRate: 0.9 }`

### Google Drive Sync
- `VITE_GOOGLE_CLIENT_ID` → GitHub secret
- Missing → SettingsPage shows setup guide

### NHK News Article Auto-Refresh
- **Workflow**: `.github/workflows/refresh-articles.yml`
- **⏸️ PAUSED (2026-12-05)**: disabled via `gh workflow disable refresh-articles.yml` at user request. Re-enable ONLY when the user says so: `gh workflow enable refresh-articles.yml`
- **Schedule**: Weekly, Mon-Fri at 06:00 UTC (14:00 台灣時間), cron: `0 6 * * 1-5`
  - Monday is the primary run; Tue-Fri are fallback retries if NHK had no new articles (holidays)
  - Once articles are added for the week (`addedOn` field), subsequent runs skip automatically
- **Script**: `scripts/refresh-articles.mjs`
- **Data file**: `src/data/shadowing-news.json` (auto-generated, do NOT hand-edit)
- **Flow**:
  1. Fetches real NHK News Easy article URLs from sitemap (`https://news.web.nhk/news/easy/sitemap/sitemap.xml`)
  2. Extracts title + description from each article's HTML meta tags
  3. Sends real NHK titles/excerpts to Claude Haiku API to expand into learning articles with Traditional Chinese translations
  4. Each article includes `sourceUrl` linking to the original NHK page
  5. Commits updated `shadowing-news.json` + version bump in `SettingsPage.tsx`
  6. Explicitly triggers `deploy.yml` (required because `GITHUB_TOKEN` commits don't auto-trigger other workflows)
- **Secrets required**: `ANTHROPIC_API_KEY`
- **Manual trigger**: GitHub Actions → Refresh News Articles → Run workflow (with optional `force` flag)
- **Data merge**: `src/data/shadowing.ts` combines `shadowing-news.json` (dynamic) + static articles via `import.meta.glob`

---

## File Organization
```
src/
  pages/       GrammarQuizPage, ListeningSessionPage, ShadowingPage, HomePage, …
  components/  SpeakButton, RubyText, RubyTextAuto, YouTubePlayer, …
  hooks/       useGrammarQuiz, useGrammarSession, useListeningSession, useDialogues, …
  data/        shadowing.ts, verbConjugation.ts
  lib/         storage.ts, tts.ts, furigana.ts, furigana-map.json, google/…
  App.tsx
```

---

## ⚠️ Past Mistakes — DO NOT REPEAT

### 1. GITHUB_TOKEN commits don't trigger other workflows
- **Problem**: `refresh-articles.yml` pushes a commit, but `deploy.yml` (triggered by `on: push`) never fires.
- **Root cause**: GitHub security — commits made with `GITHUB_TOKEN` do NOT trigger other workflows.
- **Solution**: Use `repository_dispatch` event. After push, call `curl` to send a dispatch to trigger deploy.
- **Also**: `gh workflow run` fails with `GITHUB_TOKEN` permissions — use `curl` + GitHub API instead.

### 2. Always add `scrollTo(top: 0)` on page components
- **Problem**: Navigating to a new page keeps the previous scroll position.
- **Fix**: Every page-level component that users navigate to must have:
  ```ts
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [routeParam]);
  ```
- **Affected files**: `ShadowingPage.tsx`, `ShadowingListPage.tsx`, `NewsReaderPage.tsx` — all fixed.
- **Rule**: When creating ANY new page component, always include scroll-to-top.

### 3. NHK article dates come from the article URL, not the run date
- **Problem**: User expected 5/25 articles to show date "2026-05-25", but they showed "2026-05-22".
- **Root cause**: The script extracts dates from the NHK article URL (`ne20260522...`), which is the NHK publish date, not the date the workflow ran.
- **This is correct behavior** — do NOT "fix" this. NHK may not publish on weekends, so the latest article date can lag behind the current date.

### 4. New features must generate data for ALL existing articles, not just new ones
- **Problem**: Added `breakdown` field but only new articles got it. Old articles had no breakdown, so the button didn't appear.
- **Fix**: Always add a backfill step when introducing new data fields. The `refresh-articles.mjs` script now backfills missing breakdowns on every run.

### 5. Don't generate AI content when user asks for real content
- **Problem**: User asked "拿 NHK 的文章當作材料" — I generated random AI articles instead of fetching real NHK content.
- **Rule**: When user says to use content from a specific source, ALWAYS fetch from that source. Use AI only to expand/translate, never to fabricate the source material.

### 6. NHK News Easy URL changed — use correct domain
- **Old (wrong)**: `https://www3.nhk.or.jp/news/easy/` (301 redirects)
- **Current (correct)**: `https://news.web.nhk/news/easy/`
- **Rule**: Always verify URLs are current. If a redirect is detected, update all references.

### 7. git push rejected after Actions auto-push
- **Problem**: Remote has new commits from GitHub Actions, local push is rejected.
- **Fix**: Always `git pull --rebase` before pushing when a workflow may have pushed since last pull.

### 8. Deploy must be triggered after article refresh
- **Problem**: Articles were generated and pushed but the website didn't update.
- **Fix**: `refresh-articles.yml` now explicitly dispatches `deploy.yml` via `repository_dispatch` after pushing. Always verify the deployed site has the latest content, not just that the commit exists.

---

## Communication Style
- Reply in **English**, brief, minimal tokens
- Only show modified code sections, not full files
- Fix errors immediately without asking

---

**Last Updated**: 2026-12-17
