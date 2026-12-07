/**
 * shiire_view.js：★マス「しいれ」の画面（メモと同じ物をかごへ）。レベル2以上はかご（戻すときに押す）が出る。
 * 主な関数：playShiire
 * 計算は mini_shiire.js。星のメーター・結果・もういちどは work_view.js が受け持つ。
 * 使うファイル：work_view.js（MiniShiire・ShopState・UiParts・Voice・Icons・DomHelper を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * しいれのメモの絵（同じ物が2こあれば2こ並ぶ）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} state しいれの状態
   * @returns {HTMLElement}
   */
  function memoEl(lines, state) {
    var memo = root.DomHelper.create("div", "memo");
    memo.setAttribute("role", "img");
    memo.setAttribute("aria-label", "メモ：" + state.memo.map(function (id) { return lines.GOODS[id].name; }).join("、"));
    state.memo.forEach(function (good) {
      var item = root.DomHelper.create("span", "memo-item");
      item.dataset.good = good;
      item.innerHTML = root.Icons.goodsSvg(good);
      memo.appendChild(item);
    });
    return memo;
  }

  /**
   * しいれ：メモと同じ物をかごへ。レベル2以上は、同じ物を2こ買うことがあり、戻すときはかごを押す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @param {HTMLElement} host 表示場所
   * @param {function(): number} rng 乱数
   * @param {function(Object)} meterFor 挑戦に合わせてメーターを出す関数
   * @param {number} level 段
   * @returns {Promise<Object>} 終わった状態
   */
  function playShiire(lines, shop, host, rng, meterFor, level) {
    var state = root.MiniShiire.newShiire(lines, shop.type, rng, level);
    meterFor(state.attempt);
    var memo = memoEl(lines, state);
    var market = root.DomHelper.create("div", "market");
    root.UiParts.marketGoods(lines, shop).forEach(function (good) { market.appendChild(root.UiParts.goodsButton(lines, good)); });
    var basket = root.DomHelper.create("div", "basket");
    basket.hidden = level === 1;
    host.appendChild(root.UiParts.talkEl("t-shiire-memo"));
    host.appendChild(root.UiParts.lineEl("n-shiire-memo"));
    [memo, market, basket].forEach(function (part) { host.appendChild(part); });
    return new Promise(function (resolve) {
      var refresh = function () { markShiire(lines, state, memo, market, basket); };
      basket.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (button) { root.MiniShiire.removeFromBasket(state, Number(button.dataset.index)); refresh(); }
      });
      market.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) { return; }
        var result = root.MiniShiire.pressGood(state, button.dataset.good, root.UiParts.nowSeconds());
        if (result === "miss" || result === "enough") { nopeLine(host, result); }
        refresh();
        if (result === "done") {
          root.ShopState.doShiire(shop, state.basket);
          resolve(state);
        }
      });
    });
  }

  /**
   * しいれのまちがいの一言を出す（メモに無い物・もう足りている物）。
   * @param {HTMLElement} host 表示場所
   * @param {string} result "miss" か "enough"
   */
  function nopeLine(host, result) {
    var lineId = result === "miss" ? "n-shiire-nope" : "n-shiire-enough";
    host.appendChild(root.UiParts.lineEl(lineId));
    root.Voice.play(lineId);
  }

  /**
   * しいれの印を付け直す（売り場の「入った」・メモの「そろった」・かごの中身）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} state しいれの状態
   * @param {HTMLElement} memo メモ
   * @param {HTMLElement} market 売り場
   * @param {HTMLElement} basket かご（レベル2以上で見える）
   */
  function markShiire(lines, state, memo, market, basket) {
    var count = root.MiniShiire.countOf;
    Array.prototype.forEach.call(market.children, function (tile) {
      var good = tile.dataset.good;
      var need = count(state.memo, good);
      tile.classList.toggle("in", need > 0 && count(state.basket, good) >= need);
    });
    var seen = {};
    Array.prototype.forEach.call(memo.children, function (item) {
      var good = item.dataset.good;
      seen[good] = (seen[good] || 0) + 1;
      item.classList.toggle("got", seen[good] <= count(state.basket, good));
    });
    basket.textContent = "";
    state.basket.forEach(function (good, index) {
      var slot = root.UiParts.goodsButton(lines, good);
      slot.className = "basket-slot";
      slot.dataset.index = String(index);
      basket.appendChild(slot);
    });
  }

  root.ShiireView = { playShiire: playShiire };
})(typeof window !== "undefined" ? window : globalThis);
