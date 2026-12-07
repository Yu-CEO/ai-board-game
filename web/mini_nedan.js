/**
 * mini_nedan.js：ミニゲーム「ねだん」の進め方（画面なし）。値札の点（1〜5）と同じ数のコインを置く。
 * 主な関数：newNedan・pressCoin・checkStall
 * まちがい＝点より多く置いた／点より少ないまま STALL 秒止まった（1つずつ増やす子はまちがいにしない）。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Stars = isNode ? require("./stars.js") : root.Stars;
  var Levels = isNode ? require("./levels.js") : root.Levels;

  // 点の決め方：小さい物（大きさ1）は1か2、それ以外は2。大きい物はそれより多く（最大5）して「大きい物はコインが多い」を伝える
  var SMALL_SIZE = 1;
  var SMALL_EXTRA_RANGE = 2;   // 小さい物の点 = 1 + 0〜1
  var SMALL_FIXED_POINT = 2;
  var BIG_EXTRA_RANGE = 2;     // 大きい物の点 = 大きさ+1 + 0〜1

  /**
   * いちばん小さい物と大きい物の2つを選ぶ（ねだんは2つの品物で行う）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店（goods を使う）
   * @returns {string[]} [小さい物, 大きい物]
   */
  function pickPair(lines, shop) {
    var sorted = shop.goods.slice().sort(function (a, b) { return lines.GOODS[a].size - lines.GOODS[b].size; });
    return [sorted[0], sorted[sorted.length - 1]];
  }

  /**
   * 値札の点を決める。大きい物は必ず小さい物より多い。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} pair [小さい物, 大きい物]
   * @param {function(): number} rng 乱数
   * @returns {Object} 品物id → 点
   */
  function makeTargets(lines, pair, rng) {
    var small = lines.GOODS[pair[0]].size === SMALL_SIZE ? lines.NEDAN_POINT_MIN + Math.floor(rng() * SMALL_EXTRA_RANGE) : SMALL_FIXED_POINT;
    var wantBig = lines.GOODS[pair[1]].size + 1 + Math.floor(rng() * BIG_EXTRA_RANGE);
    var targets = {};
    targets[pair[0]] = small;
    targets[pair[1]] = Math.max(small + 1, Math.min(lines.NEDAN_POINT_MAX, wantBig));
    return targets;
  }

  /**
   * ねだんを始める。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @param {function(): number} rng 乱数
   * @param {number} [level] 段（省略はレベル1。2以上は3つの品物ぜんぶに値札が付く）
   * @returns {Object} 状態 { pair, targets, prices, ok, lastPress, attempt, done }
   */
  function newNedan(lines, shop, rng, level) {
    var stage = level || 1;
    var pair = stage === 1 ? pickPair(lines, shop) : sortBySize(lines, shop.goods);
    var targets = stage === 1 ? makeTargets(lines, pair, rng) : makeLevelTargets(lines, pair, stage, rng);
    return { pair: pair, targets: targets, prices: {}, ok: {}, lastPress: {},
      stallCounted: {}, attempt: Stars.newAttempt("nedan", stage), done: false };
  }

  /**
   * 品物を小さい順に並べる。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} goods 品物のid
   * @returns {string[]}
   */
  function sortBySize(lines, goods) {
    return goods.slice().sort(function (a, b) { return lines.GOODS[a].size - lines.GOODS[b].size; });
  }

  /**
   * レベル2以上の値札の点（3つの品物ぜんぶ）。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} pair 小さい順の品物
   * @param {number} level 段
   * @param {function(): number} rng 乱数
   * @returns {Object} 品物id → 点
   */
  function makeLevelTargets(lines, pair, level, rng) {
    var sizes = pair.map(function (id) { return lines.GOODS[id].size; });
    var points = Levels.nedanTargets(lines, sizes, level, rng);
    var targets = {};
    pair.forEach(function (id, index) { targets[id] = points[index]; });
    return targets;
  }

  /**
   * コインの数字ボタンを押す。
   * @param {Object} state ねだんの状態
   * @param {string} good 品物id
   * @param {number} count 押した数字（置くコインの数）
   * @param {number} nowSeconds いまの秒数
   * @returns {string} "ok"（ぴったり）・"over"（多い＝まちがい）・"under"（少ない）・"done"（2つともぴったり）・"ignored"
   */
  function pressCoin(state, good, count, nowSeconds) {
    if (state.done || state.ok[good]) { return "ignored"; }
    Stars.touchAttempt(state.attempt, nowSeconds);
    state.prices[good] = count;
    state.lastPress[good] = nowSeconds;
    state.stallCounted[good] = false;
    var target = state.targets[good];
    if (count === target) {
      state.ok[good] = true;
      state.done = state.pair.every(function (id) { return state.ok[id]; });
      return state.done ? "done" : "ok";
    }
    if (count > target) {
      Stars.missAttempt(state.attempt, nowSeconds);
      return "over";
    }
    return "under";
  }

  /**
   * 少ないコインのまま止まっていないか調べる（画面が一定の間隔で呼ぶ）。止まりすぎならまちがいを1回だけ数える。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} state ねだんの状態
   * @param {string} good 品物id
   * @param {number} nowSeconds いまの秒数
   * @returns {boolean} まちがいを数えたら true
   */
  function checkStall(lines, state, good, nowSeconds) {
    var count = state.prices[good];
    if (state.done || state.ok[good] || count === undefined || state.stallCounted[good]) { return false; }
    if (count >= state.targets[good]) { return false; }
    if (nowSeconds - state.lastPress[good] < lines.NEDAN_STALL_SEC) { return false; }
    state.stallCounted[good] = true;
    Stars.missAttempt(state.attempt, nowSeconds);
    return true;
  }

  var api = { pickPair: pickPair, makeTargets: makeTargets, newNedan: newNedan, pressCoin: pressCoin, checkStall: checkStall };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.MiniNedan = api; }
})(typeof window !== "undefined" ? window : globalThis);
