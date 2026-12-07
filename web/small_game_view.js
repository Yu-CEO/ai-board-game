/**
 * small_game_view.js：星の付かない2つの遊び「かぞえよう」「オープン」の画面。
 * 主な関数：playCount・playOpen
 * かぞえよう：違う数を押したら、いっしょに1から数え直す。オープン：違う物を渡すと、正しい品物に点線の印が付く。どちらも失敗で止まらない。
 * 計算は mini_count.js・mini_open.js。
 * 使うファイル：app.js（UiParts・Icons・Voice を先に読み込む）
 */
(function (root) {
  "use strict";

  var COUNT_STEP_MS = 750;   // いっしょに数える1つあたりの間隔（約0.75秒。ゆっくり数えるため）

  /**
   * コインを1つずつ「いち・に・さん」と数える。
   * @param {HTMLElement[]} coins コインの要素
   * @returns {Promise<void>}
   */
  async function countAloud(coins) {
    for (var index = 0; index < coins.length; index += 1) {
      coins[index].classList.add("counted");
      coins[index].querySelector(".cnt").textContent = String(index + 1);
      root.Voice.play("n-num-" + (index + 1));
      await root.DomHelper.wait(COUNT_STEP_MS);
    }
  }

  /**
   * かぞえようを行う。数字は「コインの数」を横に並べて出す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態（あなたの調子にごほうびが付く）
   * @param {function(): number} rng 乱数
   * @returns {Promise<void>}
   */
  async function playCount(lines, race, rng) {
    var create = root.DomHelper.create;
    var state = root.MiniCount.newCount(rng);
    var coinRow = create("div", "coin-row");
    var coins = [];
    for (var index = 0; index < state.answer; index += 1) {
      var coin = create("span", "coin");
      coin.innerHTML = root.Icons.coinSvg(0) + '<i class="cnt"></i>';
      coins.push(coin);
      coinRow.appendChild(coin);
    }
    var buttons = create("div", "num-row");
    var host = root.UiParts.showInEvent([root.UiParts.lineEl("n-count"), root.UiParts.talkEl("t-count"), coinRow, buttons]);
    await new Promise(function (resolve) {
      for (var number = root.MiniCount.COIN_MIN; number <= root.MiniCount.COIN_MAX; number += 1) {
        buttons.appendChild(numberButton(number, async function (picked) {
          root.Voice.play("n-num-" + picked);
          if (root.MiniCount.pressNumber(state, picked) === "ok") { resolve(); return; }
          host.appendChild(root.UiParts.lineEl("n-count-retry"));
          await countAloud(coins);
        }));
      }
    });
    host.appendChild(root.UiParts.lineEl("n-count-ok"));
    root.Sound.effects.stamp();
    root.Race.applyReward(lines, race.players[0], "count");
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  /**
   * 数字ボタン（コインの絵つき）を作る。
   * @param {number} number 数
   * @param {function(number)} onPress 押されたとき
   * @returns {HTMLElement}
   */
  function numberButton(number, onPress) {
    var button = root.DomHelper.create("button", "coin-btn");
    button.type = "button";
    button.innerHTML = root.Icons.coinSvg(number) + "<small></small>";
    button.lastChild.textContent = String(number);
    button.setAttribute("aria-label", number + "まい");
    button.addEventListener("click", function () { onPress(number); });
    return button;
  }

  /**
   * オープン：おきゃくさんの注文と同じ品物を渡す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {function(): number} rng 乱数
   * @returns {Promise<void>}
   */
  async function playOpen(lines, race, rng) {
    var create = root.DomHelper.create;
    var shop = race.players[0].shop;
    var state = root.MiniOpen.newOpen(shop, rng);
    var bubble = create("div", "order");
    var row = create("div", "goods-row");
    var host = root.UiParts.showInEvent([root.UiParts.lineEl("n-open"), root.UiParts.talkEl("t-open"), bubble, row]);
    var drawOrder = function () {
      var wanted = state.orders[state.index];
      bubble.innerHTML = root.Icons.guestSvg(state.index) + root.Icons.goodsSvg(wanted);
      bubble.setAttribute("aria-label", lines.GOODS[wanted].name + "を ください");
      root.Voice.play("guest-" + wanted);
    };
    shop.goods.forEach(function (good) {
      var button = create("button", "goods-tile");
      button.type = "button";
      button.dataset.good = good;
      button.innerHTML = root.Icons.goodsSvg(good);
      button.appendChild(create("b", "", lines.GOODS[good].name));
      row.appendChild(button);
    });
    drawOrder();
    await new Promise(function (resolve) {
      row.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) { return; }
        var result = root.MiniOpen.giveGood(state, button.dataset.good);
        Array.prototype.forEach.call(row.children, function (tile) { tile.classList.toggle("hint", tile.dataset.good === state.hint); });
        if (result === "wrong") { root.Voice.play("n-open-hint"); return; }
        root.Sound.effects.stamp();
        if (result === "done") { resolve(); } else { drawOrder(); }
      });
    });
    host.appendChild(root.UiParts.talkEl("t-open-done"));
    root.Sound.effects.yay();
    root.ShopState.doOpen(race.players[0].shop);
    root.Race.applyReward(lines, race.players[0], "open");
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  root.SmallGameView = { playCount: playCount, playOpen: playOpen };
})(typeof window !== "undefined" ? window : globalThis);
