/**
 * work_view.js：★マスの「おしごと」（しいれ・ねだん・ならべる）の画面。星のメーター・星の結果・もういちど（1回まで）。
 * 主な関数：playStarGame
 * 計算は mini_shiire.js・mini_nedan.js・mini_narabe.js・stars.js。時間は最初に触ったときから測る。
 * 使うファイル：app.js（Stars・MiniShiire・MiniNedan・MiniNarabe・ShopState・StarMeterView・UiParts を先に読み込む）
 */
(function (root) {
  "use strict";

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
   * しいれ：メモと同じ物をかごへ。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @param {HTMLElement} host 表示場所
   * @param {function(): number} rng 乱数
   * @param {function(Object)} meterFor 挑戦に合わせてメーターを出す関数
   * @returns {Promise<Object>} 終わった状態
   */
  function playShiire(lines, shop, host, rng, meterFor) {
    var state = root.MiniShiire.newShiire(lines, shop.type, rng);
    meterFor(state.attempt);
    var memo = root.DomHelper.create("div", "memo");
    memo.setAttribute("role", "img");
    memo.setAttribute("aria-label", "メモ：" + state.memo.map(function (id) { return lines.GOODS[id].name; }).join("、"));
    state.memo.forEach(function (good) {
      var item = root.DomHelper.create("span", "memo-item");
      item.dataset.good = good;
      item.innerHTML = root.Icons.goodsSvg(good);
      memo.appendChild(item);
    });
    var market = root.DomHelper.create("div", "market");
    marketGoods(lines, shop).forEach(function (good) { market.appendChild(goodsButton(lines, good)); });
    host.appendChild(root.UiParts.talkEl("t-shiire-memo"));
    host.appendChild(root.UiParts.lineEl("n-shiire-memo"));
    host.appendChild(memo);
    host.appendChild(market);
    return new Promise(function (resolve) {
      market.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) { return; }
        var result = root.MiniShiire.pressGood(state, button.dataset.good, nowSeconds());
        if (result === "miss") {
          host.appendChild(root.UiParts.lineEl("n-shiire-nope"));
          root.Voice.play("n-shiire-nope");
        }
        markBasket(market, "in", state);
        markBasket(memo, "got", state);
        if (result === "done") {
          root.ShopState.doShiire(shop, state.basket);
          resolve(state);
        }
      });
    });
  }

  /**
   * かごに入っている品物に印（class）を付け、入っていないものから外す。
   * @param {HTMLElement} container 品物が並ぶ要素
   * @param {string} className 付ける class
   * @param {Object} state しいれの状態
   */
  function markBasket(container, className, state) {
    Array.prototype.forEach.call(container.children, function (item) {
      item.classList.toggle(className, state.basket.indexOf(item.dataset.good) >= 0);
    });
  }

  /**
   * ねだん：値札の点と同じ数のコインを置く。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @param {HTMLElement} host 表示場所
   * @param {function(): number} rng 乱数
   * @param {function(Object)} meterFor メーターを出す関数
   * @returns {Promise<Object>} 終わった状態
   */
  function playNedan(lines, shop, host, rng, meterFor) {
    var state = root.MiniNedan.newNedan(lines, shop, rng);
    meterFor(state.attempt);
    host.appendChild(root.UiParts.lineEl("n-nedan-card"));
    host.appendChild(root.UiParts.talkEl("t-nedan-card"));
    var board = root.DomHelper.create("div", "nedan");
    host.appendChild(board);
    var timers = {};
    return new Promise(function (resolve) {
      state.pair.forEach(function (good) {
        var row = root.DomHelper.create("div", "nedan-row");
        var head = root.DomHelper.create("div", "nedan-head");
        head.innerHTML = root.Icons.goodsSvg(good);
        head.appendChild(root.DomHelper.create("b", "", lines.GOODS[good].name));
        var card = root.DomHelper.create("span", "price-card");
        card.setAttribute("role", "img");
        card.setAttribute("aria-label", "ねふだ：てん " + state.targets[good] + "こ");
        card.innerHTML = root.Icons.svg("tag") + "<i></i>".repeat(state.targets[good]);
        head.appendChild(card);
        var coins = root.DomHelper.create("div", "num-row");
        for (var count = lines.NEDAN_POINT_MIN; count <= lines.NEDAN_POINT_MAX; count += 1) {
          coins.appendChild(coinChoice(count, function (picked) {
            clearTimeout(timers[good]);
            var result = root.MiniNedan.pressCoin(state, good, picked, nowSeconds());
            root.Voice.play("n-num-" + picked);
            Array.prototype.forEach.call(coins.children, function (button, index) {
              button.classList.toggle("on", index < picked);
            });
            if (result === "over") { host.appendChild(root.UiParts.lineEl("n-nedan-nope")); }
            if (result === "ok" || result === "done") {
              row.classList.add("ok");
              root.Sound.effects.stamp();
            }
            if (result === "under") { timers[good] = watchStall(lines, state, good); }
            if (result === "done") {
              root.ShopState.doNedan(shop, state.prices);
              resolve(state);
            }
          }));
        }
        row.appendChild(head);
        row.appendChild(coins);
        board.appendChild(row);
      });
    });
  }

  /**
   * 少ないコインのまま止まっていないか、決まった秒数あとに確かめる予約をする。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} state ねだんの状態
   * @param {string} good 品物のid
   * @returns {number} タイマーの番号（押し直されたら clearTimeout で取り消す）
   */
  function watchStall(lines, state, good) {
    return setTimeout(function () {
      root.MiniNedan.checkStall(lines, state, good, nowSeconds());
    }, lines.NEDAN_STALL_SEC * 1000);
  }

  /**
   * コインの数字ボタン。
   * @param {number} count 数
   * @param {function(number)} onPress 押されたとき
   * @returns {HTMLElement}
   */
  function coinChoice(count, onPress) {
    var button = root.DomHelper.create("button", "coin-btn");
    button.type = "button";
    button.innerHTML = root.Icons.coinSvg(count) + "<small></small>";
    button.lastChild.textContent = String(count);
    button.addEventListener("click", function () { onPress(count); });
    return button;
  }

  /**
   * ならべる：品物を棚の同じ形の場所へ（品物を押してから棚を押す）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @param {HTMLElement} host 表示場所
   * @param {function(): number} rng 乱数
   * @param {function(Object)} meterFor メーターを出す関数
   * @returns {Promise<Object>} 終わった状態
   */
  function playNarabe(lines, shop, host, rng, meterFor) {
    var state = root.MiniNarabe.newNarabe(shop, rng);
    meterFor(state.attempt);
    var shelf = root.DomHelper.create("div", "shelf");
    var tray = root.DomHelper.create("div", "tray");
    var held = null;
    shop.goods.forEach(function (good) {
      var slot = goodsButton(lines, good);
      slot.className = "slot";
      shelf.appendChild(slot);
    });
    state.order.forEach(function (good) { tray.appendChild(goodsButton(lines, good)); });
    var reset = root.DomHelper.create("button", "btn sub", "やりなおす");
    reset.type = "button";
    host.appendChild(root.UiParts.lineEl("n-narabe"));
    [shelf, tray, reset].forEach(function (part) { host.appendChild(part); });
    return new Promise(function (resolve) {
      tray.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) { return; }
        held = button;
        root.Stars.touchAttempt(state.attempt, nowSeconds());   // 最初に触ったときから時間を測る
        Array.prototype.forEach.call(tray.children, function (tile) { tile.classList.toggle("held", tile === held); });
      });
      shelf.addEventListener("click", function (event) {
        var slot = event.target.closest("button");
        if (!slot || !held || slot.classList.contains("filled")) { return; }
        var result = root.MiniNarabe.place(state, held.dataset.good, slot.dataset.good, nowSeconds());
        if (result === "miss") {
          host.appendChild(root.UiParts.lineEl("t-narabe-retry"));
          held.classList.remove("held");
          held = null;
          return;
        }
        slot.classList.add("filled");
        held.hidden = true;
        held = null;
        root.Sound.effects.stamp();
        if (result === "done") { resolve(state); }
      });
      reset.addEventListener("click", function () {
        root.MiniNarabe.resetNarabe(state);
        Array.prototype.forEach.call(shelf.children, function (slot) { slot.classList.remove("filled"); });
        Array.prototype.forEach.call(tray.children, function (tile) { tile.hidden = false; tile.classList.remove("held"); });
      });
    });
  }

  // 終わったときの先生の一言
  var DONE_LINE = { shiire: "t-shiire-done", nedan: "t-nedan-ok", narabe: "t-narabe-done" };

  var GAMES = { shiire: playShiire, nedan: playNedan, narabe: playNarabe };

  /**
   * 星のミニゲームを1つ行う（星の結果・もういちど1回まで）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {string} key shiire・nedan・narabe
   * @param {function(): number} rng 乱数
   * @param {function(): void} redrawShop 立体のお店を描き直す関数
   * @returns {Promise<void>}
   */
  async function playStarGame(lines, race, key, rng, redrawShop) {
    var player = race.players[0];
    var shop = player.shop;
    var retry = true;
    var firstRound = true;
    while (retry) {
      var meter = null;
      var host = root.UiParts.showInEvent([]);
      if (key === "shiire" && firstRound) { host.appendChild(root.UiParts.lineEl("n-star-rule")); }
      var state = await GAMES[key](lines, shop, host, rng, function (attempt) {
        meter = root.StarMeterView.createMeter(lines, attempt, nowSeconds);
        host.insertBefore(meter.el, host.firstChild);
      });
      meter.stop();
      var before = root.Stars.luxuryCounts(lines, shop).total;
      var outcome = root.Stars.submitStars(lines, shop, state.attempt, nowSeconds());
      if (key === "narabe" && root.ShopState.doNarabe(shop)) { root.Race.applyReward(lines, player, "narabe"); }
      redrawShop();
      host.appendChild(root.UiParts.talkEl(DONE_LINE[key]));
      root.StarMeterView.showStarResult(lines, host, outcome, root.Stars.luxuryCounts(lines, shop).total > before);
      retry = await offerRetry(lines, host, outcome);
      firstRound = false;
    }
  }

  /**
   * 「もういちど」と「つぎへ」を出して、どちらが押されたかを返す。もういちどは星3つでないときだけ・1回まで。
   * @param {Object} lines game_lines.js のデータ
   * @param {HTMLElement} host 表示場所
   * @param {Object} outcome 星の結果
   * @returns {Promise<boolean>} もういちどなら true
   */
  function offerRetry(lines, host, outcome) {
    return new Promise(function (resolve) {
      var next = root.DomHelper.create("button", "btn main", "つぎへ");
      next.type = "button";
      next.addEventListener("click", function () { resolve(false); });
      if (outcome.canRetry) {
        var again = root.DomHelper.create("button", "btn sub");
        again.type = "button";
        again.innerHTML = root.Icons.svg("undo");
        again.appendChild(document.createTextNode("もういちど"));
        again.appendChild(root.UiParts.starsEl(lines.STAR_MAX, lines.STAR_MAX));
        again.setAttribute("aria-label", "もういちど やる（ほし みっつを ねらう）");
        again.addEventListener("click", function () { resolve(true); });
        host.appendChild(again);
      }
      host.appendChild(next);
    });
  }

  root.WorkView = { playStarGame: playStarGame };
})(typeof window !== "undefined" ? window : globalThis);
