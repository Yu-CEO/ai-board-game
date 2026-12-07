/**
 * sticker_book.js：シールちょう（3種類のお店 × 5タイプ ＝ 15枠）。ページを開いているあいだだけ覚える。
 * 主な関数：newBook・addSticker・listSlots・countFilled
 * ブラウザの保存領域は使わない。ひみつのタイプ（おひるね）は、もらうまで名前を出さない。
 * 使うファイル：app.js・ending_view.js・tests/
 */
(function (root) {
  "use strict";

  /**
   * 空のシールちょうを作る。
   * @returns {Object} "お店:タイプ" → true
   */
  function newBook() { return {}; }

  /**
   * シールを貼る。
   * @param {Object} book シールちょう
   * @param {string} shopType お店の種類
   * @param {string} typeKey タイプ
   * @returns {boolean} 初めてのシールなら true
   */
  function addSticker(book, shopType, typeKey) {
    var slot = shopType + ":" + typeKey;
    var isNew = !book[slot];
    book[slot] = true;
    return isNew;
  }

  /**
   * 15枠の一覧（貼ってあるか付き）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} book シールちょう
   * @returns {Object[]} [{ shopType, typeKey, filled, hidden }]
   */
  function listSlots(lines, book) {
    var slots = [];
    Object.keys(lines.SHOPS).forEach(function (shopType) {
      Object.keys(lines.ENDINGS).forEach(function (typeKey) {
        slots.push({ shopType: shopType, typeKey: typeKey, filled: !!book[shopType + ":" + typeKey],
          hidden: !!lines.ENDINGS[typeKey].hidden });
      });
    });
    return slots;
  }

  /**
   * 貼ってある枚数。
   * @param {Object} book シールちょう
   * @returns {number}
   */
  function countFilled(book) { return Object.keys(book).length; }

  var api = { newBook: newBook, addSticker: addSticker, listSlots: listSlots, countFilled: countFilled };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.StickerBook = api; }
})(typeof window !== "undefined" ? window : globalThis);
