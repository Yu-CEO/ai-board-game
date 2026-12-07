/**
 * mini_count.js：「かぞえよう」の進め方（画面なし）。コイン1〜5まいを数えて、同じ数のボタンを押す。星は付かない。
 * 主な関数：newCount・pressNumber
 * 違う数を押したら、いっしょに1から数え直す（失敗で止まらない）。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";

  var COIN_MIN = 1;  // 数えるコインの最小・最大（子どもの画面で使う数は1〜5だけ）
  var COIN_MAX = 5;

  /**
   * かぞえようを始める。
   * @param {function(): number} rng 乱数
   * @returns {Object} { answer, tries, done }
   */
  function newCount(rng) {
    return { answer: COIN_MIN + Math.floor(rng() * (COIN_MAX - COIN_MIN + 1)), tries: 0, done: false };
  }

  /**
   * 数字ボタンを押す。
   * @param {Object} state かぞえようの状態
   * @param {number} number 押した数
   * @returns {string} "ok"（あたり）か "recount"（いっしょに数え直す）
   */
  function pressNumber(state, number) {
    state.tries += 1;
    if (number === state.answer) {
      state.done = true;
      return "ok";
    }
    return "recount";
  }

  var api = { COIN_MIN: COIN_MIN, COIN_MAX: COIN_MAX, newCount: newCount, pressNumber: pressNumber };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.MiniCount = api; }
})(typeof window !== "undefined" ? window : globalThis);
