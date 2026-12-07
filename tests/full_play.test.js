/**
 * full_play.test.js：決まった乱数で最後まで遊ぶ全体の試し（AC-16・AC-20・AC-21）。
 * 3つの強さ × 3つのお店 × 乱数 約3,000回。
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const helpers = require("./helpers");
const { lines, KID_STARS, playGame } = require("./simulate");
const PickResult = helpers.load("pick_result.js");
const Stars = helpers.load("stars.js");

const LEVELS = Object.keys(lines.RIVAL.levels);
const SHOPS = Object.keys(lines.SHOPS);
const GAMES_PER_COMBINATION = 334;   // 3 × 3 × 334 ＝ 約3,000回
const STOP_TYPES = Object.keys(lines.SQUARES).filter((type) => lines.SQUARES[type].stop && type !== "goal");

/**
 * 全組み合わせで遊んで、1回ごとに確認の関数を呼ぶ。
 * @param {function(Object, string, string)} check 結果・強さ・お店
 */
function forEachGame(check) {
  let seed = 1;
  LEVELS.forEach((level) => SHOPS.forEach((shop) => {
    for (let count = 0; count < GAMES_PER_COMBINATION; count += 1) {
      seed += 1;
      check(playGame(level, helpers.makeSeededRng(seed), { shop }), level, shop);
    }
  }));
}

test("AC-20 どの組み合わせも最後まで遊べて、決まりを守る", () => {
  forEachGame((game) => {
    assert.ok(game.finished, "2人ともゴールに着く");
    assert.ok(["win", "lose", "draw"].includes(game.result.result), "結果が1つ決まる");
    STOP_TYPES.forEach((type) => {
      [0, 1].forEach((side) => assert.strictEqual(game.landings[side][type], 1, `${type} に1回ずつ止まる`));
    });
    assert.ok(game.battleCount <= lines.BATTLE.max, "どっち？は2回以下");
    assert.strictEqual(new Set(game.claimed).size, game.claimed.length, "同じなかまは2回出ない");
    game.race.players.forEach((player) => assert.ok(player.common.length >= 0 && player.jiken.length >= 0));
  });
});

test("AC-16 勝ち負けは星の合計だけで決まる（サイコロ・メダル・先着は関係ない）", () => {
  forEachGame((game) => {
    const mine = Stars.starTotal(lines, game.race.players[0].shop);
    const rival = Stars.starTotal(lines, game.race.players[1].shop);
    const expected = mine > rival ? "win" : mine < rival ? "lose" : "draw";
    assert.strictEqual(game.result.result, expected);
  });
  const race = playGame("easy", helpers.makeSeededRng(5)).race;
  const before = PickResult.compareStars(lines, race).result;
  race.players[0].medals += 5;
  race.players[0].rolls += 9;
  race.players[0].goalOrder = 2;
  assert.strictEqual(PickResult.compareStars(lines, race).result, before);
});

test("AC-21 5つのタイプがそろって出る・となりの星の平均と勝つ割合が目安どおり", () => {
  const types = new Set();
  const starSums = {};
  const wins = {};
  const counts = {};
  forEachGame((game, level) => {
    game.race.players.forEach((player) => types.add(PickResult.pickType(lines, player.gauges)));
    const rivalAverage = Stars.starTotal(lines, game.race.players[1].shop) / lines.STAR_GAMES.length;
    starSums[level] = (starSums[level] || 0) + rivalAverage;
    counts[level] = (counts[level] || 0) + 1;
  });
  ["sleep", "balance", "t", "r", "e"].forEach((type) => assert.ok(types.has(type), `${type} が出る`));
  const expectedAverage = { easy: 1.7, normal: 2.2, strong: 2.6 };
  LEVELS.forEach((level) => {
    assert.ok(Math.abs(starSums[level] / counts[level] - expectedAverage[level]) <= 0.1, `${level} の星の平均`);
  });
  const expectedWin = { easy: 0.69, normal: 0.30, strong: 0.08 };
  LEVELS.forEach((level) => {
    let won = 0;
    let played = 0;
    for (let seed = 1; seed <= 3000; seed += 1) {
      const result = playGame(level, helpers.makeSeededRng(seed + 9000), { kidStars: KID_STARS.normal }).result.result;
      played += 1;
      if (result === "win") { won += 1; }
    }
    wins[level] = won / played;  // AC-21 の数え方：勝ち÷全部の回数（引き分けも分母に入れる）
    assert.ok(Math.abs(wins[level] - expectedWin[level]) <= 0.05, `${level} の勝つ割合 ${wins[level]}`);
  });
});

// 段が上がって星3の出やすさが下がった子（星3が70%→55%）の星の出やすさ [星1, 星2, 星3]（AC-43）
const KID_AFTER_LEVEL_UP = [0.05, 0.4, 0.55];
const WIN_GAMES = 600;   // 強さごとの回数
const WIN_DROP_MAX = 0.17;   // 段が上がっても、勝つ割合が下がってよい幅の上限（17ポイント。ふつうの強さの試算が約14ポイント下がる）

/**
 * 決まった星の出やすさの子が、となりに勝つ割合（勝ち÷全部の回数）。
 * @param {string} level となりの強さ
 * @param {number[]} kidStars 星の出やすさ
 * @param {number} seedStart 乱数の種の始め
 * @returns {number}
 */
function winRateOf(level, kidStars, seedStart) {
  let wins = 0;
  for (let count = 0; count < WIN_GAMES; count += 1) {
    const game = playGame(level, helpers.makeSeededRng(seedStart + count), { kidStars });
    if (game.result.result === "win") { wins += 1; }
  }
  return wins / WIN_GAMES;
}

test("AC-43 段が上がって星3が取りにくくなっても、勝つ割合は大きく崩れない（強さごとの試算）", () => {
  const rates = {};
  LEVELS.forEach((level, index) => {
    const before = winRateOf(level, KID_STARS.good, 50000 + index * WIN_GAMES);
    const after = winRateOf(level, KID_AFTER_LEVEL_UP, 90000 + index * WIN_GAMES);
    rates[level] = after;
    assert.ok(before - after <= WIN_DROP_MAX, `${level}：${before} → ${after}`);
    assert.ok(after > 0.1, `${level} でも勝てることがある`);
  });
  assert.ok(rates.easy > rates.normal && rates.normal > rates.strong, "強いほど勝ちにくい");
});
