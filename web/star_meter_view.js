/**
 * star_meter_view.js：ミニゲーム中の「ほしメーター」（金の星3つ）と、星の結果の画面。
 * 主な関数：createMeter・showStarResult
 * 遅くなる・まちがえると星が1.2秒かけて薄くなる。時計・点滅・急がせる音や声は出さない。
 * 使うファイル：work_view.js（Stars・UiParts・Voice・Sound を先に読み込む）
 */
(function (root) {
  "use strict";

  var METER_TICK_MS = 250;   // 星の数を見直す間隔（ゆっくりでよい。急がせない）

  /**
   * ほしメーターを作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} attempt 挑戦の記録
   * @param {function(): number} nowSeconds いまの秒数を返す関数
   * @returns {{el: HTMLElement, stop: function}} 要素と、止める関数
   */
  function createMeter(lines, attempt, nowSeconds) {
    var meter = root.DomHelper.create("div", "star-meter");
    var update = function () {
      var current = root.Stars.meterStars(lines, attempt, nowSeconds());
      meter.textContent = "";
      meter.appendChild(root.UiParts.starsEl(current, lines.STAR_MAX));
    };
    update();
    var timer = setInterval(update, METER_TICK_MS);
    return { el: meter, stop: function () { clearInterval(timer); update(); } };
  }

  /**
   * 星の結果を出す（星 → 声 → 増えたら「さっきより…」→ 豪華になったら一言）。
   * @param {Object} lines game_lines.js のデータ
   * @param {HTMLElement} host 出す場所
   * @param {Object} outcome Stars.submitStars の結果
   * @param {boolean} gotLuxury お店が豪華になったか
   */
  function showStarResult(lines, host, outcome, gotLuxury) {
    var create = root.DomHelper.create;
    var box = create("div", "star-result");
    box.appendChild(root.UiParts.starsEl(outcome.stars, lines.STAR_MAX));
    var lineId = "n-star-" + outcome.stars;
    box.appendChild(root.UiParts.lineEl(lineId));
    if (outcome.stars === lines.STAR_MAX) {
      box.appendChild(root.UiParts.lineEl(outcome.level < lines.LEVELS.max ? "n-lv-next" : "n-lv-max"));
    }
    if (outcome.improved) { box.appendChild(root.UiParts.lineEl("n-star-best")); }
    if (gotLuxury) { box.appendChild(root.UiParts.lineEl("n-star-lux")); }
    host.appendChild(box);
    root.Sound.effects.sparkle();
    root.Voice.play(lineId);   // 字が読めない子が結果を知るため、星の結果の声は自動で鳴らす
  }

  root.StarMeterView = { createMeter: createMeter, showStarResult: showStarResult };
})(typeof window !== "undefined" ? window : globalThis);
