/**
 * share_image.js：共有画像（1200×675 の PNG 用の canvas）を、ブラウザの中で描く。
 * 主な関数：drawShareImage
 * 入るのは「おみせのシール（平らなお店の絵・タイプ・お店の名前）」と「なかよしのなかま」だけ。
 * 星の数・勝ち負け・選んだ答え・名前・日付は受け取らない（引数にそもそも無い）。外のフォントは読み込まない。
 * 使うファイル：share_save.js
 */
(function (root) {
  "use strict";

  var IMAGE_WIDTH = 1200;
  var IMAGE_HEIGHT = 675;
  var FONT_FAMILY = "system-ui, -apple-system, 'Hiragino Sans', 'Yu Gothic', sans-serif";
  var SHOP_PICTURE = { x: 80, y: 120, width: 560, height: 382 };   // お店の絵を置く場所（220:150 の比に近い）

  /**
   * SVG文字列を画像として読み込む。
   * @param {string} svgText SVG
   * @returns {Promise<HTMLImageElement>}
   */
  function loadSvgImage(svgText) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = function () { reject(new Error("svg")); };
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
    });
  }

  /**
   * なかまの顔の絵を読み込む（読めなければ null）。
   * @param {string} source 絵のパス
   * @returns {Promise<?HTMLImageElement>}
   */
  function loadFace(source) {
    return new Promise(function (resolve) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = function () { resolve(null); };
      image.src = source;
    });
  }

  /**
   * 文字を描く。
   * @param {CanvasRenderingContext2D} context 描画先
   * @param {string} text 文字
   * @param {number} x 左
   * @param {number} y 下
   * @param {number} size 大きさ（px）
   * @param {string} color 色
   */
  function drawText(context, text, x, y, size, color) {
    context.font = "800 " + size + "px " + FONT_FAMILY;
    context.fillStyle = color;
    context.fillText(text, x, y);
  }

  /**
   * 共有画像を描く。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} typeKey シールのタイプ
   * @param {string} shopType お店の種類
   * @param {string} mateId なかよしのなかま
   * @param {string} shopPictureSvg 平らなお店の絵（svg タグつき）
   * @returns {Promise<HTMLCanvasElement>} 描いた canvas
   */
  async function drawShareImage(lines, typeKey, shopType, mateId, shopPictureSvg) {
    var canvas = document.createElement("canvas");
    canvas.width = IMAGE_WIDTH;
    canvas.height = IMAGE_HEIGHT;
    var context = canvas.getContext("2d");
    var shopData = lines.SHOPS[shopType];
    context.fillStyle = shopData.soft;
    context.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
    var picture = await loadSvgImage(shopPictureSvg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
    context.drawImage(picture, SHOP_PICTURE.x, SHOP_PICTURE.y, SHOP_PICTURE.width, SHOP_PICTURE.height);
    drawText(context, "おみせ すごろく", 700, 150, 44, shopData.color);
    drawText(context, "おみせの シール", 700, 230, 36, "#5b5f66");
    drawText(context, lines.ENDINGS[typeKey].name, 700, 330, 72, lines.ENDINGS[typeKey].color);
    drawText(context, shopData.name, 700, 410, 56, shopData.color);
    var mate = lines.NAKAMA[mateId];
    var face = await loadFace(mate.img);
    if (face) { context.drawImage(face, 700, 450, 90, 90); }
    drawText(context, "なかよしの なかま：" + mate.name, face ? 810 : 700, 510, 32, mate.color);
    drawText(context, lines.SHARE.urlText, 700, 620, 30, "#5b5f66");
    return canvas;
  }

  root.ShareImage = { drawShareImage: drawShareImage, IMAGE_WIDTH: IMAGE_WIDTH, IMAGE_HEIGHT: IMAGE_HEIGHT };
})(typeof window !== "undefined" ? window : globalThis);
