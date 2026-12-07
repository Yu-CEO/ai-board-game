/**
 * page_rules.test.js：ページ・データ・コードの決まりごと（AC-22〜29・31〜38）。
 * 文と数字がデータにだけあること／禁止語／保存領域を使わない／3D・動きを減らす／おとなの かたへ／計測／共有に答えが入らない。
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const helpers = require("./helpers");
const lines = helpers.load("game_lines.js");
const SayLines = helpers.load("say_lines.js");
const Voice = helpers.load("voice.js");
const LiteMode = helpers.load("lite_mode.js");
const ShareX = helpers.load("share_x.js");
const CountPlan = helpers.load("count_plan.js");
const PlayRecord = helpers.load("play_record.js");
const StickerBook = helpers.load("sticker_book.js");

const DATA_FILES = ["game_lines.js", "say_lines.js"];
const codeFiles = () => helpers.listWebFiles().filter((name) => name.endsWith(".js") && !DATA_FILES.includes(name));
// コメント（説明の文）を取り除く。禁止語の検査は「動くコード」だけを対象にするため
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/ .*$/gm, "");
const allText = () => helpers.listWebFiles().map((name) => helpers.readWeb(name)).join("\n");

/** データの中の文（文字列）を全部集める。 */
function collectStrings(value, out) {
  if (typeof value === "string") { out.push(value); }
  else if (value && typeof value === "object") { Object.values(value).forEach((child) => collectStrings(child, out)); }
  return out;
}

// 使わなくなった声の行（仕様の一覧）
const REMOVED_IDS = ["n-shiire", "n-nedan", "t-shiire", "t-nedan", "t-nedan-same", "t-nedan-rev", "n-first", "n-res-win", "n-res-lose", "n-res-draw"];
// 「id」を文字列のつなぎ合わせで作っている行の前の部分（画面のコードで使われる）
const DYNAMIC_PREFIXES = ["topic-", "pick-", "join-", "helpjoin-", "hint-", "mate-", "end-", "guest-", "n-num-", "n-star-", "n-aim-", "n-rec-", "n-sres-", "n-shop-", "n-level-", "rv-", "t-", "n-lv-up-", "n-lv-shiire", "n-lv-nedan", "n-lv-narabe"];

test("AC-22 データは文字・数字だけ（関数を持たない）で、コードに文が書かれていない", () => {
  const stringsInData = collectStrings([lines, SayLines.SAY_LINES.map((line) => line.text)], []);
  const longTexts = stringsInData.filter((text) => /[ぁ-んァ-ン]/.test(text) && text.length >= 6);
  assert.ok(longTexts.length > 100);
  const code = codeFiles().map((name) => helpers.readWeb(name)).join("\n");
  longTexts.forEach((text) => assert.ok(!code.includes(text), `コードに文が書かれている：${text}`));
  const hasFunction = JSON.stringify(lines, (key, value) => (typeof value === "function" ? "FN" : value)).includes('"FN"');
  assert.ok(!hasFunction);
});

test("AC-22 データが読み込めないときは1文を出して画面が壊れない", () => {
  const app = helpers.readWeb("app.js");
  assert.ok(app.includes("load-error"));
  assert.ok(helpers.readWeb("index.html").includes("よみこめませんでした。ページを ひらきなおしてね"));
});

test("AC-23 声：画面の文と声の文は同じ（SAY_LINES から作る）。mp3 が無ければ読み上げの用意がある", () => {
  SayLines.SAY_LINES.forEach((line) => {
    assert.strictEqual(Voice.textOf(line.id), line.text);
    const speech = Voice.prepareSpeech(line.id);
    assert.ok(speech.pitch > 0 && speech.rate > 0 && speech.text.length > 0);
    assert.ok(SayLines.SPEAKERS[line.speaker], `話し手 ${line.speaker}`);
  });
  const voice = helpers.readWeb("voice.js");
  assert.ok(voice.includes('".mp3"') && voice.includes("SpeechSynthesisUtterance"));
});

test("AC-24 使わなくなった10行は、データにも voice/ にも残っていない。データの行は全部どこかで使われる", () => {
  const ids = SayLines.SAY_LINES.map((line) => line.id);
  REMOVED_IDS.forEach((id) => assert.ok(!ids.includes(id), id));
  assert.strictEqual(new Set(ids).size, ids.length, "idの重複");
  const voiceDir = path.join(helpers.WEB_DIR, "voice");
  if (fs.existsSync(voiceDir)) { REMOVED_IDS.forEach((id) => assert.ok(!fs.existsSync(path.join(voiceDir, id + ".mp3")), id)); }
  const code = codeFiles().map((name) => helpers.readWeb(name)).join("\n");
  const unused = ids.filter((id) => !code.includes('"' + id + '"') && !DYNAMIC_PREFIXES.some((prefix) => id.startsWith(prefix)));
  assert.deepStrictEqual(unused, [], "使われていない行");
});

test("AC-25 盤は CSS の3Dだけ。canvas（共有画像以外）・WebGL・外部ライブラリは使わない。48度の傾き", () => {
  codeFiles().filter((name) => !["share_image.js", "share_save.js"].includes(name)).forEach((name) => {
    const text = stripComments(helpers.readWeb(name));
    assert.ok(!/canvas|webgl|WebGL|three\.js/.test(text), `${name} に canvas/WebGL`);
  });
  const css = helpers.readWeb("stage3d.css");
  assert.ok(css.includes("perspective") && css.includes("preserve-3d") && css.includes("rotateX(48deg)"));
  assert.ok(!/<script[^>]+src="https?:/.test(helpers.readWeb("index.html")), "外部スクリプト");
  assert.ok(!/@import|url\(https?:/.test(helpers.readWeb("style.css") + css), "外部の読み込み");
});

test("AC-26 動きを減らす設定：幕を出さず、跳ぶ・転がる・揺れ・紙ふぶきを止める", () => {
  const css = helpers.readWeb("stage3d.css");
  assert.ok(css.includes("prefers-reduced-motion: reduce"));
  ["token3d.hop", "dice-cube.rolling", "curtain-half", "confetti", "shop3d-sway"].forEach((name) => assert.ok(css.includes(name), name));
  assert.ok(helpers.readWeb("curtain_view.js").includes("isReducedMotion()"));
  assert.ok(helpers.readWeb("dom_helper.js").includes("prefers-reduced-motion"));
});

test("AC-27 軽い表示：コア2つ以下かメモリ2GB以下でオン・紙ふぶきは3分の1", () => {
  assert.ok(LiteMode.shouldUseLite({ cores: 2, memoryGb: 8 }));
  assert.ok(LiteMode.shouldUseLite({ cores: 8, memoryGb: 2 }));
  assert.ok(!LiteMode.shouldUseLite({ cores: 4, memoryGb: 4 }));
  assert.ok(!LiteMode.shouldUseLite({}));
  assert.strictEqual(LiteMode.confettiCount(true) * 3, LiteMode.confettiCount(false));
  assert.ok(helpers.readWeb("stage3d.css").includes(".lite .shop3d-sway"));
});

test("AC-28 効果音は最初は消音（おとを押すと出る）", () => {
  const context = { Sound: null };
  const source = helpers.readWeb("sound.js");
  new Function("root", source.replace(/\}\)\(typeof window[^;]*;\s*$/, "})(root);").replace(/^[\s\S]*?\(function \(root\)/, "(function (root)"))(context);
  assert.strictEqual(context.Sound.isOn(), false);
  assert.strictEqual(context.Sound.toggle(), true);
});

test("AC-29 おとなの かたへ：説明・星の決まり（やり直しは1回まで）・情報の扱い・声・作り話・リンク。保存・Xはこの中だけ", () => {
  const html = helpers.readWeb("index.html");
  const adult = html.slice(html.indexOf('<details id="grownup"'), html.indexOf("</details>", html.indexOf('<details id="grownup"')));
  ["1つの あそびで1回まで", "AI の音声合成", "AI は使っていません", "作り話です", "https://yu-ceo.github.io/", "ふれること", "情報の あつかい"].forEach((text) => assert.ok(adult.includes(text), text));
  assert.ok(!adult.includes("何度でも"));
  const outside = html.replace(adult, "");
  ["save-img", "share-x", "http"].forEach((word) => assert.ok(!outside.replace(/<meta[^>]*>/g, "").replace(/<link[^>]*>/g, "").includes(word), `外に ${word}`));
});

test("AC-31・32 共有の文：入るのはタイプ・お店・なかまだけ。投稿画面を開くだけ", () => {
  const text = ShareX.buildShareText(lines, "balance", "pan", "aoi");
  assert.ok(text.includes("ぽかぽか") && text.includes("パンやさん") && text.includes("アオイさん") && text.includes("#おみせすごろく"));
  assert.ok(!/星|ほし|勝|負け|\d/.test(text), "星・勝ち負け・数字は入らない");
  assert.ok(!text.includes("#AI役員会ゲーム"));
  const url = ShareX.buildIntentUrl(lines, "r", "toy", "cmo");
  assert.ok(url.startsWith("https://twitter.com/intent/tweet?text=") && url.includes(encodeURIComponent(lines.SHARE.url)));
  assert.strictEqual(ShareX.buildShareText.length, 4);
  assert.strictEqual(ShareX.buildIntentUrl.length, 4);
  const image = helpers.readWeb("share_image.js");
  assert.ok(/async function drawShareImage\(lines, typeKey, shopType, mateId, shopPictureSvg\)/.test(image));
  assert.ok(!/fonts\.googleapis|@font-face/.test(image), "外のフォントを読み込まない");
  assert.ok(!/stars|gauges|whos|log/.test(image.replace(/shopPictureSvg/g, "")), "星・調子・選んだ答えを受け取らない");
  assert.ok(helpers.readWeb("share_x.js").includes('window.open') === false);
  assert.ok(helpers.readWeb("app.js").includes('window.open(url, "_blank", "noopener")'));
});

test("AC-33・34 計測3つ：公開サイトだけ・決まった名前・手元とトラッキング拒否では送らない", () => {
  const env = { protocol: "https:", hostname: "yu-ceo.github.io", referrer: "", randomValue: "1" };
  assert.ok(CountPlan.planPageView(env).send && CountPlan.planPageView(env).url.includes(encodeURIComponent("/ai-board-game/")));
  assert.ok(CountPlan.planFinish(env).url.includes("ai-board-game-finish"));
  assert.ok(CountPlan.planShareX(env).url.includes("ai-board-game-share-x"));
  assert.ok(!CountPlan.planPageView(Object.assign({}, env, { protocol: "file:" })).send);
  assert.ok(!CountPlan.planPageView(Object.assign({}, env, { hostname: "localhost" })).send);
  assert.ok(!CountPlan.planFinish(Object.assign({}, env, { doNotTrack: "1" })).send);
  assert.ok(!CountPlan.planFinish(Object.assign({}, env, { globalPrivacyControl: true })).send);
  const callers = codeFiles().filter((name) => /countFinish|countShareX|countPageView/.test(helpers.readWeb(name)) && !["count_send.js", "count_plan.js"].includes(name));
  assert.deepStrictEqual(callers, ["app.js"]);
  const app = helpers.readWeb("app.js");
  assert.strictEqual((app.match(/CountSend\./g) || []).length, 3);
});

test("AC-35 Cookie・保存領域を使わない。入力欄が無い。CSPで外に足すのは計測の送り先だけ", () => {
  const code = codeFiles().map((name) => stripComments(helpers.readWeb(name))).join("\n");
  ["localStorage", "sessionStorage", "document.cookie", "indexedDB"].forEach((word) => assert.ok(!code.includes(word), word));
  const html = helpers.readWeb("index.html");
  assert.ok(!/<input|<textarea|<select/.test(html));
  const csp = html.match(/Content-Security-Policy" content="([^"]*)"/)[1];
  const hosts = csp.match(/https:\/\/[a-z.]+/g);
  assert.deepStrictEqual([...new Set(hosts)], ["https://yuceo.goatcounter.com"]);
});

test("AC-36 文にお金・投資の言葉と既存のゲーム名が入っていない", () => {
  const texts = collectStrings([lines.TOPICS, lines.JIKEN, lines.NAKAYOSHI, lines.HELP, lines.ENDINGS, lines.RESULT_LINE, lines.SHARE, lines.NAKAMA, lines.SHOPS, lines.GOODS, SayLines.SAY_LINES], []).join("\n");
  helpers.FORBIDDEN_ADVICE_WORDS.concat(helpers.FORBIDDEN_GAME_NAMES, ["もうけ", "売上", "投資", "必ず", "儲"]).forEach((word) => {
    assert.ok(!texts.includes(word), `禁止語 ${word}`);
  });
});

test("AC-37 機密・社内の言葉・試作の確認用パネルが入っていない", () => {
  const everything = helpers.listWebFiles().map((name) => helpers.readWeb(name)).join("\n") + fs.readFileSync(path.join(helpers.WEB_DIR, "..", "README.md"), "utf-8");
  helpers.FORBIDDEN_SECRET_WORDS.concat(["確認用", "#go=", "試作", "dev-panel", "dev-log"], helpers.loadConfidentialWords()).forEach((word) => {
    assert.ok(!everything.includes(word), `入っている：${word}`);
  });
});

test("AC-38 押せるものは56px以上・広告っぽい部品名を使わない・360px幅でも横にはみ出さない作り", () => {
  const css = helpers.readWeb("style.css");
  assert.ok(css.includes("--tap: 56px"));
  assert.ok(/\.goods-tile[^}]*width: 84px/.test(css) && /\.coin-btn[^}]*width: 76px/.test(css));
  assert.ok(css.includes("overflow-x: hidden"));
  const names = (allText().match(/(?:class|id)="[^"]*"/g) || []).join(" ") + (css.match(/[.#][a-z0-9-]+/g) || []).join(" ");
  assert.ok(!/(^|[\s.#"_-])(ad|ads|adv|banner|sponsor)([\s"_-]|$)/.test(names), "広告っぽい名前");
});

test("さっきの きろく・シールちょうは、ページを開いているあいだだけ（保存しない）", () => {
  const record = PlayRecord.newRecord();
  assert.strictEqual(PlayRecord.findLast(record, "pan"), null);
  assert.strictEqual(PlayRecord.compareWithLast(lines, null, { shiire: 3, nedan: 3, narabe: 3 }), "first");
  PlayRecord.remember(record, "pan", { shiire: 2, nedan: 2, narabe: 2 });
  assert.strictEqual(PlayRecord.compareWithLast(lines, PlayRecord.findLast(record, "pan"), { shiire: 3, nedan: 2, narabe: 2 }), "up");
  assert.strictEqual(PlayRecord.compareWithLast(lines, PlayRecord.findLast(record, "pan"), { shiire: 2, nedan: 2, narabe: 2 }), "same");
  assert.strictEqual(PlayRecord.compareWithLast(lines, PlayRecord.findLast(record, "pan"), { shiire: 1, nedan: 2, narabe: 2 }), "down");
  const book = StickerBook.newBook();
  assert.ok(StickerBook.addSticker(book, "pan", "sleep"));
  assert.ok(!StickerBook.addSticker(book, "pan", "sleep"));
  assert.strictEqual(StickerBook.listSlots(lines, book).length, 15);
});

test("AC-15 かぞえよう・オープン：違っても止まらず、数え直し／正しい品物に印", () => {
  const MiniCount = helpers.load("mini_count.js");
  const MiniOpen = helpers.load("mini_open.js");
  const count = MiniCount.newCount(helpers.makeFixedRng([0.5]));
  const wrong = count.answer === 1 ? 2 : 1;
  assert.strictEqual(MiniCount.pressNumber(count, wrong), "recount");
  assert.ok(!count.done);
  assert.strictEqual(MiniCount.pressNumber(count, count.answer), "ok");
  const open = MiniOpen.newOpen({ goods: ["roll", "bread", "cake"] }, helpers.makeSeededRng(4));
  const wanted = open.orders[0];
  assert.strictEqual(MiniOpen.giveGood(open, wanted === "roll" ? "bread" : "roll"), "wrong");
  assert.strictEqual(open.hint, wanted);
  MiniOpen.giveGood(open, wanted);
  assert.strictEqual(open.hint, null);
  open.orders.slice(1).forEach((good, index, rest) => {
    assert.strictEqual(MiniOpen.giveGood(open, good), index === rest.length - 1 ? "done" : "ok");
  });
});
