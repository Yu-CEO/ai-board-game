/**
 * gauge.js：「おみせの調子」（じかん・にこにこ・げんき）の計算だけを行う（画面に触れない）。
 * 主な関数：applyDelta（増減を足して0〜5に収める）・findGaugeIndex・findLowestIndex・findHighestIndex・findBoostIndex・decideDelta
 * 調子は [じかん, にこにこ, げんき] の数の並び。文や数字の中身は lines（game_lines.js）から受け取る。
 * 使うファイル：race.js・draw_topic.js・rival.js・battle.js・pick_result.js・tests/
 */
(function (root) {
  "use strict";

  /**
   * 調子の key（"t"・"r"・"e"）が、並びの何番目かを返す。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} key 調子の key
   * @returns {number} 0始まりの番号（無ければ -1）
   */
  function findGaugeIndex(lines, key) {
    for (var index = 0; index < lines.GAUGES.length; index += 1) {
      if (lines.GAUGES[index].key === key) { return index; }
    }
    return -1;
  }

  /**
   * 増減を足して、0〜5に収めた新しい調子を返す（元の並びは変えない）。
   * @param {Object} lines game_lines.js のデータ
   * @param {number[]} gauges いまの調子
   * @param {number[]} delta 増減
   * @returns {number[]} 足したあとの調子（例：[5,3,3] に [1,0,0] → [5,3,3]）
   */
  function applyDelta(lines, gauges, delta) {
    return gauges.map(function (value, index) {
      return Math.max(lines.MIN_VALUE, Math.min(lines.MAX_VALUE, value + delta[index]));
    });
  }

  /**
   * いちばん低い調子の番号を返す（同点は前のほう）。
   * @param {number[]} gauges いまの調子
   * @returns {number} 0始まりの番号
   */
  function findLowestIndex(gauges) {
    var bestIndex = 0;
    gauges.forEach(function (value, index) {
      if (value < gauges[bestIndex]) { bestIndex = index; }
    });
    return bestIndex;
  }

  /**
   * いちばん高い調子の番号を返す（同点は じかん → にこにこ → げんき の順で前のほう）。
   * @param {number[]} gauges いまの調子
   * @returns {number} 0始まりの番号
   */
  function findHighestIndex(gauges) {
    var bestIndex = 0;
    gauges.forEach(function (value, index) {
      if (value > gauges[bestIndex]) { bestIndex = index; }
    });
    return bestIndex;
  }

  /**
   * なかまの後押しが付く絵の番号を返す（なかまの好きな調子がいちばん増える絵。同じなら前の絵）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} topic おだい
   * @param {?string} buddyId なかまのid（いなければ null）
   * @returns {number} 絵の番号。なかまがいない・後押しの付かない話（noBoost）なら -1
   */
  function findBoostIndex(lines, topic, buddyId) {
    if (!buddyId || topic.noBoost) { return -1; }
    var gaugeIndex = findGaugeIndex(lines, lines.NAKAMA[buddyId].g);
    var bestIndex = 0;
    topic.choices.forEach(function (choice, index) {
      if (choice.d[gaugeIndex] > topic.choices[bestIndex].d[gaugeIndex]) { bestIndex = index; }
    });
    return bestIndex;
  }

  /**
   * 選んだ絵の増減を返す。後押しが付いた絵なら、なかまの好きな調子にさらに足す。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} topic おだい
   * @param {number} choiceIndex 選んだ絵の番号
   * @param {?string} buddyId なかまのid
   * @returns {number[]} 増減（0〜5に収める前の数）
   */
  function decideDelta(lines, topic, choiceIndex, buddyId) {
    var delta = topic.choices[choiceIndex].d.slice();
    if (choiceIndex === findBoostIndex(lines, topic, buddyId)) {
      delta[findGaugeIndex(lines, lines.NAKAMA[buddyId].g)] += lines.BOOST;
    }
    return delta;
  }

  var api = {
    findGaugeIndex: findGaugeIndex, applyDelta: applyDelta, findLowestIndex: findLowestIndex,
    findHighestIndex: findHighestIndex, findBoostIndex: findBoostIndex, decideDelta: decideDelta
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Gauge = api; }
})(typeof window !== "undefined" ? window : globalThis);
