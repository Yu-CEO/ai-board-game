/**
 * pick_result.js：おわりの結果を決める計算（星の勝ち負け・シールのタイプ・なかよしのなかま・次にねらう所）。
 * 主な関数：compareStars・pickType・pickMate・stickerName・findAimKey
 * 勝ち負けは集めた星の合計だけ（サイコロ・どっち？のメダル・先にゴールしたかは入れない）。
 * 使うファイル：app.js・share 系・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Gauge = isNode ? require("./gauge.js") : root.Gauge;
  var Stars = isNode ? require("./stars.js") : root.Stars;

  var ALL_STARS_KEY = "all";  // 3つとも星3つのときの「ねらう所」

  /**
   * 星の合計でくらべる。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @returns {Object} { mine, rival, result（win・lose・draw）, line（1行の文） }
   */
  function compareStars(lines, race) {
    var mine = Stars.starTotal(lines, race.players[0].shop);
    var rival = Stars.starTotal(lines, race.players[1].shop);
    var result = "draw";
    if (mine > rival) { result = "win"; }
    if (mine < rival) { result = "lose"; }
    return { mine: mine, rival: rival, result: result, line: lines.RESULT_LINE[result] };
  }

  /**
   * シールのタイプを決める。どれかが0→おひるね／3つとも3以上→ぽかぽか／それ以外はいちばん高い調子。
   * @param {Object} lines game_lines.js のデータ
   * @param {number[]} gauges 調子
   * @returns {string} ENDINGS のキー（sleep・balance・t・r・e）
   */
  function pickType(lines, gauges) {
    var hasZero = gauges.some(function (value) { return value <= lines.MIN_VALUE; });
    if (hasZero) { return "sleep"; }
    var allHigh = gauges.every(function (value) { return value >= lines.START_VALUE; });
    if (allHigh) { return "balance"; }
    return lines.GAUGES[Gauge.findHighestIndex(gauges)].key;
  }

  /**
   * なかよしのなかまを決める：選んだ絵の「ひとこと」を言ったなかまのうち、いちばん多い人（同点はあとの人）。
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} whos 選んだ絵のなかまid（選んだ順）
   * @returns {string} なかまid
   */
  function pickMate(lines, whos) {
    var counts = {};
    var best = whos.length ? whos[0] : lines.FALLBACK_MATE;
    whos.forEach(function (who) {
      counts[who] = (counts[who] || 0) + 1;
      if (counts[who] >= counts[best]) { best = who; }
    });
    return best;
  }

  /**
   * シールの名前（タイプ＋お店の名前。例「ぽかぽか パンやさん」）。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} typeKey タイプ
   * @param {string} shopType お店の種類
   * @returns {string}
   */
  function stickerName(lines, typeKey, shopType) {
    return lines.ENDINGS[typeKey].name + " " + lines.SHOPS[shopType].name;
  }

  /**
   * 「つぎは ◯◯で ほし みっつを ねらおう！」の◯◯：星がいちばん少ないミニゲーム（同じなら先のもの）。3つとも星3つなら "all"。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} shop お店
   * @returns {string} しいれ・ねだん・ならべる のキー、または "all"
   */
  function findAimKey(lines, shop) {
    var aim = lines.STAR_GAMES[0];
    lines.STAR_GAMES.forEach(function (key) {
      if ((shop.stars[key] || 0) < (shop.stars[aim] || 0)) { aim = key; }
    });
    return (shop.stars[aim] || 0) >= lines.STAR_MAX ? ALL_STARS_KEY : aim;
  }

  var api = { ALL_STARS_KEY: ALL_STARS_KEY, compareStars: compareStars, pickType: pickType,
    pickMate: pickMate, stickerName: stickerName, findAimKey: findAimKey };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.PickResult = api; }
})(typeof window !== "undefined" ? window : globalThis);
