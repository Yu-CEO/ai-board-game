/**
 * dice_throw.test.js：投げるサイコロの入力と時間（AC-42）。
 * 1回押すだけ・Enter・Space・長押し・指が外れたときのどれでも1回だけ投げること、出る目の決め方が変わらないこと、
 * 動きを減らす・軽い表示では使わないこと。
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const helpers = require("./helpers");
const { wireThrowInput } = helpers.load("throw_input.js");
helpers.load("dice_path.js");
helpers.load("dice_throw.js");
const lines = helpers.load("game_lines.js");
const Race = helpers.load("race.js");

/**
 * テスト用のボタン（イベントを受け取って、あとで呼べる）。
 * @returns {Object} button と counts（押しはじめ・離したの回数）と fire（イベントを起こす）
 */
function makeFakeButton() {
  const handlers = {};
  const counts = { hold: 0, release: 0 };
  let idle = true;
  const button = { addEventListener: (name, handler) => { handlers[name] = handler; } };
  wireThrowInput(button, {
    hold: () => { counts.hold += 1; idle = false; },
    release: () => { counts.release += 1; idle = true; },
    isIdle: () => idle
  });
  const fire = (name, event) => handlers[name](Object.assign({ button: 0, key: "", repeat: false, preventDefault() {} }, event));
  return { counts, fire };
}

test("AC-42 長押し（押す→離す）で1回投げる。そのあとのクリックでは重ねて投げない", () => {
  const { counts, fire } = makeFakeButton();
  fire("pointerdown", {});
  fire("pointerup", {});
  assert.deepStrictEqual(counts, { hold: 1, release: 1 });
});

test("AC-42 1回押すだけ（クリック）でも1回投げる", () => {
  const { counts, fire } = makeFakeButton();
  fire("click", {});
  assert.strictEqual(counts.release, 1);
});

test("AC-42 Enter と Space は、押している間振って離すと投げる（押しっぱなしの連打では増えない）", () => {
  ["Enter", " "].forEach((key) => {
    const { counts, fire } = makeFakeButton();
    fire("keydown", { key });
    fire("keydown", { key, repeat: true });
    fire("keyup", { key });
    assert.deepStrictEqual(counts, { hold: 1, release: 1 }, key);
  });
  const { counts, fire } = makeFakeButton();
  fire("keydown", { key: "a" });
  fire("keyup", { key: "a" });
  assert.deepStrictEqual(counts, { hold: 0, release: 0 });
});

test("AC-42 指がボタンから外れても（pointercancel）投げる。右クリックのメニューは出さない", () => {
  const { counts, fire } = makeFakeButton();
  fire("pointerdown", {});
  fire("pointercancel", {});
  assert.strictEqual(counts.release, 1);
  let prevented = false;
  fire("contextmenu", { preventDefault() { prevented = true; } });
  assert.ok(prevented);
});

test("AC-42 合計の時間は約1.5秒以内（あなた1.43秒・となり約1.05秒）。はねるのは3回と2回", () => {
  const { TIMING } = globalThis.DiceThrow;
  const total = (timing) => timing.hops.reduce((sum, hop) => sum + hop[0], timing.fly + timing.show + timing.fade);
  assert.strictEqual(total(TIMING.normal), 1430);
  assert.ok(total(TIMING.short) <= 1100);
  assert.strictEqual(TIMING.normal.hops.length, 3);
  assert.strictEqual(TIMING.short.hops.length, 2);
});

test("AC-42 出る目は今までの rollDie と同じ決め方（1〜3が同じ確率）で、投げる演出は目を変えない", () => {
  const source = helpers.readWeb("dice_throw.js");
  assert.ok(source.includes("deps.pick()"), "離した時に pick() で決める");
  assert.ok(!/Math\.random\(\)\s*\*\s*3/.test(source), "目をこのファイルで決めない");
  assert.ok(helpers.readWeb("roll_control.js").includes("pick: options.pick"));
  assert.ok(helpers.readWeb("app.js").includes("root.Race.rollDie(lines, rng)"));
  const counts = { 1: 0, 2: 0, 3: 0 };
  const rng = helpers.makeSeededRng(11);
  for (let index = 0; index < 3000; index += 1) { counts[Race.rollDie(lines, rng)] += 1; }
  Object.values(counts).forEach((count) => assert.ok(count > 900 && count < 1100));
});

test("AC-42 動きを減らす設定・軽い表示・古いブラウザでは、今の小さなサイコロのまま", () => {
  const source = helpers.readWeb("roll_control.js");
  assert.ok(source.includes("isReducedMotion()") && source.includes('classList.contains("lite")') && source.includes('"animate" in Element.prototype'));
  assert.ok(source.includes('button.addEventListener("click"'), "投げないときはクリックで転がす");
  assert.ok(helpers.readWeb("stage3d.css").includes(".td-layer { display: none; }"));
});

test("AC-42 「3！」の数字と点の数が出て、声（n-num-）でも読む", () => {
  const source = helpers.readWeb("dice_throw.js");
  assert.ok(source.includes('"！</b>') && source.includes("<i></i>"));
  assert.ok(helpers.readWeb("roll_control.js").includes('"n-num-" + count'));
});

test("AC-42 はねる場所の計算：回数ぶん＋1か所・止まる場所は盤の中心・画面の中に収まる", () => {
  const DicePath = helpers.load("dice_path.js");
  const rect = { left: 12, top: 300, width: 336, height: 330 };
  [2, 3].forEach((hops) => {
    const points = DicePath.landPoints(rect, 740, 108, hops);
    assert.strictEqual(points.length, hops + 1);
    assert.strictEqual(points[points.length - 1].x, 12 + 336 / 2);
    points.forEach((point) => assert.ok(point.y >= 0 && point.y <= 740));
  });
  const frames = DicePath.arcFrames({ x: 0, y: 100 }, { x: 100, y: 100 }, { peak: 50, fromScale: 1, toScale: 0.8, fromHand: false }, 100);
  assert.strictEqual(frames.body.length, 3);
  assert.strictEqual(frames.shadow.length, 3);
});
