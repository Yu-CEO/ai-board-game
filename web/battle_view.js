/**
 * battle_view.js：「どっち？」の画面。なかま3人がハートで選び、勝つとメダル（いちばん低い調子+1）。勝ち負けには入れない。
 * 主な関数：playBattle
 * 計算は battle.js・rival.js。ここは絵を選ばせて、ハートとメダルを見せるだけ。
 * 使うファイル：app.js（Battle・Rival・Race・UiParts・TopicView を先に読み込む）
 */
(function (root) {
  "use strict";

  /**
   * ハートの並び（審判1人ずつ、どちらにハートを入れたか）を作る。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object[]} votes 審判ごとの { judge, side }
   * @returns {HTMLElement}
   */
  function votesEl(lines, votes) {
    var create = root.DomHelper.create;
    var box = create("div", "votes");
    votes.forEach(function (vote) {
      var row = create("div", "vote");
      row.appendChild(root.FaceView.createFace(vote.judge));
      var label = vote.side === 0 ? "あなたの おみせに ハート" : (vote.side === 1 ? "となりの おみせに ハート" : "どっちも すてき");
      var heart = create("span", "heart " + (vote.side === 0 ? "mine" : "other"));
      heart.innerHTML = vote.side === -1 ? "" : root.Icons.svg("heart");
      row.appendChild(heart);
      row.appendChild(create("small", "", label));
      box.appendChild(row);
    });
    return box;
  }

  /**
   * どっち？を1回行う。あなたが絵を選び、となりは強さに応じて自動で選ぶ。
   * @param {Object} lines game_lines.js のデータ
   * @param {Object} race 遊びの状態
   * @param {function(): number} rng 乱数
   * @param {string} lineId 始まりの声の行のid（n-battle か n-battle-same）
   * @returns {Promise<void>}
   */
  async function playBattle(lines, race, rng, lineId) {
    var create = root.DomHelper.create;
    var topicId = root.DrawTopic.drawCommon(lines, race.players[0], rng);
    var judges = root.Battle.pickJudges(lines, rng);
    var topic = root.DrawTopic.findTopic(lines, topicId);
    var grid = create("div", "tiles");
    var host = root.UiParts.showInEvent([root.UiParts.lineEl(lineId), create("p", "topic-title", topic.text), grid]);
    var mine = await new Promise(function (resolve) {
      topic.choices.forEach(function (choice, index) {
        var tile = create("button", "tile");
        tile.type = "button";
        tile.innerHTML = '<span class="pic">' + root.Icons.svg(choice.pic) + "</span>";
        tile.appendChild(create("b", "", choice.label));
        tile.addEventListener("click", function () { resolve(index); });
        grid.appendChild(tile);
      });
    });
    var rival = root.Rival.rivalChoose(lines, race.level, topicId, race.players[1], judges, rng);
    var outcome = root.Battle.settleBattle(lines, race, topicId, [mine, rival], judges);
    grid.remove();
    host.appendChild(votesEl(lines, outcome.votes));
    var resultLine = ["n-v-win", "n-v-lose"][outcome.winner] || "n-v-draw";
    host.appendChild(root.UiParts.lineEl(resultLine));
    root.Sound.effects.sparkle();
    root.Voice.play(resultLine);
    host.appendChild(root.UiParts.changeEl(lines, outcome.real[0]));
    await root.UiParts.waitForButton(host, "つぎへ");
  }

  root.BattleView = { playBattle: playBattle };
})(typeof window !== "undefined" ? window : globalThis);
