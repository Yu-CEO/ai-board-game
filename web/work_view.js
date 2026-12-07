/**
 * work_view.js：★マスの「おしごと」（しいれ・ねだん・ならべる）の画面。星のメーター・星の結果・もういちど（1回まで）。
 * 主な関数：playStarGame
 * 計算は mini_shiire.js・mini_nedan.js・mini_narabe.js・stars.js。時間は最初に触ったときから測る。
 * 使うファイル：app.js（しいれは shiire_view.js。Stars・MiniShiire・MiniNedan・MiniNarabe・ShopState・StarMeterView・UiParts・ShiireView を先に読み込む）
 */
(function (root) {
  "use strict";

  var nowSeconds = root.UiParts.nowSeconds;

  /**
   * ねだん：値札の点と同じ数のコインを置く。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @param {HTMLElement} host 表示場所
   * @param {function(): number} rng 乱数
   * @param {function(Object)} meterFor メーターを出す関数
   * @param {number} level 段（2以上は3つの品物ぜんぶに値札が付く）
   * @returns {Promise<Object>} 終わった状態
   */
  function playNedan(lines, shop, host, rng, meterFor, level) {
    var state = root.MiniNedan.newNedan(lines, shop, rng, level);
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
   * @param {number} level 段（2以上は、にせの場所が棚に混ざる）
   * @returns {Promise<Object>} 終わった状態
   */
  function playNarabe(lines, shop, host, rng, meterFor, level) {
    var state = root.MiniNarabe.newNarabe(shop, rng, level, shelfSlots(lines, shop, level, rng));
    meterFor(state.attempt);
    var shelf = root.DomHelper.create("div", "shelf");
    var tray = root.DomHelper.create("div", "tray");
    var held = null;
    state.slots.forEach(function (good) {
      var slot = root.UiParts.goodsButton(lines, good);
      slot.className = "slot";
      shelf.appendChild(slot);
    });
    state.order.forEach(function (good) { tray.appendChild(root.UiParts.goodsButton(lines, good)); });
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

  /**
   * ならべるの棚の場所（段が上がるとにせの場所が混ざる）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop あなたのお店
   * @param {number} level 段
   * @param {function(): number} rng 乱数
   * @returns {string[]} 棚の場所の形（品物id）
   */
  function shelfSlots(lines, shop, level, rng) {
    var others = [];
    Object.keys(lines.SHOPS).forEach(function (type) {
      if (type !== shop.type) { others = others.concat(lines.SHOPS[type].goods); }
    });
    return root.Levels.narabeSlots(lines, shop.goods, lines.SHOPS[shop.type].goods, others, level, rng);
  }

  // 終わったときの先生の一言
  var DONE_LINE = { shiire: "t-shiire-done", nedan: "t-nedan-ok", narabe: "t-narabe-done" };

  var GAMES = { shiire: root.ShiireView.playShiire, nedan: playNedan, narabe: playNarabe };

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
    var level = race.levels[key];
    var retry = true;
    var firstRound = true;
    while (retry) {
      var meter = null;
      var host = root.UiParts.showInEvent([]);
      var head = root.LevelView.headEl(lines, key, level);
      if (head) { host.appendChild(head); }
      if (key === "shiire" && firstRound) { host.appendChild(root.UiParts.lineEl("n-star-rule")); }
      var state = await GAMES[key](lines, shop, host, rng, function (attempt) {
        meter = root.StarMeterView.createMeter(lines, attempt, nowSeconds);
        host.insertBefore(meter.el, host.firstChild);
      }, level);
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
