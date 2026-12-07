/**
 * app.js：画面の流れだけを書く入口（はじめ → すごろく → おわり）。細かい処理は各ファイルに任せる。
 * 流れ：お店ととなりの強さを選ぶ → サイコロ → コマが進む → マスの出来事 → となりの番 → ゴール → おわり → もう いっかい
 * 乱数はブラウザの Math.random を使う（テストでは race.js などに決まった乱数を渡して試している）。
 * 「さっきの きろく」とシールちょうは、このファイルの変数にだけ持つ（ページを閉じると消える。保存しない）。
 * 使うファイル：index.html が全部のファイルを読み込んだあとに動く。
 */
(function (root) {
  "use strict";

  var lines = root.GameLines;
  var create = root.DomHelper.create;
  var rng = Math.random;
  var memory = { record: root.PlayRecord.newRecord(), book: root.StickerBook.newBook(), last: null };
  var choice = { shop: "pan", level: lines.RIVAL.defaultLevel };
  var race = null;
  var lastShare = null;

  /**
   * 画面（はじめ・すごろく・おわり）を切り替える。
   * @param {string} name start・play・end
   */
  function showScreen(name) {
    ["start", "play", "end"].forEach(function (id) { document.getElementById("screen-" + id).hidden = id !== name; });
    window.scrollTo(0, 0);
  }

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
      var button = create("button", "pick" + (item.key === current ? " on" : ""));
      button.type = "button";
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(item.key === current));
      button.innerHTML = item.svg || "";
      button.appendChild(create("b", "", item.label));
      if (item.sub) { button.appendChild(create("small", "", item.sub)); }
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
   */
  function buildStart() {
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
    buildPicker("shop-picker", shopItems, choice.shop, function (key) { choice.shop = key; buildStart(); });
    buildPicker("level-picker", levelItems, choice.level, function (key) { choice.level = key; });
    var rules = document.getElementById("rule-lines");
    rules.textContent = "";
    ["n-star-rule", "n-starcmp"].forEach(function (id) { rules.appendChild(root.UiParts.lineEl(id)); });
    var lineHost = document.getElementById("line-start");
    lineHost.textContent = "";
    lineHost.appendChild(root.UiParts.lineEl("n-start"));
    showLastRecord();
  }

  /**
   * 同じお店で遊んだことがあれば、題名の下に「さっきの きろく」（星9つの並び）を出す。
   */
  function showLastRecord() {
    var box = document.getElementById("last-record");
    var last = root.PlayRecord.findLast(memory.record, choice.shop);
    box.hidden = !last;
    box.textContent = "";
    if (!last) { return; }
    var total = lines.STAR_GAMES.reduce(function (sum, key) { return sum + (last[key] || 0); }, 0);
    box.appendChild(create("small", "", "さっきの きろく"));
    box.appendChild(root.UiParts.starsEl(total, lines.STAR_MAX * lines.STAR_GAMES.length));
  }

  /**
   * 画面の表示（立体のお店・調子・旅の地図）を描き直す。
   * @param {?number[]} changed 調子の増減
   */
  function redraw(changed) {
    var you = race.players[0];
    root.Shop3dView.renderShop3d(document.getElementById("shop3d"), lines, you);
    root.HudView.renderGauges(lines, you, changed);
    root.HudView.renderTrip(lines, race);
  }

  /**
   * ゲームを始める（盤・コマ・サイコロを作る）。
   */
  function startGame() {
    race = root.Race.newRace(lines, choice.level, choice.shop, rng);
    memory.last = root.PlayRecord.findLast(memory.record, choice.shop);
    showScreen("play");
    root.Board3dView.buildBoard(document.getElementById("board"), lines, [choice.shop, "rival"]);
    root.Board3dView.markStopSquares(lines);
    root.Board3dView.placeToken(0, 0);
    root.Board3dView.placeToken(1, 0);
    root.Board3dView.followCamera(0);
    root.Board3dView.riseTile(0);
    root.Dice3dView.buildDice(document.getElementById("dice"));
    document.getElementById("event").hidden = true;
    redraw();
    root.Voice.play("n-intro");
    setControls(true);
  }

  /**
   * サイコロの操作を出す・しまう（カードや出来事を見ているあいだは押せない）。
   * @param {boolean} enabled 押せるか
   */
  function setControls(enabled) {
    root.Dice3dView.setButtonState(document.getElementById("roll-btn"), enabled);
    document.getElementById("controls").hidden = !enabled;
  }

  /**
   * あなたの出来事（マスの種類ごと）。
   * @param {string} type マスの種類
   * @returns {Promise<void>}
   */
  async function resolveYourSquare(type) {
    var you = race.players[0];
    var onTopic = function (id, kind) { return root.TopicView.playTopic(lines, race, id, kind); };
    if (root.Battle.battleHere(lines, race, 0)) {
      var sameSquare = you.position === race.players[1].position && type !== "battle";
      return root.BattleView.playBattle(lines, race, rng, sameSquare ? "n-battle-same" : "n-battle");
    }
    if (type === "topic") { return onTopic(root.DrawTopic.drawTopic(lines, you, rng), "topic"); }
    if (type === "jiken") { return onTopic(root.DrawTopic.drawJiken(lines, you), "topic"); }
    if (type === "buddy") { return resolveBuddy(); }
    if (type === "count") { return root.SmallGameView.playCount(lines, race, rng); }
    if (lines.STAR_GAMES.indexOf(type) >= 0) { return root.WorkView.playStarGame(lines, race, type, rng, redraw); }
    if (type === "nakayoshi") { return resolveNakayoshi(onTopic); }
    if (type === "open") { return root.SmallGameView.playOpen(lines, race, rng); }
    if (type === "goal") { return resolveGoal(onTopic); }
  }

  /**
   * なかまのマス：席のなかまが仲間になる（先に取られていたら空き）。
   * @returns {Promise<void>}
   */
  async function resolveBuddy() {
    var id = root.Race.claimSeat(race, 0);
    if (id) { return root.TopicView.buddyJoinView(lines, id); }
    var host = root.UiParts.showInEvent([root.UiParts.lineEl("n-seat-taken")]);
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  /**
   * なかよし：となりのお店と仲なおり。
   * @param {function} onTopic 絵を選ぶ関数
   * @returns {Promise<void>}
   */
  async function resolveNakayoshi(onTopic) {
    await onTopic("nk", "nakayoshi");
    race.players[0].shop.friend = true;
    var host = root.UiParts.showInEvent([root.UiParts.lineEl("n-nakayoshi-done")]);
    root.Voice.play("n-nakayoshi-done");
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  /**
   * ゴール：先に着いたら手伝いに行く／後なら手伝ってもらう → おまつりのおだい → お店が完成。
   * @param {function} onTopic 絵を選ぶ関数
   * @returns {Promise<void>}
   */
  async function resolveGoal(onTopic) {
    var first = race.goals === 0;
    if (first) { await onTopic(lines.HELP_TOPIC, "help"); }
    root.Race.arriveGoal(lines, race, 0, first ? null : 0);
    var arrivalLine = first ? "n-goal-first" : "n-second";
    var giftLine = first ? "n-gift" : "n-helped";
    var host = root.UiParts.showInEvent([root.UiParts.lineEl(arrivalLine), root.UiParts.lineEl(giftLine)]);
    await root.UiParts.waitForButton(host, "つぎへ");
    await onTopic(lines.GOAL_TOPIC, "topic");
    redraw();
    host = root.UiParts.showInEvent([root.UiParts.lineEl("n-complete")]);
    root.Sound.effects.yay();
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  /**
   * サイコロを1回振って、あなたの番 → となりの番を進める。
   * @param {number} [thrownSteps] 「投げるサイコロ」で出た目（無ければここで振って、小さなサイコロを転がす）
   * @returns {Promise<void>}
   */
  async function playRound(thrownSteps) {
    setControls(false);
    var you = race.players[0];
    var steps = thrownSteps || root.Race.rollDie(lines, rng);
    if (thrownSteps) { root.Dice3dView.showFace(steps); }
    else { await root.Dice3dView.rollTo(steps); }
    var from = you.position;
    you.position = root.Race.moveTo(lines, from, steps);
    you.rolls += 1;
    await root.Board3dView.hopTo(0, from, you.position);
    redraw();
    var type = root.Race.squareTypeAt(lines, you.position);
    await root.CurtainView.showCurtain(root.Race.claimCurtain(lines, race, 0), curtainContent(type));
    await resolveYourSquare(type);
    redraw();
    await playRivalUntilYourTurn();
    afterRound();
  }

  /**
   * 幕に出す絵と名前。
   * @param {string} type マスの種類
   * @returns {Object} { icon, title, line }
   */
  function curtainContent(type) {
    return { icon: lines.SQUARES[type].icon, title: lines.SQUARES[type].name, line: type === "goal" ? "n-curtain-goal" : "n-curtain-work" };
  }

  /**
   * となりの番。あなたがゴール済みで、となりがまだなら、となりが着くまで続ける。
   * @returns {Promise<void>}
   */
  async function playRivalUntilYourTurn() {
    var rival = race.players[1];
    do {
      if (!rival.done) { await root.RivalTurn.playRivalTurn(lines, race, rng, redraw, rivalThrower()); }
    } while (race.players[0].done && !rival.done);
  }

  /**
   * となりのサイコロを投げて見せる関数。あなたがゴールしたあと（早送り）や、投げない設定のときは無し。
   * @returns {?function(number): Promise<void>}
   */
  function rivalThrower() {
    return race.players[0].done ? null : root.RollControl.rivalThrower();
  }

  /**
   * 1回りのあと：終わっていればおわりの画面へ。まだならサイコロを押せるようにする。
   */
  function afterRound() {
    document.getElementById("event").hidden = true;
    redraw();
    if (root.Race.isFinished(race)) { finishGame(); return; }
    setControls(true);
  }

  /**
   * おわりの画面を出す。
   */
  function finishGame() {
    showScreen("end");
    var result = root.EndingView.showEnding(lines, race, memory);
    var player = race.players[0];
    lastShare = { typeKey: result.typeKey, shopType: result.shopType, mateId: result.mateId,
      shopPictureSvg: root.ShopSvg.shopSvg(lines, player.shop, player.gauges, { stage: 2 }) };
    root.CountSend.countFinish();
  }

  /**
   * 音の「おと」ボタン（最初は消音）。
   */
  function wireSoundButton() {
    var button = document.getElementById("sound-btn");
    button.addEventListener("click", function () {
      var on = root.Sound.toggle();
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", on ? "おとを けす" : "おとを だす");
    });
  }

  /**
   * 「Xに投稿」：新しいタブで投稿画面を開くだけ（押しただけでは投稿されない）。
   */
  function wireShareX() {
    document.getElementById("share-x").addEventListener("click", function () {
      if (!lastShare) { return; }
      var url = root.ShareX.buildIntentUrl(lines, lastShare.typeKey, lastShare.shopType, lastShare.mateId);
      window.open(url, "_blank", "noopener");
      root.CountSend.countShareX();
    });
  }

  /**
   * 起動：データを確かめ、ボタンを結びつける。読み込めないときは1文だけ出して止まる。
   */
  function init() {
    if (!lines || !root.SayLines || !lines.BOARD) {
      document.getElementById("load-error").hidden = false;
      return;
    }
    root.LiteMode.applyLite();
    root.CountSend.countPageView();
    buildStart();
    wireSoundButton();
    wireShareX();
    root.ShareSave.init(lines, function () { return lastShare; });
    document.getElementById("start-btn").addEventListener("click", startGame);
    root.RollControl.wire(document.getElementById("roll-btn"), {
      pick: function () { return root.Race.rollDie(lines, rng); },
      onRoll: playRound
    });
    document.getElementById("again-btn").addEventListener("click", function () { showScreen("start"); buildStart(); });
  }

  init();
})(typeof window !== "undefined" ? window : globalThis);
