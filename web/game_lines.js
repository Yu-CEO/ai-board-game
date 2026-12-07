/**
 * game_lines.js：ゲームの「文と数字」のデータだけをまとめたファイル（動きは書かない）。
 * 中身：盤・マス・お店・品物・なかま・おだい・こまった・なかよし・ゴールの助け合い・シールのタイプ・となりの強さ・星の決まり・勝ち負けの文・共有の文。
 * 文や数字を変えるときは、このファイルだけを直す（コードには文も数字も書かない）。
 * 文を変えるときは、先に安全の監査と承認を通してから、ここへ写す。
 * 使うファイル：gauge.js・race.js・draw_topic.js・rival.js・battle.js・pick_result.js・stars.js・mini_*.js（lines として受け取る）・app.js（画面）・tests/
 * 増減 d は [じかん, にこにこ, げんき] の順（-2〜+2）。どの絵も「何かが増え、何かが減る」ようにして、正解を作らない。
 * who は、その絵を選んだときにひとこと言うなかま（役員キャラ）のid。いちばん多く選んだなかまが「なかよしのなかま」になる。
 * お金は「おもちゃのコイン」だけ。もうけ・投資の話はしない。お話は作り話。
 */
(function (root) {
  "use strict";
  // お店の調子3つ。key は、なかまの好きな調子・おだいの理由（why）と同じ文字を使う
  var GAUGES = [
    { key: "t", name: "じかん", icon: "clock" },
    { key: "r", name: "にこにこ", icon: "smile" },
    { key: "e", name: "げんき", icon: "sun" }
  ];

  // 調子の数字：はじめは各3、0〜5に収める（目盛りが5つで、0は「おひるね」のシールになるため）。サイコロの目は1〜DICE_MAX。後押しは+1
  var START_VALUE = 3;
  var MIN_VALUE = 0;
  var MAX_VALUE = 5;
  var DICE_MAX = 3;
  var BOOST = 1;

  // 盤：19マスの1本道（手前がスタート・奥がゴール）。★マス（SQUARES の stop が true）には、サイコロの目が大きくても必ず止まる
  var BOARD = ["start", "topic", "buddy", "shiire", "jiken", "count", "nedan", "buddy", "battle", "narabe", "topic", "battle", "nakayoshi", "buddy", "count", "open", "topic", "jiken", "goal"];

  // マスの種類ごとの名前・絵柄（icon）・色（CSSの変数名）。stop が true のものが★マス（おしごと）。物語の順＝しいれ→ねだん→ならべる→なかよし→オープン→ゴール
  var SQUARES = {
    start: { name: "スタート", icon: "cart", deep: "--t-goal", soft: "--paper", stop: false },
    topic: { name: "おだい", icon: "speech", deep: "--t-topic", soft: "--t-topic-soft", stop: false },
    jiken: { name: "こまった", icon: "burst", deep: "--t-surprise", soft: "--t-surprise-soft", stop: false },
    battle: { name: "どっち？", icon: "scale", deep: "--t-battle", soft: "--t-battle-soft", stop: false },
    buddy: { name: "なかま", icon: "friends", deep: "--t-buddy", soft: "--t-buddy-soft", stop: false },
    count: { name: "かぞえよう", icon: "coin", deep: "--t-count", soft: "--t-count-soft", stop: false },
    shiire: { name: "しいれ", icon: "basket", deep: "--t-work", soft: "--t-work-soft", stop: true },
    nedan: { name: "ねだん", icon: "tag", deep: "--t-work", soft: "--t-work-soft", stop: true },
    narabe: { name: "ならべる", icon: "shelf", deep: "--t-work", soft: "--t-work-soft", stop: true },
    nakayoshi: { name: "なかよし", icon: "hands", deep: "--t-work", soft: "--t-work-soft", stop: true },
    open: { name: "オープン", icon: "door", deep: "--t-work", soft: "--t-work-soft", stop: true },
    goal: { name: "ゴール", icon: "flag", deep: "--t-goal", soft: "--paper", stop: true }
  };

  // お店の種類（えらべる）。goods は品物4つ、topics はそのお店だけのおだい（先に出る）
  var SHOPS = {
    pan: {
      name: "パンやさん",
      sign: "roll",
      color: "#a85a12",
      soft: "#fdebcf",
      awning: "#e09a3a",
      goods: ["roll", "bread", "donut", "cake"],
      topics: ["pt1", "pt2"]
    },
    hana: {
      name: "おはなやさん",
      sign: "tulip",
      color: "#b8325f",
      soft: "#fde4ec",
      awning: "#e4729a",
      goods: ["tulip", "sunflower", "bouquet", "pot"],
      topics: ["ht1", "ht2"]
    },
    toy: {
      name: "おもちゃやさん",
      sign: "ball",
      color: "#2f6db0",
      soft: "#e1ecfa",
      awning: "#5b92d0",
      goods: ["ball", "blocks", "top", "car"],
      topics: ["tt1", "tt2"]
    }
  };

  // 品物。size は大きさ1〜3（ねだんで「大きい物はコインが多い」を伝えるため）
  var GOODS = {
    roll: { name: "まるパン", size: 1 },
    bread: { name: "ながい パン", size: 2 },
    donut: { name: "ドーナツ", size: 1 },
    cake: { name: "ケーキ", size: 3 },
    tulip: { name: "チューリップ", size: 1 },
    sunflower: { name: "ひまわり", size: 2 },
    bouquet: { name: "はなたば", size: 3 },
    pot: { name: "うえきばち", size: 2 },
    ball: { name: "ボール", size: 1 },
    blocks: { name: "つみき", size: 2 },
    top: { name: "こま", size: 1 },
    car: { name: "くるま", size: 3 }
  };

  // なかま（役員キャラを、子ども向けの呼び名にしたもの）。g は好きな調子
  var NAKAMA = {
    cmo: {
      name: "よびこみさん",
      g: "r",
      img: "assets/cmo_point_t.png",
      color: "#a14a00",
      mate: "いっぱい よびこんで、たのしかったね！",
      join: "よびこみさんが なかまに なったよ！"
    },
    cto: {
      name: "からくりさん",
      g: "t",
      img: "assets/cto_point_t.png",
      color: "#1d4ed8",
      mate: "しかけで はやく できたね！",
      join: "からくりさんが なかまに なったよ！"
    },
    cfo: {
      name: "けいさんさん",
      g: "t",
      img: "assets/cfo_point_t.png",
      color: "#466f0d",
      mate: "コインの かぞえかた、じょうずだったね！",
      join: "けいさんさんが なかまに なったよ！"
    },
    ciso: {
      name: "まもりさん",
      g: "e",
      img: "assets/ciso_point_t.png",
      color: "#9f1239",
      mate: "むりしないで、えらかったね！",
      join: "まもりさんが なかまに なったよ！"
    },
    producer: {
      name: "おはなしさん",
      g: "e",
      img: "assets/producer_point_t.png",
      color: "#6d28d9",
      mate: "たのしい おはなしが できたね！",
      join: "おはなしさんが なかまに なったよ！"
    },
    brand: {
      name: "かざりさん",
      g: "r",
      img: "assets/brand_point_t.png",
      color: "#0f766e",
      mate: "おみせ、とっても かわいく なったね！",
      join: "かざりさんが なかまに なったよ！"
    },
    aoi: {
      name: "アオイさん",
      g: "r",
      img: "assets/aoi_point_t.png",
      color: "#b4236b",
      mate: "おきゃくさんの きもち、わかってくれたね！",
      join: "アオイさんが なかまに なったよ！"
    }
  };

  // 進行役（おはなしの おねえさんの絵）
  var SECRETARY = { name: "ひしょさん", img: "assets/pose_decide_closed_t.png", color: "#5b5f66" };

  // おしごとの先生（★マスで教えてくれるなかま）
  var TEACHER = { shiire: "cfo", nedan: "cfo", narabe: "brand", open: "cmo", count: "cfo" };

  // おだい。お店ごとのおだい（pt1…）→ みんなのおだい（k1…。why＝いちばん低い調子に合う話）。pic は絵柄、choices の d は調子の増減
  var TOPICS = {
    pt1: {
      text: "パンが こげちゃった！",
      pic: "bread",
      choices: [
        { label: "もういちど やく", pic: "bowl", who: "producer", say: "こんどは ふっくら やけたね！", d: [-1, 1, 0] },
        { label: "ラスクに する", pic: "cookie", who: "cfo", say: "むだに しないの、えらいね", d: [1, 0, -1] },
        { label: "みんなで たべる", pic: "friends", who: "aoi", say: "こげても おいしいね！", d: [-1, 0, 1] }
      ]
    },
    pt2: {
      text: "あたらしい パンを つくろう！",
      pic: "star",
      choices: [
        { label: "ねこの かたち", pic: "cat", who: "brand", say: "かわいい！ みんな よろこぶね", d: [-1, 2, -1] },
        { label: "おおきな パン", pic: "bread", who: "producer", say: "おなか いっぱいに なるね", d: [0, 1, -1] },
        { label: "いつもの パン", pic: "roll", who: "ciso", say: "いつもの あじ、あんしんだね", d: [1, -1, 1] }
      ]
    },
    ht1: {
      text: "おはなが しおれちゃった！",
      pic: "tulip",
      choices: [
        { label: "みずを あげる", pic: "drop", who: "aoi", say: "げんきに なったね！", d: [-1, 1, 0] },
        { label: "ひなたに おく", pic: "sunrise", who: "cto", say: "おひさま、きもちいいね", d: [1, 0, -1] },
        { label: "かざりに する", pic: "gift", who: "brand", say: "すてきな かざりに なったね", d: [-1, 0, 1] }
      ]
    },
    ht2: {
      text: "はなたばを たのまれた！",
      pic: "bouquet",
      choices: [
        { label: "ピンクで まとめる", pic: "heart", who: "brand", say: "やさしい いろだね！", d: [-1, 2, -1] },
        { label: "いろいろ まぜる", pic: "rainbow", who: "producer", say: "にじみたいで きれい！", d: [-1, 1, 0] },
        { label: "ちいさく つくる", pic: "flower", who: "cfo", say: "かわいくて すぐ できたね", d: [1, -1, 1] }
      ]
    },
    tt1: {
      text: "おもちゃが こわれちゃった！",
      pic: "car",
      choices: [
        { label: "なおす", pic: "hammer", who: "cto", say: "ぴかぴかに なおったよ", d: [-1, 1, 0] },
        { label: "べつのを ならべる", pic: "blocks", who: "cfo", say: "すぐ ならべられたね", d: [1, -1, 0] },
        { label: "いっしょに なおす", pic: "friends", who: "aoi", say: "いっしょだと たのしいね", d: [0, 1, -1] }
      ]
    },
    tt2: {
      text: "あたらしい あそびを かんがえよう！",
      pic: "top",
      choices: [
        { label: "こまの たいかい", pic: "top", who: "cmo", say: "みんな あつまって きたよ！", d: [-1, 2, -1] },
        { label: "つみきの タワー", pic: "blocks", who: "producer", say: "たかく つめたね！", d: [0, 1, -1] },
        { label: "しずかな コーナー", pic: "moon", who: "ciso", say: "ゆっくり あそべるね", d: [1, -1, 1] }
      ]
    },
    k1: {
      text: "おきゃくさんが こない！",
      why: "r",
      pic: "empty",
      choices: [
        { label: "かざる", pic: "balloon", who: "brand", say: "おみせが きらきらに なったね！", d: [-1, 1, 0] },
        { label: "よびこむ", pic: "megaphone", who: "cmo", say: "きてくれた！ ちょっと つかれたね", d: [0, 2, -1] },
        { label: "ちらしを くばる", pic: "pencil", who: "producer", say: "てがきの ちらし、すてきだね", d: [-1, 1, 1] }
      ]
    },
    k2: {
      text: "おみせが いそがしい！",
      why: "t",
      pic: "queue",
      choices: [
        { label: "しかけで はやく", pic: "gear", who: "cto", say: "はやく できたよ！", d: [2, 0, -1] },
        { label: "ならんで もらう", pic: "queue", who: "ciso", say: "じゅんばんこ だね。ゆっくりで いいよ", d: [1, -1, 0] },
        { label: "がんばって つくる", pic: "bowl", who: "producer", say: "がんばったね！ ちょっと つかれた", d: [0, 1, -1] }
      ]
    },
    k3: {
      text: "つかれちゃった",
      why: "e",
      pic: "sun",
      choices: [
        { label: "おひるね", pic: "moon", who: "ciso", say: "ぐっすり ねたね", d: [-1, 0, 2] },
        { label: "おやつ", pic: "cookie", who: "aoi", say: "おいしいね！", d: [1, -1, 1] },
        { label: "おさんぽ", pic: "flower", who: "producer", say: "おはなが きれい！", d: [-1, 1, 1] }
      ]
    },
    k4: {
      text: "じかんが たりない！",
      why: "t",
      pic: "clock",
      choices: [
        { label: "あしたに する", pic: "calendar", who: "cfo", say: "あしたの じゅんびも だいじだね", d: [1, -1, 0] },
        { label: "なかまに たのむ", pic: "friends", who: "cto", say: "まかせて！ はやく おわるよ", d: [2, 0, -1] },
        { label: "はやおき する", pic: "sunrise", who: "producer", say: "あさの ひかり、きもちいいね", d: [1, 0, -1] }
      ]
    },
    kg: {
      text: "おみせの おまつり！",
      goal: true,
      pic: "flag",
      choices: [
        { label: "パレード", pic: "flag", who: "cmo", say: "みんなが あつまって きたよ！", d: [-1, 1, 1] },
        { label: "ごちそう", pic: "cake", who: "aoi", say: "いい におい！", d: [0, 1, -1] },
        { label: "ゆっくり おいわい", pic: "cup", who: "ciso", say: "のんびり おいわい、すてきだね", d: [1, -1, 1] }
      ]
    }
  };

  // みんなのおだいのid（山。使い切ったら入れ直す）
  var COMMON_TOPICS = ["k1", "k2", "k3", "k4"];

  // こまった（作り話の小さな出来事）。最初は JIKEN_FIRST の「あめ」か「まいご」
  var JIKEN = {
    j1: {
      text: "あめが ふってきた！",
      pic: "umbrella",
      choices: [
        { label: "かさを かす", pic: "umbrella", who: "aoi", say: "やさしいね！ うれしい！", d: [-1, 2, -1] },
        { label: "なかで あそぶ", pic: "blocks", who: "producer", say: "あめの ひも たのしいね", d: [-1, 0, 1] },
        { label: "やねを のばす", pic: "house", who: "cto", say: "これで ぬれないね", d: [1, 0, -1] }
      ]
    },
    j2: {
      text: "おきゃくさんが まいご！",
      pic: "guest",
      choices: [
        { label: "いっしょに さがす", pic: "friends", who: "aoi", say: "みつかった！ よかったね", d: [-1, 2, 0] },
        { label: "おみせで まつ", pic: "cup", who: "ciso", say: "あんしん したね", d: [1, 1, -1] },
        { label: "おおきな こえで よぶ", pic: "megaphone", who: "cmo", say: "きこえたよ！ って きてくれた", d: [0, 1, -1] }
      ]
    },
    j3: {
      text: "かぜで かんばんが とんだ！",
      pic: "wind",
      choices: [
        { label: "おいかける", pic: "sun", who: "producer", say: "はしって つかまえた！", d: [0, 1, -1] },
        { label: "あたらしく かく", pic: "pencil", who: "brand", say: "まえより かわいく なったね", d: [-1, 1, 0] },
        { label: "おもしで とめる", pic: "blocks", who: "ciso", say: "もう とばないね", d: [1, -1, 1] }
      ]
    },
    j4: {
      text: "ねこが あそびに きた！",
      pic: "cat",
      choices: [
        { label: "なでる", pic: "heart", who: "aoi", say: "ごろごろ いってるね", d: [-1, 1, 1] },
        { label: "いっしょに ひなたぼっこ", pic: "sunrise", who: "producer", say: "ぽかぽか だね", d: [-1, 0, 2] },
        { label: "そっと みまもる", pic: "cat", who: "ciso", say: "ねこも ゆっくり できたね", d: [1, 0, -1] }
      ]
    }
  };

  // こまったの、最初に出る2つ
  var JIKEN_FIRST = ["j1", "j2"];

  // なかよし（★）：となりのお店と仲なおり。どの絵もやさしい答え
  var NAKAYOSHI = {
    noBoost: true,
    text: "となりの おみせと、おなじ ばしょに かんばんを おいちゃった",
    pic: "sign",
    choices: [
      { label: "ごめんね って いう", pic: "heart", who: "aoi", say: "ちゃんと いえたね", d: [0, 1, 1] },
      { label: "じゅんばんこ に する", pic: "queue", who: "ciso", say: "じゅんばんこ、いい かんがえ！", d: [1, 1, 0] },
      { label: "いっしょの かんばん", pic: "sign", who: "brand", say: "ふたつの おみせの かんばん、すてき！", d: [0, 2, 0] }
    ]
  };

  // ゴールの助け合い：先に着いた方が、となりの準備を手伝いに行く
  var HELP = {
    noBoost: true,
    text: "となりの おみせが まだ じゅんび ちゅう。てつだいに いこう！",
    pic: "hands",
    choices: [
      { label: "はこぶのを てつだう", pic: "basket", who: "cto", say: "ふたりだと はやいね！", d: [-1, 1, 0] },
      { label: "かざりを わける", pic: "balloon", who: "brand", say: "おそろいの かざりだね", d: [0, 1, -1] },
      { label: "おうえん する", pic: "megaphone", who: "cmo", say: "がんばれー！ って とどいたよ", d: [0, 1, 0] }
    ]
  };

  // ゴールで必ず出るおまつりのおだいのid
  var GOAL_TOPIC = "kg";

  // ゴールの助け合いの話のid（SPECIAL_TOPICS のキーと同じ）
  var HELP_TOPIC = "hp";

  // おだい以外で、決まった名前（id）で呼ぶ話。noBoost＝なかまの後押しが付かない話
  var SPECIAL_TOPICS = { nk: NAKAYOSHI, hp: HELP };

  // なかよしのなかまを選ぶとき、絵を1つも選んでいなかった場合のなかま
  var FALLBACK_MATE = "producer";

  // ミニゲーム・おしごとのごほうび（調子の増減 [じかん, にこにこ, げんき]）。失敗はない。helped＝後に着いて手伝ってもらったとき
  var REWARD = { narabe: [0, 1, 0], count: [0, 0, 1], open: [0, 1, 0], helped: [0, 1, 0] };

  // シールのタイプ（シールの名前の前につく言葉）。どれかの調子が0なら hidden のひみつのタイプ
  var ENDINGS = {
    sleep: {
      name: "おひるね",
      icon: "moon",
      color: "#7650b0",
      soft: "#ece3fa",
      hidden: true,
      line: "がんばりすぎて、みんなで おひるね！ ゆっくり やすもうね"
    },
    balance: { name: "ぽかぽか", icon: "heart", color: "#c43f6e", soft: "#fde4ec", line: "じかんも にこにこも げんきも、ぜんぶ ばっちり！" },
    t: { name: "てきぱき", icon: "clock", color: "#2f6db0", soft: "#e1ecfa", line: "てきぱき じょうずな おみせだね！" },
    r: { name: "にこにこ", icon: "smile", color: "#c4553a", soft: "#fde4dc", line: "おきゃくさんが にこにこの おみせだね！" },
    e: { name: "げんき いっぱい", icon: "sun", color: "#b86612", soft: "#fdf0cf", line: "いつも げんきな おみせだね！" }
  };

  // となりのお店の強さ。read＝よく考えて選ぶ確率、guard＝調子が0にならないよう守る。stars＝ミニゲームで星1・2・3をとる確率（平均 1.7・2.2・2.6）。意地悪にしない
  var RIVAL = {
    levels: {
      easy: { name: "やさしい", sub: "のんびり えらぶよ", read: 0, guard: false, stars: [0.4, 0.5, 0.1] },
      normal: { name: "ふつう", sub: "ときどき よく かんがえる", read: 0.5, guard: false, stars: [0.1, 0.6, 0.3] },
      strong: { name: "つよい", sub: "いつも よく かんがえる", read: 1, guard: true, stars: [0, 0.4, 0.6] }
    },
    defaultLevel: "easy"
  };

  // 星のミニゲーム3つ。星 = STAR_MAX − 遅い分 − まちがい分（最低 STAR_MIN）。遅い分は、最初に触ってからの秒数で決める
  //   t1 秒まで＝0、t2 秒まで＝1、それより後＝2（ゆっくりめ。急がせないため）
  var STAR_GAMES = ["shiire", "nedan", "narabe"];
  var STAR_RULE = { shiire: { t1: 20, t2: 40 }, nedan: { t1: 20, t2: 40 }, narabe: { t1: 25, t2: 50 } };
  var STAR_MAX = 3;
  var STAR_MIN = 1;
  var MISS_FEW_MAX = 2;       // まちがい 1〜2回は星1つ分、3回以上は2つ分引く
  var RETRY_MAX = 1;          // その場の「もういちど」は1つのミニゲームで1回まで（何回でもだと全員が星9つになり、うまさの差が消えるため）
  var NEDAN_STALL_SEC = 2.5;  // ねだんで、点より少ないコインのまま止まったとき、まちがいにするまでの秒数（1つずつ増やす子は数えない）
  var SHIIRE_COUNT = 3;       // しいれのメモの数
  var NEDAN_POINT_MAX = 5;    // 値札の点・コインの数の上限
  var NEDAN_POINT_MIN = 1;

  // ミニゲームの段（レベル1〜3）。星3つを取ったミニゲームは、次の遊びで1段むずかしくなる（星1〜2なら下がらない）
  //   timeScale＝段ごとの時間の目安ののばし方（倍。むずかしくなっても「その段でじょうずにできたら星3」にするため）
  //   freeMiss＝星を減らさないまちがいの回数（レベル3は1回まで）／pointBonus＝ねだんの点に足す数（レベル3は大きめ）
  //   pointJitter＝ねだんの点に足す、0〜(この数−1) の乱数／shelfDecoys＝ならべるの棚に混ぜるにせの場所の数
  var LEVELS = {
    max: 3,
    keys: ["shiire", "nedan", "narabe"],
    timeScale: { shiire: [1, 1.3, 1.6], nedan: [1, 1.5, 1.75], narabe: [1, 1.15, 1.35] },
    freeMiss: [0, 0, 1],
    pointBonus: [0, 0, 1],
    pointJitter: 2,
    shelfDecoys: [0, 1, 2]
  };

  // お店が豪華になる：星 LUX_STEP_ONE 以上で1つ・LUX_STEP_TWO 以上で2つ増える（しいれ＝かご／ねだん＝のぼり／ならべる＝ランプ）。星の合計が LUX_GOLD 個以上で屋根に金の星
  var LUX_STEP_ONE = 2;
  var LUX_STEP_TWO = 3;
  var LUX_GOLD = 7;
  var BUILDING_STEPS = [3, 6, 9];  // 立体の建物の階が増える星の合計（1・2・3階）

  // どっち？：審判のなかま人数と、1回の遊びで起きる最大回数
  var BATTLE = { judges: 3, max: 2 };

  // 勝ち負けの1行（集めた星だけでくらべる。サイコロ・どっち？のメダルは入れない）
  var RESULT_LINE = { win: "やったね！ きょうは あなたの おみせが いちばん にぎやか！", lose: "となりの おみせも すごかったね！ つぎも いっしょに がんばろう", draw: "どっちの おみせも にぎやか！ すてきだね" };

  // 共有（おとなの かたへ）：入れるのは、シールのタイプ・お店の名前・なかよしのなかまだけ
  var SHARE = {
    url: "https://yu-ceo.github.io/ai-board-game/",
    urlText: "yu-ceo.github.io/ai-board-game",
    hashtag: "#おみせすごろく",
    // {type}・{shop}・{mate} は、タイプ名・お店の名前・なかまの名前に置きかえる
    template: "「おみせ すごろく」で『{type} {shop}』のシールをもらいました。なかよしのなかまは{mate} {hashtag}"
  };

  var api = {
    GAUGES: GAUGES, START_VALUE: START_VALUE, MIN_VALUE: MIN_VALUE, MAX_VALUE: MAX_VALUE, DICE_MAX: DICE_MAX, BOOST: BOOST,
    BOARD: BOARD, SQUARES: SQUARES, SHOPS: SHOPS, GOODS: GOODS, NAKAMA: NAKAMA, SECRETARY: SECRETARY, TEACHER: TEACHER,
    TOPICS: TOPICS, COMMON_TOPICS: COMMON_TOPICS, JIKEN: JIKEN, JIKEN_FIRST: JIKEN_FIRST, NAKAYOSHI: NAKAYOSHI, HELP: HELP,
    GOAL_TOPIC: GOAL_TOPIC, HELP_TOPIC: HELP_TOPIC, LEVELS: LEVELS, SPECIAL_TOPICS: SPECIAL_TOPICS, FALLBACK_MATE: FALLBACK_MATE, REWARD: REWARD, ENDINGS: ENDINGS, RIVAL: RIVAL,
    STAR_GAMES: STAR_GAMES, STAR_RULE: STAR_RULE, STAR_MAX: STAR_MAX, STAR_MIN: STAR_MIN, MISS_FEW_MAX: MISS_FEW_MAX,
    RETRY_MAX: RETRY_MAX, NEDAN_STALL_SEC: NEDAN_STALL_SEC, SHIIRE_COUNT: SHIIRE_COUNT,
    NEDAN_POINT_MAX: NEDAN_POINT_MAX, NEDAN_POINT_MIN: NEDAN_POINT_MIN,
    LUX_STEP_ONE: LUX_STEP_ONE, LUX_STEP_TWO: LUX_STEP_TWO, LUX_GOLD: LUX_GOLD, BUILDING_STEPS: BUILDING_STEPS,
    BATTLE: BATTLE, RESULT_LINE: RESULT_LINE, SHARE: SHARE
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.GameLines = api; }
})(typeof window !== "undefined" ? window : globalThis);
