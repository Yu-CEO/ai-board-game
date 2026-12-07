/**
 * shop3d_view.js：上に固定する立体の「わたしの おみせ」（やたい → ちいさなおみせ → おおきなおみせ＋星で階が増える）。
 * 主な関数：renderShop3d
 * 平らなお店の絵（shop_svg.js）を立体の舞台に立て、星の合計 3・6・9個で1・2・3階を積み上げる。ゆっくり揺れる（軽い表示・動きを減らす設定では揺れない）。
 * 使うファイル：app.js（stage3d.css・ShopSvg・Stars を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 立体のお店を描き直す。
   * @param {HTMLElement} host 入れる要素
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player プレイヤー（shop と gauges を使う）
   */
  function renderShop3d(host, lines, player) {
    var floors = root.Stars.buildingFloors(lines, player.shop);
    var shopData = lines.SHOPS[player.shop.type];
    host.textContent = "";
    var scene = root.DomHelper.create("div", "shop3d-scene");
    var sway = root.DomHelper.create("div", "shop3d-sway");
    for (var level = floors; level >= 1; level -= 1) {
      var floor = root.DomHelper.create("div", "shop3d-floor");
      floor.style.setProperty("--floor-color", shopData.awning);
      floor.style.setProperty("--level", String(level));
      sway.appendChild(floor);
    }
    var front = root.DomHelper.create("div", "shop3d-front");
    front.innerHTML = root.ShopSvg.shopSvg(lines, player.shop, player.gauges);
    sway.appendChild(front);
    scene.appendChild(sway);
    host.appendChild(scene);
    host.setAttribute("aria-label", "わたしの おみせ：" + shopData.name + "（" + floors + "かい）");
  }

  root.Shop3dView = { renderShop3d: renderShop3d };
})(typeof window !== "undefined" ? window : globalThis);
