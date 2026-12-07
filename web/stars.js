/**
 * stars.js：ミニゲーム（しいれ・ねだん・ならべる）の「星」の計算と、お店の豪華さ（画面なし）。
 * 星 ＝ 3 − 遅い分 − まちがい分（最低1）。時間は最初に触ったときから測る。時計の表示や急がせる仕組みは持たない。
 * 主な関数：starsOf・newAttempt・touchAttempt・missAttempt・meterStars・submitStars・canRetry・starTotal・luxuryCounts・buildingFloors
 * 秒数は呼ぶ側（画面・テスト）が渡す。決まりの数字は game_lines.js の STAR_RULE など。
 * 使うファイル：mini_shiire.js・mini_nedan.js・mini_narabe.js・pick_result.js・rival.js・app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Levels = isNode ? require("./levels.js") : root.Levels;

  /**
   * 秒数とまちがいの数から星を決める。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} key ミニゲーム（shiire・nedan・narabe）
   * @param {number} seconds 最初に触ってからの秒数
   * @param {number} misses まちがいの数
   * @param {number} [level] 段（省略はレベル1）。段が上がると時間をのばし、レベル3はまちがい1回まで減らさない
   * @returns {number} 星1〜3（例：しいれ 18秒・まちがい0 → 3、45秒・まちがい3 → 1）
   */
  function starsOf(lines, key, seconds, misses, level) {
    var rule = Levels.starRule(lines, key, level || 1);
    misses = Math.max(0, misses - rule.free);
    var slowPenalty = 2;
    if (seconds <= rule.t1) { slowPenalty = 0; }
    else if (seconds <= rule.t2) { slowPenalty = 1; }
    var missPenalty = 2;
    if (misses === 0) { missPenalty = 0; }
    else if (misses <= lines.MISS_FEW_MAX) { missPenalty = 1; }
    return Math.max(lines.STAR_MIN, lines.STAR_MAX - slowPenalty - missPenalty);
  }

  /**
   * 1回ぶんの挑戦の記録を作る（まだ触っていない）。
   * @param {string} key ミニゲーム
   * @param {number} [level] 段（省略はレベル1）
   * @returns {Object}
   */
  function newAttempt(key, level) { return { key: key, level: level || 1, startedAt: null, misses: 0 }; }

  /**
   * 触った（時間を測り始める）。2回目以降は何もしない。
   * @param {Object} attempt 挑戦の記録
   * @param {number} nowSeconds いまの秒数
   */
  function touchAttempt(attempt, nowSeconds) {
    if (attempt.startedAt === null) { attempt.startedAt = nowSeconds; }
  }

  /**
   * まちがいを1つ数える（そのときから時間も測り始める）。
   * @param {Object} attempt 挑戦の記録
   * @param {number} nowSeconds いまの秒数
   */
  function missAttempt(attempt, nowSeconds) {
    touchAttempt(attempt, nowSeconds);
    attempt.misses += 1;
  }

  /**
   * 「ほしメーター」に出す、いまの星の数。触る前は星3つ。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} attempt 挑戦の記録
   * @param {number} nowSeconds いまの秒数
   * @returns {number} 星1〜3
   */
  function meterStars(lines, attempt, nowSeconds) {
    if (attempt.startedAt === null) { return lines.STAR_MAX; }
    return starsOf(lines, attempt.key, nowSeconds - attempt.startedAt, attempt.misses, attempt.level);
  }

  /**
   * 挑戦を終えて星を決め、お店に記録する。良い方の星が残る。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @param {Object} attempt 挑戦の記録
   * @param {number} nowSeconds 終えた秒数
   * @returns {Object} { stars, best, improved（今回が前の最高より良い）, firstTry（調子のごほうびが出る1回目か）, canRetry }
   */
  function submitStars(lines, shop, attempt, nowSeconds) {
    var key = attempt.key;
    var seconds = attempt.startedAt === null ? 0 : nowSeconds - attempt.startedAt;
    var stars = starsOf(lines, key, seconds, attempt.misses, attempt.level);
    var previous = shop.stars[key] || 0;
    shop.tries[key] = (shop.tries[key] || 0) + 1;
    shop.stars[key] = Math.max(previous, stars);
    return { stars: stars, level: attempt.level, best: shop.stars[key], improved: previous > 0 && stars > previous,
      firstTry: shop.tries[key] === 1, canRetry: canRetry(lines, shop, key, stars) };
  }

  /**
   * 「もういちど」を出してよいか（今回の星が3つでなく、やり直しがまだ残っているとき）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @param {string} key ミニゲーム
   * @param {number} stars 今回の星
   * @returns {boolean} 1回目で星3つ未満なら true、2回目のあとは false
   */
  function canRetry(lines, shop, key, stars) {
    return (shop.tries[key] || 0) <= lines.RETRY_MAX && stars < lines.STAR_MAX;
  }

  /**
   * お店の星の合計（勝ち負け・建物の階に使う）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @returns {number}
   */
  function starTotal(lines, shop) {
    return lines.STAR_GAMES.reduce(function (sum, key) { return sum + (shop.stars[key] || 0); }, 0);
  }

  /**
   * 星の数から、増える飾りの数（0・1・2）を返す。
   * @param {Object} lines game_lines.js のデータ
   * @param {number} stars 星
   * @returns {number}
   */
  function luxuryOf(lines, stars) {
    if (stars >= lines.LUX_STEP_TWO) { return 2; }
    if (stars >= lines.LUX_STEP_ONE) { return 1; }
    return 0;
  }

  /**
   * お店の飾りの数（しいれ＝かご／ねだん＝のぼり／ならべる＝ランプ）と、屋根の金の星（星の合計が7個以上）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @returns {Object} { shiire, nedan, narabe, total, goldRoof }
   */
  function luxuryCounts(lines, shop) {
    var counts = {};
    var total = 0;
    lines.STAR_GAMES.forEach(function (key) {
      counts[key] = luxuryOf(lines, shop.stars[key] || 0);
      total += counts[key];
    });
    counts.total = total;
    counts.goldRoof = starTotal(lines, shop) >= lines.LUX_GOLD;  // 飾りは最大6つなので、金の星は「星の合計」が7以上で付ける
    return counts;
  }

  /**
   * 立体の建物の階の数（星の合計が 3・6・9 で 1・2・3階）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @returns {number} 0〜3
   */
  function buildingFloors(lines, shop) {
    var total = starTotal(lines, shop);
    return lines.BUILDING_STEPS.filter(function (step) { return total >= step; }).length;
  }

  var api = { starsOf: starsOf, newAttempt: newAttempt, touchAttempt: touchAttempt, missAttempt: missAttempt,
    meterStars: meterStars, submitStars: submitStars, canRetry: canRetry, starTotal: starTotal,
    luxuryOf: luxuryOf, luxuryCounts: luxuryCounts, buildingFloors: buildingFloors };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Stars = api; }
})(typeof window !== "undefined" ? window : globalThis);
