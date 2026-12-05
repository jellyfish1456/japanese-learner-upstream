export interface TravelRegion {
  id: string;
  name: string;
  de: string;
  capital: string;
  emoji: string;
  group: "north" | "east" | "west" | "south" | "dach";
  sights: string[];
  food: string[];
  season: string;
  phrase: { de: string; zh: string };
}

export const TRAVEL_GROUPS: { id: TravelRegion["group"]; label: string }[] = [
  { id: "north", label: "北德" },
  { id: "east", label: "東德" },
  { id: "west", label: "西德" },
  { id: "south", label: "南德" },
  { id: "dach", label: "奧地利・瑞士" },
];

export const TRAVEL: TravelRegion[] = [
  { id: "hamburg", name: "漢堡", de: "Hamburg", capital: "Hamburg", emoji: "⚓", group: "north", sights: ["易北愛樂廳 Elbphilharmonie", "倉庫城 Speicherstadt", "微縮景觀世界 Miniatur Wunderland", "魚市場 Fischmarkt（週日清晨）"], food: ["魚堡 Fischbrötchen", "肉桂捲 Franzbrötchen", "水手雜燴 Labskaus"], season: "5–9 月，夏天港口節最熱鬧", phrase: { de: "Moin!", zh: "（北德招呼語）你好！" } },
  { id: "bremen", name: "不來梅", de: "Bremen", capital: "Bremen", emoji: "🐓", group: "north", sights: ["不來梅樂隊雕像", "市集廣場與市政廳（世界遺產）", "施諾爾街區 Schnoorviertel"], food: ["Knipp 燕麥香腸", "Bremer Klaben 聖誕水果麵包"], season: "4–10 月", phrase: { de: "Wo ist die Statue der Stadtmusikanten?", zh: "不來梅樂隊雕像在哪裡？" } },
  { id: "schleswig-holstein", name: "什列斯威-霍爾斯坦", de: "Schleswig-Holstein", capital: "Kiel", emoji: "🌊", group: "north", sights: ["呂貝克老城（世界遺產）", "敘爾特島 Sylt", "基爾週 Kieler Woche 帆船節"], food: ["呂貝克杏仁膏 Marzipan", "北海蝦 Krabben"], season: "6–8 月海邊最舒服", phrase: { de: "Ich möchte einen Strandkorb mieten.", zh: "我想租一個海灘籃椅。" } },
  { id: "niedersachsen", name: "下薩克森", de: "Niedersachsen", capital: "Hannover", emoji: "🐴", group: "north", sights: ["漢諾威海倫豪森花園", "戈斯拉爾老城（世界遺產）", "沃爾夫斯堡汽車城 Autostadt"], food: ["綠甘藍配香腸 Grünkohl mit Pinkel", "Heidschnucke 羊肉"], season: "5–9 月，8 月石楠花荒原開花", phrase: { de: "Wann fährt der nächste Zug nach Hannover?", zh: "下一班往漢諾威的火車幾點？" } },
  { id: "mecklenburg", name: "梅克倫堡-前波莫瑞", de: "Mecklenburg-Vorpommern", capital: "Schwerin", emoji: "🏰", group: "north", sights: ["什未林城堡", "呂根島白堊懸崖", "梅克倫堡湖區"], food: ["煙燻魚 Räucherfisch", "沙棘 Sanddorn 製品"], season: "6–8 月", phrase: { de: "Kann man hier ein Boot leihen?", zh: "這裡可以租船嗎？" } },
  { id: "berlin", name: "柏林", de: "Berlin", capital: "Berlin", emoji: "🐻", group: "east", sights: ["布蘭登堡門", "博物館島（世界遺產）", "東邊畫廊 East Side Gallery", "國會大廈玻璃圓頂（需預約）"], food: ["咖哩香腸 Currywurst", "土耳其烤肉捲 Döner", "柏林甜甜圈 Pfannkuchen"], season: "5–9 月；12 月聖誕市集", phrase: { de: "Eine Currywurst mit Pommes, bitte.", zh: "請給我一份咖哩香腸配薯條。" } },
  { id: "brandenburg", name: "布蘭登堡", de: "Brandenburg", capital: "Potsdam", emoji: "👑", group: "east", sights: ["波茨坦無憂宮 Sanssouci", "施普雷森林 Spreewald 撐篙船"], food: ["施普雷森林醃黃瓜 Spreewaldgurken", "亞麻籽油配馬鈴薯"], season: "5–9 月", phrase: { de: "Wie viel kostet der Eintritt?", zh: "門票多少錢？" } },
  { id: "sachsen", name: "薩克森", de: "Sachsen", capital: "Dresden", emoji: "🎻", group: "east", sights: ["德勒斯登聖母教堂", "茲溫格宮", "萊比錫聖多馬教堂（巴哈）", "薩克森小瑞士國家公園"], food: ["德勒斯登聖誕蛋糕 Stollen", "萊比錫雲雀 Leipziger Lerche"], season: "5–10 月；12 月聖誕市集", phrase: { de: "Wo ist hier der Weihnachtsmarkt?", zh: "這裡的聖誕市集在哪？" } },
  { id: "sachsen-anhalt", name: "薩克森-安哈特", de: "Sachsen-Anhalt", capital: "Magdeburg", emoji: "📜", group: "east", sights: ["威登堡（路德宗教改革）", "德紹包浩斯 Bauhaus", "奎德林堡老城"], food: ["Baumkuchen 年輪蛋糕（薩爾茨韋德爾）"], season: "5–9 月", phrase: { de: "Gibt es hier eine Führung auf Englisch?", zh: "這裡有英文導覽嗎？" } },
  { id: "thueringen", name: "圖林根", de: "Thüringen", capital: "Erfurt", emoji: "🌭", group: "east", sights: ["威瑪（歌德、席勒）", "瓦特堡 Wartburg", "艾福特老橋 Krämerbrücke"], food: ["圖林根烤腸 Thüringer Rostbratwurst", "圖林根馬鈴薯丸子 Klöße"], season: "5–10 月", phrase: { de: "Eine Bratwurst mit Senf, bitte.", zh: "請給我一根烤腸加芥末。" } },
  { id: "nrw", name: "北萊茵-西發利亞", de: "Nordrhein-Westfalen", capital: "Düsseldorf", emoji: "⛪", group: "west", sights: ["科隆大教堂", "杜塞道夫國王大道", "關稅同盟煤礦工業區（世界遺產）", "亞琛大教堂"], food: ["科隆啤酒 Kölsch", "萊茵醋燜牛肉 Rheinischer Sauerbraten", "Altbier 老啤酒"], season: "4–10 月；2 月科隆嘉年華", phrase: { de: "Noch ein Kölsch, bitte!", zh: "請再來一杯科隆啤酒！" } },
  { id: "hessen", name: "黑森", de: "Hessen", capital: "Wiesbaden", emoji: "🏙️", group: "west", sights: ["法蘭克福羅馬廣場 Römerberg", "美茵河畔博物館區", "馬堡老城 Marburg"], food: ["蘋果酒 Apfelwein", "法蘭克福綠醬 Grüne Soße", "法蘭克福香腸"], season: "4–10 月", phrase: { de: "Ich hätte gern einen Apfelwein.", zh: "我想要一杯蘋果酒。" } },
  { id: "rheinland-pfalz", name: "萊茵蘭-普法爾茲", de: "Rheinland-Pfalz", capital: "Mainz", emoji: "🍇", group: "west", sights: ["萊茵河中游河谷（羅蕾萊）", "艾爾茨城堡 Burg Eltz", "特里爾羅馬遺跡"], food: ["雷司令白酒 Riesling", "普法爾茲豬肚 Saumagen"], season: "9–10 月葡萄酒節", phrase: { de: "Können Sie mir einen trockenen Weißwein empfehlen?", zh: "可以推薦我一款不甜的白酒嗎？" } },
  { id: "saarland", name: "薩爾蘭", de: "Saarland", capital: "Saarbrücken", emoji: "🔄", group: "west", sights: ["薩爾河大轉彎 Saarschleife", "弗爾克林根鋼鐵廠（世界遺產）"], food: ["馬鈴薯餡丸子 Gefillde", "Lyoner 香腸"], season: "5–9 月", phrase: { de: "Wie komme ich zur Saarschleife?", zh: "請問薩爾河大轉彎怎麼去？" } },
  { id: "bw", name: "巴登-符騰堡", de: "Baden-Württemberg", capital: "Stuttgart", emoji: "🌲", group: "south", sights: ["海德堡古堡與老城", "黑森林 Schwarzwald", "斯圖加特賓士／保時捷博物館", "博登湖 Bodensee"], food: ["黑森林蛋糕 Schwarzwälder Kirschtorte", "施瓦本麵疙瘩 Spätzle", "德式餃子 Maultaschen"], season: "5–10 月", phrase: { de: "Ein Stück Schwarzwälder Kirschtorte, bitte.", zh: "請給我一塊黑森林蛋糕。" } },
  { id: "bayern", name: "巴伐利亞", de: "Bayern", capital: "München", emoji: "🥨", group: "south", sights: ["新天鵝堡 Neuschwanstein", "慕尼黑瑪利亞廣場", "羅騰堡老城", "國王湖 Königssee"], food: ["白香腸 Weißwurst", "烤豬腳 Schweinshaxe", "椒鹽卷餅 Brezel"], season: "5–10 月；9 月底啤酒節", phrase: { de: "Grüß Gott! Eine Maß Bier, bitte.", zh: "（南德招呼語）你好！請給我一公升啤酒。" } },
  { id: "austria", name: "奧地利", de: "Österreich", capital: "Wien", emoji: "🇦🇹", group: "dach", sights: ["維也納美泉宮", "薩爾斯堡老城（莫札特）", "哈修塔特 Hallstatt", "因斯布魯克阿爾卑斯山"], food: ["維也納炸豬排 Wiener Schnitzel", "薩赫蛋糕 Sachertorte", "蘋果捲 Apfelstrudel"], season: "5–9 月；12 月聖誕市集；冬季滑雪", phrase: { de: "Einen Verlängerten, bitte.", zh: "（維也納咖啡館）請給我一杯加水的濃縮咖啡。" } },
  { id: "switzerland", name: "瑞士德語區", de: "Schweiz", capital: "Bern", emoji: "🇨🇭", group: "dach", sights: ["少女峰 Jungfraujoch", "琉森卡貝爾橋", "策馬特與馬特洪峰", "伯恩老城（世界遺產）"], food: ["起司鍋 Fondue", "烤起司 Raclette", "瑞士薯餅 Rösti"], season: "6–9 月登山；12–3 月滑雪", phrase: { de: "Grüezi! Ein Ticket nach Luzern, bitte.", zh: "（瑞士德語）你好！請給我一張到琉森的票。" } },
];
