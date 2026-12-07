/**
 * roll_control.js：サイコロのボタンのつなぎ方。「投げるサイコロ」（dice_throw.js）か、小さなサイコロの転がし（dice3d_view.js）かを決める。
 * 主な関数：canThrow・wire・rivalThrower
 * 動きを減らす設定・軽い表示・古いブラウザ（Web Animations が無い）では、今までの小さなサイコロのまま。
 * 使うファイル：app.js（DiceThrow・DomHelper・Voice・Sound を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 投げるサイコロを使ってよいか。
   * @returns {boolean}
   */
  function canThrow() {
    var reduced = root.DomHelper.isReducedMotion();
    var lite = document.body.classList.contains("lite");
    return !reduced && !lite && "animate" in Element.prototype;
  }

  /**
   * ボタンを結びつける。投げられるなら「押している間に振る・離して投げる」（1回押す・Enter・Space でも投げる）、そうでなければクリックで転がす。
   * @param {HTMLElement} button サイコロのボタン
   * @param {{pick: function(): number, onRoll: function(number=)}} options 目を決める関数・目が決まったあとの進め方
   */
  function wire(button, options) {
    if (!canThrow()) {
      button.addEventListener("click", function () { options.onRoll(); });
      return;
    }
    root.DiceThrow.setup({
      pick: options.pick,
      sound: function (name, step) { root.Sound.effects[name](step); },
      say: function (count) { root.Voice.play("n-num-" + count); },
      stage: function () { return document.getElementById("board"); }
    });
    button.setAttribute("aria-label", "サイコロを ふる。おしている あいだ ふって、はなすと なげる");
    root.DiceThrow.attach(button, options.onRoll);
  }

  /**
   * となりのサイコロを投げて見せる関数（投げない設定なら null）。
   * @returns {?function(number): Promise<void>}
   */
  function rivalThrower() { return canThrow() ? root.DiceThrow.auto : null; }

  root.RollControl = { canThrow: canThrow, wire: wire, rivalThrower: rivalThrower };
})(typeof window !== "undefined" ? window : globalThis);
