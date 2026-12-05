export interface GoethePart {
  emoji: string;
  name: string;
  zh: string;
  time: string;
  tasks: string[];
}

export interface GoetheReading {
  title: string;
  text: string;
  zh: string;
  questions: { q: string; zh: string; answer: boolean }[];
}

export interface GoetheLevel {
  level: string;
  exam: string;
  pass: string;
  parts: GoethePart[];
  /** Sprechen phrases — also a drill topic (ids gt-{level}-{i}, append only). */
  speaking: { de: string; zh: string }[];
  writing: { task: string; model: string; zh: string };
  reading: GoetheReading[];
}

export const GOETHE: GoetheLevel[] = [
  {
    level: "A1",
    exam: "Goethe-Zertifikat A1: Start Deutsch 1",
    pass: "總分 60/100 及格（筆試約 65 分鐘＋口說約 15 分鐘小組考）",
    parts: [
      { emoji: "🎧", name: "Hören", zh: "聽力", time: "約 20 分鐘", tasks: ["短對話選圖或選答案", "廣播、車站公告", "電話留言"] },
      { emoji: "📖", name: "Lesen", zh: "閱讀", time: "約 25 分鐘", tasks: ["短訊息、Email 判斷是非", "廣告、網頁選擇正確選項", "告示牌、標示"] },
      { emoji: "✍️", name: "Schreiben", zh: "寫作", time: "約 20 分鐘", tasks: ["填寫表格（姓名、地址、日期⋯⋯）", "寫 30 字左右的短訊息"] },
      { emoji: "🗣️", name: "Sprechen", zh: "口說", time: "約 15 分鐘", tasks: ["Teil 1：自我介紹", "Teil 2：看主題字卡問問題、回答", "Teil 3：看圖卡提出請求並回應"] },
    ],
    speaking: [
      { de: "Mein Name ist Chris.", zh: "我的名字是 Chris。" },
      { de: "Ich bin dreißig Jahre alt.", zh: "我三十歲。" },
      { de: "Ich komme aus Taiwan.", zh: "我來自台灣。" },
      { de: "Ich wohne in Taipei.", zh: "我住在台北。" },
      { de: "Ich spreche Chinesisch, Englisch und ein bisschen Deutsch.", zh: "我會說中文、英文和一點德文。" },
      { de: "Ich bin Ingenieur von Beruf.", zh: "我的職業是工程師。" },
      { de: "Meine Hobbys sind Lesen und Schwimmen.", zh: "我的嗜好是閱讀和游泳。" },
      { de: "Was isst du gern zum Frühstück?", zh: "你早餐喜歡吃什麼？" },
      { de: "Was machst du am Wochenende?", zh: "你週末做什麼？" },
      { de: "Können Sie mir bitte das Salz geben?", zh: "可以請您把鹽給我嗎？" },
      { de: "Kannst du bitte das Fenster aufmachen?", zh: "你可以開一下窗戶嗎？" },
      { de: "Ja, natürlich, kein Problem.", zh: "好的，當然沒問題。" },
    ],
    writing: {
      task: "你的朋友 Anna 邀請你星期六去她的生日派對，但你不能去。寫一封短訊息：道謝、說明不能去的原因、提議別的時間見面。",
      model: "Liebe Anna,\nvielen Dank für die Einladung! Leider kann ich am Samstag nicht kommen, denn meine Eltern besuchen mich. Hast du am Sonntag Zeit? Wir können zusammen Kaffee trinken.\nViele Grüße\nChris",
      zh: "親愛的 Anna：\n謝謝你的邀請！可惜我星期六不能去，因為我爸媽要來看我。你星期天有空嗎？我們可以一起喝咖啡。\n祝好\nChris",
    },
    reading: [
      {
        title: "Nachricht von Tom",
        text: "Hallo Lisa, ich bin heute krank und kann nicht zum Deutschkurs kommen. Kannst du mir bitte die Hausaufgaben schicken? Danke! Tom",
        zh: "嗨 Lisa，我今天生病了，沒辦法去德文課。你可以把作業傳給我嗎？謝謝！Tom",
        questions: [
          { q: "Tom geht heute zum Deutschkurs.", zh: "Tom 今天去上德文課。", answer: false },
          { q: "Tom möchte die Hausaufgaben haben.", zh: "Tom 想要拿到作業。", answer: true },
        ],
      },
      {
        title: "Schild am Geschäft",
        text: "Öffnungszeiten: Montag bis Freitag 9–18 Uhr, Samstag 9–14 Uhr. Sonntag geschlossen.",
        zh: "營業時間：週一至週五 9–18 點，週六 9–14 點，週日休息。",
        questions: [
          { q: "Am Samstagnachmittag um 16 Uhr ist das Geschäft offen.", zh: "星期六下午四點店有開。", answer: false },
          { q: "Am Sonntag kann man dort nicht einkaufen.", zh: "星期天不能在那裡買東西。", answer: true },
        ],
      },
    ],
  },
  {
    level: "A2",
    exam: "Goethe-Zertifikat A2",
    pass: "總分 60/100 及格（筆試約 90 分鐘＋口說約 15 分鐘雙人考）",
    parts: [
      { emoji: "📖", name: "Lesen", zh: "閱讀", time: "30 分鐘", tasks: ["報章短文選答案", "商場指南、索引配對", "Email 與廣告"] },
      { emoji: "🎧", name: "Hören", zh: "聽力", time: "30 分鐘", tasks: ["廣播新聞、天氣", "日常對話", "電話留言與訪談"] },
      { emoji: "✍️", name: "Schreiben", zh: "寫作", time: "30 分鐘", tasks: ["寫簡訊（約 20–30 字）", "寫給朋友或正式對象的 Email（約 30–40 字）"] },
      { emoji: "🗣️", name: "Sprechen", zh: "口說", time: "約 15 分鐘", tasks: ["Teil 1：用字卡互相問問題", "Teil 2：談論自己的生活（看題卡）", "Teil 3：和考伴約時間、做計畫"] },
    ],
    speaking: [
      { de: "Was machst du in deiner Freizeit?", zh: "你空閒時做什麼？" },
      { de: "In meiner Freizeit gehe ich oft ins Fitnessstudio.", zh: "空閒時我常去健身房。" },
      { de: "Am Wochenende treffe ich meistens Freunde.", zh: "週末我大多和朋友見面。" },
      { de: "Wann hast du Zeit?", zh: "你什麼時候有空？" },
      { de: "Am Dienstag kann ich leider nicht, da muss ich arbeiten.", zh: "星期二我不行，那天我要上班。" },
      { de: "Wie wäre es mit Donnerstagabend?", zh: "星期四晚上怎麼樣？" },
      { de: "Das passt mir gut.", zh: "這時間我可以。" },
      { de: "Sollen wir zusammen ein Geschenk kaufen?", zh: "我們要一起買禮物嗎？" },
      { de: "Ich finde, wir sollten zuerst einen Plan machen.", zh: "我覺得我們應該先擬個計畫。" },
      { de: "Gute Idee! Dann treffen wir uns um sieben am Bahnhof.", zh: "好主意！那我們七點在車站碰面。" },
    ],
    writing: {
      task: "你在網路上看到一個德文課程廣告。寫一封 Email 給語言學校：說明你想上課、詢問上課時間和價格、問有沒有分級測驗。",
      model: "Sehr geehrte Damen und Herren,\nich habe Ihre Anzeige gelesen und interessiere mich für einen Deutschkurs auf A2-Niveau. Wann finden die Kurse statt und wie viel kostet ein Kurs? Gibt es auch einen Einstufungstest?\nMit freundlichen Grüßen\nChris Chen",
      zh: "敬啟者：\n我看到貴校的廣告，對 A2 程度的德文課有興趣。請問課程什麼時候上？一期多少錢？是否也有分級測驗？\n敬祝 順心\nChris Chen",
    },
    reading: [
      {
        title: "E-Mail von Julia",
        text: "Hallo Chris, nächste Woche ziehe ich in eine neue Wohnung. Sie ist größer und liegt direkt im Zentrum. Kannst du mir am Samstag beim Umzug helfen? Danach lade ich dich zum Essen ein. Liebe Grüße, Julia",
        zh: "嗨 Chris，下週我要搬到新公寓。它比較大，就在市中心。你星期六可以幫我搬家嗎？之後我請你吃飯。Julia",
        questions: [
          { q: "Julias neue Wohnung ist kleiner.", zh: "Julia 的新公寓比較小。", answer: false },
          { q: "Julia möchte Chris nach dem Umzug zum Essen einladen.", zh: "搬完家後 Julia 想請 Chris 吃飯。", answer: true },
        ],
      },
    ],
  },
  {
    level: "B1",
    exam: "Goethe-Zertifikat B1（模組制，可分科考）",
    pass: "每一科都要 60/100 才算通過該模組",
    parts: [
      { emoji: "📖", name: "Lesen", zh: "閱讀", time: "65 分鐘", tasks: ["部落格文章是非題", "報紙文章選答案", "廣告與需求配對", "讀者意見判斷正反", "規章條款"] },
      { emoji: "🎧", name: "Hören", zh: "聽力", time: "約 40 分鐘", tasks: ["公告與短訊息", "導覽解說", "日常對話", "廣播討論節目（判斷誰說的）"] },
      { emoji: "✍️", name: "Schreiben", zh: "寫作", time: "60 分鐘", tasks: ["寫給朋友的 Email（約 80 字）", "論壇發表意見（約 80 字）", "正式短信（約 40 字）"] },
      { emoji: "🗣️", name: "Sprechen", zh: "口說", time: "約 15 分鐘", tasks: ["Teil 1：和考伴一起規劃活動", "Teil 2：就主題做簡報（約 3 分鐘）", "Teil 3：回應考伴的簡報並提問"] },
    ],
    speaking: [
      { de: "Ich möchte über das Thema „Homeoffice“ sprechen.", zh: "我想談「在家工作」這個主題。" },
      { de: "Zuerst erzähle ich von meinen eigenen Erfahrungen.", zh: "首先我談談自己的經驗。" },
      { de: "In meinem Heimatland ist das ganz anders.", zh: "在我的國家情況很不一樣。" },
      { de: "Ein Vorteil ist, dass man flexibler arbeiten kann.", zh: "優點之一是工作比較有彈性。" },
      { de: "Ein Nachteil ist, dass man weniger Kontakt zu Kollegen hat.", zh: "缺點是和同事的接觸變少。" },
      { de: "Meiner Meinung nach überwiegen die Vorteile.", zh: "我認為優點多於缺點。" },
      { de: "Zum Schluss möchte ich sagen, dass beides seine Berechtigung hat.", zh: "最後我想說，兩者都有其道理。" },
      { de: "Vielen Dank für Ihre Aufmerksamkeit.", zh: "謝謝大家聆聽。" },
      { de: "Was hältst du davon, wenn wir zuerst die Einladungen schreiben?", zh: "我們先寫邀請函，你覺得怎麼樣？" },
      { de: "Das ist eine gute Idee, aber ich hätte einen anderen Vorschlag.", zh: "這主意很好，不過我有另一個提議。" },
      { de: "Könntest du das bitte genauer erklären?", zh: "你可以說明得更詳細一點嗎？" },
      { de: "Dein Vortrag war sehr interessant.", zh: "你的簡報很有意思。" },
    ],
    writing: {
      task: "論壇主題：「孩子應該很早就擁有手機嗎？」寫下你的意見（約 80 字）。",
      model: "Ich finde, Kinder sollten nicht zu früh ein eigenes Handy haben. Natürlich ist es praktisch, wenn die Eltern ihre Kinder jederzeit erreichen können. Aber viele Kinder verbringen zu viel Zeit am Bildschirm und bewegen sich zu wenig. Außerdem gibt es im Internet viele Gefahren. Meiner Meinung nach reicht ein einfaches Handy ohne Internet für Kinder unter zwölf Jahren.",
      zh: "我認為孩子不應該太早有自己的手機。當然，父母隨時聯絡得到孩子很方便。但很多孩子花太多時間在螢幕前，運動太少。此外網路上有很多危險。我認為十二歲以下的孩子用沒有網路的簡易手機就夠了。",
    },
    reading: [
      {
        title: "Blog: Mein Jahr in Wien",
        text: "Vor einem Jahr bin ich für mein Studium nach Wien gezogen. Am Anfang war alles schwierig: Ich habe kaum Leute gekannt und der Wiener Dialekt war für mich sehr schwer zu verstehen. Inzwischen habe ich aber viele Freunde gefunden, vor allem durch meinen Sportverein. Nächstes Jahr möchte ich ein Praktikum in einer Firma machen.",
        zh: "一年前我為了讀書搬到維也納。一開始一切都很難：我幾乎不認識人，維也納方言也很難聽懂。不過現在我交了很多朋友，主要是透過運動社團。明年我想在公司實習。",
        questions: [
          { q: "Am Anfang hatte die Autorin viele Freunde in Wien.", zh: "作者一開始在維也納有很多朋友。", answer: false },
          { q: "Sie hat ihre Freunde vor allem im Sportverein kennengelernt.", zh: "她主要是在運動社團認識朋友的。", answer: true },
          { q: "Sie arbeitet schon als Praktikantin.", zh: "她已經在實習了。", answer: false },
        ],
      },
    ],
  },
];
