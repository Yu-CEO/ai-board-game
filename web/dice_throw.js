/**
 * dice_throw.js：「長押しで振って、離して投げる」サイコロの演出（第8.1版）。
 * 押している間：大きなサイコロが手の中でカタカタ（音も）。離す：目を決めて盤の上へ投げ、影つきで3回はねる → 「3！」と点を大きく出して声で読む → 小さく消える。
 * となりの番は auto で、押さずに短く（2回はねる）投げる。出る目は「離した時」に pick() で決める（今までの rollDie と同じなので勝率は変わらない）。
 * 動きを減らす設定・軽い表示では使わない（呼ぶ側が小さなサイコロにする）。
 * 主な関数：setup・attach・auto・holdStart・isBusy・TIMING
 * 使うファイル：app.js・rival_turn.js（throw_input.js・dice_path.js・stage3d.css・Voice・Sound を先に読み込む）
 */
(function (root) {
  "use strict";

  var deps = null;
  var FACE_TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0] };   // 出た目の面をこちらへ向ける回転
  var FACE_PLACE = [[1, "rotateY(0deg)"], [1, "rotateY(180deg)"], [2, "rotateY(90deg)"], [2, "rotateY(-90deg)"], [3, "rotateX(90deg)"], [3, "rotateX(-90deg)"]];
  var DICE_DOTS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6, 6], [12, 12], [18, 18]] };
  // 時間（ミリ秒）。あなた＝投げる340＋はねる240・180・110＋目を見せる380＋消える180＝1430。hops は [時間, 高さpx]
  var TIMING = {
    normal: { fly: 340, hops: [[240, 46], [180, 20], [110, 7]], show: 380, fade: 180 },
    short: { fly: 260, hops: [[200, 34], [140, 12]], show: 300, fade: 150 }
  };
  // ---- 大きさ・位置（px は画面のピクセル）----
  var SIZE_RATIO = 0.3;        // サイコロの大きさ＝画面の幅の3割（手に持った大きさに見えるため）
  var SIZE_MIN = 96;           // px。小さい画面でも目の点がはっきり見える大きさ
  var SIZE_MAX = 150;          // px。大きい画面でも盤を隠しすぎない大きさ
  var HAND_RISE_PX = 40;       // px。押した瞬間にサイコロが手の下から上がってくる距離
  var HAND_IN_MS = 140;        // ミリ秒。サイコロが手に上がる時間（押した手応えを返すため、短く）
  var RIVAL_TOP_MARGIN = 20;   // px。となりのサイコロの出発点を画面の上端から離す量
  // はねる場所の、盤の中心からのずれ [横px, 縦px]。最後が止まる場所（中心）。回数が少ないときは後ろから使う
  // ---- 動き ----
  var SHAKE_INTERVAL_MS = 170; // ミリ秒。CSS の揺れ（.16秒）にほぼ合わせて、揺れのたびに音を鳴らすため
  var HOLD_TURN_X_DEG = -10;   // 度。手の中で持っているときの向き
  var HOLD_TURN_Y_DEG = 20;    // 度
  var DOT_RADIUS = 2.6;        // 目の点の半径（24×24 の絵の中の単位）
  // ---- 影・数字 ----
  var NUMBER_RISE_RATIO = 0.8; // 「3！」を、止まったサイコロの上に出す高さ（サイコロの大きさの割合）

  var ui = { layer: null, hand: null, wrap: null, shaker: null, cube: null, shadow: null, num: null };
  var size = 120;
  var state = "idle";   // idle・holding・throwing
  var shakeTimer = null;

  /**
   * 使う道具を渡す。
   * @param {{pick: function(): number, sound: function(string, number), say: function(number), stage: function(): HTMLElement}} options 目を決める・音・声・盤の要素
   */
  function setup(options) { deps = options; }

  /**
   * 少し待つ。
   * @param {number} ms ミリ秒
   * @returns {Promise<void>}
   */
  function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  /**
   * 目の点（SVGの中身）。
   * @param {number} count 目（1〜3）
   * @returns {string}
   */
  function dots(count) {
    return DICE_DOTS[count].map(function (point) {
      return '<circle cx="' + point[0] + '" cy="' + point[1] + '" r="' + DOT_RADIUS + '" fill="currentColor"/>';
    }).join("");
  }

  /**
   * 演出の層（画面全体に重ねる透明の板）を1回だけ作る。あとは使い回す。
   */
  function createLayer() {
    var layer = document.createElement("div");
    layer.className = "td-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.hidden = true;
    layer.innerHTML = '<div class="td-hand"></div><div class="td-shadow"></div><div class="td-wrap"><div class="td-shake"><div class="td-cube"></div></div></div><div class="td-num"></div>';
    ui.layer = layer;
    ui.hand = layer.querySelector(".td-hand");
    ui.shadow = layer.querySelector(".td-shadow");
    ui.wrap = layer.querySelector(".td-wrap");
    ui.shaker = layer.querySelector(".td-shake");
    ui.cube = layer.querySelector(".td-cube");
    ui.num = layer.querySelector(".td-num");
    FACE_PLACE.forEach(function (place) {
      var face = document.createElement("div");
      face.className = "td-face";
      face.style.transform = place[1] + " translateZ(var(--half))";
      face.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + dots(place[0]) + "</svg>";
      ui.cube.appendChild(face);
    });
    document.body.appendChild(layer);
  }

  /**
   * 層を使える状態にする（大きさ・色・表示のリセット）。
   * @param {boolean} isRival となりの番か（色を変える）
   */
  function prepareLayer(isRival) {
    if (!ui.layer) { createLayer(); }
    size = Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, root.innerWidth * SIZE_RATIO)));
    ui.layer.style.setProperty("--td", size + "px");
    ui.layer.style.setProperty("--half", size / 2 + "px");
    ui.layer.classList.toggle("cpu", !!isRival);
    ui.layer.classList.remove("holding");
    ui.num.className = "td-num";
    ui.shadow.style.opacity = "0";
    ui.layer.hidden = false;
  }

  /**
   * a から b へ山なりに飛ぶ（影は地面をすべり、高いほど小さく薄い）。
   * @param {Object} from 出発 {x, y}
   * @param {Object} to 到着 {x, y}
   * @param {Object} options { peak, ms, fromScale, toScale, fromHand }
   * @returns {Promise<void>}
   */
  function arc(from, to, options) {
    var frames = root.DicePath.arcFrames(from, to, options, size);
    ui.wrap.animate(frames.body, { duration: options.ms, fill: "forwards" });
    ui.shadow.animate(frames.shadow, { duration: options.ms, fill: "forwards" });
    return sleep(options.ms);
  }

  /**
   * 回りながら、出た目の面で止まる動き（投げてからはね終わるまでずっと回る）。
   * @param {number} count 出る目
   * @param {number} totalMs 回っている時間
   */
  function spinToFace(count, totalMs) {
    var extraIndex = Math.floor(Math.random() * root.DicePath.EXTRA_TURN_CHOICES);
    ui.cube.animate(root.DicePath.spinFrames(FACE_TURN[count], extraIndex), { duration: totalMs, easing: "cubic-bezier(.15,.6,.25,1)", fill: "forwards" });
  }

  /**
   * 目を大きく出す（「3！」と点の数）。声でも読む。
   * @param {number} count 目
   * @param {{x: number, y: number}} point 止まった場所
   */
  function showNumber(count, point) {
    ui.num.innerHTML = "<b>" + count + "！</b><span>" + new Array(count + 1).join("<i></i>") + "</span>";
    ui.num.style.left = point.x + "px";
    ui.num.style.top = (point.y - size * NUMBER_RISE_RATIO) + "px";
    ui.num.classList.add("on");
    deps.say(count);
  }

  /**
   * サイコロと影と数字を小さく消す。
   * @param {{x: number, y: number}} point 止まった場所
   * @param {number} ms 消える時間
   * @returns {Promise<void>}
   */
  function fadeOut(point, ms) {
    ui.wrap.animate(root.DicePath.fadeFrames(point), { duration: ms, easing: "ease-in", fill: "forwards" });
    ui.shadow.animate([{ opacity: root.DicePath.SHADOW_ALPHA }, { opacity: 0 }], { duration: ms, fill: "forwards" });
    ui.num.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: "forwards" });
    return sleep(ms);
  }

  /**
   * 投げて、はねて、目を見せて、消える。
   * @param {number} count 出る目
   * @param {string} mode "normal"（あなた）か "short"（となり）
   * @param {{x: number, y: number}} from 投げはじめの場所
   * @returns {Promise<void>}
   */
  async function throwDice(count, mode, from) {
    var timing = TIMING[mode];
    var points = root.DicePath.landPoints(deps.stage().getBoundingClientRect(), root.innerHeight, size, timing.hops.length);
    var total = timing.hops.reduce(function (sum, hop) { return sum + hop[0]; }, timing.fly);
    spinToFace(count, total);
    await arc(from, points[0], { peak: root.DicePath.FLY_PEAK, ms: timing.fly, fromScale: 1, toScale: root.DicePath.SMALL_SCALE, fromHand: true });
    for (var index = 0; index < timing.hops.length; index += 1) {
      deps.sound("bounce", index);
      var small = root.DicePath.SMALL_SCALE;
      var hop = timing.hops[index];
      await arc(points[index], points[index + 1], { peak: hop[1], ms: hop[0], fromScale: small, toScale: small, fromHand: false });
    }
    deps.sound("diceStop");
    var last = points[points.length - 1];
    showNumber(count, last);
    await sleep(timing.show);
    await fadeOut(last, timing.fade);
    ui.layer.hidden = true;
  }

  /**
   * いまの手の位置。
   * @returns {{x: number, y: number}}
   */
  function currentHand() { return root.DicePath.handPoint(root.innerWidth, root.innerHeight, size); }

  /**
   * 演出に失敗したときの後始末（層を隠す）。失敗は子どもに見せず、小さなサイコロの結果で先へ進む。
   */
  function hideLayer() {
    if (ui.layer) { ui.layer.hidden = true; }
  }

  /**
   * 押しはじめ：大きなサイコロが手の中でカタカタ揺れる。
   */
  function holdStart() {
    if (state !== "idle") { return; }
    state = "holding";
    prepareLayer(false);
    var hand = currentHand();
    ui.hand.style.left = hand.x + "px";
    ui.hand.style.top = hand.y + "px";
    ui.layer.classList.add("holding");
    var below = { transform: root.DicePath.placeAt(hand.x, hand.y + HAND_RISE_PX, root.DicePath.HAND_START_SCALE), opacity: 0 };
    var inHand = { transform: root.DicePath.placeAt(hand.x, hand.y, 1), opacity: 1 };
    ui.wrap.animate([below, inHand], { duration: HAND_IN_MS, easing: "ease-out", fill: "forwards" });
    var held = { transform: root.DicePath.viewTurn(HOLD_TURN_X_DEG, HOLD_TURN_Y_DEG) };
    ui.cube.animate([held, held], { duration: 1, fill: "forwards" });
    ui.shaker.classList.add("on");
    deps.sound("shake", 0);
    shakeTimer = setInterval(function () { deps.sound("shake", 0); }, SHAKE_INTERVAL_MS);
  }

  /**
   * 離したとき：その時点で目を決めて投げる。押しはじめなしで呼ばれても（1回押すだけ・クリック）同じ流れ。
   * @returns {?Promise<number>} 投げ終わったら目を返す。すでに投げているときは null
   */
  function release() {
    if (state === "idle") { holdStart(); }
    if (state !== "holding") { return null; }
    state = "throwing";
    clearInterval(shakeTimer);
    ui.shaker.classList.remove("on");
    ui.layer.classList.remove("holding");
    var count = deps.pick();
    var backToIdle = function () { state = "idle"; return count; };
    // 動きの途中で失敗しても、状態を戻して目だけ返す（ゲームが止まらないように）
    return throwDice(count, "normal", currentHand()).catch(hideLayer).then(backToIdle);
  }

  /**
   * ボタンに結びつける。投げ終わったら onDone(目) を呼ぶ。投げている間ボタンは押せない。
   * @param {HTMLElement} button サイコロのボタン
   * @param {function(number)} onDone 投げ終わったとき
   */
  function attach(button, onDone) {
    var onRelease = function () {
      var thrown = release();
      if (!thrown) { return; }
      button.disabled = true;
      thrown.then(onDone);   // release 側で失敗は吸収済みなので、目は必ず渡る
    };
    button.classList.add("throw-btn");
    root.ThrowInput.wireThrowInput(button, { hold: holdStart, release: onRelease, isIdle: function () { return state === "idle"; } });
  }

  /**
   * となりの番：押さずに、盤の右上から短く投げる。
   * @param {number} count 出る目
   * @returns {Promise<void>}
   */
  function auto(count) {
    if (state !== "idle") { return Promise.resolve(); }
    state = "throwing";
    prepareLayer(true);
    var rect = deps.stage().getBoundingClientRect();
    var from = { x: rect.right - size / 2, y: Math.max(size / 2 + RIVAL_TOP_MARGIN, rect.top) };
    var backToIdle = function () { state = "idle"; };
    return throwDice(count, "short", from).catch(hideLayer).then(backToIdle);
  }

  /**
   * 演出の最中か。
   * @returns {boolean}
   */
  function isBusy() { return state !== "idle"; }

  root.DiceThrow = { setup: setup, attach: attach, auto: auto, holdStart: holdStart, isBusy: isBusy, TIMING: TIMING };
})(typeof window !== "undefined" ? window : globalThis);
