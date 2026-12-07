/**
 * rival.js：となりのお店の選び方と、ミニゲームの星の出やすさ（強さ3段・意地悪にしない）。
 * 主な関数：rivalChoose（絵を選ぶ）・drawStars（確率から星を決める）・rivalStars
 * 強さ（やさしい・ふつう・つよい）の数字は game_lines.js の RIVAL。乱数は外から渡す。
 * 使うファイル：battle.js・pick_result.js・app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Gauge = isNode ? require("./gauge.js") : root.Gauge;
  var DrawTopic = isNode ? require("./draw_topic.js") : root.DrawTopic;

  var JUDGE_WEIGHT = 10;   // 審判の好きな調子の増え方を、全体の合計より大きく見るための重み
  var GUARD_WEIGHT = 2;    // 「つよい」が、いちばん低い調子を守る重み
  var GUARD_PENALTY = 10;  // 「つよい」が、調子が0になる絵を避ける減点

  /**
   * 絵の良さを点で表す（高い方を選ぶ）。審判がいるときは審判の好きな調子を重く見る。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} levelData RIVAL.levels の1つ
   * @param {Object} topic おだい
   * @param {number} index 絵の番号
   * @param {Object} player となりのプレイヤー
   * @param {?string[]} judges 審判のなかまid（おだいのときは null）
   * @returns {number}
   */
  function scoreChoice(lines, levelData, topic, index, player, judges) {
    var buddy = player.buddy;
    var delta = Gauge.decideDelta(lines, topic, index, buddy);
    if (judges) {
      var liked = judges.reduce(function (sum, judge) {
        return sum + delta[Gauge.findGaugeIndex(lines, lines.NAKAMA[judge].g)];
      }, 0);
      return liked * JUDGE_WEIGHT + sum(delta);
    }
    var after = Gauge.applyDelta(lines, player.gauges, delta);
    var value = sum(after);
    if (levelData.guard) {
      value += GUARD_WEIGHT * Math.min.apply(null, after);
      if (after.some(function (gauge) { return gauge <= lines.MIN_VALUE; })) { value -= GUARD_PENALTY; }
    }
    return value;
  }

  /**
   * 数の並びの合計。
   * @param {number[]} numbers
   * @returns {number}
   */
  function sum(numbers) { return numbers.reduce(function (a, b) { return a + b; }, 0); }

  /**
   * となりのお店が絵を選ぶ。強さに応じた確率で「よく考えて」選び、そうでなければ適当に選ぶ。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} level 強さ（easy・normal・strong）
   * @param {string} topicId 話のid
   * @param {Object} player となりのプレイヤー
   * @param {?string[]} judges どっち？のときの審判
   * @param {function(): number} rng 乱数
   * @returns {number} 絵の番号
   */
  function rivalChoose(lines, level, topicId, player, judges, rng) {
    var levelData = lines.RIVAL.levels[level];
    var topic = DrawTopic.findTopic(lines, topicId);
    var count = topic.choices.length;
    if (rng() >= levelData.read) { return Math.floor(rng() * count); }
    var best = 0;
    for (var index = 1; index < count; index += 1) {
      if (scoreChoice(lines, levelData, topic, index, player, judges) >
          scoreChoice(lines, levelData, topic, best, player, judges)) { best = index; }
    }
    return best;
  }

  /**
   * 確率 [星1, 星2, 星3] から星を1つ決める。
   * @param {number[]} distribution 確率の並び（合計1）
   * @param {function(): number} rng 乱数
   * @returns {number} 星1〜3
   */
  function drawStars(distribution, rng) {
    var roll = rng();
    if (roll < distribution[0]) { return 1; }
    if (roll < distribution[0] + distribution[1]) { return 2; }
    return 3;
  }

  /**
   * となりのお店が、1つのミニゲームで取る星。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} level 強さ
   * @param {function(): number} rng 乱数
   * @returns {number} 星1〜3
   */
  function rivalStars(lines, level, rng) { return drawStars(lines.RIVAL.levels[level].stars, rng); }

  var api = { rivalChoose: rivalChoose, drawStars: drawStars, rivalStars: rivalStars };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Rival = api; }
})(typeof window !== "undefined" ? window : globalThis);
