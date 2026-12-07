/**
 * throw_input.js：サイコロのボタンの「押している間に振る・離して投げる」の入力のつなぎ方（画面の演出には触れない）。
 * 主な関数：wireThrowInput
 * 長押し（押す→離す）・1回押すだけ・Enter・Space・読み上げソフトのクリック・指がボタンから外れたとき、どれでも1回だけ投げる。
 * 使うファイル：dice_throw.js・tests/
 */
(function (root) {
  "use strict";

  /**
   * 指がボタンから外れても pointerup が届くよう、ポインターをボタンにつかませる（できないブラウザでは何もしない）。
   * @param {Object} button ボタン
   * @param {Object} event pointerdown のイベント
   */
  function capturePointer(button, event) {
    if (!button.setPointerCapture) { return; }
    try {
      button.setPointerCapture(event.pointerId);
    } catch (error) {
      // 古いブラウザでは失敗する。外れたときは pointercancel で投げるので、何もしない
    }
  }

  /**
   * ボタンに入力を結びつける。
   * @param {Object} button addEventListener を持つボタン（本物でもテスト用の偽物でもよい）
   * @param {{hold: function, release: function, isIdle: function}} actions 押しはじめ・離したとき・待っている状態か
   */
  function wireThrowInput(button, actions) {
    var isThrowKey = function (event) { return event.key === "Enter" || event.key === " "; };
    button.addEventListener("pointerdown", function (event) {
      if (event.button > 0) { return; }
      capturePointer(button, event);
      actions.hold();
    });
    button.addEventListener("pointerup", actions.release);
    button.addEventListener("pointercancel", actions.release);   // 指がそれても投げる（失敗にしない）
    button.addEventListener("keydown", function (event) {
      if (!isThrowKey(event)) { return; }
      event.preventDefault();
      if (!event.repeat) { actions.hold(); }
    });
    button.addEventListener("keyup", function (event) {
      if (!isThrowKey(event)) { return; }
      event.preventDefault();
      actions.release();
    });
    button.addEventListener("click", function () { if (actions.isIdle()) { actions.release(); } });
    button.addEventListener("contextmenu", function (event) { event.preventDefault(); });
  }

  var api = { wireThrowInput: wireThrowInput };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.ThrowInput = api; }
})(typeof window !== "undefined" ? window : globalThis);
