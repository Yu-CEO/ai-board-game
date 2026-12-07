/**
 * ending_view.js：おわりの画面。ゴール＋勝ち負けの1行 → 2つのお店と星 →「ほし くらべ」表 →「さっきの きろく」→ シール → シールちょう →「つぎは◯◯で…」。
 * 主な関数：showEnding
 * 勝ち負けは星だけでくらべる。シール・お店の絵は平らな絵（立体にしない）。共有・保存は「おとなの かたへ」の中だけ。
 * 使うファイル：app.js（PickResult・PlayRecord・StickerBook・ShopSvg・UiParts を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 「ほし くらべ」表（しいれ・ねだん・ならべる × あなた・となり。いちばん少ない所に色）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @returns {HTMLElement}
   */
  function compareTable(lines, race) {
    var table = root.DomHelper.create("table", "compare");
    var head = table.insertRow();
    ["", "あなた", "となり"].forEach(function (label) { head.insertCell().textContent = label; });
    lines.STAR_GAMES.forEach(function (key) {
      var row = table.insertRow();
      row.insertCell().textContent = lines.SQUARES[key].name;
      var mine = race.players[0].shop.stars[key] || 0;
      var rival = race.players[1].shop.stars[key] || 0;
      [mine, rival].forEach(function (value, side) {
        var cell = row.insertCell();
        cell.appendChild(root.UiParts.starsEl(value, lines.STAR_MAX));
        if (side === 0 && mine < rival) { cell.classList.add("least"); }
        if (side === 1 && rival < mine) { cell.classList.add("least"); }
      });
    });
    return table;
  }

  /**
   * シールの絵（平らなお店の絵・タイプ・名前）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player あなた
   * @param {string} typeKey タイプ
   * @returns {HTMLElement}
   */
  function stickerEl(lines, player, typeKey) {
    var create = root.DomHelper.create;
    var info = lines.ENDINGS[typeKey];
    var sticker = create("div", "sticker");
    sticker.style.setProperty("--sticker", info.color);
    sticker.style.setProperty("--sticker-soft", info.soft);
    sticker.innerHTML = root.ShopSvg.shopSvg(lines, player.shop, player.gauges, { stage: 2 });
    sticker.appendChild(create("b", "", root.PickResult.stickerName(lines, typeKey, player.shop.type)));
    return sticker;
  }

  /**
   * シールちょう（3種類のお店 × 5タイプ ＝ 15枠）。ひみつのタイプは、もらうまで「？」。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} book シールちょう
   * @returns {HTMLElement}
   */
  function bookEl(lines, book) {
    var create = root.DomHelper.create;
    var grid = create("div", "book");
    root.StickerBook.listSlots(lines, book).forEach(function (slot) {
      var cell = create("span", "slot-sticker" + (slot.filled ? " filled" : ""));
      var label = slot.filled || !slot.hidden ? lines.ENDINGS[slot.typeKey].name + " " + lines.SHOPS[slot.shopType].name : "？ ひみつ";
      cell.textContent = slot.filled ? label : (slot.hidden ? "？" : "・");
      cell.setAttribute("aria-label", label + (slot.filled ? "（もらった）" : "（まだ）"));
      grid.appendChild(cell);
    });
    return grid;
  }

  /**
   * さっきの きろく（同じお店の前の星と、いまの星）。
   * @param {Object} lines game_lines.js のデータ
   * @param {?Object} last 前の星
   * @param {Object} now いまの星
   * @returns {HTMLElement[]} 部品
   */
  function recordParts(lines, last, now) {
    var verdict = root.PlayRecord.compareWithLast(lines, last, now);
    var parts = [root.UiParts.lineEl("n-rec-" + verdict)];
    if (last) {
      var row = root.DomHelper.create("div", "record-row");
      var sum = function (stars) { return lines.STAR_GAMES.reduce(function (total, key) { return total + (stars[key] || 0); }, 0); };
      row.appendChild(root.DomHelper.create("small", "", "さっき"));
      row.appendChild(root.UiParts.starsEl(sum(last), lines.STAR_MAX * lines.STAR_GAMES.length));
      row.appendChild(root.DomHelper.create("small", "", "いま"));
      row.appendChild(root.UiParts.starsEl(sum(now), lines.STAR_MAX * lines.STAR_GAMES.length));
      parts.push(row);
    }
    return parts;
  }

  /**
   * おわりの画面を出す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {Object} memory { record（さっきの きろく）, book（シールちょう）, last（このお店の前の星）, levels（ミニゲームの段）, ups（今回上がったミニゲーム）}
   * @returns {Object} { typeKey, mateId }（共有に使う3つのうちの2つ）
   */
  function showEnding(lines, race, memory) {
    var create = root.DomHelper.create;
    var player = race.players[0];
    var result = root.PickResult.compareStars(lines, race);
    var typeKey = root.PickResult.pickType(lines, player.gauges);
    var mateId = root.PickResult.pickMate(lines, player.whos);
    var isNewSticker = root.StickerBook.addSticker(memory.book, player.shop.type, typeKey);
    var host = document.getElementById("ending");
    host.textContent = "";
    host.appendChild(create("h2", "", "ゴール！"));
    host.appendChild(root.UiParts.lineEl("n-sres-" + result.result));
    var rivalPlayer = race.players[1];
    var yourPicture = root.ShopSvg.shopSvg(lines, player.shop, player.gauges, { stage: 2 });
    var rivalPicture = root.ShopSvg.shopSvg(lines, rivalPlayer.shop, rivalPlayer.gauges, { stage: 2 });
    var pictures = create("div", "two-shops");
    pictures.innerHTML = yourPicture + rivalPicture;
    host.appendChild(pictures);
    host.appendChild(root.UiParts.lineEl("n-starcmp"));
    host.appendChild(compareTable(lines, race));
    host.appendChild(root.LevelView.endBox(lines, memory.levels, memory.ups));
    recordParts(lines, memory.last, player.shop.stars).forEach(function (part) { host.appendChild(part); });
    host.appendChild(stickerEl(lines, player, typeKey));
    host.appendChild(root.UiParts.lineEl(isNewSticker && lines.ENDINGS[typeKey].hidden ? "n-sticker-secret-new" : "n-sticker"));
    host.appendChild(create("h3", "", "シールちょう"));
    host.appendChild(bookEl(lines, memory.book));
    var aimKey = root.PickResult.findAimKey(lines, player.shop);
    host.appendChild(root.UiParts.lineEl("n-aim-" + aimKey));
    root.PlayRecord.remember(memory.record, player.shop.type, player.shop.stars);
    root.Voice.play("n-sres-" + result.result);
    return { typeKey: typeKey, shopType: player.shop.type, mateId: mateId };
  }

  root.EndingView = { showEnding: showEnding };
})(typeof window !== "undefined" ? window : globalThis);
