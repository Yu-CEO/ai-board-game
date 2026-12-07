/**
 * race.js：すごろくの進め方（画面なし）。19マス・★で止まる・サイコロ・順番の入れ物・絵を選んだときの調子・ゴールの助け合い。
 * 主な関数：newRace・moveTo・rollDie・applyPick・applyReward・claimSeat・arriveGoal・claimStopCurtain
 * 乱数（サイコロ・なかまの席など）は rng として外から渡すので、テストで結果を決められる。
 * 使うファイル：battle.js・rival.js・pick_result.js・stars.js・app.js（画面）・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Gauge = isNode ? require("./gauge.js") : root.Gauge;
  var ShopState = isNode ? require("./shop_state.js") : root.ShopState;
  var DrawTopic = isNode ? require("./draw_topic.js") : root.DrawTopic;

  var YOU_SIDE = 0;    // あなたのお店は 0、となりのお店は 1
  var START_POSITION = 0;

  /**
   * 1人ぶんの状態を作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} shopType お店の種類
   * @returns {Object} プレイヤー
   */
  function newPlayer(lines, shopType) {
    var start = lines.GAUGES.map(function () { return lines.START_VALUE; });
    return { position: START_POSITION, gauges: start, shop: ShopState.newShop(shopType),
      topics: lines.SHOPS[shopType].topics.slice(), common: lines.COMMON_TOPICS.slice(), jiken: [],
      buddy: null, buddies: [], whos: [], log: [], medals: 0, goalOrder: 0, done: false, rolls: 0 };
  }

  /**
   * 1回の遊びを始める。となりのお店は、あなたと違う種類になる。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} level となりの強さ（easy・normal・strong）
   * @param {string} myShop あなたのお店の種類
   * @param {function(): number} rng 乱数
   * @returns {Object} 遊びの状態（players[0]＝あなた・players[1]＝となり）
   */
  function newRace(lines, level, myShop, rng) {
    var keys = Object.keys(lines.SHOPS);
    var rivalShop = keys[(keys.indexOf(myShop) + 1) % keys.length];
    var race = { level: level, players: [newPlayer(lines, myShop), newPlayer(lines, rivalShop)],
      seats: DrawTopic.makeSeats(lines, rng), battles: 0, goals: 0, stopCurtainShown: false };
    race.players.forEach(function (player) { player.jiken = DrawTopic.makeJikenPile(lines, rng); });
    return race;
  }

  /**
   * そのマスの種類（"topic" など）を返す。
   * @param {Object} lines game_lines.js のデータ
   * @param {number} position マスの番号
   * @returns {string}
   */
  function squareTypeAt(lines, position) { return lines.BOARD[position]; }

  /**
   * そのマスが★マス（必ず止まるマス）か。
   * @param {Object} lines game_lines.js のデータ
   * @param {number} position マスの番号
   * @returns {boolean}
   */
  function isStopSquare(lines, position) { return lines.SQUARES[squareTypeAt(lines, position)].stop; }

  /**
   * サイコロの目で進む。途中に★マスがあればそこで止まり、ゴールを越える目でもゴールで止まる。
   * @param {Object} lines game_lines.js のデータ
   * @param {number} position いまのマス
   * @param {number} steps サイコロの目
   * @returns {number} 止まるマス（例：★の2マス手前から3 → ★）
   */
  function moveTo(lines, position, steps) {
    var goal = lines.BOARD.length - 1;
    var last = Math.min(position + steps, goal);
    for (var next = position + 1; next <= last; next += 1) {
      if (isStopSquare(lines, next)) { return next; }
    }
    return last;
  }

  /**
   * サイコロを振る（1〜DICE_MAX）。
   * @param {Object} lines game_lines.js のデータ
   * @param {function(): number} rng 乱数
   * @returns {number}
   */
  function rollDie(lines, rng) { return 1 + Math.floor(rng() * lines.DICE_MAX); }

  /**
   * 絵を1つ選んだときの調子の変化・飾り・記録をまとめて行う。
   * なかまの後押しが付いた絵を選んだら、そのなかまは役目を終える。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player プレイヤー
   * @param {string} topicId 話のid
   * @param {number} choiceIndex 選んだ絵の番号
   * @param {string} [kind] 記録の種類（topic・battle など）
   * @returns {number[]} 実際に変わった数（0〜5に収めたあと）
   */
  function applyPick(lines, player, topicId, choiceIndex, kind) {
    var topic = DrawTopic.findTopic(lines, topicId);
    var choice = topic.choices[choiceIndex];
    var before = player.gauges;
    player.gauges = Gauge.applyDelta(lines, before, Gauge.decideDelta(lines, topic, choiceIndex, player.buddy));
    player.whos.push(choice.who);
    if (Gauge.findBoostIndex(lines, topic, player.buddy) >= 0) { player.buddy = null; }
    ShopState.addDeco(player.shop, choice.pic);
    var real = player.gauges.map(function (value, index) { return value - before[index]; });
    player.log.push({ kind: kind || "topic", topicId: topicId, choiceIndex: choiceIndex, delta: real });
    return real;
  }

  /**
   * おしごとのごほうび（REWARD の増減）を調子に足す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player プレイヤー
   * @param {string} rewardKey REWARD のキー（narabe・count・open・helped）
   * @returns {number[]} 実際に変わった数
   */
  function applyReward(lines, player, rewardKey) {
    var before = player.gauges;
    player.gauges = Gauge.applyDelta(lines, before, lines.REWARD[rewardKey]);
    return player.gauges.map(function (value, index) { return value - before[index]; });
  }

  /**
   * なかまのマスに止まったとき、席のなかまを仲間にする（先に止まった方だけ。席は空になる）。
   * @param {Object} race 遊びの状態
   * @param {number} side 0＝あなた・1＝となり
   * @returns {?string} 仲間になったなかまのid（席が空なら null）
   */
  function claimSeat(race, side) {
    var player = race.players[side];
    var id = race.seats[player.position];
    if (!id) { return null; }
    race.seats[player.position] = null;
    player.buddy = id;
    player.buddies.push(id);
    return id;
  }

  /**
   * ゴールに着いたときの助け合い。先に着いたら手伝いに行ってお礼のリボン、後なら手伝ってもらう（にこにこ+1）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {number} side 0＝あなた・1＝となり
   * @param {?number} helpChoice 手伝いの絵の番号（先に着いたときだけ使う。画面で選んで調子を変え済みなら null）
   * @returns {number} ゴールした順（1＝先）
   */
  function arriveGoal(lines, race, side, helpChoice) {
    var player = race.players[side];
    race.goals += 1;
    player.goalOrder = race.goals;
    if (player.goalOrder === 1) {
      if (helpChoice !== null) { applyPick(lines, player, lines.HELP_TOPIC, helpChoice, "help"); }
      player.shop.gift = true;
    } else {
      applyReward(lines, player, "helped");
    }
    player.shop.stage = 2;
    player.done = true;
    return player.goalOrder;
  }

  /**
   * ★マス・ゴールの幕を出すか。★マスの幕は1回の遊びで最初の1回だけ、ゴールは毎回。となりの番では出さない。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {number} side 0＝あなた・1＝となり
   * @returns {string} "goal"（赤い幕）・"stop"（緑の幕）・""（出さない）
   */
  function claimCurtain(lines, race, side) {
    if (side !== YOU_SIDE) { return ""; }
    var position = race.players[side].position;
    if (position === lines.BOARD.length - 1) { return "goal"; }
    if (!isStopSquare(lines, position) || race.stopCurtainShown) { return ""; }
    race.stopCurtainShown = true;
    return "stop";
  }

  /**
   * 2人ともゴールに着いたか。
   * @param {Object} race 遊びの状態
   * @returns {boolean}
   */
  function isFinished(race) { return race.players[0].done && race.players[1].done; }

  var api = { YOU_SIDE: YOU_SIDE, START_POSITION: START_POSITION, newPlayer: newPlayer, newRace: newRace,
    squareTypeAt: squareTypeAt, isStopSquare: isStopSquare, moveTo: moveTo, rollDie: rollDie, applyPick: applyPick,
    applyReward: applyReward, claimSeat: claimSeat, arriveGoal: arriveGoal, claimCurtain: claimCurtain, isFinished: isFinished };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Race = api; }
})(typeof window !== "undefined" ? window : globalThis);
