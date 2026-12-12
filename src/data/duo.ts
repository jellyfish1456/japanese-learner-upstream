/**
 * 🇯🇵🇩🇪 雙語同步（日德）— content for the "Contrastive Laddering & Inhibitory Switching" zone.
 * Theory: contrastive analysis (case ↔ particle), negative-transfer blockers (German loanwords
 * in Japanese), pragmatic register (du/Sie ↔ 常體/敬體), inhibitory-control switching.
 */

/** grammatical role → shared colour across both languages */
export type Role = "nom" | "akk" | "dat" | "verb";
/** [chunk, role?] */
export type Seg = [string, Role?];

export interface CaseItem {
  id: string;
  /** case = 格位積木, trap = 不對齊的陷阱, verb = 動詞放句尾 */
  cat: "case" | "trap" | "verb";
  zh: string;
  de: Seg[];
  ja: Seg[];
  note?: string;
}

export const ROLE_META: Record<Role, { label: string; de: string; ja: string; cls: string; dot: string }> = {
  nom: { label: "主詞", de: "Nominativ（第一格）", ja: "は・が", cls: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/50 dark:text-blue-200 dark:border-blue-700", dot: "🔵" },
  akk: { label: "直接受詞", de: "Akkusativ（第四格）", ja: "を", cls: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700", dot: "🟢" },
  dat: { label: "間接受詞", de: "Dativ（第三格）", ja: "に", cls: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/50 dark:text-orange-200 dark:border-orange-700", dot: "🟠" },
  verb: { label: "動詞", de: "Verb", ja: "動詞", cls: "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/50 dark:text-purple-200 dark:border-purple-700", dot: "🟣" },
};

export const deText = (segs: Seg[]) => segs.map((s) => s[0]).join(" ");
export const jaText = (segs: Seg[]) => segs.map((s) => s[0]).join("");

export const CASE_ITEMS: CaseItem[] = [
  // ── 格位積木：Dativ ≈ に、Akkusativ ≈ を ──
  { id: "c1", cat: "case", zh: "我給朋友一本書。", de: [["Ich", "nom"], ["gebe", "verb"], ["dem Freund", "dat"], ["ein Buch.", "akk"]], ja: [["私は", "nom"], ["友達に", "dat"], ["本を", "akk"], ["あげます。", "verb"]] },
  { id: "c2", cat: "case", zh: "我喝咖啡。", de: [["Ich", "nom"], ["trinke", "verb"], ["einen Kaffee.", "akk"]], ja: [["私は", "nom"], ["コーヒーを", "akk"], ["飲みます。", "verb"]] },
  { id: "c3", cat: "case", zh: "媽媽買麵包給孩子。", de: [["Die Mutter", "nom"], ["kauft", "verb"], ["dem Kind", "dat"], ["Brot.", "akk"]], ja: [["母は", "nom"], ["子どもに", "dat"], ["パンを", "akk"], ["買います。", "verb"]] },
  { id: "c4", cat: "case", zh: "老師問學生一個問題。", de: [["Der Lehrer", "nom"], ["stellt", "verb"], ["dem Schüler", "dat"], ["eine Frage.", "akk"]], ja: [["先生は", "nom"], ["学生に", "dat"], ["質問を", "akk"], ["します。", "verb"]] },
  { id: "c5", cat: "case", zh: "我寫信給奶奶。", de: [["Ich", "nom"], ["schreibe", "verb"], ["der Oma", "dat"], ["einen Brief.", "akk"]], ja: [["私は", "nom"], ["祖母に", "dat"], ["手紙を", "akk"], ["書きます。", "verb"]] },
  { id: "c6", cat: "case", zh: "我給你看照片。", de: [["Ich", "nom"], ["zeige", "verb"], ["dir", "dat"], ["das Foto.", "akk"]], ja: [["私は", "nom"], ["あなたに", "dat"], ["写真を", "akk"], ["見せます。", "verb"]] },
  { id: "c7", cat: "case", zh: "他送女朋友花。", de: [["Er", "nom"], ["schenkt", "verb"], ["seiner Freundin", "dat"], ["Blumen.", "akk"]], ja: [["彼は", "nom"], ["彼女に", "dat"], ["花を", "akk"], ["あげます。", "verb"]] },
  { id: "c8", cat: "case", zh: "我借錢給哥哥。", de: [["Ich", "nom"], ["leihe", "verb"], ["meinem Bruder", "dat"], ["Geld.", "akk"]], ja: [["私は", "nom"], ["兄に", "dat"], ["お金を", "akk"], ["貸します。", "verb"]] },
  { id: "c9", cat: "case", zh: "服務生把菜單拿給客人。", de: [["Der Kellner", "nom"], ["bringt", "verb"], ["dem Gast", "dat"], ["die Speisekarte.", "akk"]], ja: [["店員は", "nom"], ["お客さんに", "dat"], ["メニューを", "akk"], ["持ってきます。", "verb"]] },
  { id: "c10", cat: "case", zh: "我向朋友解釋文法。", de: [["Ich", "nom"], ["erkläre", "verb"], ["dem Freund", "dat"], ["die Grammatik.", "akk"]], ja: [["私は", "nom"], ["友達に", "dat"], ["文法を", "akk"], ["説明します。", "verb"]] },
  { id: "c11", cat: "case", zh: "我看電影。", de: [["Ich", "nom"], ["sehe", "verb"], ["einen Film.", "akk"]], ja: [["私は", "nom"], ["映画を", "akk"], ["見ます。", "verb"]] },
  { id: "c12", cat: "case", zh: "姐姐寄明信片給我。", de: [["Meine Schwester", "nom"], ["schickt", "verb"], ["mir", "dat"], ["eine Postkarte.", "akk"]], ja: [["姉は", "nom"], ["私に", "dat"], ["はがきを", "akk"], ["送ります。", "verb"]] },
  { id: "c13", cat: "case", zh: "我搭公車。", de: [["Ich", "nom"], ["fahre", "verb"], ["mit dem Bus.", "dat"]], ja: [["私は", "nom"], ["バスに", "dat"], ["乗ります。", "verb"]], note: "兩邊剛好都是 Dativ／に，但原因不同：德文是介系詞 mit 要接第三格，日文是「乗る」固定用 に。" },

  // ── 陷阱題：兩種語言「不對齊」的地方（Adversarial Testing）──
  { id: "t1", cat: "trap", zh: "我幫朋友。", de: [["Ich", "nom"], ["helfe", "verb"], ["dem Freund.", "dat"]], ja: [["私は", "nom"], ["友達を", "akk"], ["助けます。", "verb"]], note: "德文 helfen 要接第三格 Dativ（dem Freund），日文「助ける」卻用 を。" },
  { id: "t2", cat: "trap", zh: "我和朋友見面。", de: [["Ich", "nom"], ["treffe", "verb"], ["meinen Freund.", "akk"]], ja: [["私は", "nom"], ["友達に", "dat"], ["会います。", "verb"]], note: "日文「会う」對象用 に，德文 treffen 卻接第四格 Akkusativ（meinen）。" },
  { id: "t3", cat: "trap", zh: "我問老師。", de: [["Ich", "nom"], ["frage", "verb"], ["den Lehrer.", "akk"]], ja: [["私は", "nom"], ["先生に", "dat"], ["聞きます。", "verb"]], note: "德文 fragen 接第四格（den Lehrer），日文「聞く」問人用 に。" },
  { id: "t4", cat: "trap", zh: "我打電話給媽媽。", de: [["Ich", "nom"], ["rufe", "verb"], ["meine Mutter", "akk"], ["an.", "verb"]], ja: [["私は", "nom"], ["母に", "dat"], ["電話します。", "verb"]], note: "德文 anrufen 接第四格，而且 an 跑到句尾；日文「電話する」用 に。" },
  { id: "t5", cat: "trap", zh: "我等公車。", de: [["Ich", "nom"], ["warte", "verb"], ["auf den Bus.", "akk"]], ja: [["私は", "nom"], ["バスを", "akk"], ["待ちます。", "verb"]], note: "日文「待つ」直接用 を；德文 warten 不能直接接受詞，要說 warten auf + 第四格。" },
  { id: "t6", cat: "trap", zh: "我喜歡貓。", de: [["Ich", "nom"], ["mag", "verb"], ["Katzen.", "akk"]], ja: [["私は", "nom"], ["猫が", "akk"], ["好きです。", "verb"]], note: "日文「好き」的對象用 が，不是 を！德文 mögen 是一般的第四格受詞。" },
  { id: "t7", cat: "trap", zh: "我懂日文。", de: [["Ich", "nom"], ["verstehe", "verb"], ["Japanisch.", "akk"]], ja: [["私は", "nom"], ["日本語が", "akk"], ["わかります。", "verb"]], note: "日文「わかる」的對象用 が；德文 verstehen 是第四格受詞。" },
  { id: "t8", cat: "trap", zh: "我需要時間。", de: [["Ich", "nom"], ["brauche", "verb"], ["Zeit.", "akk"]], ja: [["私は", "nom"], ["時間が", "akk"], ["必要です。", "verb"]], note: "日文「必要だ」的對象用 が；德文 brauchen 是第四格受詞。" },

  // ── 動詞放句尾：德文從句／助動詞 ↔ 日文 SOV ──
  { id: "v1", cat: "verb", zh: "因為我很累，所以我要睡了。", de: [["Ich", "nom"], ["schlafe,", "verb"], ["weil ich müde"], ["bin.", "verb"]], ja: [["疲れている", "verb"], ["から、"], ["寝ます。", "verb"]], note: "weil（因為）子句裡，德文動詞 bin 被踢到最後——跟日文動詞永遠在最後的感覺一樣。" },
  { id: "v2", cat: "verb", zh: "我知道他會來。", de: [["Ich", "nom"], ["weiß,", "verb"], ["dass er"], ["kommt.", "verb"]], ja: [["彼が", "nom"], ["来ることを", "akk"], ["知っています。", "verb"]], note: "dass（that）子句：動詞 kommt 放最後。" },
  { id: "v3", cat: "verb", zh: "因為下雨，我待在家。", de: [["Ich", "nom"], ["bleibe", "verb"], ["zu Hause,"], ["weil es"], ["regnet.", "verb"]], ja: [["雨が", "nom"], ["降っているから、", "verb"], ["家に"], ["います。", "verb"]] },
  { id: "v4", cat: "verb", zh: "我覺得日文很有趣。", de: [["Ich", "nom"], ["glaube,", "verb"], ["dass Japanisch interessant"], ["ist.", "verb"]], ja: [["日本語は", "nom"], ["おもしろいと"], ["思います。", "verb"]] },
  { id: "v5", cat: "verb", zh: "我想去日本。", de: [["Ich", "nom"], ["möchte", "verb"], ["nach Japan"], ["fahren.", "verb"]], ja: [["日本へ"], ["行きたいです。", "verb"]], note: "德文有助動詞（möchte）時，主要動詞（fahren）用原形放句尾。" },
  { id: "v6", cat: "verb", zh: "我今天必須工作。", de: [["Ich", "nom"], ["muss", "verb"], ["heute"], ["arbeiten.", "verb"]], ja: [["今日は"], ["働かなければなりません。", "verb"]] },
  { id: "v7", cat: "verb", zh: "我昨天吃了壽司。", de: [["Ich", "nom"], ["habe", "verb"], ["gestern"], ["Sushi", "akk"], ["gegessen.", "verb"]], ja: [["昨日"], ["すしを", "akk"], ["食べました。", "verb"]], note: "德文完成式：haben 在第二位，過去分詞 gegessen 放句尾。" },
  { id: "v8", cat: "verb", zh: "如果有時間，我就去。", de: [["Wenn ich Zeit"], ["habe,", "verb"], ["komme", "verb"], ["ich.", "nom"]], ja: [["時間が", "nom"], ["あったら、", "verb"], ["行きます。", "verb"]], note: "wenn 子句動詞放最後；子句放前面時，主句動詞 komme 要搶到最前面（動詞第二位）。" },
];

// ── 借字雷達：日文裡的德文外來語（Negative Transfer Blocker）──
export interface FalseFriend {
  id: string;
  de: string;
  ja: string;
  deMean: string;
  jaMean: string;
  /** same = 意思一樣只是發音不同；shift = 意思變了（危險） */
  kind: "same" | "shift";
  tip: string;
  q: string;
  options: string[];
  answer: number;
}

export const FALSE_FRIENDS: FalseFriend[] = [
  { id: "f1", de: "die Arbeit", ja: "アルバイト", deMean: "工作、勞動（所有工作都算），也指報告／論文", jaMean: "打工、兼職", kind: "shift", tip: "日文的正職工作是「仕事」，アルバイト（バイト）只指打工。", q: "日文「アルバイト」是什麼意思？", options: ["打工、兼職", "所有的工作", "勞動節", "研究報告"], answer: 0 },
  { id: "f2", de: "das Gelände", ja: "ゲレンデ", deMean: "地形、場地、園區", jaMean: "滑雪場的雪道", kind: "shift", tip: "在日本說ゲレンデ一定是滑雪場；德文 Gelände 是任何一塊場地。", q: "日文「ゲレンデ」是指？", options: ["滑雪場的雪道", "任何場地", "花園", "停車場"], answer: 0 },
  { id: "f3", de: "die Karte", ja: "カルテ", deMean: "卡片、票、地圖、菜單", jaMean: "病歷", kind: "shift", tip: "日本醫院的病歷叫カルテ；德文 Karte 是卡片、票、菜單（Speisekarte）。", q: "日文「カルテ」是指？", options: ["病歷", "菜單", "地圖", "車票"], answer: 0 },
  { id: "f4", de: "die Bombe", ja: "ボンベ", deMean: "炸彈", jaMean: "氣瓶、瓦斯罐（例：ガスボンベ）", kind: "shift", tip: "露營用的ガスボンベ是瓦斯罐，不是炸彈！", q: "日文「ボンベ」是指？", options: ["氣瓶、瓦斯罐", "炸彈", "氣球", "炸雞"], answer: 0 },
  { id: "f5", de: "das Eisen", ja: "アイゼン", deMean: "鐵", jaMean: "登山用的冰爪（來自 Steigeisen）", kind: "shift", tip: "日文アイゼン是爬雪山綁在鞋上的冰爪；德文 Eisen 是金屬「鐵」。", q: "日文「アイゼン」是指？", options: ["登山冰爪", "鐵", "熨斗", "冰塊"], answer: 0 },
  { id: "f6", de: "das Hormon", ja: "ホルモン", deMean: "荷爾蒙", jaMean: "荷爾蒙；也指烤內臟（ホルモン焼き）", kind: "shift", tip: "在日本燒肉店看到ホルモン，是牛／豬的內臟，不是荷爾蒙。", q: "在日本燒肉店點「ホルモン」，會上來什麼？", options: ["烤內臟", "荷爾蒙飲料", "牛舌", "蔬菜拼盤"], answer: 0 },
  { id: "f7", de: "der Stock", ja: "ストック", deMean: "棍子、手杖；也指樓層", jaMean: "滑雪杖；也指庫存（來自英文 stock）", kind: "shift", tip: "日文滑雪說ストック是滑雪杖；德文 der Stock 也有「樓層」的意思（im ersten Stock＝二樓）。", q: "德文 im ersten Stock 是指？", options: ["在二樓", "在第一根棍子上", "在庫存裡", "在一樓"], answer: 0 },
  { id: "f8", de: "das Märchen", ja: "メルヘン", deMean: "童話故事", jaMean: "夢幻、童話般的氛圍（形容風格）", kind: "shift", tip: "日文「メルヘンな部屋」是指夢幻可愛的房間；德文 Märchen 是故事本身（Grimms Märchen）。", q: "日文「メルヘンな雰囲気」是什麼意思？", options: ["夢幻、童話般的氣氛", "格林童話", "恐怖的氣氛", "德國風格"], answer: 0 },
  { id: "f9", de: "das Seminar", ja: "ゼミ", deMean: "（大學的）研討課", jaMean: "大學的專題研究小組（跟同一位教授）", kind: "shift", tip: "日本大學生說「ゼミ」是長期跟著教授的研究小組；也是補習班的名字。", q: "日本大學生說「ゼミの先生」是指？", options: ["專題研究小組的指導教授", "研討會的講者", "補習班老師", "社團學長"], answer: 0 },
  { id: "f10", de: "die Energie", ja: "エネルギー", deMean: "能量、能源", jaMean: "能量、能源", kind: "same", tip: "意思一樣，但發音完全不同：德文 e-ner-GIE（重音在最後），日文是 e-ne-ru-gī，多了 ru。", q: "德文 Energie 的重音在哪裡？", options: ["最後一個音節 -gie", "第一個音節 E-", "中間 -ner-", "沒有重音"], answer: 0 },
  { id: "f11", de: "die Allergie", ja: "アレルギー", deMean: "過敏", jaMean: "過敏", kind: "same", tip: "意思一樣；德文 Al-ler-GIE 重音在最後，日文是 a-re-ru-gī（l 變成 r）。在日本點餐可以說「卵アレルギーがあります」。", q: "在日本要說「我對蛋過敏」，下面哪句對？", options: ["卵アレルギーがあります。", "卵のアルバイトがあります。", "卵がアイゼンです。", "卵はカルテです。"], answer: 0 },
  { id: "f12", de: "das Thema", ja: "テーマ", deMean: "主題、話題", jaMean: "主題（例：テーマソング＝主題曲）", kind: "same", tip: "意思差不多；注意日文是テーマ（tē-ma），德文 Thema 的 th 念 t。", q: "日文「テーマソング」是？", options: ["主題曲", "德國歌", "練習曲", "國歌"], answer: 0 },
  { id: "f13", de: "der Rucksack", ja: "リュックサック", deMean: "背包", jaMean: "背包（常簡稱リュック）", kind: "same", tip: "意思一樣，日文常省略成リュック。", q: "日文「リュック」是？", options: ["背包", "行李箱", "手提包", "錢包"], answer: 0 },
  { id: "f14", de: "das Röntgen", ja: "レントゲン", deMean: "X 光（動詞 röntgen 照 X 光）", jaMean: "X 光檢查", kind: "same", tip: "都來自發現 X 光的科學家 Röntgen；日文把 ö 念成 e。", q: "日文「レントゲンを撮ります」是？", options: ["照 X 光", "拍照片", "量血壓", "打針"], answer: 0 },
];

// ── 敬語滑桿：du ↔ 常體、Sie ↔ 敬體（Pragmatic Register）──
export interface PoliteItem {
  id: string;
  zh: string;
  du: string;
  sie: string;
  casual: string;
  polite: string;
}

export const POLITE_ITEMS: PoliteItem[] = [
  { id: "p1", zh: "你要喝咖啡嗎？", du: "Möchtest du einen Kaffee?", sie: "Möchten Sie einen Kaffee?", casual: "コーヒー、飲む？", polite: "コーヒーを飲みますか。" },
  { id: "p2", zh: "你從哪裡來？", du: "Woher kommst du?", sie: "Woher kommen Sie?", casual: "どこから来たの？", polite: "どこから来ましたか。" },
  { id: "p3", zh: "你叫什麼名字？", du: "Wie heißt du?", sie: "Wie heißen Sie?", casual: "名前は？", polite: "お名前は何ですか。" },
  { id: "p4", zh: "你好嗎？", du: "Wie geht's dir?", sie: "Wie geht es Ihnen?", casual: "元気？", polite: "お元気ですか。" },
  { id: "p5", zh: "你可以幫我嗎？", du: "Kannst du mir helfen?", sie: "Können Sie mir helfen?", casual: "手伝ってくれる？", polite: "手伝っていただけませんか。" },
  { id: "p6", zh: "你明天有空嗎？", du: "Hast du morgen Zeit?", sie: "Haben Sie morgen Zeit?", casual: "明日、暇？", polite: "明日、お時間はありますか。" },
  { id: "p7", zh: "你住在哪裡？", du: "Wo wohnst du?", sie: "Wo wohnen Sie?", casual: "どこに住んでるの？", polite: "どこに住んでいますか。" },
  { id: "p8", zh: "謝謝你的幫忙。", du: "Danke für deine Hilfe.", sie: "Vielen Dank für Ihre Hilfe.", casual: "手伝ってくれてありがとう。", polite: "手伝ってくださって、ありがとうございます。" },
  { id: "p9", zh: "請等一下。", du: "Warte mal kurz.", sie: "Warten Sie bitte einen Moment.", casual: "ちょっと待って。", polite: "少々お待ちください。" },
  { id: "p10", zh: "你會說日文嗎？", du: "Sprichst du Japanisch?", sie: "Sprechen Sie Japanisch?", casual: "日本語、話せる？", polite: "日本語が話せますか。" },
  { id: "p11", zh: "再見。", du: "Tschüss!", sie: "Auf Wiedersehen!", casual: "じゃあね。", polite: "失礼します。" },
  { id: "p12", zh: "你懂了嗎？", du: "Hast du das verstanden?", sie: "Haben Sie das verstanden?", casual: "わかった？", polite: "わかりましたか。" },
];

// ── 切換衝刺 / 單字：同一個概念的日德說法 ──
export interface DuoWord {
  id: string;
  zh: string;
  ja: string;
  de: string;
}

export const DUO_WORDS: DuoWord[] = [
  { id: "w1", zh: "謝謝", ja: "ありがとう", de: "Danke" },
  { id: "w2", zh: "是／對", ja: "はい", de: "Ja" },
  { id: "w3", zh: "不是", ja: "いいえ", de: "Nein" },
  { id: "w4", zh: "不好意思（借過、道歉）", ja: "すみません", de: "Entschuldigung" },
  { id: "w5", zh: "早安", ja: "おはようございます", de: "Guten Morgen" },
  { id: "w6", zh: "晚安（睡前）", ja: "おやすみなさい", de: "Gute Nacht" },
  { id: "w7", zh: "請（拜託）", ja: "お願いします", de: "Bitte" },
  { id: "w8", zh: "水", ja: "水", de: "das Wasser" },
  { id: "w9", zh: "麵包", ja: "パン", de: "das Brot" },
  { id: "w10", zh: "工作（正職）", ja: "仕事", de: "die Arbeit" },
  { id: "w11", zh: "打工", ja: "アルバイト", de: "der Nebenjob" },
  { id: "w12", zh: "車站", ja: "駅", de: "der Bahnhof" },
  { id: "w13", zh: "今天", ja: "今日", de: "heute" },
  { id: "w14", zh: "明天", ja: "明日", de: "morgen" },
  { id: "w15", zh: "好吃", ja: "おいしい", de: "lecker" },
  { id: "w16", zh: "貴", ja: "高い", de: "teuer" },
  { id: "w17", zh: "便宜", ja: "安い", de: "billig" },
  { id: "w18", zh: "多少錢？", ja: "いくらですか", de: "Wie viel kostet das?" },
  { id: "w19", zh: "我不知道", ja: "わかりません", de: "Ich weiß nicht" },
  { id: "w20", zh: "廁所在哪裡？", ja: "トイレはどこですか", de: "Wo ist die Toilette?" },
  { id: "w21", zh: "朋友", ja: "友達", de: "der Freund" },
  { id: "w22", zh: "書", ja: "本", de: "das Buch" },
  { id: "w23", zh: "貓", ja: "猫", de: "die Katze" },
  { id: "w24", zh: "狗", ja: "犬", de: "der Hund" },
  { id: "w25", zh: "咖啡", ja: "コーヒー", de: "der Kaffee" },
  { id: "w26", zh: "啤酒", ja: "ビール", de: "das Bier" },
  { id: "w27", zh: "大的", ja: "大きい", de: "groß" },
  { id: "w28", zh: "小的", ja: "小さい", de: "klein" },
  { id: "w29", zh: "吃", ja: "食べる", de: "essen" },
  { id: "w30", zh: "喝", ja: "飲む", de: "trinken" },
  { id: "w31", zh: "去", ja: "行く", de: "gehen" },
  { id: "w32", zh: "看", ja: "見る", de: "sehen" },
  { id: "w33", zh: "說（語言）", ja: "話す", de: "sprechen" },
  { id: "w34", zh: "時間", ja: "時間", de: "die Zeit" },
  { id: "w35", zh: "天氣", ja: "天気", de: "das Wetter" },
  { id: "w36", zh: "家（住的房子）", ja: "家", de: "das Haus" },
  { id: "w37", zh: "學校", ja: "学校", de: "die Schule" },
  { id: "w38", zh: "醫生", ja: "医者", de: "der Arzt" },
  { id: "w39", zh: "火車", ja: "電車", de: "der Zug" },
  { id: "w40", zh: "好的、沒問題", ja: "大丈夫です", de: "Kein Problem" },
];
