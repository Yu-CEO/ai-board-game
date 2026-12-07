/**
 * stars.test.js：星の決まり・もういちど1回・ミニゲーム3つ・お店の豪華さ（AC-11・13・14）。
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const helpers = require("./helpers");
const lines = helpers.load("game_lines.js");
const Stars = helpers.load("stars.js");
const ShopState = helpers.load("shop_state.js");
const MiniShiire = helpers.load("mini_shiire.js");
const MiniNedan = helpers.load("mini_nedan.js");
const MiniNarabe = helpers.load("mini_narabe.js");
const PickResult = helpers.load("pick_result.js");

test("AC-11 星の境目：秒数（しいれ・ねだん 20/40、ならべる 25/50）", () => {
  ["shiire", "nedan"].forEach((key) => {
    assert.strictEqual(Stars.starsOf(lines, key, 20, 0), 3);
    assert.strictEqual(Stars.starsOf(lines, key, 20.1, 0), 2);
    assert.strictEqual(Stars.starsOf(lines, key, 40, 0), 2);
    assert.strictEqual(Stars.starsOf(lines, key, 40.1, 0), 1);
  });
  assert.strictEqual(Stars.starsOf(lines, "narabe", 25, 0), 3);
  assert.strictEqual(Stars.starsOf(lines, "narabe", 25.1, 0), 2);
  assert.strictEqual(Stars.starsOf(lines, "narabe", 50, 0), 2);
  assert.strictEqual(Stars.starsOf(lines, "narabe", 50.1, 0), 1);
});

test("AC-11 まちがい分：0回=0・1〜2回=1・3回以上=2。最低1", () => {
  assert.strictEqual(Stars.starsOf(lines, "shiire", 1, 1), 2);
  assert.strictEqual(Stars.starsOf(lines, "shiire", 1, 2), 2);
  assert.strictEqual(Stars.starsOf(lines, "shiire", 1, 3), 1);
  assert.strictEqual(Stars.starsOf(lines, "shiire", 1, 30), 1);
  assert.strictEqual(Stars.starsOf(lines, "shiire", 999, 99), 1);
  assert.strictEqual(Stars.starsOf(lines, "shiire", 30, 1), 1);
});

test("AC-11 しいれ：メモに無い物を押すとまちがい。時間は最初に触ったときから", () => {
  const state = MiniShiire.newShiire(lines, "pan", helpers.makeSeededRng(1));
  const wrong = lines.SHOPS.pan.goods.find((id) => !state.memo.includes(id));
  assert.strictEqual(state.memo.length, 3);
  assert.strictEqual(Stars.meterStars(lines, state.attempt, 500), 3, "触る前は星3つ");
  assert.strictEqual(MiniShiire.pressGood(state, wrong, 100), "miss");
  assert.strictEqual(state.attempt.misses, 1);
  state.memo.slice(0, 2).forEach((id, index) => MiniShiire.pressGood(state, id, 101 + index));
  assert.strictEqual(MiniShiire.pressGood(state, state.memo[2], 110), "done");
  const shop = ShopState.newShop("pan");
  const outcome = Stars.submitStars(lines, shop, state.attempt, 110);
  assert.strictEqual(outcome.stars, 2, "10秒・まちがい1回 → 星2");
});

test("AC-11 ねだん：多く置く＝まちがい／少ないまま2.5秒止まる＝まちがい／1つずつ増やすのは数えない", () => {
  const shop = ShopState.newShop("pan");
  ShopState.doShiire(shop, ["roll", "bread", "cake"]);
  const state = MiniNedan.newNedan(lines, shop, helpers.makeSeededRng(2));
  const [small, big] = state.pair;
  assert.ok(state.targets[big] > state.targets[small]);
  const target = state.targets[big];
  assert.ok(target <= 5 && state.targets[small] >= 1);
  assert.strictEqual(MiniNedan.pressCoin(state, big, 1, 10), "under");
  assert.ok(!MiniNedan.checkStall(lines, state, big, 11), "まだ待つ");
  MiniNedan.pressCoin(state, big, 2 > target ? 1 : 2, 11);
  assert.strictEqual(state.attempt.misses, 0, "1つずつ増やしてもまちがいではない");
  assert.ok(MiniNedan.checkStall(lines, state, big, 11 + lines.NEDAN_STALL_SEC) || state.targets[big] <= 2);
  const before = state.attempt.misses;
  if (target < 5) { assert.strictEqual(MiniNedan.pressCoin(state, big, 5, 20), "over"); assert.strictEqual(state.attempt.misses, before + 1); }
  MiniNedan.pressCoin(state, big, target, 21);
  assert.strictEqual(MiniNedan.pressCoin(state, small, state.targets[small], 22), "done");
});

test("AC-11 ならべる：違う形はまちがい。やりなおしは数えない", () => {
  const shop = ShopState.newShop("pan");
  ShopState.doShiire(shop, ["roll", "bread", "cake"]);
  const state = MiniNarabe.newNarabe(shop, helpers.makeSeededRng(3));
  assert.strictEqual(MiniNarabe.place(state, "roll", "bread", 5), "miss");
  assert.strictEqual(state.attempt.misses, 1);
  MiniNarabe.place(state, "roll", "roll", 6);
  MiniNarabe.resetNarabe(state);
  assert.strictEqual(state.attempt.misses, 1, "やりなおしは数えない");
  assert.strictEqual(state.attempt.startedAt, 5);
  MiniNarabe.place(state, "roll", "roll", 7);
  MiniNarabe.place(state, "bread", "bread", 8);
  assert.strictEqual(MiniNarabe.place(state, "cake", "cake", 9), "done");
});

test("AC-12 ほしメーターは、遅くなる・まちがえると下がる", () => {
  const attempt = Stars.newAttempt("shiire");
  Stars.touchAttempt(attempt, 0);
  assert.strictEqual(Stars.meterStars(lines, attempt, 10), 3);
  assert.strictEqual(Stars.meterStars(lines, attempt, 30), 2);
  Stars.missAttempt(attempt, 30);
  assert.strictEqual(Stars.meterStars(lines, attempt, 30), 1);
});

test("AC-13 もういちどは1回だけ。良い方の星が残り、1回目で星3つなら出ない", () => {
  const shop = ShopState.newShop("pan");
  const first = Stars.newAttempt("narabe");
  Stars.touchAttempt(first, 0);
  const outcomeOne = Stars.submitStars(lines, shop, first, 30);
  assert.strictEqual(outcomeOne.stars, 2);
  assert.ok(outcomeOne.canRetry && outcomeOne.firstTry);
  const second = Stars.newAttempt("narabe");
  Stars.touchAttempt(second, 0);
  Stars.missAttempt(second, 1);
  Stars.missAttempt(second, 2);
  Stars.missAttempt(second, 3);
  const outcomeTwo = Stars.submitStars(lines, shop, second, 5);
  assert.strictEqual(outcomeTwo.stars, 2 - 1);
  assert.strictEqual(outcomeTwo.best, 2, "悪くなっても良い方が残る");
  assert.ok(!outcomeTwo.canRetry && !outcomeTwo.firstTry, "2回目のあとは出ない・調子は増えない");
  const perfect = Stars.newAttempt("shiire");
  Stars.touchAttempt(perfect, 0);
  assert.ok(!Stars.submitStars(lines, ShopState.newShop("pan"), perfect, 5).canRetry);
});

test("AC-14 前の回より増えたかが分かる", () => {
  const shop = ShopState.newShop("pan");
  const slow = Stars.newAttempt("shiire");
  Stars.touchAttempt(slow, 0);
  assert.ok(!Stars.submitStars(lines, shop, slow, 30).improved);
  const quick = Stars.newAttempt("shiire");
  Stars.touchAttempt(quick, 0);
  assert.ok(Stars.submitStars(lines, shop, quick, 5).improved);
});

test("AC-14 星でお店が豪華になる：星2で1つ・星3で2つ・7個以上で金の星・階は3・6・9個", () => {
  const shop = ShopState.newShop("pan");
  shop.stars = { shiire: 1, nedan: 2, narabe: 3 };
  const counts = Stars.luxuryCounts(lines, shop);
  assert.deepStrictEqual([counts.shiire, counts.nedan, counts.narabe, counts.total, counts.goldRoof], [0, 1, 2, 3, false]);
  shop.stars = { shiire: 3, nedan: 3, narabe: 3 };
  assert.ok(Stars.luxuryCounts(lines, shop).goldRoof);
  assert.strictEqual(Stars.luxuryCounts(lines, shop).total, 6);
  shop.stars = { shiire: 3, nedan: 2, narabe: 2 };
  assert.ok(Stars.luxuryCounts(lines, shop).goldRoof, "星の合計7");
  shop.stars = { shiire: 3, nedan: 2, narabe: 1 };
  assert.ok(!Stars.luxuryCounts(lines, shop).goldRoof, "星の合計6");
  [[1, 1, 0, 0], [2, 1, 0, 1], [2, 2, 1, 1], [2, 2, 2, 2], [3, 3, 2, 2], [3, 3, 3, 3]].forEach(([a, b, c, floors]) => {
    shop.stars = { shiire: a, nedan: b, narabe: c };
    assert.strictEqual(Stars.buildingFloors(lines, shop), floors);
  });
});

test("つぎにねらう所：星がいちばん少ないミニゲーム。全部星3つなら all", () => {
  const shop = ShopState.newShop("pan");
  shop.stars = { shiire: 3, nedan: 1, narabe: 2 };
  assert.strictEqual(PickResult.findAimKey(lines, shop), "nedan");
  shop.stars = { shiire: 3, nedan: 3, narabe: 3 };
  assert.strictEqual(PickResult.findAimKey(lines, shop), "all");
});
