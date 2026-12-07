/**
 * mini_shiire.js：ミニゲーム「しいれ」の進め方（画面なし）。メモ（3つの絵）と同じ物をかごへ入れる。
 * 主な関数：newShiire・pressGood・removeFromBasket
 * まちがい＝メモに無い物を押した回数。星の計算は stars.js、秒数は呼ぶ側が渡す。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Stars = isNode ? require("./stars.js") : root.Stars;
  var Levels = isNode ? require("./levels.js") : root.Levels;

  /**
   * しいれを始める。お店の品物から、メモに書く物を決める。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} shopType お店の種類
   * @param {function(): number} rng 乱数
   * @param {number} [level] 段（省略はレベル1。2以上はメモに同じ物が2こ入る）
   * @returns {Object} しいれの状態 { memo, basket, level, attempt, done }
   */
  function newShiire(lines, shopType, rng, level) {
    var stage = level || 1;
    var memo = Levels.shiireMemo(lines, lines.SHOPS[shopType].goods, stage, rng);
    return { memo: memo, basket: [], level: stage, attempt: Stars.newAttempt("shiire", stage), done: false };
  }

  /**
   * 同じ品物が、メモ・かごに何こあるか。
   * @param {string[]} list メモかかご
   * @param {string} good 品物のid
   * @returns {number}
   */
  function countOf(list, good) {
    return list.filter(function (id) { return id === good; }).length;
  }

  /**
   * 品物を押す。かごに入っていれば戻し、メモに無い物ならまちがい、メモにある物ならかごへ入れる。
   * @param {Object} state しいれの状態
   * @param {string} good 品物のid
   * @param {number} nowSeconds いまの秒数
   * @returns {string} "removed"（戻した・レベル1だけ）・"miss"（メモに無い）・"enough"（もう足りている・レベル2以上）・"in"（入れた）・"done"（そろった）・"ignored"
   */
  function pressGood(state, good, nowSeconds) {
    if (state.done) { return "ignored"; }
    Stars.touchAttempt(state.attempt, nowSeconds);
    var inBasket = state.basket.indexOf(good);
    if (inBasket >= 0 && state.level === 1) {
      state.basket.splice(inBasket, 1);
      return "removed";
    }
    if (state.memo.indexOf(good) < 0) {
      Stars.missAttempt(state.attempt, nowSeconds);
      return "miss";
    }
    if (countOf(state.basket, good) >= countOf(state.memo, good)) {
      Stars.missAttempt(state.attempt, nowSeconds);
      return "enough";
    }
    state.basket.push(good);
    if (state.basket.length === state.memo.length) {
      state.done = true;
      return "done";
    }
    return "in";
  }

  /**
   * かごの中の品物を戻す（まちがいには数えない）。
   * @param {Object} state しいれの状態
   * @param {number} slotIndex かごの何番目か
   */
  function removeFromBasket(state, slotIndex) {
    if (!state.done) { state.basket.splice(slotIndex, 1); }
  }

  var api = { newShiire: newShiire, countOf: countOf, pressGood: pressGood, removeFromBasket: removeFromBasket };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.MiniShiire = api; }
})(typeof window !== "undefined" ? window : globalThis);
