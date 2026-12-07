/**
 * battle.js：「どっち？」（なかま3人がハートで選ぶ対戦）の起きる条件・ハートの決まり・メダル。
 * 主な関数：battleHere・pickJudges・judgeVotes・settleBattle
 * 勝ち負け（最後の星の比べっこ）には入れない。メダルは「いちばん低い調子」を+1するだけ。
 * 使うファイル：app.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Gauge = isNode ? require("./gauge.js") : root.Gauge;
  var Race = isNode ? require("./race.js") : root.Race;
  var DrawTopic = isNode ? require("./draw_topic.js") : root.DrawTopic;

  var NO_WINNER = -1;  // ハートが同じ数（引き分け）

  /**
   * 「どっち？」が起きるか。「どっち？」マスか、相手と同じマス（★マス・スタートは除く）で、1回の遊びで最大2回まで。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {number} side いま動いた方（0＝あなた・1＝となり）
   * @returns {boolean}
   */
  function battleHere(lines, race, side) {
    var player = race.players[side];
    var other = race.players[1 - side];
    if (race.battles >= lines.BATTLE.max || other.done) { return false; }
    if (Race.isStopSquare(lines, player.position) || player.position === Race.START_POSITION) { return false; }
    return Race.squareTypeAt(lines, player.position) === "battle" || player.position === other.position;
  }

  /**
   * 審判のなかまを、重ならないように選ぶ。
   * @param {Object} lines game_lines.js のデータ
   * @param {function(): number} rng 乱数
   * @returns {string[]} なかまid
   */
  function pickJudges(lines, rng) {
    return DrawTopic.shuffle(Object.keys(lines.NAKAMA), rng).slice(0, lines.BATTLE.judges);
  }

  /**
   * 審判1人ずつのハート。①好きな調子がたくさん増える方 ②同じなら、自分を仲間にしている方 ③同じならハートなし。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} judges 審判
   * @param {string} topicId 話のid
   * @param {number[]} picks 2人の選んだ絵の番号
   * @param {Object} race 遊びの状態（選ぶ前の状態）
   * @returns {Object[]} [{ judge, side }]（side：0・1・-1＝ハートなし）
   */
  function judgeVotes(lines, judges, topicId, picks, race) {
    var topic = DrawTopic.findTopic(lines, topicId);
    return judges.map(function (judge) {
      var gaugeIndex = Gauge.findGaugeIndex(lines, lines.NAKAMA[judge].g);
      var gains = [0, 1].map(function (side) {
        return Gauge.decideDelta(lines, topic, picks[side], race.players[side].buddy)[gaugeIndex];
      });
      if (gains[0] !== gains[1]) { return { judge: judge, side: gains[0] > gains[1] ? 0 : 1 }; }
      var friends = [0, 1].map(function (side) { return race.players[side].buddies.indexOf(judge) >= 0; });
      if (friends[0] !== friends[1]) { return { judge: judge, side: friends[0] ? 0 : 1 }; }
      return { judge: judge, side: NO_WINNER };
    });
  }

  /**
   * 対戦を決着させる：ハートを数え、2人の選んだ絵を反映し、勝った方にメダル（いちばん低い調子+1）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {string} topicId 話のid
   * @param {number[]} picks 2人の選んだ絵の番号
   * @param {string[]} judges 審判
   * @returns {Object} { votes, counts, winner（-1＝引き分け）, real（2人の実際の増減） }
   */
  function settleBattle(lines, race, topicId, picks, judges) {
    var votes = judgeVotes(lines, judges, topicId, picks, race);
    var counts = [0, 1].map(function (side) {
      return votes.filter(function (vote) { return vote.side === side; }).length;
    });
    var winner = NO_WINNER;
    if (counts[0] !== counts[1]) { winner = counts[0] > counts[1] ? 0 : 1; }
    var real = [0, 1].map(function (side) {
      return Race.applyPick(lines, race.players[side], topicId, picks[side], "battle");
    });
    if (winner !== NO_WINNER) { giveMedal(lines, race.players[winner], real[winner]); }
    race.battles += 1;
    return { votes: votes, counts: counts, winner: winner, real: real };
  }

  /**
   * メダルを渡す（いちばん低い調子を+1。増減の記録にも足す）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player 勝った方
   * @param {number[]} real 増減の記録（足し込む）
   */
  function giveMedal(lines, player, real) {
    var lowest = Gauge.findLowestIndex(player.gauges);
    var plus = player.gauges.map(function (value, index) { return index === lowest ? 1 : 0; });
    var after = Gauge.applyDelta(lines, player.gauges, plus);
    real[lowest] += after[lowest] - player.gauges[lowest];
    player.gauges = after;
    player.medals += 1;
  }

  var api = { NO_WINNER: NO_WINNER, battleHere: battleHere, pickJudges: pickJudges, judgeVotes: judgeVotes, settleBattle: settleBattle };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Battle = api; }
})(typeof window !== "undefined" ? window : globalThis);
