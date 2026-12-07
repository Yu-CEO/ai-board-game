/**
 * mini_open.js：「オープン」の進め方（画面なし）。おきゃくさんの注文の絵と同じ物を渡す。星は付かない。
 * 主な関数：newOpen・giveGood
 * 違う物を渡しても失敗では止まらず、正しい品物に点線の印（hint）が付く。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var DrawTopic = isNode ? require("./draw_topic.js") : root.DrawTopic;

  /**
   * オープンを始める。しいれた品物から、おきゃくさんの注文を決める。
   * @param {Object} shop お店（goods を使う）
   * @param {function(): number} rng 乱数
   * @returns {Object} { orders（注文の品物id）, index, misses, hint, done }
   */
  function newOpen(shop, rng) {
    return { orders: DrawTopic.shuffle(shop.goods, rng), index: 0, misses: 0, hint: null, done: false };
  }

  /**
   * 品物を渡す。
   * @param {Object} state オープンの状態
   * @param {string} good 渡した品物のid
   * @returns {string} "ok"（次の注文へ）・"done"（全部渡した）・"wrong"（違う物。正しい物に印が付く）
   */
  function giveGood(state, good) {
    var wanted = state.orders[state.index];
    if (good !== wanted) {
      state.misses += 1;
      state.hint = wanted;
      return "wrong";
    }
    state.hint = null;
    state.index += 1;
    if (state.index >= state.orders.length) {
      state.done = true;
      return "done";
    }
    return "ok";
  }

  var api = { newOpen: newOpen, giveGood: giveGood };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.MiniOpen = api; }
})(typeof window !== "undefined" ? window : globalThis);
