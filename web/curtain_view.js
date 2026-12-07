/**
 * curtain_view.js：幕の演出。★マスの緑の幕（約1.7秒・1回の遊びで最初の1回だけ）とゴールの赤い幕＋紙ふぶき（約2.3秒・毎回）。
 * 主な関数：showCurtain
 * 出すかどうかは race.js の claimCurtain が決める。ここは出すだけ。動きを減らす設定のときは幕を出さない。
 * 使うファイル：app.js（stage3d.css・Sound・DomHelper・LiteMode・Icons を先に読み込む）
 */
(function (root) {
  "use strict";

  var STOP_CURTAIN_MS = 1700;   // ★マスの幕（約1.7秒）
  var GOAL_CURTAIN_MS = 2300;   // ゴールの幕（約2.3秒）
  var CONFETTI_COLORS = ["#f2bb1d", "#e2445f", "#5aa85a", "#2f6db0", "#b48ae0"];

  /**
   * 紙ふぶきを降らせる（軽い表示なら数が3分の1）。
   * @param {HTMLElement} curtain 幕の要素
   */
  function addConfetti(curtain) {
    var count = root.LiteMode.confettiCount(document.body.classList.contains("lite"));
    for (var index = 0; index < count; index += 1) {
      var piece = root.DomHelper.create("i", "confetti");
      piece.style.left = ((index * 37) % 100) + "%";
      piece.style.background = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
      piece.style.animationDelay = ((index % 9) * 0.12) + "s";
      curtain.appendChild(piece);
    }
  }

  /**
   * 幕を出して、終わるまで待つ。
   * @param {string} kind "stop"（緑）か "goal"（赤）。空文字なら何もしない
   * @param {Object} content { icon（絵柄）, title（マスの名前）, line（声の行のid）}
   * @returns {Promise<void>} 幕が開いたら進む
   */
  async function showCurtain(kind, content) {
    if (!kind || root.DomHelper.isReducedMotion()) { return; }
    var host = document.getElementById("curtain");
    host.className = "curtain show " + kind;
    host.innerHTML = '<div class="curtain-half left"></div><div class="curtain-half right"></div><div class="curtain-card"></div>';
    var card = host.querySelector(".curtain-card");
    card.innerHTML = root.Icons.svg(content.icon);
    card.appendChild(root.DomHelper.create("b", "", content.title));
    host.hidden = false;
    if (kind === "goal") { addConfetti(host); }
    root.Sound.effects.fanfare();
    root.Voice.play(content.line);
    await root.DomHelper.wait(kind === "goal" ? GOAL_CURTAIN_MS : STOP_CURTAIN_MS);
    host.hidden = true;
    host.className = "curtain";
  }

  root.CurtainView = { showCurtain: showCurtain };
})(typeof window !== "undefined" ? window : globalThis);
