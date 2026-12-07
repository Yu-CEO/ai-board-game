/**
 * hud_view.js：すごろく画面の上の表示（調子3つ）と、下の「旅の小さな地図」。
 * 主な関数：renderGauges・renderTrip
 * 調子は 絵＋色＋数（点の数）で表す。地図は19マスの点で、★マスは大きい点＋星の印（色だけでなく形でも分かる）。
 * 使うファイル：app.js（Icons・DomHelper を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 調子3つを描き直す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player あなた
   * @param {?number[]} changed 増減（あれば、動いた調子を弾ませる）
   */
  function renderGauges(lines, player, changed) {
    var box = document.getElementById("gauges");
    box.textContent = "";
    lines.GAUGES.forEach(function (gauge, index) {
      var item = root.DomHelper.create("div", "gauge " + gauge.key + (changed && changed[index] ? " bump" : ""));
      var icons = root.DomHelper.create("div", "g-icons");
      for (var step = 1; step <= lines.MAX_VALUE; step += 1) {
        var mark = root.DomHelper.create("span", step <= player.gauges[index] ? "on" : "");
        mark.innerHTML = root.Icons.svg(gauge.icon);
        icons.appendChild(mark);
      }
      item.appendChild(icons);
      item.appendChild(root.DomHelper.create("span", "g-name", gauge.name));
      item.setAttribute("aria-label", gauge.name + " " + player.gauges[index]);
      box.appendChild(item);
    });
  }

  /**
   * 旅の小さな地図を描き直す（あなたの場所・となりの場所・★マス）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   */
  function renderTrip(lines, race) {
    var list = document.getElementById("trip");
    list.textContent = "";
    lines.BOARD.forEach(function (type, index) {
      var dot = root.DomHelper.create("li", "trip-dot" + (lines.SQUARES[type].stop ? " stop" : ""));
      if (lines.SQUARES[type].stop) { dot.textContent = "★"; }
      if (race.players[0].position === index) { dot.classList.add("you"); dot.setAttribute("aria-label", "あなた"); }
      if (race.players[1].position === index) { dot.classList.add("rival"); }
      list.appendChild(dot);
    });
  }

  root.HudView = { renderGauges: renderGauges, renderTrip: renderTrip };
})(typeof window !== "undefined" ? window : globalThis);
