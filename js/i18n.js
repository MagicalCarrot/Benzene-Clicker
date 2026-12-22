/* Benzene Clicker v5.6: Japanese and Traditional Chinese for everything on screen. Chemical names, formulas and
 * people's names stay as they are. The tables below hold the fixed lines and templates used from code (t, f), and the
 * first-unlock guides (G); js/lang/ja.js and js/lang/zh.js hold the rest, keyed by what the page draws (see apply).
 * Written to read naturally (native words where Japanese has them, katakana only where Japanese really uses it). */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  var T = {
 "ja": {
  "Benzene Clicker": "ベンゼン・クリッカー",
  "benzene": "ベンゼン",
  "per click": "/クリック",
  "Machinery takeover!": "機械の反乱!",
  "Your machines are stealing benzene. Stolen so far:": "機械がベンゼンを盗んでいます。盗まれた量:",
  "Tap sparks to slow the theft.": "火花をタップすると盗みが遅くなります。",
  "Destroy them (": "壊す(",
  "back)": "取り戻す)",
  "Prestige": "転生",
  "Earn benzene this run": "この周回でベンゼンを稼ごう",
  "Take all": "一括転生",
  "Rings": "環",
  "Ascend": "昇天",
  "Reach 25 prestiges": "転生25回で解放",
  "Graphene tile": "グラフェンの板",
  "Lay tile": "敷く",
  "Store": "お店",
  "Daniel": "Daniel",
  "Panda": "パンダ",
  "Lab": "実験室",
  "Exams": "試験",
  "Notes": "日誌",
  "Awards": "実績",
  "Stats": "統計",
  "Settings": "設定",
  "More": "その他",
  "Max": "最大",
  "Smart buy": "おまかせ購入",
  "How the store works": "お店のしくみ",
  "Every 10 copies multiply a building by 1.6. Stars at 25, 50, 100, 150 and 200 copies add ×1.2 each and grow its scene. “Pays back” is how long the next copy takes to earn its price.": "同じ建物を10個そろえるごとに生産量が1.6倍。25・50・100・150・200個で星が1つ増え、それぞれ1.2倍になって絵も育ちます。「元が取れる」は、次の1個が自分の値段を稼ぐまでの時間です。",
  "Daniel store": "Danielの店",
  "Bought with eyes. Kept through prestige, lost on ascend.": "目玉で買います。転生しても残り、昇天で消えます。",
  "Red Panda store": "レッサーパンダの店",
  "Bought with bamboo. Kept forever.": "竹で買います。ずっと残ります。",
  "rings": "環",
  "Every prestige gives one ring. Fuse rings onto your molecule. Only real molecules (with a Kekulé structure) are allowed. Up to coronene, the k-th fusion costs k rings; past coronene, each new hexagon costs {0} ring.": "転生するたびに環が1つもらえます。環を分子に融合しましょう。作れるのはKekulé構造が書ける本物の分子だけです。coroneneまでは、k回目の融合に環がk個かかります。coroneneより先は、新しい六角形1つにつき環{0}個です。",
  "Exam papers": "試験",
  "Each paper is a run with one rule changed. Reach the goal to get a grade and a permanent reward. Starting a paper puts your current run aside, and you get it back when the paper ends.": "試験はルールが1つ違う周回です。目標に届くと成績とずっと続くごほうびがもらえます。試験中、今の周回はしまっておき、終わると元に戻ります。",
  "Lab notebook": "実験日誌",
  "New pages appear as you play. Finishing chapters I to VI gives +1% bps each.": "遊ぶとページが増えます。第I章〜第VI章は読み終えるごとに毎秒生産+1%。",
  "Achievements": "実績",
  "Each achievement gives +0.5% bps. Secret ones give +10%.": "実績1つごとに毎秒生産+0.5%。隠し実績は+10%。",
  "Language": "言語",
  "Number style": "数の書き方",
  "Short names (1.5 M)": "略記 (1.5 M)",
  "Scientific (1.50e6)": "指数表記 (1.50e6)",
  "Engineering (1.50e6, 15.0e6)": "工学表記 (1.50e6, 15.0e6)",
  "Skeletal formula (hide C and H letters)": "骨格式で表示(CとHの文字を隠す)",
  "Spin the molecule when you click": "クリックで分子を回す",
  "Compact store (hide building scenes)": "お店をすっきり表示(建物の絵を隠す)",
  "Cursors orbit the ring (motion)": "カーソルを環のまわりで回す(動き)",
  "Scene theme": "絵の雰囲気",
  "Seasonal skin": "季節の見た目",
  "Scene colour (from your dyes)": "絵の色(作った染料から)",
  "Click particles": "クリック時の粒",
  "Sound effects": "効果音",
  "Reduce motion": "動きを減らす",
  "Ask before prestige / ascend": "転生・昇天の前に確認する",
  "Simplify scenes if the game slows down": "重いときは絵を簡単にする",
  "Vibrate on golden benzene and stars (Android)": "金色のベンゼンと星で振動(Android)",
  "Colour-safe palette (no red vs green)": "色覚に配慮した配色(赤と緑を使わない)",
  "Save now": "今すぐ保存",
  "Export save": "保存データを書き出す",
  "Import save": "保存データを読み込む",
  "Download file": "ファイルに保存",
  "Open file": "ファイルを開く",
  "Wipe save": "保存データを消す",
  "Saves to this browser automatically.": "このブラウザに自動で保存されます。",
  "Undo": "取り消す",
  "Fusion": "融合",
  "Bench": "実験台",
  "Hückel": "Hückel則",
  "Syntheses": "合成",
  "Spectra": "分光",
  "Cancel": "やめる",
  "Auto (by date)": "自動(日付で)",
  "Off": "なし",
  "Lunar New Year": "旧正月",
  "Mid-Autumn": "中秋節",
  "Kekulé's dream (December)": "Kekuléの夢(12月)",
  "DSE season (April)": "DSEの季節(4月)",
  "Prestige?": "転生しますか?",
  "Ascend?": "昇天しますか?",
  "Lay a graphene tile?": "グラフェンの板を敷きますか?",
  "Wiki": "事典",
  "New:": "新しく開放:",
  "Read more": "くわしく",
  "Got it": "わかった",
  "Search the wiki": "事典を検索",
  "Nothing matches.": "見つかりません。",
  "not unlocked yet": "まだ",
  "Close": "閉じる",
  "Start": "はじめに",
  "Resets": "やり直し",
  "Lattice": "格子",
  "Clicking and benzene": "クリックとベンゼン",
  "Store and buildings": "お店と建物",
  "Golden benzene": "金色のベンゼン",
  "Resonance hits and streaks": "共鳴クリックと連続",
  "Lab orders": "実験室の依頼",
  "Prestige and eyes": "転生と目玉",
  "Ring fusion": "環の融合",
  "Reaction bench": "反応の実験台",
  "Reagent plants": "試薬工場",
  "N rings (Place N)": "窒素の環(Nを置く)",
  "Hückel bench": "Hückel則の実験台",
  "Spectrum puzzles (NMR)": "分光パズル(NMR)",
  "Azo dyes": "アゾ染料",
  "Long syntheses": "長い合成",
  "Chemist cards": "化学者の札",
  "Ascend, bamboo and rule cards": "昇天・竹・ルール札",
  "Machinery takeover": "機械の反乱",
  "Coronene crystals and the Lattice": "coroneneの結晶と格子",
  "Outer rings: circumcoronene and beyond": "外側の環:circumcoroneneより先",
  "Graphene tiles and bulk prestige": "グラフェンの板と一括転生",
  "Notebook, achievements and gallery": "日誌・実績・図鑑",
  "Snacks": "おやつ",
  "Settings, saves and keys": "設定・保存・キー操作",
  "{0} bps each": "1つあたり毎秒 {0}",
  "{0} total ({1})": "合計 {0}({1})",
  "×{0} at {1}": "{1}個で ×{0}",
  "★ at {0}": "★ {0}個",
  "pays back {0}": "{0} で元が取れる",
  "best buy": "おすすめ",
  "upgrades {0}": "強化 {0}",
  "buy {0}": "{0}個買う",
  "in {0}": "あと{0}",
  "ready now": "今すぐ買える",
  "Next building: {0} for {1}": "次の建物:{0}({1})",
  "Next star: {0} at {1} ({2} to go)": "次の星:{0} {1}個(あと{2}個)",
  "Every building has all its stars.": "すべての建物が星を集めきりました。",
  "T-shirt discount": "Tシャツ割引",
  "Cursor": "カーソル",
  "T-shirt": "Tシャツ",
  "iPad": "iPad",
  "Minecraft": "Minecraft",
  "DI role": "DIの役",
  "Benzene Formula": "ベンゼンの構造式",
  "Fume Hood": "ドラフト",
  "Distillation Column": "蒸留塔",
  "Cracking Plant": "分解工場",
  "Aromatics Refinery": "芳香族の精製所",
  "({0} this ascension)": "(この昇天で{0}回)",
  "Ready: +{0} eyes": "準備OK:目玉 +{0}",
  "+1 more {0}": "あと{0}で +1",
  "{0} / {1} this run": "この周回 {0} / {1}",
  "Ready: +{0} bamboo": "準備OK:竹 +{0}",
  "{0} / {1} prestiges": "転生 {0} / {1}",
  "Ready: bps ×{0} forever": "準備OK:毎秒生産がずっと ×{0}",
  "{0} laid, bps ×{1}": "{0}枚、毎秒生産 ×{1}",
  "Fuse circumcircumcoronene ({0} / 37)": "circumcircumcoroneneを完成させる({0} / 37)",
  "{0} / {1} ascensions": "昇天 {0} / {1}",
  "Spare rings: {0}": "手持ちの環:{0}",
  "next fusion costs {0}": "次の融合は環 {0}個",
  "Tap an empty hexagon. Dashed ones fuse on their own; dotted ones need a partner (a double fusion).": "空いている六角形をタップ。破線はそれだけで、点線は隣とセットで(二重融合)くっつきます。",
  "Fuse for {0} ring": "環 {0}個で融合",
  "Fuse for {0} rings": "環 {0}個で融合",
  "Needs {0} rings": "環が{0}個必要",
  "Makes {0}": "{0} ができる",
  "Hint: how to read it": "ヒント:読み方",
  "Hide the hint": "ヒントを隠す",
  "Run a sample": "試料を測る",
  "OK": "OK",
  "In-game cost": "ゲーム内のコスト",
  "Real chemistry": "実際の化学",
  "Lv {0}": "Lv {0}",
  "+{0} Lv": "+{0} Lv",
  "Prestiged!": "転生しました!",
  "Ascended!": "昇天しました!",
  "New notebook page": "日誌に新しいページ",
  "On the beat": "ぴったり",
  "Too early": "早すぎ",
  "Too late": "遅すぎ",
  "Missed the double bond": "二重結合を外した",
  "streak lost": "連続がとぎれた"
 },
 "zh": {
  "Benzene Clicker": "苯環工坊",
  "benzene": "苯",
  "per click": "每次點擊",
  "Machinery takeover!": "機器叛變!",
  "Your machines are stealing benzene. Stolen so far:": "你的機器正在偷苯。已被偷走:",
  "Tap sparks to slow the theft.": "點擊火花可以減慢偷竊。",
  "Destroy them (": "摧毀(",
  "back)": "取回)",
  "Prestige": "轉生",
  "Earn benzene this run": "在這一輪賺取苯",
  "Take all": "一次全拿",
  "Rings": "環",
  "Ascend": "飛升",
  "Reach 25 prestiges": "轉生 25 次後解鎖",
  "Graphene tile": "石墨烯磚",
  "Lay tile": "鋪磚",
  "Store": "商店",
  "Daniel": "Daniel",
  "Panda": "熊貓",
  "Lab": "實驗室",
  "Exams": "考試",
  "Notes": "筆記",
  "Awards": "成就",
  "Stats": "統計",
  "Settings": "設定",
  "More": "更多",
  "Max": "最大",
  "Smart buy": "智能購買",
  "How the store works": "商店怎樣運作",
  "Every 10 copies multiply a building by 1.6. Stars at 25, 50, 100, 150 and 200 copies add ×1.2 each and grow its scene. “Pays back” is how long the next copy takes to earn its price.": "同一建築每買 10 個,產量 ×1.6。25、50、100、150、200 個時各得一顆星,每顆 ×1.2,場景也會變大。「回本」是下一個要多久才賺回自己的價錢。",
  "Daniel store": "Daniel 商店",
  "Bought with eyes. Kept through prestige, lost on ascend.": "用眼睛購買。轉生後保留,飛升後失去。",
  "Red Panda store": "小熊貓商店",
  "Bought with bamboo. Kept forever.": "用竹子購買。永久保留。",
  "rings": "環",
  "Every prestige gives one ring. Fuse rings onto your molecule. Only real molecules (with a Kekulé structure) are allowed. Up to coronene, the k-th fusion costs k rings; past coronene, each new hexagon costs {0} ring.": "每次轉生得到一個環。把環融合到你的分子上。只可以做出能畫出 Kekulé 結構的真正分子。在 coronene 之前,第 k 次融合要 k 個環;超過 coronene 後,每個新的六邊形要 {0} 個環。",
  "Exam papers": "試卷",
  "Each paper is a run with one rule changed. Reach the goal to get a grade and a permanent reward. Starting a paper puts your current run aside, and you get it back when the paper ends.": "每份試卷是改了一條規則的一輪。達到目標就會得到成績和永久獎勵。開始試卷時,目前的一輪會先放在一旁,試卷結束後會還給你。",
  "Lab notebook": "實驗筆記",
  "New pages appear as you play. Finishing chapters I to VI gives +1% bps each.": "玩下去會出現新的頁。完成第 I 至 VI 章,每章每秒產量 +1%。",
  "Achievements": "成就",
  "Each achievement gives +0.5% bps. Secret ones give +10%.": "每個成就每秒產量 +0.5%。隱藏成就 +10%。",
  "Language": "語言",
  "Number style": "數字格式",
  "Short names (1.5 M)": "簡寫 (1.5 M)",
  "Scientific (1.50e6)": "科學記數法 (1.50e6)",
  "Engineering (1.50e6, 15.0e6)": "工程記數法 (1.50e6, 15.0e6)",
  "Skeletal formula (hide C and H letters)": "骨架式(隱藏 C 和 H 字母)",
  "Spin the molecule when you click": "點擊時旋轉分子",
  "Compact store (hide building scenes)": "精簡商店(隱藏建築場景)",
  "Cursors orbit the ring (motion)": "游標繞著環轉(動畫)",
  "Scene theme": "場景主題",
  "Seasonal skin": "節日外觀",
  "Scene colour (from your dyes)": "場景顏色(來自你的染料)",
  "Click particles": "點擊粒子",
  "Sound effects": "音效",
  "Reduce motion": "減少動畫",
  "Ask before prestige / ascend": "轉生/飛升前先確認",
  "Simplify scenes if the game slows down": "遊戲變慢時簡化場景",
  "Vibrate on golden benzene and stars (Android)": "金色苯和星星出現時震動(Android)",
  "Colour-safe palette (no red vs green)": "色弱友善配色(不用紅綠對比)",
  "Save now": "立即儲存",
  "Export save": "匯出存檔",
  "Import save": "匯入存檔",
  "Download file": "下載檔案",
  "Open file": "開啟檔案",
  "Wipe save": "刪除存檔",
  "Saves to this browser automatically.": "會自動儲存到這個瀏覽器。",
  "Undo": "復原",
  "Fusion": "融合",
  "Bench": "實驗台",
  "Hückel": "Hückel",
  "Syntheses": "合成",
  "Spectra": "光譜",
  "Cancel": "取消",
  "Auto (by date)": "自動(按日期)",
  "Off": "關閉",
  "Lunar New Year": "農曆新年",
  "Mid-Autumn": "中秋節",
  "Kekulé's dream (December)": "Kekulé的夢(十二月)",
  "DSE season (April)": "DSE 季節(四月)",
  "Prestige?": "要轉生嗎?",
  "Ascend?": "要飛升嗎?",
  "Lay a graphene tile?": "要鋪石墨烯磚嗎?",
  "Wiki": "百科",
  "New:": "新功能:",
  "Read more": "詳細",
  "Got it": "知道了",
  "Search the wiki": "搜尋百科",
  "Nothing matches.": "找不到相符的內容。",
  "not unlocked yet": "未解鎖",
  "Close": "關閉",
  "Start": "入門",
  "Resets": "重置",
  "Lattice": "晶格",
  "Clicking and benzene": "點擊與苯",
  "Store and buildings": "商店與建築",
  "Golden benzene": "金色苯",
  "Resonance hits and streaks": "共振命中與連擊",
  "Lab orders": "實驗室訂單",
  "Prestige and eyes": "轉生與眼睛",
  "Ring fusion": "環融合",
  "Reaction bench": "反應實驗台",
  "Reagent plants": "試劑工廠",
  "N rings (Place N)": "氮環(放置 N)",
  "Hückel bench": "Hückel實驗台",
  "Spectrum puzzles (NMR)": "光譜謎題(NMR)",
  "Azo dyes": "偶氮染料",
  "Long syntheses": "長合成",
  "Chemist cards": "化學家卡",
  "Ascend, bamboo and rule cards": "飛升、竹子與規則卡",
  "Machinery takeover": "機器叛變",
  "Coronene crystals and the Lattice": "coronene 晶體與晶格",
  "Outer rings: circumcoronene and beyond": "外環:比 coronene 更大的分子",
  "Graphene tiles and bulk prestige": "石墨烯磚與一次轉生多次",
  "Notebook, achievements and gallery": "筆記、成就與圖鑑",
  "Snacks": "小食",
  "Settings, saves and keys": "設定、存檔與按鍵",
  "{0} bps each": "每個每秒 {0}",
  "{0} total ({1})": "共 {0}({1})",
  "×{0} at {1}": "{1} 個時 ×{0}",
  "★ at {0}": "★ {0} 個",
  "pays back {0}": "{0} 回本",
  "best buy": "最划算",
  "upgrades {0}": "升級 {0}",
  "buy {0}": "買 {0} 個",
  "in {0}": "再過 {0}",
  "ready now": "現在就買得起",
  "Next building: {0} for {1}": "下一個建築:{0}({1})",
  "Next star: {0} at {1} ({2} to go)": "下一顆星:{0} {1} 個(還差 {2} 個)",
  "Every building has all its stars.": "所有建築的星星都集齊了。",
  "T-shirt discount": "T 恤折扣",
  "Cursor": "游標",
  "T-shirt": "T 恤",
  "iPad": "iPad",
  "Minecraft": "Minecraft",
  "DI role": "DI 角色",
  "Benzene Formula": "苯的結構式",
  "Fume Hood": "通風櫃",
  "Distillation Column": "蒸餾塔",
  "Cracking Plant": "裂解廠",
  "Aromatics Refinery": "芳香烴煉油廠",
  "({0} this ascension)": "(這次飛升 {0} 次)",
  "Ready: +{0} eyes": "可以了:眼睛 +{0}",
  "+1 more {0}": "{0} 後再 +1",
  "{0} / {1} this run": "這一輪 {0} / {1}",
  "Ready: +{0} bamboo": "可以了:竹子 +{0}",
  "{0} / {1} prestiges": "轉生 {0} / {1}",
  "Ready: bps ×{0} forever": "可以了:每秒產量永久 ×{0}",
  "{0} laid, bps ×{1}": "已鋪 {0} 塊,每秒產量 ×{1}",
  "Fuse circumcircumcoronene ({0} / 37)": "融合出circumcircumcoronene({0} / 37)",
  "{0} / {1} ascensions": "飛升 {0} / {1}",
  "Spare rings: {0}": "剩餘的環:{0}",
  "next fusion costs {0}": "下次融合要 {0} 個環",
  "Tap an empty hexagon. Dashed ones fuse on their own; dotted ones need a partner (a double fusion).": "點擊一個空的六邊形。虛線的可以單獨融合;點線的要和另一個一起融合(雙重融合)。",
  "Fuse for {0} ring": "用 {0} 個環融合",
  "Fuse for {0} rings": "用 {0} 個環融合",
  "Needs {0} rings": "需要 {0} 個環",
  "Makes {0}": "會變成 {0}",
  "Hint: how to read it": "提示:怎樣看",
  "Hide the hint": "收起提示",
  "Run a sample": "測量樣本",
  "OK": "好",
  "In-game cost": "遊戲內成本",
  "Real chemistry": "真實化學",
  "Lv {0}": "Lv {0}",
  "+{0} Lv": "+{0} 級",
  "Prestiged!": "轉生了!",
  "Ascended!": "飛升了!",
  "New notebook page": "筆記有新的一頁",
  "On the beat": "剛好",
  "Too early": "太早",
  "Too late": "太遲",
  "Missed the double bond": "沒點中雙鍵",
  "streak lost": "連擊中斷"
 }
};
  // first-unlock guides, written for each language (numbers come from the config, like the English ones)
  function P(x) { return (Math.round(x * 1000) / 10) + '%'; }
  var G = {
    ja: {
      store: function (C) { return '建物はベンゼンを自動で作ってくれます。同じ建物を' + C.milestoneEvery + '個そろえるごとに生産量が' + C.milestoneMult + '倍。リストの上の強化でさらに増えます。'; },
      golden: function (C) { return '金色のベンゼンがときどき' + C.golden.lifeSec + '秒だけ出てきます。タップ(またはGキー)で、クリック祭りや生産アップなどがもらえます。'; },
      resonance: function (C) { return '二重結合のちょうど上をクリックすると「共鳴」で' + C.resonanceMult + '倍。' + C.streak.beat + '秒の拍に合わせて続けると連続ボーナスが乗ります。'; },
      orders: function (C) { return '実験室からちょっとした依頼が来ます。時間内にこなすと生産ラッシュか環のかけらがもらえます。かけら' + C.orders.shardsPerRing + 'つで環1つ。'; },
      prestige: function () { return '転生の目標に届きました。周回はやり直しになりますが、Danielの店で使う目玉と、実験室で使う環がもらえます。初めて転生するとお店で「おまかせ購入」が使えます。'; },
      daniel: function () { return '目玉でDanielの品を買えます。建物ごとの強化やクリック強化など。転生しても残りますが、昇天で消えます。'; },
      fusion: function () { return '転生でもらった環を、実験室で分子にくっつけます。Kekulé構造が書ける形だけ作れて、大きな分子ほど毎秒生産が増えます。'; },
      bench: function (C) { return '実験台でベンゼンの反応を進めます。1回に試薬を1つ使い、準備に' + C.bench.sec + '秒、効果は' + (C.bench.dur / 60) + '分続きます。自分で加熱すると収率が上がります。'; },
      plants: function () { return '反応には試薬(HNO₃・SO₃・Cl₂・NH₃)が要ります。試薬工場が少しずつ作ってくれます(留守中も)。レベルを上げると速くなります。'; },
      aza: function (C) { return '「Nを置く」で分子のCHを窒素に置きかえられます(pyridineのように)。1つにつきNH₃を1つ使い、昇天まで毎秒生産+' + P(C.aza.per) + '。'; },
      huckel: function (C) { return '大きさと電荷を決めて環を作り、芳香族かどうか確かめます。平らな環でπ電子が4n+2個なら芳香族。新しく見つけるたびに毎秒生産がずっと+' + P(C.huckel.foundBps) + '。'; },
      nmr: function () { return '分光のタブにNMRスペクトルが出ます。水素の「種類」1つにつき線が1本。線を数えて、同じ数の種類をもつ異性体を選びます。ヒントで種類が色分けされます。'; },
      dyes: function (C) { return 'anilineがあればアゾ染料が作れます。ジアゾ化(HNO₃を1つ)してから' + C.diazoSec + '秒以内にカップリング。新しい染料は毎秒生産がずっと+' + P(C.dyeBps) + '。'; },
      synth: function () { return '合成は何段階もある長い作業で、裏で進みます。完成するたびにずっと続くボーナスがもらえます。'; },
      cards: function (C) { return '化学者の札が手に入りました(実績タブ)。1枚ごとに毎秒生産がずっと+' + P(C.cardBps) + '。'; },
      ascend: function (C) { return '転生' + C.ascendPrestiges + '回で昇天できます。より多くがリセットされますが、レッサーパンダの店で使う竹がもらえます。ルール札を選ぶと竹が増えます。'; },
      panda: function () { return '竹でレッサーパンダや道具を買えます。ずっと残ります(グラフェンの板を敷くまで)。'; },
      takeover: function (C) { return 'たいまつを持っていると、ベンゼンが' + BZ.fmt(C.takeover.threshold) + 'を超えたあたりで機械が反乱します。早く壊すほど、盗まれた分より多く取り戻せます。'; },
      exams: function () { return '試験はルールが1つ違う周回です。早く目標に届くほど良い成績で、ずっと続くごほうびがもらえます。今の周回は終わるまでしまっておきます。'; },
      crystals: function () { return 'coroneneまで融合してから昇天すると結晶がもらえます。実験室の「格子」で使い、格子の効果はずっと残ります。'; },
      outer: function (C) { return '盤が広がりました。coroneneのまわりに六角形が12個、circumcoronene C₅₄H₁₈ まで。1つにつき環' + C.circum.ringCost + '個、隣とセットでしか置けない所もあります。'; },
      tiles: function (C) { return 'circumcircumcoroneneを完成させたら、グラフェンの板として敷けます。1枚ごとに毎秒生産がずっと' + C.tile.mult + '倍。竹・レッサーパンダ・昇天回数はリセット、格子は残ります。'; },
      sound: function (C) { return '音ごとに「設定 → 音」に音量スライダーがあります。音の横のフォルダーを押すと、自分のmp3やoggファイルに差し替えられます。'; },
      notebook: function (C) { return '実験日誌に新しいページが増えました(日誌タブ)。第I章〜第VI章は読み終えるごとに毎秒生産+' + P(C.chapterBps) + '。'; }
    },
    zh: {
      store: function (C) { return '建築會自動幫你生產苯。同一建築每 ' + C.milestoneEvery + ' 個,產量 ×' + C.milestoneMult + ',列表上方的升級還會再加。'; },
      golden: function (C) { return '金色苯會不時出現 ' + C.golden.lifeSec + ' 秒。點它(或按 G)可以得到點擊狂熱、產量爆發或更稀有的效果。'; },
      resonance: function (C) { return '剛好點中雙鍵就是「共振命中」,×' + C.resonanceMult + '。跟著 ' + C.streak.beat + ' 秒的節拍連續命中可以累積連擊。'; },
      orders: function (C) { return '實驗室會發出小訂單,例如生產苯或購買建築。在時限內完成可得到產量衝刺或環碎片;' + C.orders.shardsPerRing + ' 片碎片合成一個環。'; },
      prestige: function () { return '你已達到轉生目標。轉生會重新開始這一輪,但會得到 Daniel 商店用的眼睛,和實驗室用的一個環。第一次轉生後,商店會開放「智能購買」。'; },
      daniel: function () { return '用眼睛購買 Daniel 的物品:每種建築的加成、點擊加成等。轉生後保留,飛升後失去。'; },
      fusion: function () { return '轉生得到的環可以在實驗室融合到分子上。只有能畫出Kekulé結構的形狀才可以,分子越大,每秒產量越高。'; },
      bench: function (C) { return '實驗台可以進行苯的反應。每次用一份試劑,準備 ' + C.bench.sec + ' 秒,效果持續 ' + (C.bench.dur / 60) + ' 分鐘。自己加熱可以提高產率。'; },
      plants: function () { return '反應需要試劑(HNO₃、SO₃、Cl₂、NH₃)。試劑工廠會慢慢生產,離線時也會。升級工廠可以生產得更快。'; },
      aza: function (C) { return '「放置 N」可以把分子上的 CH 換成氮(像吡啶一樣)。每個 N 用一份 NH₃,飛升前每秒產量 +' + P(C.aza.per) + '。'; },
      huckel: function (C) { return '選擇大小和電荷造一個環,看看它是否芳香:平面環有 4n+2 個 π 電子就是芳香。每個新發現令每秒產量永久 +' + P(C.huckel.foundBps) + '。'; },
      nmr: function () { return '光譜分頁會顯示一個 NMR 光譜。每一種氫產生一條線。數一數有幾條線,選擇有同樣種類數目的異構體。按提示可以看到用顏色分好的種類。'; },
      dyes: function (C) { return '有苯胺就可以做偶氮染料:先重氮化(用一份 HNO₃),再在 ' + C.diazoSec + ' 秒內偶合。每種新染料令每秒產量永久 +' + P(C.dyeBps) + '。'; },
      synth: function () { return '合成是分很多步的長工作,會在背後進行。每完成一個,就得到一個永久加成。'; },
      cards: function (C) { return '你得到了一張化學家卡(成就分頁)。每張卡令每秒產量永久 +' + P(C.cardBps) + '。'; },
      ascend: function (C) { return '轉生 ' + C.ascendPrestiges + ' 次後可以飛升。飛升會重置更多東西,但會得到小熊貓商店用的竹子。選一張規則卡可以多拿竹子。'; },
      panda: function () { return '用竹子購買小熊貓和道具。它們永久保留(直到你鋪石墨烯磚)。'; },
      takeover: function (C) { return '擁有火把時,苯超過 ' + BZ.fmt(C.takeover.threshold) + ' 左右,機器可能會叛變。越快摧毀它們,取回的比被偷的更多。'; },
      exams: function () { return '考試是改了一條規則的一輪。越快達到目標成績越好,並得到永久獎勵;目前的一輪會等你考完。'; },
      crystals: function () { return '融合到蔻(coronene)後飛升,可以得到晶體。在實驗室的晶格中使用,晶格的效果永久保留。'; },
      outer: function (C) { return '棋盤變大了:蔻的外圍多了 12 個六邊形,直到環蔻 C₅₄H₁₈。每個要 ' + C.circum.ringCost + ' 個環,有些位置要兩個一起放。'; },
      tiles: function (C) { return '完成circumcircumcoronene後,可以把它鋪成一塊石墨烯磚:每塊令每秒產量永久 ×' + C.tile.mult + '。竹子、小熊貓和飛升次數會重置,晶格保留。'; },
      sound: function (C) { return '每種聲音在「設定 → 聲音」都有自己的音量滑桿。按聲音旁邊的資料夾,就能換成你自己的 mp3 或 ogg 檔。'; },
      notebook: function (C) { return '實驗筆記有新的一頁(筆記分頁)。完成第 I 至 VI 章,每章每秒產量 +' + P(C.chapterBps) + '。'; }
    }
  };
  var LANGS = [['en', 'English'], ['ja', '日本語'], ['zh', '繁體中文']];
  var cur = 'en';
  // a string in the current language: an exact key first, then the same text with its numbers as {0}, {1}...
  function t(s) {
    var d = T[cur]; if (!d || s == null) return s;
    if (d[s] != null) return d[s];
    var ph = [], k = norm(numPh(escT(String(s)), ph));
    return d[k] != null ? fill(d[k], ph, false) : s;
  }
  // a template with {0}, {1}... filled in after translating, e.g. f('pays back {0}', '5s')
  function f(s) { var a = arguments, out = t(s); return out.replace(/\{(\d)\}/g, function (m, i) { return a[+i + 1] != null ? a[+i + 1] : ''; }); }
  // the guide text in the current language (null: use the English one from the wiki)
  function guide(id, C) { var g = G[cur] && G[cur][id]; return g ? g(C) : null; }
  function units() { return cur === 'ja' ? ['日', '時間', '分', '秒', ''] : cur === 'zh' ? ['日', '小時', '分', '秒', ' '] : ['d', 'h', 'm', 's', ' ']; }
  // [v5.6] the whole page is translated as it is drawn. A "unit" is an element whose children are only text and inline
  // tags (b, small, sub...): its inner HTML, with every number and every formula swapped for {0}, {1}..., is the key.
  // So "Buy <b>3</b> more" and "Buy <b>40</b> more" share one key, and a translation may move the numbers around.
  // Anything not in the table falls back to text-node keys, then stays English.
  var INLINE = { B: 1, I: 1, EM: 1, STRONG: 1, SMALL: 1, SUB: 1, SUP: 1, SPAN: 1, A: 1, CODE: 1, BR: 1, U: 1, S: 1, MARK: 1, ABBR: 1, KBD: 1, Q: 1 };
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CANVAS: 1, svg: 1, SVG: 1, NOSCRIPT: 1 };
  var ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  // one placeholder per quantity: a number with its short-scale or CJK suffix (1.5 M, 3.2 Qa, 12萬), or a time (4m 5s, 1分35秒)
  var TU = '(?:d|h|m|s|日|時間|小時|分|秒)';
  var NUM = new RegExp('\\d+' + TU + '(?: ?\\d+' + TU + ')*(?![A-Za-z\\u00C0-\\u024F])' +
    '|\\d+(?:[.,]\\d+)*(?:e[+-]?\\d+)?(?:(?: (?:K|M|B|T|Qa|Qi|Sx|Sp|Oc|No|[UDTQSON]?[a-z]{0,2}(?:Dc|Vg|Tg|Qag|Qig|Sxg|Spg|Ocg|Nog|Ce)))(?![A-Za-z\\u00C0-\\u024F-])|[萬億兆京垓秭穰溝澗正載極])?', 'g');
  var rec = null;                       // tests: a map that collects every key seen
  function escT(x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escA(x) { return escT(x).replace(/"/g, '&quot;'); }
  // atoms keep their place in a sentence but are never translated: formulas, icons, drawings
  function isFormula(e) {
    if (!e.getAttribute) return false;
    if (e.tagName === 'svg' || e.tagName === 'SVG' || (e.tagName === 'I' && e.hasAttribute('data-icon'))) return true;
    return /(^|\s)(tex|katex|icn)(\s|$)/.test(e.getAttribute('class') || '');
  }
  function numPh(x, ph) { return x.replace(NUM, function (m) { ph.push({ text: m }); return '{' + (ph.length - 1) + '}'; }); }
  function norm(x) { return x.replace(/[ \t\n\r]+/g, ' ').trim(); }
  function hasLetters(k) { return /[A-Za-z]{2}/.test(k.replace(/<[^>]*>/g, ' ').replace(/\{\d+\}/g, ' ')); }
  function isLeaf(e) {
    var any = false, kids = e.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (c.nodeType === 3) { if (/[A-Za-z]/.test(c.nodeValue)) any = true; }
      else if (c.nodeType === 1) {
        if (isFormula(c)) continue;
        if (!INLINE[c.tagName] || c.id) return false;
        if (c.childNodes.length) { var r = isLeaf(c); if (r === false) return false; if (r) any = true; }
      }
    }
    return any ? true : null;          // null: nothing to translate, but nothing blocks a parent either
  }
  function ser(e, ph) {
    var out = '', kids = e.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (c.nodeType === 3) out += numPh(escT(c.nodeValue), ph);
      else if (c.nodeType === 1) {
        if (isFormula(c)) { ph.push({ node: c }); out += '{' + (ph.length - 1) + '}'; continue; }
        var tag = c.tagName.toLowerCase(), a = '';
        for (var j = 0; j < c.attributes.length; j++) a += ' ' + c.attributes[j].name + '="' + escA(c.attributes[j].value) + '"';
        out += '<' + tag + numPh(a, ph) + '>' + (tag === 'br' ? '' : ser(c, ph) + '</' + tag + '>');
      }
    }
    return out;
  }
  function fill(tr, ph, html) {
    return tr.replace(/\{(\d+)\}/g, function (m, i) { var p = ph[+i]; return !p ? m : p.node ? (html ? '<i data-bzph="' + i + '"></i>' : '') : p.text; });
  }
  function look(k) { var d = T[cur]; return d && d[k] != null ? d[k] : null; }
  function doText(n, from) {
    var raw = n.nodeValue, ph = [], k = norm(numPh(raw, ph));
    if (!k) return;
    var v = look(k);
    if (v == null) { if (rec && hasLetters(k)) { if (from) rec.frag[k] = from; else rec.text[k] = 1; } return; }
    v = raw.match(/^\s*/)[0] + fill(v, ph, false) + raw.match(/\s*$/)[0];
    if (n.nodeValue !== v) n.nodeValue = v;
  }
  function doAttrs(e) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = e.getAttribute(ATTRS[i]); if (!v) continue;
      var ph = [], k = norm(numPh(v, ph)), tr = look(k);
      if (tr == null && rec && hasLetters(k)) rec.text[k] = 1;
      if (tr != null) { tr = fill(tr, ph, false); if (tr !== v) e.setAttribute(ATTRS[i], tr); }
    }
  }
  function doLeaf(e) {
    var ph = [], k = norm(ser(e, ph)), tr = look(k);
    if (tr == null) { if (rec && hasLetters(k)) rec.leaf[k] = 1; return false; }
    var html = fill(tr, ph, true);
    if (e.innerHTML === html) return true;
    e.innerHTML = html;
    var marks = e.querySelectorAll('i[data-bzph]');
    for (var i = 0; i < marks.length; i++) marks[i].parentNode.replaceChild(ph[+marks[i].getAttribute('data-bzph')].node, marks[i]);
    return true;
  }
  function walk(e, from) {
    if (!e || e.nodeType !== 1 || e.hasAttribute('data-noi18n')) return;
    if (e.tagName === 'svg' || e.tagName === 'SVG') { doAttrs(e); return; }   // a drawing's own label, never its insides
    if (SKIP[e.tagName] || isFormula(e)) return;
    doAttrs(e);
    var leaf = !from && isLeaf(e);
    if (leaf && doLeaf(e)) { var inner = e.querySelectorAll('*'); for (var i = 0; i < inner.length; i++) doAttrs(inner[i]); return; }
    if (leaf && rec) { var ph = []; from = norm(ser(e, ph)); }
    var kids = e.childNodes;
    for (var j = 0; j < kids.length; j++) { var c = kids[j]; if (c.nodeType === 3) doText(c, from); else walk(c, from); }
  }
  // the unit a changed node belongs to: climb while the parent is still all text and inline tags
  function unit(n) {
    var e = n.nodeType === 1 ? n : n.parentNode, doc = root.document;
    while (e && e.parentNode && e.parentNode !== doc.body && e.parentNode.nodeType === 1 && INLINE[e.tagName] && isLeaf(e.parentNode)) e = e.parentNode;
    return e;
  }
  var obs = null, busy = false;
  function onMut(list) {
    if (busy) return; busy = true;
    try {
      var seen = [];
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'attributes') { if (m.target.nodeType === 1) doAttrs(m.target); continue; }
        var u = unit(m.target); if (!u || seen.indexOf(u) >= 0) continue;
        seen.push(u);
        if (!u.isConnected) continue;
        var skip = false; for (var p = u; p; p = p.parentNode) if (p.nodeType === 1 && (SKIP[p.tagName] || isFormula(p) || p.hasAttribute('data-noi18n'))) { skip = true; break; }
        if (!skip) walk(u);
      }
    } finally { if (obs) obs.takeRecords(); busy = false; }
  }
  function apply(lang, rootEl) {
    cur = T[lang] ? lang : 'en';
    var doc = root.document; if (!doc) return;
    doc.documentElement.lang = cur === 'ja' ? 'ja' : cur === 'zh' ? 'zh-Hant' : 'en';
    if (cur === 'en' && !rec) return;
    if (!obs && root.MutationObserver) {
      obs = new root.MutationObserver(onMut);
      obs.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }
    busy = true; try { walk(rootEl || doc.body); if (!rootEl) { var tt = look(norm(doc.title)); if (tt) doc.title = tt; } } finally { if (obs) obs.takeRecords(); busy = false; }
  }
  // a string of HTML in the current language (wiki search, text that never touches the page)
  function html(h) {
    var doc = root.document; if (!doc || cur === 'en') return h;
    var box = doc.createElement('div'); box.innerHTML = h; walk(box); return box.innerHTML;
  }
  function add(lang, table) { var d = T[lang] || (T[lang] = {}); for (var k in table) d[k] = table[k]; }
  function record(on) { rec = on ? { leaf: {}, text: {}, frag: {} } : null; return rec; }
  BZ.I18N = { T: T, G: G, LANGS: LANGS, t: t, f: f, guide: guide, units: units, apply: apply, html: html, add: add, record: record, keys: function () { return rec; },
    lang: function () { return cur; }, set: function (l) { cur = T[l] ? l : 'en'; } };
})(typeof window !== 'undefined' ? window : globalThis);
