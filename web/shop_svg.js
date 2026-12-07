/**
 * shop_svg.js：平らなお店の絵（SVGの中身）を作る。シール・おわりの画面・共有画像で使う（立体にはしない）。
 * 主な関数：shopInner（お店の絵の中身）・shopSvg（svg タグつき）
 * 段階 stage：0＝やたい／1＝ちいさなおみせ（ならべた後）／2＝おおきなおみせ（ゴール）。
 * 品物・ねだんの札・選んだ絵の飾り・おきゃくさん・星で増える飾り（かご・のぼり・ランプ・屋根の金の星）が乗る。
 * 色は変数を使わず、そのまま書く（画像にも使うため）。星の数・勝ち負けの文字は入れない。
 * 使うファイル：app.js・ending_view.js・share_image.js・shop3d_view.js
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Icons = isNode ? require("./icons.js") : root.Icons;
  var Stars = isNode ? require("./stars.js") : root.Stars;

  var VIEW_WIDTH = 220;
  var VIEW_HEIGHT = 150;
  var MAX_GUESTS = 4;
  var GUEST_POSITIONS = [[14, 118], [206, 118], [28, 126], [192, 126]];

  /**
   * しま模様のひさしを描く。
   * @param {Object} shopData SHOPS の1つ
   * @param {number} x1 左
   * @param {number} x2 右
   * @param {number} y 上
   * @param {number} height 高さ
   * @returns {string[]} SVGの部品
   */
  function awning(shopData, x1, x2, y, height) {
    var parts = [];
    var count = 7;
    var width = (x2 - x1) / count;
    for (var index = 0; index < count; index += 1) {
      var color = index % 2 ? "#fff" : shopData.awning;
      parts.push('<rect x="' + (x1 + index * width) + '" y="' + y + '" width="' + (width + 0.5) + '" height="' + height + '" fill="' + color + '"/>');
      parts.push('<path d="M' + (x1 + index * width) + " " + (y + height) + "a" + (width / 2) + " " + (width / 2.4) + ' 0 0 0 ' + width + ' 0z" fill="' + color + '" stroke="' + shopData.awning + '" stroke-width=".8"/>');
    }
    return parts;
  }

  /**
   * 品物の絵を置く。
   * @param {string} goodId 品物
   * @param {number} x 中心x
   * @param {number} y 中心y
   * @param {number} size 大きさ
   * @returns {string}
   */
  function placeGood(goodId, x, y, size) {
    return '<svg x="' + (x - size / 2) + '" y="' + (y - size / 2) + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24">' + Icons.GOODS_PATHS[goodId] + "</svg>";
  }

  /**
   * ねだんの札（コインの数）。
   * @param {Object} shop お店
   * @param {string} goodId 品物
   * @param {number} x 中心x
   * @param {number} y 中心y
   * @returns {string}
   */
  function priceTag(shop, goodId, x, y) {
    if (shop.prices[goodId] === undefined) { return ""; }
    return '<g transform="translate(' + x + " " + y + ')"><circle r="7.5" fill="#f2bb1d" stroke="#fff" stroke-width="1.5"/><text y="3.6" text-anchor="middle" font-size="10" font-weight="900" fill="#7a4a00" font-family="system-ui,sans-serif">' + shop.prices[goodId] + "</text></g>";
  }

  /**
   * 看板（お店の種類の絵つき）。お礼のリボンがあれば角に付く。
   * @param {Object} shopData SHOPS の1つ
   * @param {Object} shop お店
   * @param {number} x 中心x
   * @param {number} y 上
   * @param {number} width 幅
   * @returns {string[]}
   */
  function signBoard(shopData, shop, x, y, width) {
    var left = x - width / 2;
    var icon = Icons.GOODS_PATHS[shopData.sign];
    var parts = ['<rect x="' + left + '" y="' + y + '" width="' + width + '" height="22" rx="6" fill="#fff" stroke="' + shopData.color + '" stroke-width="2.5"/>'];
    parts.push('<svg x="' + (left + 4) + '" y="' + (y + 2) + '" width="18" height="18" viewBox="0 0 24 24">' + icon + '</svg><svg x="' + (x + width / 2 - 22) + '" y="' + (y + 2) + '" width="18" height="18" viewBox="0 0 24 24">' + icon + "</svg>");
    if (shop.gift) { parts.push('<g transform="translate(' + (x + width / 2 - 4) + " " + y + ')"><path d="M0 0l-7-5v10zM0 0l7-5v10z" fill="#e2445f"/><circle r="2.6" fill="#c42f4a"/></g>'); }
    return parts;
  }

  /**
   * 選んだ絵の飾り（旗の連なり）。
   * @param {Object} shopData SHOPS の1つ
   * @param {Object} shop お店
   * @param {number} x1 左
   * @param {number} x2 右
   * @param {number} y 高さ
   * @returns {string[]}
   */
  function bunting(shopData, shop, x1, x2, y) {
    if (!shop.deco.length) { return []; }
    var parts = ['<path d="M' + x1 + " " + y + "Q" + ((x1 + x2) / 2) + " " + (y + 8) + " " + x2 + " " + y + '" stroke="#a77b52" stroke-width="1.4" fill="none"/>'];
    var count = shop.deco.length;
    shop.deco.forEach(function (pic, index) {
      var x = x1 + (x2 - x1) * (index + 1) / (count + 1);
      var yy = y + 4 + 6 * Math.sin(Math.PI * (index + 1) / (count + 1));
      parts.push('<g transform="translate(' + x + " " + yy + ')"><circle r="8.5" fill="#fff" stroke="' + shopData.awning + '" stroke-width="1.6"/><svg x="-6" y="-6" width="12" height="12" viewBox="0 0 24 24" color="' + shopData.color + '" fill="' + shopData.color + '">' + (Icons.PATHS[pic] || "") + "</svg></g>");
    });
    return parts;
  }

  /**
   * ひとつのお店の本体（やたい／おみせ）。
   * @param {Object} shopData SHOPS の1つ
   * @param {Object} shop お店
   * @param {number} stage 段階
   * @returns {string[]}
   */
  function body(shopData, shop, stage) {
    var parts = [];
    if (stage === 0) {
      parts.push('<rect x="50" y="36" width="5" height="50" fill="#a77b52"/><rect x="165" y="36" width="5" height="50" fill="#a77b52"/>');
      parts = parts.concat(awning(shopData, 36, 184, 26, 16));
      parts.push('<rect x="45" y="88" width="130" height="32" rx="6" fill="#fff" stroke="#d9c3a0" stroke-width="3"/><rect x="40" y="82" width="140" height="8" rx="3" fill="#c9935a"/>');
      parts.push('<circle cx="70" cy="124" r="11" fill="#6b5a52"/><circle cx="150" cy="124" r="11" fill="#6b5a52"/><circle cx="70" cy="124" r="4" fill="#fff"/><circle cx="150" cy="124" r="4" fill="#fff"/>');
      shop.goods.forEach(function (good, index) { parts.push(placeGood(good, 75 + index * 35, 70, 26), priceTag(shop, good, 84 + index * 35, 80)); });
      if (shop.goods.length) { parts = parts.concat(signBoard(shopData, shop, 110, 2, 70)); }
      return parts.concat(bunting(shopData, shop, 52, 168, 98));
    }
    var big = stage === 2;
    var left = big ? 12 : 30;
    var right = big ? 208 : 190;
    if (big) { parts.push('<path d="M4 50L110 8 216 50z" fill="' + shopData.color + '"/><path d="M20 50L110 15 200 50" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/>'); }
    parts.push('<rect x="' + left + '" y="52" width="' + (right - left) + '" height="76" fill="#fff" stroke="#d9c3a0" stroke-width="3"/>');
    parts = parts.concat(awning(shopData, left - 6, right + 6, 46, 14));
    parts.push('<rect x="' + (left + 10) + '" y="74" width="' + (big ? 104 : 94) + '" height="46" rx="4" fill="#f6efe2" stroke="#d9c3a0" stroke-width="2"/><rect x="' + (left + 10) + '" y="104" width="' + (big ? 104 : 94) + '" height="4" fill="#c9935a"/>');
    shop.goods.forEach(function (good, index) {
      var step = big ? 34 : 29;
      parts.push(placeGood(good, left + 28 + index * step, 92, 24), priceTag(shop, good, left + 36 + index * step, 112));
    });
    var doorX = big ? 134 : 146;
    parts.push(shop.open
      ? '<rect x="' + doorX + '" y="72" width="34" height="56" rx="3" fill="#fde9c9" stroke="#c9935a" stroke-width="2"/><path d="M' + doorX + ' 72l-10 4v48l10 4z" fill="#c9935a"/><rect x="' + (doorX + 4) + '" y="72" width="26" height="14" rx="2" fill="' + shopData.awning + '"/>'
      : '<rect x="' + doorX + '" y="72" width="34" height="56" rx="3" fill="#c9935a"/><circle cx="' + (doorX + 27) + '" cy="101" r="2.4" fill="#fff"/>');
    if (big) { parts.push('<rect x="174" y="76" width="26" height="26" rx="3" fill="#f6efe2" stroke="#d9c3a0" stroke-width="2"/><svg x="178" y="80" width="18" height="18" viewBox="0 0 24 24">' + Icons.GOODS_PATHS[shopData.sign] + "</svg>"); }
    parts = parts.concat(signBoard(shopData, shop, 110, big ? 22 : 24, big ? 84 : 76), bunting(shopData, shop, left - 2, right + 2, 62));
    return parts;
  }

  /**
   * 星で増える飾り：のぼり（ねだん）・ランプ（ならべる）・かご（しいれ）・屋根の金の星。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shopData SHOPS の1つ
   * @param {Object} shop お店
   * @param {number} stage 段階
   * @returns {string[]}
   */
  function luxury(lines, shopData, shop, stage) {
    var counts = Stars.luxuryCounts(lines, shop);
    var parts = [];
    [[7, "l"], [213, "r"]].slice(0, counts.nedan).forEach(function (flag) {
      var bx = flag[1] === "l" ? flag[0] + 2 : flag[0] - 16;
      parts.push('<rect x="' + (flag[0] - 1.5) + '" y="40" width="3" height="88" rx="1.5" fill="#a77b52"/><rect x="' + bx + '" y="46" width="14" height="40" rx="2" fill="' + shopData.color + '"/><path d="M' + bx + ' 86l7-5 7 5" fill="' + shopData.color + '"/><svg x="' + (bx + 1.5) + '" y="52" width="11" height="11" viewBox="0 0 24 24" color="#fff" fill="#fff">' + Icons.PATHS.star + '</svg><rect x="' + (bx + 3) + '" y="67" width="8" height="2.4" rx="1" fill="#fff" opacity=".8"/>');
    });
    var lampY = stage === 0 ? 42 : 60;
    var lampSets = stage === 0 ? [[62, 158], [62, 90, 130, 158]] : (stage === 2 ? [[24, 196], [24, 60, 160, 196]] : [[40, 180], [40, 70, 150, 180]]);
    if (counts.narabe) {
      lampSets[counts.narabe - 1].forEach(function (x) {
        parts.push('<path d="M' + x + " " + lampY + 'v5" stroke="#a77b52" stroke-width="1.4"/><circle cx="' + x + '" cy="' + (lampY + 10) + '" r="8" fill="#fff3b0" opacity=".7"/><path d="M' + (x - 4.5) + " " + (lampY + 5) + 'h9l-1.5 9h-6z" fill="#ffd54a" stroke="#c98a00" stroke-width="1.2"/>');
      });
    }
    var baseX = stage === 2 ? 12 : 30;
    var basketSets = stage === 0 ? [[110], [95, 125]] : [[baseX + 32], [baseX + 24, baseX + 58]];
    if (counts.shiire && shop.goods.length) {
      var top = stage === 0 ? 110 : 116;
      basketSets[counts.shiire - 1].forEach(function (x, index) {
        parts.push('<svg x="' + (x - 9) + '" y="' + top + '" width="18" height="18" viewBox="0 0 24 24">' + Icons.GOODS_PATHS[shop.goods[index % shop.goods.length]] + '</svg><path d="M' + (x - 13) + " " + (top + 14) + 'h26l-3 12h-20z" fill="#c9935a" stroke="#8a5a2b" stroke-width="1.4"/>');
      });
    }
    if (counts.goldRoof) {
      var gold = stage === 0 ? [60, 13] : (stage === 2 ? [110, 9] : [110, 13]);
      parts.push('<g transform="translate(' + gold[0] + " " + gold[1] + ')"><circle r="11" fill="#fff3b0" opacity=".8"/><svg x="-10" y="-10" width="20" height="20" viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.7 6.2.8-4.6 4.2 1.3 6.2L12 16.6l-5.6 3.1 1.3-6.2L3.1 9.3l6.2-.8z" fill="#f2bb1d" stroke="#a86a00" stroke-width="1.6" stroke-linejoin="round"/></svg></g>');
    }
    return parts;
  }

  /**
   * お店の絵の中身（SVGの中）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @param {number[]} gauges 調子（にこにこの数でおきゃくさんが増える）
   * @param {Object} [options] { stage（段階を上書き）, guests（おきゃくさんの数を上書き） }
   * @returns {string} SVGの中身
   */
  function shopInner(lines, shop, gauges, options) {
    var settings = options || {};
    var shopData = lines.SHOPS[shop.type];
    var stage = settings.stage !== undefined ? settings.stage : shop.stage;
    var parts = ['<rect x="0" y="128" width="220" height="22" rx="8" fill="#dcefc6"/>'];
    parts = parts.concat(body(shopData, shop, stage), luxury(lines, shopData, shop, stage));
    if (shop.friend) {
      var friendAt = stage === 0 ? [186, 70] : [204, 40];
      parts.push('<g transform="translate(' + friendAt[0] + " " + friendAt[1] + ')"><circle r="10" fill="#d5efe9" stroke="#0f766e" stroke-width="1.6"/><svg x="-7" y="-7" width="14" height="14" viewBox="0 0 24 24" color="#0f766e" fill="#0f766e">' + Icons.PATHS.hands + "</svg></g>");
    }
    var guests = settings.guests !== undefined ? settings.guests : Math.max(0, Math.min(MAX_GUESTS, gauges[1] - 1));
    GUEST_POSITIONS.slice(0, guests).forEach(function (point, index) {
      parts.push('<svg x="' + (point[0] - 9) + '" y="' + (point[1] - 12) + '" width="18" height="22" viewBox="0 0 40 48">' + Icons.guestInner(index) + "</svg>");
    });
    return parts.join("");
  }

  /**
   * svg タグつきのお店の絵。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @param {number[]} gauges 調子
   * @param {Object} [options] shopInner と同じ
   * @returns {string} SVG
   */
  function shopSvg(lines, shop, gauges, options) {
    return '<svg class="shop-svg" viewBox="0 0 ' + VIEW_WIDTH + " " + VIEW_HEIGHT + '" role="img" aria-label="' + lines.SHOPS[shop.type].name + '">' + shopInner(lines, shop, gauges, options) + "</svg>";
  }

  var api = { shopInner: shopInner, shopSvg: shopSvg, VIEW_WIDTH: VIEW_WIDTH, VIEW_HEIGHT: VIEW_HEIGHT };
  if (isNode) { module.exports = api; }
  else { root.ShopSvg = api; }
})(typeof window !== "undefined" ? window : globalThis);
