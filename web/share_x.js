/**
 * share_x.js：「Xに投稿」の文とリンクを作る（押しただけでは投稿されない。新しいタブで投稿画面を開くだけ）。
 * 主な関数：buildShareText・buildIntentUrl
 * 受け取るのは、シールのタイプ・お店の種類・なかよしのなかまの3つだけ（星の数・勝ち負け・選んだ答え・名前・日付は受け取れない）。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";

  var INTENT_BASE = "https://twitter.com/intent/tweet";  // 投稿画面を開くだけのリンク

  /**
   * 投稿の文を作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} typeKey シールのタイプ
   * @param {string} shopType お店の種類
   * @param {string} mateId なかよしのなかま
   * @returns {string} 例「おみせ すごろく」で『ぽかぽか パンやさん』のシール…
   */
  function buildShareText(lines, typeKey, shopType, mateId) {
    return lines.SHARE.template
      .replace("{type}", lines.ENDINGS[typeKey].name)
      .replace("{shop}", lines.SHOPS[shopType].name)
      .replace("{mate}", lines.NAKAMA[mateId].name)
      .replace("{hashtag}", lines.SHARE.hashtag);
  }

  /**
   * 投稿画面のリンクを作る（文とURLが入る）。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} typeKey シールのタイプ
   * @param {string} shopType お店の種類
   * @param {string} mateId なかよしのなかま
   * @returns {string} URL
   */
  function buildIntentUrl(lines, typeKey, shopType, mateId) {
    var text = buildShareText(lines, typeKey, shopType, mateId);
    return INTENT_BASE + "?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(lines.SHARE.url);
  }

  var api = { buildShareText: buildShareText, buildIntentUrl: buildIntentUrl };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.ShareX = api; }
})(typeof window !== "undefined" ? window : globalThis);
