/**
 * levels.test.js：ミニゲームの段（レベル1〜3）の決まり（AC-43〜AC-47）。
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const helpers = require("./helpers");
const lines = helpers.load("game_lines.js");
const SayLines = helpers.load("say_lines.js");
const Levels = helpers.load("levels.js");
const Stars = helpers.load("stars.js");
const ShopState = helpers.load("shop_state.js");
const MiniShiire = helpers.load("mini_shiire.js");
const MiniNedan = helpers.load("mini_nedan.js");
const MiniNarabe = helpers.load("mini_narabe.js");

const SHOP_GOODS = lines.SHOPS.pan.goods;
const OTHER_GOODS = lines.SHOPS.hana.goods.concat(lines.SHOPS.toy.goods);
const SEED_COUNT = 40;   // 乱数を変えて試す回数
const NEW_LINE_IDS = ["n-lv-up-2", "n-lv-up-3", "n-lv-shiire", "n-lv-nedan", "n-lv-narabe", "n-lv-next", "n-lv-max", "n-lv-end", "n-lv-end-none", "n-shiire-enough"];

/**
 * 乱数を変えながら確認の関数を呼ぶ。
 * @param {function(function(): number)} check 確認
 */
function eachSeed(check) {
  for (let seed = 1; seed <= SEED_COUNT; seed += 1) { check(helpers.makeSeededRng(seed)); }
}

test("AC-44 星3つのミニゲームだけ1段上がる。下がらない・3より上へ行かない・星1〜2は同じ", () => {
  const levels = Levels.newLevels(lines);
  assert.deepStrictEqual(levels, { shiire: 1, nedan: 1, narabe: 1 });
  const ups = Levels.applyResult(lines, levels, { shiire: 3, nedan: 2, narabe: 1 });
  assert.deepStrictEqual(ups, ["shiire"]);
  assert.deepStrictEqual(levels, { shiire: 2, nedan: 1, narabe: 1 });
  Levels.applyResult(lines, levels, { shiire: 3, nedan: 3, narabe: 3 });
  Levels.applyResult(lines, levels, { shiire: 3, nedan: 3, narabe: 3 });
  assert.deepStrictEqual(levels, { shiire: 3, nedan: 3, narabe: 3 }, "3より上へは行かない");
  assert.deepStrictEqual(Levels.applyResult(lines, levels, { shiire: 3, nedan: 3, narabe: 3 }), []);
  Levels.applyResult(lines, levels, { shiire: 1, nedan: 1, narabe: 1 });
  assert.deepStrictEqual(levels, { shiire: 3, nedan: 3, narabe: 3 }, "星1でも下がらない");
});

test("AC-43 段が上がると時間の目安がのび、レベル3はまちがい1回まで星を減らさない", () => {
  assert.deepStrictEqual(Levels.starRule(lines, "shiire", 1), { t1: 20, t2: 40, free: 0 });
  assert.deepStrictEqual(Levels.starRule(lines, "shiire", 3), { t1: 32, t2: 64, free: 1 });
  assert.deepStrictEqual(Levels.starRule(lines, "narabe", 2), { t1: 29, t2: 57, free: 0 });
  assert.strictEqual(Stars.starsOf(lines, "shiire", 30, 0, 1), 2, "レベル1の30秒は星2");
  assert.strictEqual(Stars.starsOf(lines, "shiire", 30, 0, 3), 3, "レベル3の30秒は星3");
  assert.strictEqual(Stars.starsOf(lines, "shiire", 10, 1, 3), 3, "レベル3は1回まで減らさない");
  assert.strictEqual(Stars.starsOf(lines, "shiire", 10, 2, 3), 2);
  assert.strictEqual(Stars.starsOf(lines, "shiire", 10, 1, 2), 2, "レベル2は1回で星が減る");
  assert.strictEqual(Stars.starsOf(lines, "shiire", 30, 0), 2, "段を省くとレベル1");
  const attempt = Stars.newAttempt("shiire", 3);
  Stars.touchAttempt(attempt, 0);
  assert.strictEqual(Stars.submitStars(lines, ShopState.newShop("pan"), attempt, 30).stars, 3);
});

test("AC-45 しいれ：メモは3・4・5つ。ちがう物はいつも3種類。レベル2以上はおおすぎがまちがい", () => {
  const expected = { 1: 3, 2: 4, 3: 5 };
  eachSeed((rng) => [1, 2, 3].forEach((level) => {
    const memo = Levels.shiireMemo(lines, SHOP_GOODS, level, rng);
    assert.strictEqual(memo.length, expected[level]);
    assert.strictEqual(new Set(memo).size, lines.SHIIRE_COUNT);
  }));
  const state = MiniShiire.newShiire(lines, "pan", helpers.makeSeededRng(3), 2);
  const doubled = state.memo.filter((id, index) => state.memo.indexOf(id) !== index)[0];
  assert.strictEqual(MiniShiire.pressGood(state, doubled, 1), "in");
  assert.strictEqual(MiniShiire.pressGood(state, doubled, 2), "in");
  assert.strictEqual(MiniShiire.pressGood(state, doubled, 3), "enough", "3こ目はおおすぎ");
  assert.strictEqual(state.attempt.misses, 1);
  MiniShiire.removeFromBasket(state, 0);
  assert.strictEqual(state.attempt.misses, 1, "かごから戻してもまちがいにならない");
  const first = MiniShiire.newShiire(lines, "pan", helpers.makeSeededRng(3), 1);
  assert.strictEqual(MiniShiire.pressGood(first, first.memo[0], 1), "in");
  assert.strictEqual(MiniShiire.pressGood(first, first.memo[0], 2), "removed", "レベル1はもう一度で戻る");
  const shop = ShopState.newShop("pan");
  ShopState.doShiire(shop, state.memo);
  assert.strictEqual(shop.goods.length, lines.SHIIRE_COUNT, "お店の品物は種類ごとに1つ");
});

test("AC-45 ねだん：レベル2以上は3つの品物ぜんぶに値札。大きい物ほど点が多く、1〜5に収まる", () => {
  const shop = ShopState.newShop("pan");
  ShopState.doShiire(shop, SHOP_GOODS.slice(0, lines.SHIIRE_COUNT));
  eachSeed((rng) => [2, 3].forEach((level) => {
    const state = MiniNedan.newNedan(lines, shop, rng, level);
    assert.strictEqual(state.pair.length, lines.SHIIRE_COUNT);
    const points = state.pair.map((id) => state.targets[id]);
    points.forEach((point) => assert.ok(point >= lines.NEDAN_POINT_MIN && point <= lines.NEDAN_POINT_MAX));
    for (let index = 1; index < points.length; index += 1) { assert.ok(points[index] >= points[index - 1], "小さい物より少なくならない"); }
  }));
  assert.strictEqual(MiniNedan.newNedan(lines, shop, helpers.makeSeededRng(1)).pair.length, 2, "レベル1は今までどおり2つ");
  const total = (level) => {
    let sum = 0;
    eachSeed((rng) => { sum += Object.values(MiniNedan.newNedan(lines, shop, rng, level).targets).reduce((a, b) => a + b, 0); });
    return sum;
  };
  assert.ok(total(3) > total(2), "レベル3は点が大きめ");
});

test("AC-45 ならべる：棚は3・4・5つ。にせの場所は置く物と重ならず、お店の残りの品物から先に混ざる", () => {
  const owned = SHOP_GOODS.slice(0, lines.SHIIRE_COUNT);
  const expected = { 1: 3, 2: 4, 3: 5 };
  eachSeed((rng) => [1, 2, 3].forEach((level) => {
    const slots = Levels.narabeSlots(lines, owned, SHOP_GOODS, OTHER_GOODS, level, rng);
    assert.strictEqual(slots.length, expected[level]);
    owned.forEach((id) => assert.ok(slots.includes(id), "置く物の場所はある"));
    assert.strictEqual(new Set(slots).size, slots.length, "同じ形の場所は2つ無い");
    if (level >= 2) { assert.ok(slots.includes(SHOP_GOODS.filter((id) => !owned.includes(id))[0]), "お店の残りの形が先"); }
  }));
  const shop = ShopState.newShop("pan");
  ShopState.doShiire(shop, owned);
  const slots = Levels.narabeSlots(lines, owned, SHOP_GOODS, OTHER_GOODS, 3, helpers.makeSeededRng(1));
  const state = MiniNarabe.newNarabe(shop, helpers.makeSeededRng(1), 3, slots);
  const decoy = slots.filter((id) => !owned.includes(id))[0];
  assert.strictEqual(MiniNarabe.place(state, owned[0], decoy, 1), "miss", "にせの場所はまちがい");
  owned.forEach((id) => MiniNarabe.place(state, id, id, 2));
  assert.ok(state.done, "置く物がそろえば終わり（にせの場所は空のまま）");
});

test("AC-47 段はページを開いている間だけ。となりのお店は段を持たず、親向けの「レベル1で あそぶ」がある", () => {
  const html = helpers.readWeb("index.html");
  const start = html.slice(html.indexOf('<details id="grownup-start"'), html.indexOf("</details>"));
  assert.ok(start.includes("おとなの かたへ") && start.includes("レベル1で あそぶ"), "はじめの画面の「おとなの かたへ」の中");
  assert.ok(start.indexOf("level-reset-btn") > 0);
  ["rival.js", "battle.js", "rival_turn.js"].forEach((name) => assert.ok(!helpers.readWeb(name).includes("Levels"), `${name} は段を使わない`));
  const app = helpers.readWeb("app.js");
  assert.ok(app.includes("level-reset-btn") && app.includes("newLevels(lines)"));
  ["levels.js", "level_view.js"].forEach((name) => assert.ok(!/localStorage|sessionStorage|cookie/i.test(helpers.readWeb(name)), name));
});

test("AC-47 新しい声の10行：文として足してあり、mp3は置かない（読み上げ）", () => {
  const byId = {};
  SayLines.SAY_LINES.forEach((line) => { byId[line.id] = line; });
  NEW_LINE_IDS.forEach((id) => {
    assert.ok(byId[id] && byId[id].text.length > 0, id);
    assert.strictEqual(byId[id].speaker, "narrator", id);
    assert.ok(!fs.existsSync(path.join(helpers.WEB_DIR, "voice", id + ".mp3")), id + " の mp3 は置かない");
  });
});
