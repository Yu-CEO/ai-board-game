/**
 * topic_view.js：おだい・こまった・なかよし・ゴールの助け合いの画面（絵を3つから1つ選ぶ）と、となりのお店の一言。
 * 主な関数：playTopic（あなたが選ぶ）・rivalTopicNote（となりが選んだ結果を出す）・buddyJoinView
 * 選んだ絵はお店の飾りになる。調子の増減は 色＋三角＋文字で出す。なかまの後押しが付いた絵には「★」と文字を付ける。
 * 使うファイル：app.js・battle_view.js（Race・Gauge・DrawTopic・UiParts・Voice を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * 絵の選択肢1つ（ボタン）を作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} choice 選択肢
   * @param {boolean} boosted なかまの後押しが付くか
   * @param {string} buddyId なかまのid
   * @returns {HTMLElement}
   */
  function choiceTile(lines, choice, boosted, buddyId) {
    var create = root.DomHelper.create;
    var tile = create("button", "tile" + (boosted ? " boosted" : ""));
    tile.type = "button";
    tile.innerHTML = '<span class="pic">' + root.Icons.svg(choice.pic) + "</span>";
    tile.appendChild(create("b", "", choice.label));
    if (boosted) {
      var help = create("small", "help-note", "★ " + lines.NAKAMA[buddyId].name + "が おてつだい");
      tile.appendChild(help);
    }
    return tile;
  }

  /**
   * あなたが絵を選ぶ。選んだら調子を変え、ひとことと増減を出して、「つぎへ」まで待つ。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {string} topicId 話のid
   * @param {string} kind 記録の種類
   * @returns {Promise<number>} 選んだ絵の番号
   */
  async function playTopic(lines, race, topicId, kind) {
    var create = root.DomHelper.create;
    var player = race.players[0];
    var topic = root.DrawTopic.findTopic(lines, topicId);
    var boostIndex = root.Gauge.findBoostIndex(lines, topic, player.buddy);
    var grid = create("div", "tiles");
    var title = create("div", "line");
    title.appendChild(create("p", "", topic.text));
    var lineId = "topic-" + topicId;
    var host = root.UiParts.showInEvent([title, grid]);
    if (root.SayLines.SAY_LINES.some(function (line) { return line.id === lineId; })) { title.appendChild(root.UiParts.lineEl(lineId).lastChild); }
    var picked = await new Promise(function (resolve) {
      topic.choices.forEach(function (choice, index) {
        var tile = choiceTile(lines, choice, index === boostIndex, player.buddy);
        tile.addEventListener("click", function () { resolve(index); });
        grid.appendChild(tile);
      });
    });
    var real = root.Race.applyPick(lines, player, topicId, picked, kind);
    grid.remove();
    host.appendChild(root.UiParts.talkEl("pick-" + topicId + "-" + picked));
    host.appendChild(root.UiParts.changeEl(lines, real));
    root.Voice.play("pick-" + topicId + "-" + picked);
    await root.UiParts.waitForButton(host, "つぎへ");
    return picked;
  }

  /**
   * となりのお店が選んだ結果を一言と絵で出す（約1秒）。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} lineId となりの一言の行のid
   * @param {?number} stars 星の数（ミニゲームのとき）
   * @returns {Promise<void>}
   */
  async function rivalNote(lines, lineId, stars) {
    var create = root.DomHelper.create;
    var note = create("div", "rival-note");
    note.appendChild(create("small", "", "となりの おみせ"));
    note.appendChild(create("p", "", root.Voice.textOf(lineId)));
    if (stars) { note.appendChild(root.UiParts.starsEl(stars, lines.STAR_MAX)); }
    root.UiParts.showInEvent([note]);
    await root.DomHelper.wait(1000);
  }

  /**
   * なかまが仲間になったときの表示。
   * @param {Object} lines game_lines.js のデータ
   * @param {string} buddyId なかまのid
   * @returns {Promise<void>}
   */
  async function buddyJoinView(lines, buddyId) {
    var host = root.UiParts.showInEvent([root.UiParts.talkEl("join-" + buddyId), root.UiParts.talkEl("helpjoin-" + buddyId)]);
    root.Voice.play("join-" + buddyId);
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  root.TopicView = { playTopic: playTopic, rivalNote: rivalNote, buddyJoinView: buddyJoinView };
})(typeof window !== "undefined" ? window : globalThis);
