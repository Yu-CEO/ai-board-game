/**
 * mini_narabe.js：ミニゲーム「ならべる」の進め方（画面なし）。品物を、棚の同じ形の場所へ置く。
 * 主な関数：newNarabe・place・resetNarabe
 * まちがい＝違う形の場所に置いた回数（「やりなおす」は数えない）。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Stars = isNode ? require("./stars.js") : root.Stars;
  var DrawTopic = isNode ? require("./draw_topic.js") : root.DrawTopic;

  /**
   * ならべるを始める。品物（しいれた物）の並び順を乱数で混ぜる。
   * @param {Object} shop お店（goods を使う）
   * @param {function(): number} rng 乱数
   * @returns {Object} 状態 { goods, order, placed, attempt, done }
   */
  function newNarabe(shop, rng) {
    return { goods: shop.goods.slice(), order: DrawTopic.shuffle(shop.goods, rng), placed: {},
      attempt: Stars.newAttempt("narabe"), done: false };
  }

  /**
   * 品物を棚の場所へ置く。
   * @param {Object} state ならべるの状態
   * @param {string} good 置く品物のid
   * @param {string} slotGood 置いた場所の形（品物のid）
   * @param {number} nowSeconds いまの秒数
   * @returns {string} "ok"・"miss"（違う形）・"done"（全部置いた）・"ignored"
   */
  function place(state, good, slotGood, nowSeconds) {
    if (state.done || state.placed[slotGood]) { return "ignored"; }
    Stars.touchAttempt(state.attempt, nowSeconds);
    if (good !== slotGood) {
      Stars.missAttempt(state.attempt, nowSeconds);
      return "miss";
    }
    state.placed[slotGood] = true;
    state.done = state.goods.every(function (id) { return state.placed[id]; });
    return state.done ? "done" : "ok";
  }

  /**
   * 置いたものを全部戻す（「やりなおす」。まちがいにも時間にも影響しない）。
   * @param {Object} state ならべるの状態
   */
  function resetNarabe(state) {
    if (!state.done) { state.placed = {}; }
  }

  var api = { newNarabe: newNarabe, place: place, resetNarabe: resetNarabe };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.MiniNarabe = api; }
})(typeof window !== "undefined" ? window : globalThis);
