/* Benzene Clicker v5: Japanese and Traditional Chinese for the screen's fixed text (tabs, buttons, panel headings,
 * hints, settings) and the main dialogs' buttons. The notebook, news, help and most messages stay in English for now.
 * Keys are the English text exactly as it appears on screen. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  var T = {
    ja: {
      'Benzene Clicker': 'ベンゼンクリッカー', 'benzene': 'ベンゼン', 'per click': 'クリックあたり',
      'Machinery takeover!': '機械の反乱!', 'Your machines are stealing benzene. Stolen so far:': '機械がベンゼンを盗んでいる。これまでに盗まれた量:',
      'Tap sparks to slow the theft.': '火花をタップして盗みを遅らせよう。', 'Destroy them (': '破壊する(', 'back)': '回収)',
      'Prestige': 'プレステージ', 'Earn benzene this run': 'このランでベンゼンを稼ごう', 'Take all': 'まとめて取る', 'Rings': 'リング',
      'Ascend': 'アセンド', 'Reach 25 prestiges': 'プレステージ25回で解放', 'Graphene tile': 'グラフェンタイル', 'Lay tile': 'タイルを敷く',
      'Store': 'ストア', 'Daniel': 'ダニエル', 'Panda': 'パンダ', 'Lab': 'ラボ', 'Exams': '試験', 'Notes': 'ノート', 'Awards': '実績',
      'Stats': '統計', 'Settings': '設定', 'More': 'その他', 'Max': '最大', 'Smart buy': 'スマート購入',
      'How the store works': 'ストアのしくみ',
      'Every 10 copies multiply a building by 1.6. Stars at 25, 50, 100, 150 and 200 copies add ×1.2 each and grow its scene. “Pays back” is how long the next copy takes to earn its price.':
        '同じ建物を10個買うごとに生産量が×1.6。25、50、100、150、200個で星がつき、それぞれ×1.2になってシーンも大きくなる。「回収」は次の1個が自分の値段を稼ぐまでの時間。',
      'Daniel store': 'ダニエルストア', 'Bought with eyes. Kept through prestige, lost on ascend.': '目玉で買う。プレステージでは残り、アセンドで失う。',
      'Red Panda store': 'レッサーパンダストア', 'Bought with bamboo. Kept forever.': '竹で買う。ずっと残る。', 'rings': 'リング',
      'Every prestige gives one ring. Fuse rings onto your molecule. Only real molecules (with a Kekulé structure) are allowed, and the k-th fusion costs k rings.':
        'プレステージごとにリングが1つ。リングを分子に融合しよう。融合できるのは本物の分子(ケクレ構造があるもの)だけで、k回目の融合にはリングがk個かかる。',
      'Exam papers': '試験問題',
      'Each paper is a run with one rule changed. Reach the goal to get a grade and a permanent reward. Starting a paper puts your current run aside, and you get it back when the paper ends.':
        '各試験はルールが1つ変わったラン。目標に届くと成績と永続ボーナスがもらえる。試験を始めると今のランは一時保存され、試験が終わると戻ってくる。',
      'Lab notebook': '実験ノート', 'New pages appear as you play. Finishing chapters I to VI gives +1% bps each.': 'プレイするとページが増える。第I章から第VI章を読み終えるごとにbps +1%。',
      'Achievements': '実績', 'Each achievement gives +0.5% bps. Secret ones give +10%.': '実績1つごとにbps +0.5%。シークレット実績は+10%。',
      'Language': '言語', 'Number style': '数字の表記', 'Short names (1.5 M)': '短縮名 (1.5 M)', 'Scientific (1.50e6)': '指数表記 (1.50e6)',
      'Engineering (1.50e6, 15.0e6)': '工学表記 (1.50e6, 15.0e6)', 'Skeletal formula (hide C and H letters)': '骨格式(CとHの文字を隠す)',
      'Spin the molecule when you click': 'クリックで分子を回転', 'Compact store (hide building scenes)': 'コンパクトなストア(建物のシーンを隠す)',
      'Cursors orbit the ring (motion)': 'カーソルが環のまわりを回る(動き)', 'Scene theme': 'シーンのテーマ', 'Seasonal skin': '季節のスキン',
      'Scene colour (from your dyes)': 'シーンの色(作った染料から)', 'Click particles': 'クリックのパーティクル', 'Sound effects': '効果音',
      'Reduce motion': '動きを減らす', 'Ask before prestige / ascend': 'プレステージ/アセンドの前に確認', 'Simplify scenes if the game slows down': '重くなったらシーンを簡略化',
      'Vibrate on golden benzene and stars (Android)': 'ゴールデンベンゼンと星で振動(Android)', 'Colour-safe palette (no red vs green)': '色覚に配慮した配色(赤と緑を使わない)',
      'Save now': '今すぐセーブ', 'Export save': 'セーブを書き出す', 'Import save': 'セーブを読み込む', 'Download file': 'ファイルをダウンロード',
      'Open file': 'ファイルを開く', 'Wipe save': 'セーブを消去', 'Saves to this browser automatically.': 'このブラウザに自動でセーブされます。', 'Undo': '元に戻す',
      'Fusion': '融合', 'Bench': '実験台', 'Hückel': 'ヒュッケル', 'Syntheses': '合成', 'Spectra': 'スペクトル', 'Cancel': 'キャンセル',
      'Auto (by date)': '自動(日付で)', 'Off': 'オフ', 'Lunar New Year': '旧正月', 'Mid-Autumn': '中秋節', 'Kekulé\'s dream (December)': 'ケクレの夢(12月)',
      'DSE season (April)': 'DSEシーズン(4月)', 'Prestige?': 'プレステージする?', 'Ascend?': 'アセンドする?', 'Lay a graphene tile?': 'グラフェンタイルを敷く?',
      'Wiki': 'Wiki',
      'New:': '新機能:',
      'Read more': '詳しく',
      'Got it': 'OK',
      'Search the wiki': 'Wikiを検索',
      'Nothing matches.': '見つかりません。',
      'not unlocked yet': '未解放',
      'Close': '閉じる',
      'Start': 'はじめに',
      'Resets': 'リセット',
      'Lattice': '格子',
      'Clicking and benzene': 'クリックとベンゼン',
      'Store and buildings': 'ストアと建物',
      'Golden benzene': 'ゴールデンベンゼン',
      'Resonance hits and streaks': '共鳴ヒットとストリーク',
      'Lab orders': 'ラボの注文',
      'Prestige and eyes': 'プレステージと目玉',
      'Ring fusion': '環の融合',
      'Reaction bench': '反応の実験台',
      'Reagent plants': '試薬プラント',
      'N rings (Place N)': 'N環(Nを置く)',
      'Hückel bench': 'ヒュッケルの実験台',
      'Spectrum puzzles (NMR)': 'スペクトルパズル(NMR)',
      'Azo dyes': 'アゾ染料',
      'Long syntheses': '長い合成',
      'Chemist cards': '化学者カード',
      'Ascend, bamboo and rule cards': 'アセンド、竹、ルールカード',
      'Machinery takeover': '機械の反乱',
      'Exam papers': '試験問題',
      'Coronene crystals and the Lattice': 'コロネン結晶と格子',
      'Outer rings: circumcoronene and beyond': '外側の環:サーカムコロネンとその先',
      'Graphene tiles and bulk prestige': 'グラフェンタイルとまとめてプレステージ',
      'Notebook, achievements and gallery': 'ノート、実績、ギャラリー',
      'Snacks': 'おやつ',
      'Settings, saves and keys': '設定、セーブ、キー'
    },
    zh: {
      'Benzene Clicker': '苯點擊器', 'benzene': '苯', 'per click': '每次點擊',
      'Machinery takeover!': '機器叛變!', 'Your machines are stealing benzene. Stolen so far:': '你的機器正在偷苯。目前被偷:',
      'Tap sparks to slow the theft.': '點擊火花來減慢偷竊。', 'Destroy them (': '摧毀它們(', 'back)': '取回)',
      'Prestige': '轉生', 'Earn benzene this run': '在這一輪賺取苯', 'Take all': '一次全拿', 'Rings': '環',
      'Ascend': '飛升', 'Reach 25 prestiges': '轉生 25 次後解鎖', 'Graphene tile': '石墨烯磚', 'Lay tile': '鋪磚',
      'Store': '商店', 'Daniel': 'Daniel', 'Panda': '熊貓', 'Lab': '實驗室', 'Exams': '考試', 'Notes': '筆記', 'Awards': '成就',
      'Stats': '統計', 'Settings': '設定', 'More': '更多', 'Max': '最大', 'Smart buy': '智能購買',
      'How the store works': '商店怎樣運作',
      'Every 10 copies multiply a building by 1.6. Stars at 25, 50, 100, 150 and 200 copies add ×1.2 each and grow its scene. “Pays back” is how long the next copy takes to earn its price.':
        '同一建築每買 10 個,產量 ×1.6。25、50、100、150、200 個時各得一顆星,每顆 ×1.2,場景也會變大。「回本」是下一個要多久才賺回自己的價錢。',
      'Daniel store': 'Daniel 商店', 'Bought with eyes. Kept through prestige, lost on ascend.': '用眼睛購買。轉生後保留,飛升後失去。',
      'Red Panda store': '小熊貓商店', 'Bought with bamboo. Kept forever.': '用竹子購買。永久保留。', 'rings': '環',
      'Every prestige gives one ring. Fuse rings onto your molecule. Only real molecules (with a Kekulé structure) are allowed, and the k-th fusion costs k rings.':
        '每次轉生得到一個環。把環融合到你的分子上。只有真正的分子(有凱庫勒結構)才可以,第 k 次融合要 k 個環。',
      'Exam papers': '試卷',
      'Each paper is a run with one rule changed. Reach the goal to get a grade and a permanent reward. Starting a paper puts your current run aside, and you get it back when the paper ends.':
        '每份試卷是改了一條規則的一輪。達到目標就會得到成績和永久獎勵。開始試卷時,目前的一輪會先放在一旁,試卷結束後會還給你。',
      'Lab notebook': '實驗筆記', 'New pages appear as you play. Finishing chapters I to VI gives +1% bps each.': '玩下去會出現新的頁。完成第 I 至 VI 章,每章 bps +1%。',
      'Achievements': '成就', 'Each achievement gives +0.5% bps. Secret ones give +10%.': '每個成就 bps +0.5%。隱藏成就 +10%。',
      'Language': '語言', 'Number style': '數字格式', 'Short names (1.5 M)': '簡稱 (1.5 M)', 'Scientific (1.50e6)': '科學記數法 (1.50e6)',
      'Engineering (1.50e6, 15.0e6)': '工程記數法 (1.50e6, 15.0e6)', 'Skeletal formula (hide C and H letters)': '骨架式(隱藏 C 和 H 字母)',
      'Spin the molecule when you click': '點擊時旋轉分子', 'Compact store (hide building scenes)': '精簡商店(隱藏建築場景)',
      'Cursors orbit the ring (motion)': '游標繞著環轉(動畫)', 'Scene theme': '場景主題', 'Seasonal skin': '節日外觀',
      'Scene colour (from your dyes)': '場景顏色(來自你的染料)', 'Click particles': '點擊粒子', 'Sound effects': '音效',
      'Reduce motion': '減少動畫', 'Ask before prestige / ascend': '轉生/飛升前先確認', 'Simplify scenes if the game slows down': '遊戲變慢時簡化場景',
      'Vibrate on golden benzene and stars (Android)': '金色苯和星星出現時震動(Android)', 'Colour-safe palette (no red vs green)': '色弱友善配色(不用紅綠對比)',
      'Save now': '立即儲存', 'Export save': '匯出存檔', 'Import save': '匯入存檔', 'Download file': '下載檔案',
      'Open file': '開啟檔案', 'Wipe save': '刪除存檔', 'Saves to this browser automatically.': '會自動儲存到這個瀏覽器。', 'Undo': '復原',
      'Fusion': '融合', 'Bench': '實驗台', 'Hückel': '休克爾', 'Syntheses': '合成', 'Spectra': '光譜', 'Cancel': '取消',
      'Auto (by date)': '自動(按日期)', 'Off': '關閉', 'Lunar New Year': '農曆新年', 'Mid-Autumn': '中秋節', 'Kekulé\'s dream (December)': '凱庫勒的夢(十二月)',
      'DSE season (April)': 'DSE 季節(四月)', 'Prestige?': '要轉生嗎?', 'Ascend?': '要飛升嗎?', 'Lay a graphene tile?': '要鋪石墨烯磚嗎?',
      'Wiki': 'Wiki',
      'New:': '新功能:',
      'Read more': '詳細',
      'Got it': '知道了',
      'Search the wiki': '搜尋 Wiki',
      'Nothing matches.': '找不到相符的內容。',
      'not unlocked yet': '未解鎖',
      'Close': '關閉',
      'Start': '入門',
      'Resets': '重置',
      'Lattice': '晶格',
      'Clicking and benzene': '點擊與苯',
      'Store and buildings': '商店與建築',
      'Golden benzene': '金色苯',
      'Resonance hits and streaks': '共振命中與連擊',
      'Lab orders': '實驗室訂單',
      'Prestige and eyes': '轉生與眼睛',
      'Ring fusion': '環融合',
      'Reaction bench': '反應實驗台',
      'Reagent plants': '試劑工廠',
      'N rings (Place N)': '氮環(放置 N)',
      'Hückel bench': '休克爾實驗台',
      'Spectrum puzzles (NMR)': '光譜謎題(NMR)',
      'Azo dyes': '偶氮染料',
      'Long syntheses': '長合成',
      'Chemist cards': '化學家卡',
      'Ascend, bamboo and rule cards': '飛升、竹子與規則卡',
      'Machinery takeover': '機器叛變',
      'Exam papers': '試卷',
      'Coronene crystals and the Lattice': '蔻晶體與晶格',
      'Outer rings: circumcoronene and beyond': '外環:比蔻更大的分子',
      'Graphene tiles and bulk prestige': '石墨烯磚與一次轉生多次',
      'Notebook, achievements and gallery': '筆記、成就與圖鑑',
      'Snacks': '小食',
      'Settings, saves and keys': '設定、存檔與按鍵'
    }
  };
  var LANGS = [['en', 'English'], ['ja', '日本語'], ['zh', '繁體中文']];
  var cur = 'en';
  function t(s) { var d = T[cur]; return d && d[s] != null ? d[s] : s; }
  // walk the page's text nodes once per language change; each node remembers its English text
  function apply(lang, rootEl) {
    cur = T[lang] ? lang : 'en';
    var doc = root.document; if (!doc) return;
    doc.documentElement.lang = cur === 'ja' ? 'ja' : cur === 'zh' ? 'zh-Hant' : 'en';
    var w = doc.createTreeWalker(rootEl || doc.body, 4 /* NodeFilter.SHOW_TEXT */), n;
    while ((n = w.nextNode())) {
      var p = n.parentNode && n.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE') continue;
      if (n._en == null) { var raw = n.nodeValue, k = raw.replace(/\s+/g, ' ').trim(); if (!k || !(k in T.ja)) continue; n._en = k; n._lead = raw.match(/^\s*/)[0]; n._tail = raw.match(/\s*$/)[0]; }
      var v = n._lead + t(n._en) + n._tail; if (n.nodeValue !== v) n.nodeValue = v;
    }
  }
  BZ.I18N = { T: T, LANGS: LANGS, t: t, apply: apply, lang: function () { return cur; } };
})(typeof window !== 'undefined' ? window : globalThis);
