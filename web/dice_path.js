/**
 * dice_path.js：投げるサイコロの「動きの計算」だけ（はねる場所・山なりの動き・影・回転・消える動き）。画面には触れない。
 * 主な関数：handPoint・landPoints・arcFrames・spinFrames・fadeFrames・placeAt・viewTurn
 * 返すのは Web Animations（ブラウザの動きの機能）に渡す「場面の並び」。位置や大きさの数字はここに名前をつけてまとめる。
 * 使うファイル：dice_throw.js・tests/
 */
(function (root) {
  "use strict";

  // ---- 位置（px は画面のピクセル）----
  var HAND_BOTTOM_GAP = 110;   // px。手の位置＝画面の下からこの高さ（下のボタンを隠さず、親指の少し上）
  var HAND_START_SCALE = 0.6;  // 倍。手の下から出てくるときの最初の大きさ
  var TOP_SAFE_PX = 110;       // px。はねる場所が上のお店や調子の表示に重ならない高さ
  var BOTTOM_SAFE_PX = 170;    // px。はねる場所が下のボタンと重ならない高さ
  var STAGE_CENTER_RATIO = 0.55;  // 盤の上から数えて、はねる中心を置く高さの割合（盤の少し下寄り）
  var LAND_OFFSETS = [[-80, 14], [40, -4], [-12, 4], [0, 0]];
  var FLY_PEAK = 120;          // px。投げ上げの高さ（盤の上を越えて飛んで見える高さ）
  var SMALL_SCALE = 0.8;       // 倍。はねている間の大きさ（奥の盤に落ちるので少し小さく）
  var FADE_END_SCALE = 0.15;   // 倍。消えるときの最後の大きさ
  var SPIN_X_DEG = 1080;       // 度。投げはじめの回転（3回転。回っていると分かる最小の量）
  var SPIN_Y_DEG = 720;        // 度（2回転）
  var EXTRA_TURN_STEP_DEG = 90;   // 度。毎回ちがう回り方に見せるための、回転の足し幅
  var EXTRA_TURN_CHOICES = 4;     // 通り。足し幅を 0・90・180・270度 から選ぶ
  var VIEW_TILT_X_DEG = -20;   // 度。サイコロを斜め上から見て立体と分かるようにする傾き
  var VIEW_TILT_Y_DEG = -25;   // 度
  var GROUND_RATIO = 0.45;     // 影の位置＝サイコロの中心から、大きさのこの割合だけ下（地面に落ちる影に見える）
  var SHADOW_ALPHA = 0.45;     // 影の濃さ（0〜1）
  var SHADOW_MID_ALPHA = 0.2;  // 高く跳んだときの影の濃さ（高いほど薄い）
  var SHADOW_MID_SCALE = 0.6;  // 倍。高く跳んだときの影の大きさ（高いほど小さい）
  var SHADOW_START_SCALE = 0.3;   // 倍。手から投げた直後の影の大きさ

  /**
   * 位置と大きさの transform 文字。
   * @param {number} x 中心x
   * @param {number} y 中心y
   * @param {number} scale 倍率
   * @returns {string}
   */
  function placeAt(x, y, scale) { return "translate(" + x + "px," + y + "px) translate(-50%,-50%) scale(" + scale + ")"; }

  /**
   * 立方体を斜めから見る回転。
   * @param {number} rx 回転x（度）
   * @param {number} ry 回転y（度）
   * @returns {string}
   */
  function viewTurn(rx, ry) {
    var tilt = "rotateX(" + VIEW_TILT_X_DEG + "deg) rotateY(" + VIEW_TILT_Y_DEG + "deg)";
    return tilt + " rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
  }

  /**
   * 手の位置（下のボタンの少し上）。
   * @param {number} width 画面の幅
   * @param {number} height 画面の高さ
   * @param {number} size サイコロの大きさ（px）
   * @returns {{x: number, y: number}}
   */
  function handPoint(width, height, size) { return { x: width / 2, y: height - HAND_BOTTOM_GAP - size * HAND_START_SCALE }; }

  /**
   * はねる場所の並び（最後が止まる場所）。盤の真ん中あたりで、画面の外には出ない。
   * @param {{left: number, top: number, width: number, height: number}} stageRect 盤の位置と大きさ
   * @param {number} height 画面の高さ
   * @param {number} size サイコロの大きさ（px）
   * @param {number} hopCount はねる回数
   * @returns {{x: number, y: number}[]}
   */
  function landPoints(stageRect, height, size, hopCount) {
    var centerX = stageRect.left + stageRect.width / 2;
    var lowest = height - BOTTOM_SAFE_PX - size / 2;
    var wanted = stageRect.top + stageRect.height * STAGE_CENTER_RATIO;
    var centerY = Math.max(TOP_SAFE_PX + size / 2, Math.min(lowest, wanted));
    var all = LAND_OFFSETS.map(function (offset) { return { x: centerX + offset[0], y: centerY + offset[1] }; });
    return all.slice(all.length - (hopCount + 1));
  }

  /**
   * 影の動き（3つの場面）。手から投げるときは、着地点で小さく薄く現れて大きくなる。
   * @param {Object} from 出発
   * @param {Object} to 到着
   * @param {number} midX 山の頂上の横の位置
   * @param {Object} options arcFrames と同じ
   * @param {number} size サイコロの大きさ（px）
   * @returns {Object[]} アニメーションの場面
   */
  function shadowFrames(from, to, midX, options, size) {
    var ground = function (point, scale) { return point.y + size * GROUND_RATIO * scale; };
    var base = options.fromHand ? to : from;
    var startScale = options.fromHand ? SHADOW_START_SCALE : options.toScale;
    var startAlpha = options.fromHand ? 0 : SHADOW_ALPHA;
    return [
      { transform: placeAt(base.x, ground(base, options.toScale), startScale), opacity: startAlpha },
      { transform: placeAt(midX, ground(to, options.toScale), options.toScale * SHADOW_MID_SCALE), opacity: SHADOW_MID_ALPHA, offset: 0.5 },
      { transform: placeAt(to.x, ground(to, options.toScale), options.toScale), opacity: SHADOW_ALPHA }
    ];
  }

  /**
   * a から b へ山なりに飛ぶ動き（サイコロ本体と影の2つの場面の並び）。
   * @param {Object} from 出発 {x, y}
   * @param {Object} to 到着 {x, y}
   * @param {{peak: number, fromScale: number, toScale: number, fromHand: boolean}} options 山の高さ・大きさ・手から投げるか
   * @param {number} size サイコロの大きさ（px）
   * @returns {{body: Object[], shadow: Object[]}}
   */
  function arcFrames(from, to, options, size) {
    var midX = (from.x + to.x) / 2;
    var midY = (from.y + to.y) / 2 - options.peak;
    var midScale = (options.fromScale + options.toScale) / 2;
    var body = [
      { transform: placeAt(from.x, from.y, options.fromScale), easing: "ease-out" },
      { transform: placeAt(midX, midY, midScale), offset: 0.5, easing: "ease-in" },
      { transform: placeAt(to.x, to.y, options.toScale) }
    ];
    return { body: body, shadow: shadowFrames(from, to, midX, options, size) };
  }

  /**
   * 回りながら、出た目の面で止まる動き。
   * @param {number[]} turn 目の面を向ける回転 [x度, y度]
   * @param {number} extraIndex 回り方を変える番号（0〜EXTRA_TURN_CHOICES-1）
   * @returns {Object[]} 始まりと終わりの場面
   */
  function spinFrames(turn, extraIndex) {
    var extraTurns = EXTRA_TURN_STEP_DEG * extraIndex;
    return [
      { transform: viewTurn(turn[0] - SPIN_X_DEG - extraTurns, turn[1] - SPIN_Y_DEG) },
      { transform: viewTurn(turn[0], turn[1]) }
    ];
  }

  /**
   * 小さく消える動き（サイコロ本体）。
   * @param {{x: number, y: number}} point 止まった場所
   * @returns {Object[]}
   */
  function fadeFrames(point) {
    return [
      { transform: placeAt(point.x, point.y, SMALL_SCALE), opacity: 1 },
      { transform: placeAt(point.x, point.y, FADE_END_SCALE), opacity: 0 }
    ];
  }

  var api = { HAND_START_SCALE: HAND_START_SCALE, SMALL_SCALE: SMALL_SCALE, FLY_PEAK: FLY_PEAK, SHADOW_ALPHA: SHADOW_ALPHA,
    EXTRA_TURN_CHOICES: EXTRA_TURN_CHOICES, placeAt: placeAt, viewTurn: viewTurn, handPoint: handPoint, landPoints: landPoints,
    arcFrames: arcFrames, spinFrames: spinFrames, fadeFrames: fadeFrames };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.DicePath = api; }
})(typeof window !== "undefined" ? window : globalThis);
