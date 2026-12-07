/**
 * face_view.js：なかま・進行役の顔（丸く切り抜いた絵）を作る。
 * 主な関数：createFace
 * 絵が読み込めないときは、色の丸と頭文字に切り替える（絵が無くても遊べる）。
 * 使うファイル：app.js・topic_view.js・ending_view.js（DomHelper と GameLines を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 顔の丸を作る。
   * @param {string} characterId なかまのid（NAKAMA のキー）。無ければ進行役
   * @returns {HTMLElement} 顔の要素
   */
  function createFace(characterId) {
    var lines = root.GameLines;
    var character = lines.NAKAMA[characterId] || lines.SECRETARY;
    var face = root.DomHelper.create("span", "face");
    face.style.setProperty("--fc", character.color);
    var image = new Image();
    image.alt = "";
    image.src = character.img;
    image.addEventListener("error", function () {
      face.classList.add("noimg");
      face.textContent = character.name.charAt(0);
    });
    face.appendChild(image);
    return face;
  }

  root.FaceView = { createFace: createFace };
})(typeof window !== "undefined" ? window : globalThis);
