/**
 * start_view.js：はじめの画面（お店・となりの強さの選び方・ルールの文・さっきの きろく・レベルの並び）。
 * 主な関数：build
 * 画面の流れは app.js。ここは「はじめ」の絵と選ぶボタンだけ。
 * 使うファイル：app.js（ShopState・ShopSvg・Icons・UiParts・LevelView・PlayRecord・Voice・DomHelper を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 選ぶボタンの並び（お店・強さ）を作る。選んだものには色だけでなくチェックの形も付く。
   * @param {string} hostId 入れる場所のid
   * @param {Object[]} items [{ key, label, sub, svg, line }]
   * @param {string} current いま選んでいるもの
   * @param {function(string)} onPick 選んだとき
   */
  function buildPicker(hostId, items, current, onPick) {
    var host = document.getElementById(hostId);
    host.textContent = "";
    items.forEach(function (item) {
      var button = root.DomHelper.create("button", "pick" + (item.key === current ? " on" : ""));
      button.type = "button";
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(item.key === current));
      button.innerHTML = item.svg || "";
      button.appendChild(root.DomHelper.create("b", "", item.label));
      if (item.sub) { button.appendChild(root.DomHelper.create("small", "", item.sub)); }
      button.addEventListener("click", function () {
        onPick(item.key);
        root.Voice.play(item.line);
        buildPicker(hostId, items, item.key, onPick);
      });
      host.appendChild(button);
    });
  }

  /**
   * はじめの画面を作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} choice いま選んでいるお店と強さ（書きかえる）
   * @param {Object} memory { record, levels }
   * @param {function(): void} rebuild お店を選び直したときに呼ぶ（画面を作り直す）
   */
  function build(lines, choice, memory, rebuild) {
    var art = document.getElementById("start-art");
    var shopInfo = function (type, stage) {
      var shop = root.ShopState.newShop(type);
      shop.stage = stage;
      return root.ShopSvg.shopSvg(lines, shop, [lines.START_VALUE, lines.START_VALUE, lines.START_VALUE], { stage: stage, guests: 0 });
    };
    art.innerHTML = shopInfo(choice.shop, 0) + '<span class="arrow" aria-hidden="true">→</span>' + shopInfo(choice.shop, 2);
    var shopItems = Object.keys(lines.SHOPS).map(function (type) {
      return { key: type, label: lines.SHOPS[type].name, svg: root.Icons.goodsSvg(lines.SHOPS[type].sign), line: "n-shop-" + type };
    });
    var levelItems = Object.keys(lines.RIVAL.levels).map(function (level) {
      return { key: level, label: lines.RIVAL.levels[level].name, sub: lines.RIVAL.levels[level].sub, line: "n-level-" + level };
    });
    buildPicker("shop-picker", shopItems, choice.shop, function (key) { choice.shop = key; rebuild(); });
    buildPicker("level-picker", levelItems, choice.level, function (key) { choice.level = key; });
    var rules = document.getElementById("rule-lines");
    rules.textContent = "";
    ["n-star-rule", "n-starcmp"].forEach(function (id) { rules.appendChild(root.UiParts.lineEl(id)); });
    var lineHost = document.getElementById("line-start");
    lineHost.textContent = "";
    lineHost.appendChild(root.UiParts.lineEl("n-start"));
    showLastRecord(lines, choice, memory);
    root.LevelView.startRow(lines, memory.levels, document.getElementById("start-levels"));
  }

  /**
   * 同じお店で遊んだことがあれば、題名の下に「さっきの きろく」（星9つの並び）を出す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} choice いま選んでいるお店と強さ
   * @param {Object} memory { record }
   */
  function showLastRecord(lines, choice, memory) {
    var box = document.getElementById("last-record");
    var last = root.PlayRecord.findLast(memory.record, choice.shop);
    box.hidden = !last;
    box.textContent = "";
    if (!last) { return; }
    var total = lines.STAR_GAMES.reduce(function (sum, key) { return sum + (last[key] || 0); }, 0);
    box.appendChild(root.DomHelper.create("small", "", "さっきの きろく"));
    box.appendChild(root.UiParts.starsEl(total, lines.STAR_MAX * lines.STAR_GAMES.length));
  }

  root.StartView = { build: build };
})(typeof window !== "undefined" ? window : globalThis);
