/**
 * rival_turn.js：となりのお店の番（自動で進む・約1秒）。コマが跳んで着地し、結果を一言と絵で見せる。
 * 主な関数：playRivalTurn
 * 出来事の選び方・星は rival.js（強さ3段）。どっち？になるときだけ、あなたが選ぶ画面（battle_view.js）に移る。
 * 使うファイル：app.js（Race・Rival・Battle・DrawTopic・ShopState・Board3dView・TopicView・BattleView を先に読み込む）
 */
(function (root) {
  "use strict";

  var RIVAL_SIDE = 1;

  /**
   * となりのお店の1ターン。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {function(): number} rng 乱数
   * @param {function(): void} redraw 画面の表示を描き直す関数
   * @param {?function(number): Promise<void>} throwDie となりのサイコロを投げて見せる関数（無ければ投げない）
   * @returns {Promise<void>}
   */
  async function playRivalTurn(lines, race, rng, redraw, throwDie) {
    var player = race.players[RIVAL_SIDE];
    var from = player.position;
    var steps = root.Race.rollDie(lines, rng);
    if (throwDie) { await throwDie(steps); }
    player.position = root.Race.moveTo(lines, from, steps);
    player.rolls += 1;
    await root.Board3dView.hopTo(RIVAL_SIDE, from, player.position);
    redraw();
    if (root.Battle.battleHere(lines, race, RIVAL_SIDE)) {
      await root.TopicView.rivalNote(lines, "n-battle-rival");
      await root.BattleView.playBattle(lines, race, rng, "n-battle-rival");
    } else {
      await resolveAlone(lines, race, rng);
    }
    root.Board3dView.followCamera(race.players[0].position);
    redraw();
  }

  /**
   * となりが1人で行う出来事（絵を選ぶ・おしごと・ゴールなど）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {function(): number} rng 乱数
   * @returns {Promise<void>}
   */
  async function resolveAlone(lines, race, rng) {
    var player = race.players[RIVAL_SIDE];
    var type = root.Race.squareTypeAt(lines, player.position);
    var choose = function (topicId) {
      return root.Rival.rivalChoose(lines, race.level, topicId, player, null, rng);
    };
    var noteLine = "rv-move";
    var stars = null;
    if (type === "topic") {
      var topicId = root.DrawTopic.drawTopic(lines, player, rng);
      root.Race.applyPick(lines, player, topicId, choose(topicId));
      noteLine = "rv-pick";
    } else if (type === "jiken") {
      var jikenId = root.DrawTopic.drawJiken(lines, player);
      root.Race.applyPick(lines, player, jikenId, choose(jikenId));
      noteLine = "rv-pick";
    } else if (type === "buddy") {
      noteLine = root.Race.claimSeat(race, RIVAL_SIDE) ? "rv-take" : "rv-seat-empty";
    } else if (lines.STAR_GAMES.indexOf(type) >= 0) {
      stars = playRivalWork(lines, race, type, rng);
      noteLine = "rv-" + type;
    } else {
      noteLine = playRivalOther(lines, race, type, rng, choose);
    }
    await root.TopicView.rivalNote(lines, noteLine, stars);
  }

  /**
   * となりのおしごと（しいれ・ねだん・ならべる）。星をとって、お店に反映する。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {string} type しいれ・ねだん・ならべる
   * @param {function(): number} rng 乱数
   * @returns {number} とった星
   */
  function playRivalWork(lines, race, type, rng) {
    var player = race.players[RIVAL_SIDE];
    var shopGoods = lines.SHOPS[player.shop.type].goods;
    if (type === "shiire") {
      var picked = root.DrawTopic.shuffle(shopGoods, rng).slice(0, lines.SHIIRE_COUNT);
      root.ShopState.doShiire(player.shop, picked);
    }
    if (type === "nedan") {
      var pair = root.MiniNedan.pickPair(lines, player.shop);
      var prices = root.MiniNedan.makeTargets(lines, pair, rng);
      root.ShopState.doNedan(player.shop, prices);
    }
    if (type === "narabe" && root.ShopState.doNarabe(player.shop)) {
      root.Race.applyReward(lines, player, "narabe");
    }
    var stars = root.Rival.rivalStars(lines, race.level, rng);
    player.shop.stars[type] = Math.max(player.shop.stars[type] || 0, stars);
    return stars;
  }

  /**
   * となりの、かぞえよう・なかよし・オープン・ゴール。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {string} type マスの種類
   * @param {function(): number} rng 乱数
   * @param {function(string): number} choose 絵を選ぶ関数
   * @returns {string} 一言の行のid
   */
  function playRivalOther(lines, race, type, rng, choose) {
    var player = race.players[RIVAL_SIDE];
    if (type === "count") { root.Race.applyReward(lines, player, "count"); return "rv-count"; }
    if (type === "open") { root.ShopState.doOpen(player.shop); root.Race.applyReward(lines, player, "open"); return "rv-open"; }
    if (type === "nakayoshi") {
      root.Race.applyPick(lines, player, "nk", Math.floor(rng() * lines.SPECIAL_TOPICS.nk.choices.length));
      player.shop.friend = true;
      return "rv-nakayoshi";
    }
    if (type === "goal") {
      var first = race.goals === 0;
      root.Race.arriveGoal(lines, race, RIVAL_SIDE, choose(lines.HELP_TOPIC));
      root.Race.applyPick(lines, player, lines.GOAL_TOPIC, choose(lines.GOAL_TOPIC));
      return first ? "rv-goal-first" : "rv-goal";
    }
    return "rv-move";
  }

  root.RivalTurn = { playRivalTurn: playRivalTurn };
})(typeof window !== "undefined" ? window : globalThis);
