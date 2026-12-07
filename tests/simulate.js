/**
 * simulate.js：画面なしで1回の遊びを最後まで進める道具（テスト用）。
 * ミニゲームは、決まった確率で星を出す（子どもの上手さ3段）。ほかの決まりは web/ の本物の計算を使う。
 * 使うファイル：full_play.test.js
 */
"use strict";

const helpers = require("./helpers");
const lines = helpers.load("game_lines.js");
const Race = helpers.load("race.js");
const DrawTopic = helpers.load("draw_topic.js");
const Rival = helpers.load("rival.js");
const Battle = helpers.load("battle.js");
const ShopState = helpers.load("shop_state.js");
const PickResult = helpers.load("pick_result.js");

// 子どもの星の出やすさ [星1, 星2, 星3]：ゆっくりな子・ふつうの子・じょうずな子
const KID_STARS = { slow: [0.4, 0.5, 0.1], normal: [0.15, 0.6, 0.25], good: [0, 0.3, 0.7] };
const MAX_TURNS = 300;  // 終わらないときに止める回数（無限ループ防止）

/**
 * あなたの絵の選び方（よく考える方式）。
 * @param {Object} race 遊びの状態
 * @param {string} topicId 話のid
 * @param {?string[]} judges 審判
 * @returns {number} 絵の番号
 */
function smartPolicy(race, topicId, judges) {
  return Rival.rivalChoose(lines, "strong", topicId, race.players[0], judges, () => 0);
}

/**
 * 1人ぶんの1ターンを進める。
 * @param {Object} race 遊びの状態
 * @param {number} side 動く方
 * @param {Object} options { rng, policy, kidStars, landings（記録用） }
 */
function playTurn(race, side, options) {
  const player = race.players[side];
  const rng = options.rng;
  const choose = (topicId, judges) => (side === 0
    ? options.policy(race, topicId, judges)
    : Rival.rivalChoose(lines, race.level, topicId, race.players[1], judges, rng));
  player.rolls += 1;
  player.position = Race.moveTo(lines, player.position, Race.rollDie(lines, rng));
  const type = Race.squareTypeAt(lines, player.position);
  options.landings[side][type] = (options.landings[side][type] || 0) + 1;
  if (Battle.battleHere(lines, race, side)) {
    const topicId = DrawTopic.drawCommon(lines, player, rng);
    const judges = Battle.pickJudges(lines, rng);
    const picks = [0, 1].map((who) => (who === 0 ? options.policy(race, topicId, judges)
      : Rival.rivalChoose(lines, race.level, topicId, race.players[1], judges, rng)));
    Battle.settleBattle(lines, race, topicId, picks, judges);
    options.battleCount += 1;
  } else {
    playSquare(race, side, type, choose, options);
  }
}

/**
 * マスの種類ごとの出来事を進める。
 * @param {Object} race 遊びの状態
 * @param {number} side 動く方
 * @param {string} type マスの種類
 * @param {function} choose 絵を選ぶ関数
 * @param {Object} options 試しの設定
 */
function playSquare(race, side, type, choose, options) {
  const player = race.players[side];
  const rng = options.rng;
  if (type === "topic") {
    const topicId = DrawTopic.drawTopic(lines, player, rng);
    Race.applyPick(lines, player, topicId, choose(topicId, null));
  } else if (type === "jiken") {
    const topicId = DrawTopic.drawJiken(lines, player);
    Race.applyPick(lines, player, topicId, choose(topicId, null));
  } else if (type === "buddy") {
    const id = Race.claimSeat(race, side);
    if (id) { options.claimed.push(id); }
  } else if (type === "count") {
    Race.applyReward(lines, player, "count");
  } else if (type === "nakayoshi") {
    Race.applyPick(lines, player, "nk", Math.floor(rng() * 3));
  } else if (lines.STAR_GAMES.includes(type)) {
    playWork(race, side, type, options);
  } else if (type === "open") {
    ShopState.doOpen(player.shop);
    Race.applyReward(lines, player, "open");
  } else if (type === "goal") {
    Race.arriveGoal(lines, race, side, choose(lines.HELP_TOPIC, null));
    Race.applyPick(lines, player, lines.GOAL_TOPIC, choose(lines.GOAL_TOPIC, null));
  }
}

/**
 * しいれ・ねだん・ならべるを、決まった確率の星で済ませる。
 * @param {Object} race 遊びの状態
 * @param {number} side 動く方
 * @param {string} type しいれ・ねだん・ならべる
 * @param {Object} options 試しの設定
 */
function playWork(race, side, type, options) {
  const player = race.players[side];
  const rng = options.rng;
  if (type === "shiire") { ShopState.doShiire(player.shop, DrawTopic.shuffle(lines.SHOPS[player.shop.type].goods, rng).slice(0, 3)); }
  if (type === "narabe" && ShopState.doNarabe(player.shop)) { Race.applyReward(lines, player, "narabe"); }
  const stars = side === 0 ? Rival.drawStars(options.kidStars, rng) : Rival.rivalStars(lines, race.level, rng);
  player.shop.stars[type] = Math.max(player.shop.stars[type] || 0, stars);
}

/**
 * 1回の遊びを最後まで進める。
 * @param {string} level となりの強さ
 * @param {function(): number} rng 乱数
 * @param {Object} [settings] { shop, kidStars, policy }
 * @returns {Object} { race, landings, battleCount, claimed, finished, result }
 */
function playGame(level, rng, settings) {
  const config = Object.assign({ shop: "pan", kidStars: KID_STARS.normal, policy: smartPolicy }, settings);
  const race = Race.newRace(lines, level, config.shop, rng);
  const options = { rng, policy: config.policy, kidStars: config.kidStars, landings: [{}, {}], battleCount: 0, claimed: [] };
  let side = 0;
  for (let turn = 0; turn < MAX_TURNS && !Race.isFinished(race); turn += 1) {
    if (!race.players[side].done) { playTurn(race, side, options); }
    side = 1 - side;
  }
  return Object.assign({ race, finished: Race.isFinished(race), result: PickResult.compareStars(lines, race) }, options);
}

module.exports = { lines, KID_STARS, playGame, playTurn };
