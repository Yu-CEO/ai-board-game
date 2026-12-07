/**
 * levels.js：ミニゲームの「段」（レベル1〜3）の計算だけ（画面に触れない。乱数は外から渡す）。
 * 星3つを取ったミニゲームは、次の遊びで1段むずかしくなる（星1〜2なら段はそのまま・下がらない）。
 * 段が上がったぶん時間の目安をのばし、レベル3はまちがい1回まで星を減らさない（上手な子は段が上がっても星3が取れる）。
 * となりのお店は段を持たない。段は「ページを開いているあいだだけ」覚える（端末には保存しない・覚える場所は app.js の変数）。
 * 主な関数：newLevels・starRule・shiireMemo・nedanTargets・narabeSlots・applyResult
 * 数字は game_lines.js の LEVELS。使うファイル：stars.js・mini_shiire.js・mini_nedan.js・mini_narabe.js・app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var DrawTopic = isNode ? require("./draw_topic.js") : root.DrawTopic;

  var FIRST_LEVEL = 1;

  /**
   * 全部レベル1の段を作る。
   * @param {Object} lines game_lines.js のデータ
   * @returns {Object} { shiire: 1, nedan: 1, narabe: 1 }
   */
  function newLevels(lines) {
    var levels = {};
    lines.LEVELS.keys.forEach(function (key) { levels[key] = FIRST_LEVEL; });
    return levels;
  }

  /**
   * 星の基準（時間と、許すまちがい）を段に合わせる。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} key ミニゲーム
   * @param {number} level 段（1〜3）
   * @returns {{t1: number, t2: number, free: number}} 秒とまちがい（例：しいれ レベル3 → 32秒・64秒・1回）
   */
  function starRule(lines, key, level) {
    var base = lines.STAR_RULE[key];
    var scale = lines.LEVELS.timeScale[key][level - 1];
    return { t1: Math.round(base.t1 * scale), t2: Math.round(base.t2 * scale), free: lines.LEVELS.freeMiss[level - 1] };
  }

  /**
   * しいれのメモ。レベル1＝3つ（ちがう物）／2＝4つ（1つは2こ）／3＝5つ（2つが2こ）。ちがう物はいつも3種類。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} shopGoods お店の品物（4つ）
   * @param {number} level 段
   * @param {function(): number} rng 乱数
   * @returns {string[]} メモの品物id
   */
  function shiireMemo(lines, shopGoods, level, rng) {
    var kinds = DrawTopic.shuffle(shopGoods, rng).slice(0, lines.SHIIRE_COUNT);
    var memo = kinds.slice();
    for (var extra = 1; extra < level; extra += 1) { memo.push(kinds[extra - 1]); }
    return level === FIRST_LEVEL ? memo : DrawTopic.shuffle(memo, rng);
  }

  /**
   * ねだんの値札の点。sizes は大きさ（小さい順）。大きい物ほど点が多い（最大5）。
   * レベル2＝3つ（3つの品物ぜんぶ）／3＝3つで点が大きめ。（レベル1は mini_nedan.js の makeTargets）
   * @param {Object} lines game_lines.js のデータ
   * @param {number[]} sizes 品物の大きさ（小さい順）
   * @param {number} level 段（2か3）
   * @param {function(): number} rng 乱数
   * @returns {number[]} 品物ごとの点
   */
  function nedanTargets(lines, sizes, level, rng) {
    var jitter = function () { return Math.floor(rng() * lines.LEVELS.pointJitter); };
    var min = lines.NEDAN_POINT_MIN;
    var max = lines.NEDAN_POINT_MAX;
    var points = [];
    sizes.forEach(function (size, index) {
      var point = size + lines.LEVELS.pointBonus[level - 1] + jitter();
      if (index > 0) {
        // 前の品物より大きい物は、前の値札より少なくとも1つ多くする（同じ大きさなら同じでよい）
        var isBigger = size > sizes[index - 1];
        var lowest = isBigger ? points[index - 1] + 1 : points[index - 1];
        point = Math.max(point, lowest);
      }
      points.push(Math.min(max, Math.max(min, point)));
    });
    return points;
  }

  /**
   * ならべるの棚。レベル1＝品物の数だけ／2＝にせ1つ／3＝にせ2つ。にせは「お店の残りの品物」→「ほかのお店の品物」の順。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} owned しいれた品物（置く物）
   * @param {string[]} shopGoods お店の品物（4つ）
   * @param {string[]} otherGoods ほかのお店の品物
   * @param {number} level 段
   * @param {function(): number} rng 乱数
   * @returns {string[]} 棚の場所の形（品物id）
   */
  function narabeSlots(lines, owned, shopGoods, otherGoods, level, rng) {
    var decoyCount = lines.LEVELS.shelfDecoys[level - 1];
    if (decoyCount === 0) { return owned.slice(); }
    var rest = shopGoods.filter(function (good) { return owned.indexOf(good) < 0; });
    var decoys = rest.concat(DrawTopic.shuffle(otherGoods, rng)).slice(0, decoyCount);
    return DrawTopic.shuffle(owned.concat(decoys), rng);
  }

  /**
   * ゲームの終わりに、星3つのミニゲームを1段上げる（最大まで）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} levels 段（書きかえる）
   * @param {Object} stars お店の星 { shiire, nedan, narabe }
   * @returns {string[]} 上がったミニゲーム
   */
  function applyResult(lines, levels, stars) {
    var ups = [];
    lines.LEVELS.keys.forEach(function (key) {
      if (stars[key] === lines.STAR_MAX && levels[key] < lines.LEVELS.max) {
        levels[key] += 1;
        ups.push(key);
      }
    });
    return ups;
  }

  var api = { newLevels: newLevels, starRule: starRule, shiireMemo: shiireMemo, nedanTargets: nedanTargets,
    narabeSlots: narabeSlots, applyResult: applyResult };
  if (isNode) { module.exports = api; }
  else { root.Levels = api; }
})(typeof window !== "undefined" ? window : globalThis);
