/**
 * 🎥 Learn from Drama (user request 2026-12-26): short clips from Japanese dramas.
 * - Video = YouTube embed of a clip uploaded by the rights holder's own channel (Netflix Japan, TBS…).
 *   Never copy stills, GIFs or video files into the repo, and never embed re-uploads.
 * - The sentences are written for this app to fit the scene; they are NOT the script. Keep it that way
 *   (scripts are copyrighted) and keep the note on the page that says so.
 * - New clip: check owner + embedding with https://www.youtube.com/oembed?url=… , then run the
 *   audio / furigana / zh chain and add the German to src/data/trans/ja-de.json.
 */
type Line = [zh: string, ja: string, de: string];
type Word = [ja: string, zh: string, de: string];

export interface DramaClip {
  id: string;
  videoId: string;
  emoji: string;
  drama: string;
  dramaZh: string;
  /** what happens, in 中文 */
  title: string;
  scene: string;
  channel: string;
  seconds: number;
  level: "N5" | "N4" | "N3";
  words: Word[];
  /** one pattern to listen for */
  point: { ja: string; zh: string };
  lines: Line[];
}

export const DRAMA_CLIPS: DramaClip[] = [
  {
    id: "wiener", videoId: "Q9E0WkC8quc", emoji: "🐙", drama: "深夜食堂", dramaZh: "深夜食堂", title: "阿龍的紅色小香腸",
    scene: "黑道大哥阿龍是「めしや」的常客，每次來都點紅色小香腸。老闆默默煎好，切成小章魚的樣子端給他。",
    channel: "Netflix Japan", seconds: 114, level: "N5",
    words: [["常連", "常客", "der Stammgast"], ["いつもの", "老樣子（那個）", "das Übliche"], ["炒める", "炒", "anbraten"], ["足", "腳", "das Bein, der Fuß"], ["大好物", "最愛吃的東西", "das Lieblingsessen"]],
    point: { ja: "いつもの", zh: "熟客點餐只說「いつもの」就好，後面的料理名省略。名詞已經彼此知道時，日文常常只留「の」。" },
    lines: [
      ["老闆，老樣子。", "マスター、いつもの。", "Chef, das Übliche."],
      ["好，馬上來。", "はいよ、すぐできるよ。", "Klar, kommt sofort."],
      ["我要紅色小香腸。", "赤いウインナーをください。", "Die roten Würstchen, bitte."],
      ["趁熱吃吧。", "熱いうちに食べてね。", "Iss, solange es heiß ist."],
      ["看起來好像章魚喔。", "タコみたいですね。", "Das sieht aus wie ein Oktopus."],
      ["這是我最愛吃的。", "これ、大好物なんです。", "Das ist mein Lieblingsessen."],
      ["多謝招待，錢放這裡。", "ごちそうさま。お金、ここに置くよ。", "Danke fürs Essen. Das Geld lege ich hierhin."],
    ],
  },
  {
    id: "meshiya", videoId: "LUe-qaKDsB0", emoji: "🏮", drama: "深夜食堂 -Tokyo Stories-", dramaZh: "深夜食堂 東京故事", title: "半夜十二點開門的小店",
    scene: "小巷裡的「めしや」從半夜營業到早上七點左右。菜單只有豬肉味噌湯定食和酒，但做得出來的，老闆都願意做。",
    channel: "Netflix Japan", seconds: 107, level: "N4",
    words: [["路地裏", "小巷裡", "die Seitengasse"], ["営業時間", "營業時間", "die Öffnungszeiten"], ["豚汁", "豬肉味噌湯", "die Misosuppe mit Schweinefleisch"], ["定食", "定食", "das Menü"], ["焼酎", "燒酒", "der Shochu"]],
    point: { ja: "できるものなら", zh: "「動詞可能形＋ものなら」＝要是做得到的話。老闆的原則就是用這個說法：做得出來的就做。" },
    lines: [
      ["開到幾點？", "何時まで開いていますか。", "Bis wann haben Sie geöffnet?"],
      ["開到早上七點左右。", "朝の七時ごろまでやってるよ。", "Bis etwa sieben Uhr morgens."],
      ["菜單只有這些嗎？", "メニューはこれだけですか。", "Ist das die ganze Speisekarte?"],
      ["做得到的話，什麼都做。", "作れるものなら、何でも作るよ。", "Was ich kochen kann, koche ich."],
      ["那，請給我煎蛋捲。", "じゃあ、卵焼きをお願いします。", "Dann bitte ein gerolltes Omelett."],
      ["一個人也可以進來嗎？", "一人でも入れますか。", "Kann man auch allein kommen?"],
      ["今天好累喔。", "今日は疲れたなあ。", "Bin ich heute müde."],
    ],
  },
  {
    id: "hoikoro", videoId: "-PujkI3-wzg", emoji: "🥬", drama: "孤独のグルメ", dramaZh: "孤獨的美食家", title: "回鍋肉讓白飯停不下來",
    scene: "五郎在神樂坂的中華料理店吃回鍋肉。味道太下飯，筷子停不下來，心裡的獨白也越來越激動。",
    channel: "Netflix Japan", seconds: 133, level: "N3",
    words: [["回鍋肉", "回鍋肉", "das Hoikoro (doppelt gegartes Schweinefleisch)"], ["馬力", "馬力，威力", "die Kraft, die Power"], ["箸", "筷子", "die Essstäbchen"], ["止まらない", "停不下來", "nicht aufhören können"], ["町中華", "日本街坊的中華料理店", "das chinesische Lokal im Viertel"]],
    point: { ja: "〜すぎて", zh: "「太～了，所以～」：形容詞去い、動詞去ます，再加すぎて。例：すごい → すごすぎて。" },
    lines: [
      ["肚子餓了。", "腹が減った。", "Ich habe Hunger."],
      ["太好吃了，筷子停不下來。", "おいしすぎて、箸が止まらない。", "Es ist so lecker, ich kann nicht aufhören."],
      ["這個很下飯。", "これはご飯が進むな。", "Dazu passt Reis perfekt."],
      ["再來一碗飯。", "ご飯、おかわりください。", "Noch eine Schüssel Reis, bitte."],
      ["味道很濃，但是很好吃。", "味は濃いけど、うまい。", "Kräftig gewürzt, aber lecker."],
      ["吃太多了。", "食べすぎてしまった。", "Ich habe zu viel gegessen."],
      ["來這家店真是來對了。", "この店に来てよかった。", "Gut, dass ich hierhergekommen bin."],
    ],
  },
  {
    id: "ebifry", videoId: "EllpGKKIsec", emoji: "🍤", drama: "孤独のグルメ", dramaZh: "孤獨的美食家", title: "塔塔醬配炸蝦",
    scene: "五郎在炸豬排店點了炸蝦。塔塔醬好吃到讓他越吃越起勁。",
    channel: "Netflix Japan", seconds: 141, level: "N4",
    words: [["海老フライ", "炸蝦", "die panierten Garnelen"], ["タルタルソース", "塔塔醬", "die Remoulade"], ["衣", "麵衣", "die Panade"], ["たっぷり", "滿滿地", "reichlich"], ["揚げたて", "剛炸好", "frisch frittiert"]],
    point: { ja: "〜たて", zh: "「剛～好的」：動詞去ます＋たて。揚げたて＝剛炸好，焼きたて＝剛烤好。" },
    lines: [
      ["剛炸好的最好吃。", "揚げたてが一番だ。", "Frisch frittiert schmeckt es am besten."],
      ["沾滿滿的醬吃。", "ソースをたっぷりつけて食べる。", "Man isst es mit viel Soße."],
      ["外面酥脆，裡面多汁。", "外はサクサク、中はジューシー。", "Außen knusprig, innen saftig."],
      ["可以再給我一點醬嗎？", "ソースをもう少しもらえますか。", "Könnte ich noch etwas Soße haben?"],
      ["先從哪個吃起呢？", "どれから食べようかな。", "Womit fange ich an?"],
      ["尾巴也可以吃嗎？", "しっぽも食べられますか。", "Kann man auch den Schwanz essen?"],
      ["推薦的是哪一道？", "おすすめはどれですか。", "Was empfehlen Sie?"],
    ],
  },
  {
    id: "minarai", videoId: "hOu7rTZ7ZLg", emoji: "🌸", drama: "舞妓さんちのまかないさん", dramaZh: "舞伎家的料理人", title: "小堇第一次梳舞妓的髮型",
    scene: "努力練習的小堇從「仕込みさん」升為「見習いさん」。她第一次梳上舞妓的髮型，表情從緊張慢慢變成開心。",
    channel: "Netflix Japan", seconds: 136, level: "N4",
    words: [["舞妓", "舞妓", "die Maiko"], ["見習い", "見習", "die Auszubildende"], ["髪を結う", "梳髮髻", "die Haare hochstecken"], ["緊張する", "緊張", "nervös sein"], ["稽古", "練習（才藝）", "das Training, die Übung"]],
    point: { ja: "〜てもらう", zh: "「請人幫我～／別人為我～」。小堇的頭髮是別人幫她梳的，所以說 結ってもらう。" },
    lines: [
      ["我請人幫我梳頭髮。", "髪を結ってもらいます。", "Ich lasse mir die Haare hochstecken."],
      ["好緊張。", "すごく緊張しています。", "Ich bin sehr nervös."],
      ["很適合你。", "とても似合っていますよ。", "Das steht Ihnen sehr gut."],
      ["我會努力的，請多指教。", "頑張りますので、よろしくお願いします。", "Ich gebe mein Bestes. Auf gute Zusammenarbeit!"],
      ["每天都在練習。", "毎日稽古をしています。", "Ich übe jeden Tag."],
      ["終於實現夢想了。", "やっと夢がかないました。", "Endlich ist mein Traum wahr geworden."],
      ["恭喜你！", "おめでとうございます！", "Herzlichen Glückwunsch!"],
    ],
  },
  {
    id: "makanai", videoId: "ZEj3uDrM7t4", emoji: "🍲", drama: "舞妓さんちのまかないさん", dramaZh: "舞伎家的料理人", title: "季代做的四道家常菜",
    scene: "季代負責幫舞妓們做飯。這段收集了親子丼、炸雞、奶油燉菜和烏龍麵四道菜，都是很普通、但很溫暖的味道。",
    channel: "Netflix Japan", seconds: 330, level: "N5",
    words: [["親子丼", "親子丼", "die Reisschale mit Huhn und Ei"], ["唐揚げ", "日式炸雞", "das frittierte Hähnchen"], ["台所", "廚房", "die Küche"], ["切る", "切", "schneiden"], ["煮る", "煮，燉", "kochen, schmoren"]],
    point: { ja: "〜ができましたよ", zh: "叫大家吃飯的說法。「できる」不只是「會」，也有「完成、做好」的意思。" },
    lines: [
      ["飯做好了喔。", "ご飯ができましたよ。", "Das Essen ist fertig."],
      ["今天的晚飯是什麼？", "今日の晩ご飯は何ですか。", "Was gibt es heute zum Abendessen?"],
      ["把洋蔥切成薄片。", "玉ねぎを薄く切ります。", "Man schneidet die Zwiebel in dünne Scheiben."],
      ["用小火煮十分鐘。", "弱火で十分煮ます。", "Man kocht es zehn Minuten bei kleiner Hitze."],
      ["好香喔。", "いい匂いがしますね。", "Das duftet aber gut."],
      ["可以再來一碗嗎？", "おかわりしてもいいですか。", "Darf ich noch einen Nachschlag haben?"],
      ["大家一起吃更好吃。", "みんなで食べると、もっとおいしいです。", "Zusammen schmeckt es noch besser."],
    ],
  },
  {
    id: "hajimemashite", videoId: "F7ODas4uI7A", emoji: "🚕", drama: "First Love 初恋", dramaZh: "First Love 初戀", title: "再見面，卻說「初次見面」",
    scene: "晴道意外和初戀也英重逢。他說不出話來，只能站著流淚。",
    channel: "Netflix Japan", seconds: 174, level: "N5",
    words: [["初恋", "初戀", "die erste Liebe"], ["再会", "重逢", "das Wiedersehen"], ["涙", "眼淚", "die Träne"], ["覚えている", "記得", "sich erinnern"], ["偶然", "偶然", "der Zufall, zufällig"]],
    point: { ja: "はじめまして", zh: "只在第一次見面說。以前見過的人要說「お久しぶりです」。所以這句話用在重逢，聽起來特別心酸。" },
    lines: [
      ["初次見面，請多指教。", "はじめまして。どうぞよろしくお願いします。", "Freut mich, Sie kennenzulernen."],
      ["我們是不是在哪裡見過？", "どこかで会ったことがありますか。", "Haben wir uns schon einmal getroffen?"],
      ["你還記得我嗎？", "私のことを覚えていますか。", "Erinnern Sie sich an mich?"],
      ["對不起，我想不起來。", "すみません、思い出せません。", "Entschuldigung, ich kann mich nicht erinnern."],
      ["你還好嗎？", "大丈夫ですか。", "Ist alles in Ordnung?"],
      ["眼淚停不下來。", "涙が止まりません。", "Ich kann nicht aufhören zu weinen."],
      ["能再見到你真是太好了。", "また会えて、本当によかった。", "Wie schön, dich wiederzusehen."],
    ],
  },
  {
    id: "yell", videoId: "t7jyEmv2-Js", emoji: "📣", drama: "First Love 初恋", dramaZh: "First Love 初戀", title: "同事給也英的加油",
    scene: "也英沒辦法對喜歡的人說出心意。計程車公司的同事旺太郎鼓勵她：人生就是要跳進去試試看。",
    channel: "Netflix Japan", seconds: 204, level: "N3",
    words: [["人生", "人生", "das Leben"], ["飛び込む", "跳進去，投入", "hineinspringen"], ["気持ち", "心情，心意", "das Gefühl"], ["伝える", "傳達", "mitteilen"], ["勇気", "勇氣", "der Mut"]],
    point: { ja: "〜なくっちゃ", zh: "「なくては（いけない）」的口語，意思是「得～才行」，語氣很有精神。行かなくっちゃ＝得走了。" },
    lines: [
      ["得挑戰看看才行！", "挑戦しなくっちゃ！", "Man muss es wagen!"],
      ["把心意告訴他吧。", "気持ちを伝えたほうがいいよ。", "Du solltest ihm deine Gefühle sagen."],
      ["我沒有勇氣說出口。", "言う勇気がないんです。", "Mir fehlt der Mut, es zu sagen."],
      ["不做會後悔喔。", "やらないと後悔するよ。", "Sonst bereust du es."],
      ["我支持你。", "応援しているよ。", "Ich drücke dir die Daumen."],
      ["失敗了也沒關係。", "失敗しても大丈夫。", "Es ist nicht schlimm, wenn es nicht klappt."],
      ["謝謝你，我有精神了。", "ありがとう。元気が出ました。", "Danke, das hat mir Mut gemacht."],
    ],
  },
  {
    id: "gto", videoId: "1irOk2-BFTk", emoji: "🏍️", drama: "GTO", dramaZh: "麻辣教師 GTO", title: "鬼塚和冬月老師第一次見面",
    scene: "1998 年的校園劇。當過暴走族的鬼塚第一天到學校上班，遇到同校的冬月老師。",
    channel: "Netflix Japan", seconds: 65, level: "N4",
    words: [["教師", "教師", "der Lehrer, die Lehrerin"], ["非常勤講師", "兼任講師", "der Aushilfslehrer"], ["出勤", "上班", "zur Arbeit gehen"], ["初対面", "第一次見面", "die erste Begegnung"], ["職員室", "教師辦公室", "das Lehrerzimmer"]],
    point: { ja: "〜ことになりました", zh: "公布已經決定的事，聽起來客氣又正式。新到職自我介紹常用：働くことになりました。" },
    lines: [
      ["從今天開始在這裡工作。", "今日からここで働くことになりました。", "Ab heute arbeite ich hier."],
      ["你是新來的老師嗎？", "新しい先生ですか。", "Sind Sie der neue Lehrer?"],
      ["請問辦公室在哪裡？", "職員室はどこですか。", "Wo ist das Lehrerzimmer?"],
      ["我帶你去。", "ご案内します。", "Ich bringe Sie hin."],
      ["你教什麼科目？", "何の科目を教えていますか。", "Welches Fach unterrichten Sie?"],
      ["第一天就遲到了。", "初日から遅刻してしまった。", "Gleich am ersten Tag bin ich zu spät gekommen."],
      ["以後請多指教。", "これからよろしくお願いします。", "Auf gute Zusammenarbeit."],
    ],
  },
  {
    id: "grandmaison", videoId: "7RT_oZhsr4o", emoji: "👨‍🍳", drama: "グランメゾン東京", dramaZh: "東京大飯店", title: "尾花和倫子的相遇",
    scene: "第一集的片段。作風大膽的主廚尾花遇見了廚師倫子。兩人後來一起在東京挑戰開一家世界頂尖的餐廳。",
    channel: "TBS公式 YouTuboo", seconds: 49, level: "N3",
    words: [["料理人", "廚師", "der Koch, die Köchin"], ["厨房", "（餐廳）廚房", "die Restaurantküche"], ["食材", "食材", "die Zutat"], ["腕", "手藝，本事", "das Können"], ["星", "星星", "der Stern"]],
    point: { ja: "〜てみせる", zh: "「一定～給你看」，表示決心。職人劇常出現：作ってみせる＝我一定做給你看。" },
    lines: [
      ["一定會拿到三顆星給你看。", "必ず三つ星を取ってみせます。", "Ich hole ganz sicher drei Sterne."],
      ["要不要跟我一起開店？", "一緒に店をやりませんか。", "Wollen wir zusammen ein Restaurant eröffnen?"],
      ["請嚐嚐這個。", "これを味見してください。", "Probieren Sie das bitte."],
      ["少了點什麼。", "何かが足りない。", "Irgendetwas fehlt."],
      ["食材的味道都出來了。", "食材の味が生きています。", "Man schmeckt die Zutaten richtig heraus."],
      ["我想再吃一次那道菜。", "あの料理をもう一度食べたい。", "Dieses Gericht möchte ich noch einmal essen."],
      ["不能妥協。", "妥協はできません。", "Kompromisse gibt es nicht."],
    ],
  },
];

export const dramaTopicId = (clipId: string) => `dr-${clipId}`;
