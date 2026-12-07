/**
 * board_rules.test.js：盤・★で止まる・調子・なかま・どっち？・タイプ（AC-4・6・7・8・18）。
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const helpers = require("./helpers");
const lines = helpers.load("game_lines.js");
const Race = helpers.load("race.js");
const Gauge = helpers.load("gauge.js");
const Battle = helpers.load("battle.js");
const DrawTopic = helpers.load("draw_topic.js");
const PickResult = helpers.load("pick_result.js");

const SHOP = "pan";

/**
 * 決まった乱数で遊びを始める。
 * @returns {Object} race
 */
function startRace() { return Race.newRace(lines, "easy", SHOP, helpers.makeSeededRng(7)); }

test("盤は19マスで、手前がスタート・奥がゴール", () => {
  assert.strictEqual(lines.BOARD.length, 19);
  assert.strictEqual(lines.BOARD[0], "start");
  assert.strictEqual(lines.BOARD[18], "goal");
});

test("AC-4 ★マスを通り越す目でも★で止まる。ゴールを越える目でもゴールで止まる", () => {
  const stops = lines.BOARD.map((type, index) => (lines.SQUARES[type].stop ? index : -1)).filter((index) => index >= 0);
  assert.strictEqual(stops.length, 6);
  for (let position = 0; position < lines.BOARD.length; position += 1) {
    for (let steps = 1; steps <= lines.DICE_MAX; steps += 1) {
      const landed = Race.moveTo(lines, position, steps);
      const nextStop = stops.find((index) => index > position);
      assert.ok(landed <= nextStop || nextStop === undefined, "★を越えない");
      assert.ok(landed <= lines.BOARD.length - 1, "ゴールを越えない");
      assert.ok(landed > position || position === 18);
    }
  }
  assert.strictEqual(Race.moveTo(lines, 2, 3), 3);
  assert.strictEqual(Race.moveTo(lines, 17, 3), 18);
});

test("AC-6 調子は0未満・5超にならない", () => {
  assert.deepStrictEqual(Gauge.applyDelta(lines, [5, 0, 3], [2, -2, 1]), [5, 0, 4]);
  const race = startRace();
  Object.keys(lines.TOPICS).forEach((topicId) => {
    for (let index = 0; index < 3; index += 1) {
      const real = Race.applyPick(lines, race.players[0], topicId, index);
      assert.ok(race.players[0].gauges.every((value) => value >= 0 && value <= 5), "範囲内");
      assert.strictEqual(real.length, 3);
    }
  });
});

test("AC-6 選んだ絵はお店の飾りになる（最大6つ）", () => {
  const race = startRace();
  Race.applyPick(lines, race.players[0], "pt1", 0);
  assert.ok(race.players[0].shop.deco.includes(lines.TOPICS.pt1.choices[0].pic));
  Object.keys(lines.TOPICS).concat(Object.keys(lines.JIKEN)).forEach((topicId) => {
    Race.applyPick(lines, race.players[0], topicId, 1);
  });
  assert.ok(race.players[0].shop.deco.length <= 6);
});

test("AC-7 なかまの後押し：好きな調子がいちばん増える絵に+1。使うと役目を終える。席は先に取った方だけ", () => {
  const race = startRace();
  const seatPosition = Number(Object.keys(race.seats)[0]);
  race.players[0].position = seatPosition;
  race.players[1].position = seatPosition;
  const seatId = race.seats[seatPosition];
  assert.strictEqual(Race.claimSeat(race, 0), seatId);
  assert.strictEqual(Race.claimSeat(race, 1), null, "となりは取れない");
  const topic = lines.TOPICS.pt2;
  const boostIndex = Gauge.findBoostIndex(lines, topic, seatId);
  const gaugeIndex = Gauge.findGaugeIndex(lines, lines.NAKAMA[seatId].g);
  const plain = topic.choices[boostIndex].d[gaugeIndex];
  assert.strictEqual(Gauge.decideDelta(lines, topic, boostIndex, seatId)[gaugeIndex], plain + lines.BOOST);
  race.players[0].gauges = [2, 2, 2];
  Race.applyPick(lines, race.players[0], "pt2", boostIndex);
  assert.strictEqual(race.players[0].buddy, null);
  assert.strictEqual(Gauge.findBoostIndex(lines, lines.SPECIAL_TOPICS.hp, seatId), -1, "助け合いには付かない");
});

test("AC-7 なかまの席は、どのマスも違う人（同じなかまは2回出ない）", () => {
  for (let seed = 1; seed < 200; seed += 1) {
    const seats = DrawTopic.makeSeats(lines, helpers.makeSeededRng(seed));
    const ids = Object.values(seats);
    assert.strictEqual(new Set(ids).size, ids.length);
  }
});

test("AC-8 どっち？は1回の遊びで2回まで・スタートと★では起きない・同じマスでも起きる", () => {
  const race = startRace();
  race.players[0].position = lines.BOARD.indexOf("battle");
  assert.ok(Battle.battleHere(lines, race, 0));
  race.players[0].position = 1;
  race.players[1].position = 1;
  assert.ok(Battle.battleHere(lines, race, 0), "相手と同じマス");
  race.players[0].position = 3;
  race.players[1].position = 3;
  assert.ok(!Battle.battleHere(lines, race, 0), "★は除く");
  race.players[0].position = 0;
  race.players[1].position = 0;
  assert.ok(!Battle.battleHere(lines, race, 0), "スタートは除く");
  race.players[0].position = 1;
  race.players[1].position = 1;
  race.battles = 2;
  assert.ok(!Battle.battleHere(lines, race, 0), "3回目は起きない");
});

test("AC-8 勝つとメダル（いちばん低い調子+1）。審判は3人で重ならない", () => {
  const race = startRace();
  const judges = Battle.pickJudges(lines, helpers.makeSeededRng(3));
  assert.strictEqual(new Set(judges).size, 3);
  race.players[0].gauges = [3, 1, 3];
  const outcome = Battle.settleBattle(lines, race, "k1", [1, 0], judges);
  assert.strictEqual(race.battles, 1);
  if (outcome.winner === 0) { assert.strictEqual(race.players[0].medals, 1); }
  assert.strictEqual(outcome.votes.length, 3);
});

test("AC-18 シールのタイプ：0があればおひるね・3つとも3以上でぽかぽか・それ以外は一番高い調子", () => {
  assert.strictEqual(PickResult.pickType(lines, [0, 5, 5]), "sleep");
  assert.strictEqual(PickResult.pickType(lines, [3, 3, 3]), "balance");
  assert.strictEqual(PickResult.pickType(lines, [2, 4, 3]), "r");
  assert.strictEqual(PickResult.pickType(lines, [4, 2, 2]), "t");
  assert.strictEqual(PickResult.pickType(lines, [1, 2, 4]), "e");
  assert.strictEqual(PickResult.stickerName(lines, "balance", "pan"), "ぽかぽか パンやさん");
});

test("AC-18 なかよしのなかま：いちばん多い人。同点はあとの人", () => {
  assert.strictEqual(PickResult.pickMate(lines, ["cmo", "aoi", "cmo"]), "cmo");
  assert.strictEqual(PickResult.pickMate(lines, ["cmo", "aoi"]), "aoi");
  assert.strictEqual(PickResult.pickMate(lines, ["cmo", "aoi", "cmo", "aoi"]), "aoi");
  assert.strictEqual(PickResult.pickMate(lines, []), lines.FALLBACK_MATE);
});

test("AC-5 ★の幕は最初の1回だけ。ゴールは毎回。となりの番では出ない。新しい遊びでまた1回", () => {
  const race = startRace();
  race.players[0].position = 3;
  assert.strictEqual(Race.claimCurtain(lines, race, 0), "stop");
  race.players[0].position = 6;
  assert.strictEqual(Race.claimCurtain(lines, race, 0), "");
  race.players[0].position = 18;
  assert.strictEqual(Race.claimCurtain(lines, race, 0), "goal");
  assert.strictEqual(Race.claimCurtain(lines, race, 0), "goal");
  race.players[1].position = 9;
  assert.strictEqual(Race.claimCurtain(lines, race, 1), "");
  const again = startRace();
  again.players[0].position = 9;
  assert.strictEqual(Race.claimCurtain(lines, again, 0), "stop");
});

test("ゴールの助け合い：先に着くとお礼のリボン、後なら にこにこ+1", () => {
  const race = startRace();
  Race.arriveGoal(lines, race, 1, 0);
  assert.ok(race.players[1].shop.gift);
  race.players[0].gauges = [3, 3, 3];
  Race.arriveGoal(lines, race, 0, 0);
  assert.deepStrictEqual(race.players[0].gauges, [3, 4, 3]);
  assert.ok(Race.isFinished(race));
});
