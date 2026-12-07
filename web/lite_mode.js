/**
 * lite_mode.js：古いスマホ向けの「軽い表示」にするかの判定と、紙ふぶきの数。
 * 主な関数：shouldUseLite・confettiCount・applyLite
 * CPUのコアが2つ以下、またはメモリ2GB以下なら自動でオン。建物の揺れを止め、紙ふぶきを3分の1にする。
 * 使うファイル：app.js・curtain_view.js・tests/
 */
(function (root) {
  "use strict";

  var LITE_MAX_CORES = 2;       // これ以下のコア数は軽い表示にする
  var LITE_MAX_MEMORY_GB = 2;   // これ以下のメモリ（GB）は軽い表示にする
  var CONFETTI_FULL = 36;       // 紙ふぶきの数（ふつう）
  var CONFETTI_LITE_DIVISOR = 3;

  /**
   * 軽い表示にするか。
   * @param {{cores: (number|undefined), memoryGb: (number|undefined)}} device 端末の情報（分からない項目は undefined）
   * @returns {boolean}
   */
  function shouldUseLite(device) {
    var lowCores = typeof device.cores === "number" && device.cores <= LITE_MAX_CORES;
    var lowMemory = typeof device.memoryGb === "number" && device.memoryGb <= LITE_MAX_MEMORY_GB;
    return lowCores || lowMemory;
  }

  /**
   * 紙ふぶきの数。軽い表示なら3分の1。
   * @param {boolean} lite 軽い表示か
   * @returns {number}
   */
  function confettiCount(lite) { return lite ? Math.round(CONFETTI_FULL / CONFETTI_LITE_DIVISOR) : CONFETTI_FULL; }

  /**
   * ページに軽い表示を反映する（body に class を付ける）。ブラウザだけで使う。
   * @returns {boolean} 軽い表示にしたか
   */
  function applyLite() {
    var device = { cores: navigator.hardwareConcurrency, memoryGb: navigator.deviceMemory };
    var lite = shouldUseLite(device);
    document.body.classList.toggle("lite", lite);
    return lite;
  }

  var api = { shouldUseLite: shouldUseLite, confettiCount: confettiCount, applyLite: applyLite, CONFETTI_FULL: CONFETTI_FULL };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.LiteMode = api; }
})(typeof window !== "undefined" ? window : globalThis);
