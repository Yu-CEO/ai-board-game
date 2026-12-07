/**
 * level_view.js：ミニゲームの「レベル」の見せ方（バッジ・「あがったよ！」・おわりの箱・はじめの段）。
 * 主な関数：badgeEl・headEl・endBox・startRow
 * 段の計算は levels.js。ここは絵と文だけ。「あがったよ！」は、その段で初めて遊ぶときに1回だけ出す（ページを開いているあいだだけ覚える）。
 * 使うファイル：work_view.js・ending_view.js・app.js（Levels・UiParts・DomHelper・Voice・Sound を先に読み込む）
 */
(function (root) {
  "use strict";

  // 「あがったよ！」を見せた段の目印（"shiire2" など）。ページを閉じると消える
  var seen = {};

  /**
   * 「レベル●●○」のバッジ。
   * @param {Object} lines game_lines.js のデータ
   * @param {number} level 段
   * @returns {HTMLElement}
   */
  function badgeEl(lines, level) {
    var badge = root.DomHelper.create("span", "lv-badge", "レベル");
    badge.setAttribute("role", "img");
    badge.setAttribute("aria-label", "レベル" + level);
    for (var index = 1; index <= lines.LEVELS.max; index += 1) {
      badge.appendChild(root.DomHelper.create("i", index <= level ? "on" : ""));
    }
    return badge;
  }

  /**
   * ミニゲームの始めに出す、バッジと「レベル○に あがったよ！」。レベル1は何も出さない。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} key ミニゲーム
   * @param {number} level 段
   * @returns {?HTMLElement} 出す物（レベル1ならnull）
   */
  function headEl(lines, key, level) {
    if (level <= 1) { return null; }
    var head = root.DomHelper.create("div", "lv-head");
    head.appendChild(badgeEl(lines, level));
    var mark = key + level;
    if (seen[mark]) { return head; }
    seen[mark] = true;
    var box = root.DomHelper.create("div", "lv-up");
    box.appendChild(root.UiParts.lineEl("n-lv-up-" + level));
    box.appendChild(root.UiParts.lineEl("n-lv-" + key));
    head.appendChild(box);
    root.Sound.effects.sparkle();
    root.Voice.play("n-lv-up-" + level);
    return head;
  }

  /**
   * おわりの画面の「レベル」の箱（しいれ・ねだん・ならべる × いまの段。上がった物に「アップ」）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} levels いまの段
   * @param {string[]} ups 今回上がったミニゲーム
   * @returns {HTMLElement}
   */
  function endBox(lines, levels, ups) {
    var box = root.DomHelper.create("div", "lv-box");
    box.appendChild(root.UiParts.lineEl(ups.length ? "n-lv-end" : "n-lv-end-none"));
    var rows = root.DomHelper.create("div", "rows");
    lines.LEVELS.keys.forEach(function (key) {
      var row = root.DomHelper.create("div", "", lines.SQUARES[key].name);
      if (ups.indexOf(key) >= 0) { row.appendChild(root.DomHelper.create("span", "up", "アップ")); }
      row.appendChild(badgeEl(lines, levels[key]));
      rows.appendChild(row);
    });
    box.appendChild(rows);
    return box;
  }

  /**
   * はじめの画面の段の並び。レベル2以上のミニゲームがあるときだけ見せる。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} levels いまの段
   * @param {HTMLElement} box 出す場所
   */
  function startRow(lines, levels, box) {
    var raised = lines.LEVELS.keys.some(function (key) { return levels[key] > 1; });
    box.hidden = !raised;
    box.textContent = "";
    if (!raised) { return; }
    lines.LEVELS.keys.forEach(function (key) {
      var item = root.DomHelper.create("span", "lv-item", lines.SQUARES[key].name);
      item.appendChild(badgeEl(lines, levels[key]));
      box.appendChild(item);
    });
  }

  root.LevelView = { badgeEl: badgeEl, headEl: headEl, endBox: endBox, startRow: startRow };
})(typeof window !== "undefined" ? window : globalThis);
