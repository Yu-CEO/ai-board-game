/**
 * shop_state.js：「わたしの おみせ」の中身（品物・ねだん・ならべた・オープン・飾り・星・やり直しの回数）を持つ入れ物と、その動かし方。
 * 主な関数：newShop・doShiire・doNedan・doNarabe（初めてかを返す）・doOpen・addDeco
 * 画面に触れない。星の計算は stars.js、調子のごほうびは race.js が行う。
 * 使うファイル：race.js・stars.js・tests/
 */
(function (root) {
  "use strict";

  var DECO_MAX = 6;  // 飾りは最大6つ（お店の絵に収まる数）

  /**
   * 新しいお店の中身を作る。
   * @param {string} type お店の種類（pan・hana・toy）
   * @returns {Object} お店
   */
  function newShop(type) {
    return { type: type, stage: 0, goods: [], prices: {}, arranged: false, open: false,
      deco: [], friend: false, gift: false, stars: {}, tries: {} };
  }

  /**
   * しいれの結果（品物）をお店に置く。同じ物を2こ買っても、お店の品物は種類ごとに1つ。
   * @param {Object} shop お店
   * @param {string[]} goods 品物のid
   */
  function doShiire(shop, goods) {
    shop.goods = goods.filter(function (id, index) { return goods.indexOf(id) === index; });
  }

  /**
   * ねだんの結果（品物ごとのコイン数）をお店に置く。
   * @param {Object} shop お店
   * @param {Object} prices 品物id → コイン数
   */
  function doNedan(shop, prices) { shop.prices = Object.assign({}, prices); }

  /**
   * ならべた結果をお店に置く（やり直しても何度でも呼べる）。
   * @param {Object} shop お店
   * @returns {boolean} 初めてならべたなら true（調子のごほうびは初回だけにするため）
   */
  function doNarabe(shop) {
    var first = !shop.arranged;
    shop.arranged = true;
    shop.stage = 1;
    return first;
  }

  /**
   * オープンしたことをお店に記録する。
   * @param {Object} shop お店
   */
  function doOpen(shop) { shop.open = true; }

  /**
   * 選んだ絵をお店の飾りに足す（同じ絵は足さない・最大6つ）。
   * @param {Object} shop お店
   * @param {string} pic 絵柄
   */
  function addDeco(shop, pic) {
    if (shop.deco.length < DECO_MAX && shop.deco.indexOf(pic) < 0) { shop.deco.push(pic); }
  }

  var api = { newShop: newShop, doShiire: doShiire, doNedan: doNedan, doNarabe: doNarabe, doOpen: doOpen, addDeco: addDeco };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.ShopState = api; }
})(typeof window !== "undefined" ? window : globalThis);
