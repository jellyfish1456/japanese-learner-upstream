export type GermanLevel = "A1" | "A2" | "B1";

export interface GermanSection {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  gradient: string;
  byLevel?: boolean;
  /** byLevel sections whose /de/{id}/{level} pages are built */
  ready?: boolean;
  route?: string;
  planned: string[];
}

export interface GermanGroup {
  title: string;
  subtitle: string;
  sections: GermanSection[];
}

export const GERMAN_LEVELS: { level: GermanLevel; emoji: string; color: string }[] = [
  { level: "A1", emoji: "🌱", color: "bg-green-500 hover:bg-green-600" },
  { level: "A2", emoji: "📗", color: "bg-blue-500 hover:bg-blue-600" },
  { level: "B1", emoji: "📘", color: "bg-purple-500 hover:bg-purple-600" },
];

export const GERMAN_GROUPS: GermanGroup[] = [
  {
    title: "單字",
    subtitle: "歌德 A1～B1 核心單字，名詞一定連冠詞一起背",
    sections: [
      {
        id: "vocab",
        emoji: "🃏",
        title: "單字卡",
        desc: "552 字，間隔重複複習，附發音與例句",
        gradient: "",
        byLevel: true,
        ready: true,
        planned: ["A1 約 650 字、A2 約 1300 字、B1 約 2400 字", "名詞附 der/die/das 與複數形", "SM2 間隔重複（和日文單字卡同一套）", "每個單字附例句與發音"],
      },
      {
        id: "gender",
        emoji: "🎨",
        title: "der / die / das 詞性練習",
        desc: "看名詞選冠詞，德文最大的難關",
        gradient: "from-sky-500 to-indigo-500",
        route: "/de/gender",
        planned: ["快速三選一：der／die／das", "詞尾規則提示（-ung → die、-chen → das ⋯⋯）", "錯題自動加入複習清單", "顏色記憶法：陽性藍、陰性紅、中性綠"],
      },
    ],
  },
  {
    title: "文法",
    subtitle: "變格、動詞變化、語序，一個一個攻破",
    sections: [
      {
        id: "tables",
        emoji: "📊",
        title: "文法表格總覽",
        desc: "38 張變化表：冠詞四格、代名詞、動詞、形容詞詞尾，可遮住背",
        gradient: "from-indigo-500 to-blue-500",
        route: "/de/tables",
        planned: [],
      },
      {
        id: "verbs",
        emoji: "🔄",
        title: "動詞變化表",
        desc: "70 個常用動詞＋變化小測驗（haben 還是 sein？）",
        gradient: "from-rose-500 to-orange-500",
        route: "/de/verbs",
        planned: ["規則與不規則動詞現在式人稱變化", "Perfekt：haben 還是 sein？", "Präteritum 常用動詞", "可分離動詞（anrufen → ich rufe an）"],
      },
      {
        id: "cases",
        emoji: "🧩",
        title: "格變化 Kasus",
        desc: "冠詞表・介系詞・形容詞詞尾＋填空測驗",
        gradient: "from-amber-500 to-red-500",
        route: "/de/cases",
        planned: ["四格冠詞總表", "介系詞要接第幾格（mit + Dativ、für + Akkusativ）", "形容詞詞尾練習", "填空測驗"],
      },
      {
        id: "grammar-lessons",
        emoji: "📖",
        title: "文法辭典",
        desc: "37 課 A1～B1 文法，例句可開口練",
        gradient: "",
        byLevel: true,
        ready: true,
        planned: ["每個文法附中文解釋與例句", "例句可播放發音", "常見錯誤提醒"],
      },
      {
        id: "grammar-quiz",
        emoji: "✏️",
        title: "克漏字測驗",
        desc: "每級 20 題，選出正確的動詞、冠詞或連接詞",
        gradient: "",
        byLevel: true,
        ready: true,
        planned: ["每回 20 題", "每題附解說", "錯題紀錄"],
      },
    ],
  },
  {
    title: "聽・說",
    subtitle: "短句練習比背單字更重要",
    sections: [
      {
        id: "dialogue",
        emoji: "💬",
        title: "日常對話",
        desc: "22 段情境會話，可全部播放或跟讀",
        gradient: "",
        byLevel: true,
        ready: true,
        planned: ["點餐、購物、問路、看醫生等情境", "每句附中文翻譯與發音", "可當聽力練習題庫"],
      },
      {
        id: "listening",
        emoji: "🎧",
        title: "聽力練習",
        desc: "聽德文選出正確中文，可調語速",
        gradient: "",
        byLevel: true,
        ready: true,
        planned: ["語速調整", "可選擇德文語音", "答題後顯示原文"],
      },
      {
        id: "speaking",
        emoji: "🎙️",
        title: "AI 口說陪練",
        desc: "16 個 A1～B1 情境，直接跟免費 AI 聊天或用 ChatGPT",
        gradient: "from-emerald-500 to-teal-500",
        route: "/speaking",
        planned: ["A1～B1 生活情境", "任務、必背短句、文法點", "一鍵複製 ChatGPT 指令（和日文版同樣的機制）"],
      },
      {
        id: "shadowing",
        emoji: "🗣️",
        title: "跟讀練習",
        desc: "對話逐句播放，留空檔讓你跟著說",
        gradient: "from-red-500 to-pink-500",
        route: "/de/dialogue/a1",
        planned: ["分級短文", "Deutsche Welle「Langsam gesprochene Nachrichten」慢速新聞", "YouTube 字幕跟讀"],
      },
    ],
  },
  {
    title: "檢定・文化",
    subtitle: "歌德檢定題型與德語圈旅遊",
    sections: [
      {
        id: "goethe",
        emoji: "📝",
        title: "歌德檢定模擬",
        desc: "Goethe-Zertifikat A1 / A2 / B1 題型",
        gradient: "from-rose-500 to-pink-600",
        route: "/de/goethe",
        planned: ["Lesen 閱讀、Hören 聽力、Schreiben 寫作、Sprechen 口說四科題型介紹", "閱讀與文法模擬題", "寫作範本"],
      },
      {
        id: "travel",
        emoji: "🗺️",
        title: "德國旅遊推薦",
        desc: "16 個邦＋奧地利、瑞士的景點・美食・季節",
        gradient: "from-blue-500 to-indigo-500",
        route: "/de/travel",
        planned: ["互動地圖：16 個聯邦州", "景點與當地美食", "奧地利、瑞士德語區"],
      },
    ],
  },
];

export function findGermanSection(id: string): GermanSection | undefined {
  for (const g of GERMAN_GROUPS) {
    const s = g.sections.find((x) => x.id === id);
    if (s) return s;
  }
  return undefined;
}
