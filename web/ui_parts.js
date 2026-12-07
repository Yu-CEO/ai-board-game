/**
 * ui_parts.js：画面の小さな部品（声つきの1行・なかまの吹き出し・調子の増減・星の並び・「つぎへ」ボタン）。
 * 主な関数：nowSeconds・goodsButton・marketGoods・lineEl・talkEl・changeEl・starsEl・waitForButton・eventHost・showInEvent
 * 画面の文は say_lines.js の文をそのまま出す（声の文と同じ）。文字は textContent で入れるので、タグが混ざっても動かない。
 * 使うファイル：topic_view.js・work_view.js・small_game_view.js・ending_view.js・app.js
 */
(function (root) {
  "use strict";

  /**
   * 声つきの1行（文＋スピーカーのボタン）。
   * @param {string} lineId 声の行のid
   * @returns {HTMLElement}
   */
  function lineEl(lineId) {
    var create = root.DomHelper.create;
    var box = create("div", "line");
    box.appendChild(create("p", "", root.Voice.textOf(lineId)));
    box.appendChild(speakerButton(lineId));
    return box;
  }

  /**
   * スピーカーのボタン（押すとその行の声が鳴る）。
   * @param {string} lineId 声の行のid
   * @returns {HTMLElement}
   */
  function speakerButton(lineId) {
    var button = root.DomHelper.create("button", "say");
    button.type = "button";
    button.setAttribute("aria-label", "よみあげる");
    button.innerHTML = root.Icons.svg("speaker");
    button.addEventListener("click", function () { root.Voice.play(lineId); });
    return button;
  }

  /**
   * なかま（または進行役）の吹き出し。
   * @param {string} lineId 声の行のid（話し手は say_lines.js の speaker）
   * @returns {HTMLElement}
   */
  function talkEl(lineId) {
    var create = root.DomHelper.create;
    var lines = root.GameLines;
    var speakerId = root.SayLines.SAY_LINES.filter(function (line) { return line.id === lineId; })[0].speaker;
    var speaker = lines.NAKAMA[speakerId] || lines.SECRETARY;
    var talk = create("div", "talk");
    var bubble = create("div", "bubble");
    bubble.appendChild(create("small", "", speaker.name));
    bubble.appendChild(document.createTextNode(root.Voice.textOf(lineId)));
    talk.appendChild(root.FaceView.createFace(speakerId));
    talk.appendChild(bubble);
    talk.appendChild(speakerButton(lineId));
    return talk;
  }

  /**
   * 調子の増減（色＋三角＋文字。数字は出さない）。
   * @param {Object} lines game_lines.js のデータ
   * @param {number[]} delta 実際に変わった数
   * @returns {HTMLElement}
   */
  function changeEl(lines, delta) {
    var create = root.DomHelper.create;
    var box = create("div", "change");
    delta.forEach(function (value, index) {
      if (!value) { return; }
      var gauge = lines.GAUGES[index];
      var chip = create("span", "chip " + (value > 0 ? "up" : "down"));
      chip.innerHTML = root.Icons.svg(gauge.icon) + root.Icons.svg(value > 0 ? "up" : "down");
      var word = value > 0 ? (value > 1 ? "いっぱい ふえた" : "ふえた") : (value < -1 ? "いっぱい へった" : "へった");
      chip.appendChild(document.createTextNode(gauge.name + "が " + word));
      box.appendChild(chip);
    });
    if (!box.children.length) { box.appendChild(create("span", "chip", "かわらなかったよ")); }
    return box;
  }

  /**
   * 星の並び（もらった星は金・まだは点線）。
   * @param {number} count もらった星
   * @param {number} max 並べる数
   * @returns {HTMLElement}
   */
  function starsEl(count, max) {
    var stars = root.DomHelper.create("span", "stars");
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", "ほし " + count + "こ");
    var html = "";
    for (var index = 0; index < max; index += 1) { html += root.Icons.starSvg(index < count); }
    stars.innerHTML = html;
    return stars;
  }

  /**
   * いまの秒数。
   * @returns {number}
   */
  function nowSeconds() { return performance.now() / 1000; }

  /**
   * 品物のボタンを作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} good 品物のid
   * @returns {HTMLElement}
   */
  function goodsButton(lines, good) {
    var button = root.DomHelper.create("button", "goods-tile");
    button.type = "button";
    button.dataset.good = good;
    button.innerHTML = root.Icons.goodsSvg(good);
    button.appendChild(root.DomHelper.create("b", "", lines.GOODS[good].name));
    return button;
  }

  /**
   * 売り場に並べる品物の一覧（しいれ済みの物を先に、残りの品物をあとに）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @returns {string[]} 品物のid
   */
  function marketGoods(lines, shop) {
    var rest = lines.SHOPS[shop.type].goods.filter(function (id) { return shop.goods.indexOf(id) < 0; });
    return shop.goods.concat(rest);
  }

  /**
   * ボタンを置いて、押されるまで待つ（画面で目立つ主ボタンはいつも1つ）。
   * @param {HTMLElement} host 置く場所
   * @param {string} label 文字
   * @returns {Promise<void>}
   */
  function waitForButton(host, label) {
    return new Promise(function (resolve) {
      var button = root.DomHelper.create("button", "btn main", label);
      button.type = "button";
      button.addEventListener("click", function () { button.remove(); resolve(); });
      host.appendChild(button);
    });
  }

  /**
   * 出来事の表示場所。
   * @returns {HTMLElement}
   */
  function eventHost() { return document.getElementById("event"); }

  /**
   * 出来事の表示場所を空にして、部品を入れる。
   * @param {HTMLElement[]} parts 入れる部品
   * @returns {HTMLElement} 表示場所
   */
  function showInEvent(parts) {
    var host = eventHost();
    host.textContent = "";
    parts.forEach(function (part) { host.appendChild(part); });
    host.hidden = false;
    return host;
  }

  root.UiParts = { nowSeconds: nowSeconds, goodsButton: goodsButton, marketGoods: marketGoods, lineEl: lineEl, talkEl: talkEl, changeEl: changeEl, starsEl: starsEl,
    waitForButton: waitForButton, eventHost: eventHost, showInEvent: showInEvent };
})(typeof window !== "undefined" ? window : globalThis);
