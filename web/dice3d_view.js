/**
 * dice3d_view.js：立体のサイコロ（目は1〜3・向かい合う面が同じ目）と、主ボタンの出し入れ。
 * 主な関数：buildDice・rollTo・setButtonState
 * 跳ねて回り、出た目の面で止まる（約1秒）。動きを減らす設定のときは、回さずに出た目だけを出す。
 * 使うファイル：app.js（stage3d.css・Icons・Sound・DomHelper を先に読み込む）
 */
(function (root) {
  "use strict";

  var ROLL_MS = 1000;   // 転がる時間（約1秒）
  // 出た目を上（手前）に向ける回転 [x度, y度]。向かい合う面が同じ目なので、1・2・3 の3面だけ用意すればよい
  var FACE_TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0] };
  // 立方体の6面の置き方（目 → 面の向き）
  var FACE_PLACE = [[1, "rotateY(0deg)"], [1, "rotateY(180deg)"], [2, "rotateY(90deg)"], [2, "rotateY(-90deg)"], [3, "rotateX(90deg)"], [3, "rotateX(-90deg)"]];

  var cube = null;

  /**
   * サイコロを作る。
   * @param {HTMLElement} host 入れる要素
   */
  function buildDice(host) {
    var create = root.DomHelper.create;
    host.textContent = "";
    var scene = create("div", "dice-scene");
    cube = create("div", "dice-cube");
    FACE_PLACE.forEach(function (place) {
      var face = create("div", "dice-face");
      face.style.transform = place[1] + " translateZ(var(--half))";
      face.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + dots(place[0]) + "</svg>";
      cube.appendChild(face);
    });
    scene.appendChild(cube);
    host.appendChild(scene);
    turnTo(1);
  }

  /**
   * 目の点（1〜3）の絵。
   * @param {number} count 目
   * @returns {string} 点の絵（SVGの中身）
   */
  function dots(count) {
    var positions = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6, 6], [12, 12], [18, 18]] }[count];
    return positions.map(function (point) { return '<circle cx="' + point[0] + '" cy="' + point[1] + '" r="2.6" fill="currentColor"/>'; }).join("");
  }

  /**
   * 出た目の面を向ける。
   * @param {number} count 目（1〜3）
   */
  function turnTo(count) {
    var turn = FACE_TURN[count];
    cube.style.transform = "rotateX(" + turn[0] + "deg) rotateY(" + turn[1] + "deg)";
  }

  /**
   * サイコロを転がして、出た目で止める。
   * @param {number} count 出る目（1〜3）
   * @returns {Promise<void>} 止まったら進む
   */
  async function rollTo(count) {
    if (!root.DomHelper.isReducedMotion()) {
      cube.classList.add("rolling");
      root.Sound.effects.roll();
      cube.style.transform = "rotateX(" + (720 + FACE_TURN[count][0]) + "deg) rotateY(" + (720 + FACE_TURN[count][1]) + "deg)";
      await root.DomHelper.wait(ROLL_MS);
      cube.classList.remove("rolling");
    }
    turnTo(count);
  }

  /**
   * 主ボタンの出し入れ（押すものはいつも1つ）。カードや出来事を見ているあいだはサイコロを押せない。
   * @param {HTMLElement} button サイコロのボタン
   * @param {boolean} enabled 押せるか
   */
  function setButtonState(button, enabled) {
    button.disabled = !enabled;
    button.setAttribute("aria-disabled", String(!enabled));
  }

  root.Dice3dView = { buildDice: buildDice, rollTo: rollTo, showFace: turnTo, setButtonState: setButtonState };
})(typeof window !== "undefined" ? window : globalThis);
