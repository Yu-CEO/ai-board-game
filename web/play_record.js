/**
 * play_record.js：「さっきの きろく」（同じお店で前に遊んだときの星）を、ページを開いているあいだだけ覚える入れ物。
 * 主な関数：newRecord・findLast・remember・compareWithLast
 * ブラウザの保存領域（localStorage など）は使わない。ページを閉じる・開き直すと消える。
 * 使うファイル：app.js・ending_view.js・tests/
 */
(function (root) {
  "use strict";

  /**
   * 空の記録を作る。
   * @returns {Object} お店の種類 → { shiire, nedan, narabe }
   */
  function newRecord() { return {}; }

  /**
   * 同じお店の前の記録を返す。
   * @param {Object} record 記録
   * @param {string} shopType お店の種類
   * @returns {?Object} 前の星（無ければ null）
   */
  function findLast(record, shopType) { return record[shopType] || null; }

  /**
   * 今回の星を覚える（次の遊びの「さっき」になる）。
   * @param {Object} record 記録
   * @param {string} shopType お店の種類
   * @param {Object} stars 今回の星 { shiire, nedan, narabe }
   */
  function remember(record, shopType, stars) { record[shopType] = Object.assign({}, stars); }

  /**
   * 前の記録とくらべる。
   * @param {Object} lines game_lines.js のデータ
   * @param {?Object} last 前の星
   * @param {Object} now 今回の星
   * @returns {string} "first"（初めて）・"up"・"same"・"down"（合計でくらべる）
   */
  function compareWithLast(lines, last, now) {
    if (!last) { return "first"; }
    var sum = function (stars) {
      return lines.STAR_GAMES.reduce(function (total, key) { return total + (stars[key] || 0); }, 0);
    };
    if (sum(now) > sum(last)) { return "up"; }
    return sum(now) === sum(last) ? "same" : "down";
  }

  var api = { newRecord: newRecord, findLast: findLast, remember: remember, compareWithLast: compareWithLast };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.PlayRecord = api; }
})(typeof window !== "undefined" ? window : globalThis);
