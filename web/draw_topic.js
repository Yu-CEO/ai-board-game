/**
 * draw_topic.js：おだい・こまったを引く順と、なかまの席の決め方（乱数は外から渡す）。
 * 主な関数：findTopic・makeSeats・makeJikenPile・drawTopic・drawCommon・drawJiken・pickFrom・shuffle
 * おだい＝お店ごとの話（先）→ いちばん低い調子に合うみんなの話。こまったの最初は「あめ」か「まいご」。
 * 使うファイル：race.js・rival.js・battle.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var Gauge = isNode ? require("./gauge.js") : root.Gauge;

  /**
   * 配列から1つ、乱数で選ぶ。
   * @param {Array} list 候補
   * @param {function(): number} rng 0以上1未満を返す乱数
   * @returns {*} 選ばれた要素
   */
  function pickFrom(list, rng) { return list[Math.floor(rng() * list.length)]; }

  /**
   * 配列を乱数で並べ替えた新しい配列を返す（元は変えない）。
   * @param {Array} list 元の配列
   * @param {function(): number} rng 乱数
   * @returns {Array}
   */
  function shuffle(list, rng) {
    var copy = list.slice();
    for (var index = copy.length - 1; index > 0; index -= 1) {
      var other = Math.floor(rng() * (index + 1));
      var keep = copy[index];
      copy[index] = copy[other];
      copy[other] = keep;
    }
    return copy;
  }

  /**
   * idからおだい（話）を探す。おだい・こまった・なかよし（nk）・ゴールの助け合い（hp）が対象。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} topicId 話のid
   * @returns {Object} 話
   */
  function findTopic(lines, topicId) {
    return lines.TOPICS[topicId] || lines.JIKEN[topicId] || lines.SPECIAL_TOPICS[topicId];
  }

  /**
   * なかまの席を作る。なかまのマスごとに、なかまが1人ずつ座る（同じ人は2回出ない）。
   * @param {Object} lines game_lines.js のデータ
   * @param {function(): number} rng 乱数
   * @returns {Object} マスの番号 → なかまのid
   */
  function makeSeats(lines, rng) {
    var pool = Object.keys(lines.NAKAMA);
    var seats = {};
    lines.BOARD.forEach(function (type, position) {
      if (type !== "buddy") { return; }
      var index = Math.floor(rng() * pool.length);
      seats[position] = pool.splice(index, 1)[0];
    });
    return seats;
  }

  /**
   * こまったの山を作る。最初は「あめ」か「まいご」、そのあとは残りを並べ替えて、最後に最初の2つの残りを足す。
   * @param {Object} lines game_lines.js のデータ
   * @param {function(): number} rng 乱数
   * @returns {string[]} こまったのidの並び（先頭から引く）
   */
  function makeJikenPile(lines, rng) {
    var first = pickFrom(lines.JIKEN_FIRST, rng);
    var others = Object.keys(lines.JIKEN).filter(function (id) { return lines.JIKEN_FIRST.indexOf(id) < 0; });
    var pile = [first].concat(shuffle(others, rng)).concat(lines.JIKEN_FIRST);
    return pile.filter(function (id, index) { return pile.indexOf(id) === index; });
  }

  /**
   * みんなのおだいの山から1つ引く（空なら入れ直す）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player プレイヤー（common を使う）
   * @param {function(): number} rng 乱数
   * @returns {string} おだいのid
   */
  function drawCommon(lines, player, rng) {
    if (!player.common.length) { player.common = lines.COMMON_TOPICS.slice(); }
    var id = pickFrom(player.common, rng);
    player.common = player.common.filter(function (other) { return other !== id; });
    return id;
  }

  /**
   * おだいを引く。お店のおだいが先、そのあとは「いちばん低い調子」に合うみんなのおだい。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player プレイヤー
   * @param {function(): number} rng 乱数
   * @returns {string} おだいのid
   */
  function drawTopic(lines, player, rng) {
    if (player.topics.length) { return player.topics.shift(); }
    if (!player.common.length) { player.common = lines.COMMON_TOPICS.slice(); }
    var lowestKey = lines.GAUGES[Gauge.findLowestIndex(player.gauges)].key;
    var candidates = player.common.filter(function (id) { return lines.TOPICS[id].why === lowestKey; });
    if (!candidates.length) { candidates = player.common; }
    var id = candidates.length === 1 ? candidates[0] : pickFrom(candidates, rng);
    player.common = player.common.filter(function (other) { return other !== id; });
    return id;
  }

  /**
   * こまったを引く（山が空なら全部入れ直す）。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} player プレイヤー（jiken を使う）
   * @returns {string} こまったのid
   */
  function drawJiken(lines, player) {
    if (!player.jiken.length) { player.jiken = Object.keys(lines.JIKEN); }
    return player.jiken.shift();
  }

  var api = { pickFrom: pickFrom, shuffle: shuffle, findTopic: findTopic, makeSeats: makeSeats,
    makeJikenPile: makeJikenPile, drawCommon: drawCommon, drawTopic: drawTopic, drawJiken: drawJiken };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.DrawTopic = api; }
})(typeof window !== "undefined" ? window : globalThis);
