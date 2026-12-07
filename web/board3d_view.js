/**
 * board3d_view.js：CSSの3Dで作る盤・コマ・カメラ（canvas・WebGL・外部ライブラリは使わない）。
 * 主な関数：buildBoard・placeToken・hopTo・riseTile・followCamera・markStopSquares
 * 盤は48度傾けて見下ろす。手前がスタート、奥がゴール（4列のジグザグ）。動かすのは transform と opacity だけ。
 * 動きを減らす設定のときは、跳ぶ・カメラの移動を止めて、結果だけ出す。
 * 使うファイル：app.js（stage3d.css と DomHelper・Icons・Sound を先に読み込む）
 */
(function (root) {
  "use strict";

  var COLUMN_X = [66, 141, 219, 294];   // 盤の平面での列の位置（px）
  var ROW_HEIGHT = 150;                  // 1段の高さ（px）
  var BOTTOM_Y = 680;                    // 手前（スタート）の段の位置（px）
  var COLUMNS = 4;
  var HOP_MS = 300;                      // 1マス跳ぶ時間（約0.3秒）
  var CAMERA_FOLLOW_MS = 400;            // カメラが寄る時間（約0.4秒）
  var VIEW_CENTER_Y = 250;               // 画面の真ん中に来る盤の高さ（px）
  var TOKEN_STAND_DEG = -48;             // 盤の傾き（48度）を打ち消してコマを立たせる角度

  var tiles = [];
  var tokens = [];
  var plane = null;
  var cameraBox = null;

  /**
   * マスの位置（盤の平面での x・y）。折り返しながら奥へ進む。
   * @param {number} index マスの番号
   * @returns {number[]} [x, y]
   */
  function squarePoint(index) {
    var row = Math.floor(index / COLUMNS);
    var column = index % COLUMNS;
    var x = row % 2 ? COLUMN_X[COLUMNS - 1 - column] : COLUMN_X[column];
    return [x, BOTTOM_Y - ROW_HEIGHT * row];
  }

  /**
   * 盤（19マス）とコマ2つを作って、入れ物に入れる。
   * @param {HTMLElement} host 盤を入れる要素
   * @param {Object} lines game_lines.js のデータ
   * @param {string[]} tokenFaceIds コマの顔（[あなたのお店の種類, となりのお店の種類] の絵に使うid）
   */
  function buildBoard(host, lines, tokenFaceIds) {
    var create = root.DomHelper.create;
    host.textContent = "";
    cameraBox = create("div", "camera");
    plane = create("div", "plane");
    tiles = lines.BOARD.map(function (type, index) {
      var info = lines.SQUARES[type];
      var point = squarePoint(index);
      var tile = create("div", "tile3d" + (info.stop ? " stop" : ""));
      tile.style.left = point[0] + "px";
      tile.style.top = point[1] + "px";
      tile.style.setProperty("--deep", "var(" + info.deep + ")");
      tile.style.setProperty("--soft", "var(" + info.soft + ")");
      tile.innerHTML = root.Icons.svg(info.icon) + "<b></b>";
      tile.lastChild.textContent = info.name;
      plane.appendChild(tile);
      return tile;
    });
    tokens = tokenFaceIds.map(function (_, side) {
      var token = create("div", "token3d side" + side);
      token.innerHTML = '<i class="shadow"></i><span class="piece"></span>';
      token.setAttribute("aria-label", side === 0 ? "あなたの おみせ" : "となりの おみせ");
      plane.appendChild(token);
      return token;
    });
    cameraBox.appendChild(plane);
    host.appendChild(cameraBox);
  }

  /**
   * コマをマスの上に置く（跳ばずに）。
   * @param {number} side 0＝あなた・1＝となり
   * @param {number} index マスの番号
   */
  function placeToken(side, index) {
    var point = squarePoint(index);
    var offset = side === 0 ? -14 : 14;   // 2つのコマが同じマスで重ならないようにずらす
    tokens[side].style.left = (point[0] + offset) + "px";
    tokens[side].style.top = point[1] + "px";
    tokens[side].dataset.at = String(index);
  }

  /**
   * マスをせり上がらせて光らせる（着地のあと）。
   * @param {number} index マスの番号
   */
  function riseTile(index) {
    tiles.forEach(function (tile) { tile.classList.remove("rise"); });
    tiles[index].classList.add("rise");
  }

  /**
   * カメラを、指定のマスに寄せる（動きを減らす設定のときはすぐ移る）。
   * @param {number} index マスの番号
   */
  function followCamera(index) {
    var point = squarePoint(index);
    var shift = VIEW_CENTER_Y - point[1];
    cameraBox.style.transitionDuration = root.DomHelper.isReducedMotion() ? "0s" : (CAMERA_FOLLOW_MS / 1000) + "s";
    cameraBox.style.transform = "translateY(" + shift + "px)";
  }

  /**
   * コマを1マスずつ跳ばして目的のマスへ進める。着地ごとに音を鳴らす。
   * @param {number} side 0＝あなた・1＝となり
   * @param {number} fromIndex 出発のマス
   * @param {number} toIndex 着くマス
   * @returns {Promise<void>} 着いたら進む
   */
  async function hopTo(side, fromIndex, toIndex) {
    var token = tokens[side];
    for (var index = fromIndex + 1; index <= toIndex; index += 1) {
      token.classList.add("hop");
      placeToken(side, index);
      if (side === 0) { followCamera(index); }
      root.Sound.effects.hop();
      await root.DomHelper.wait(HOP_MS);
      token.classList.remove("hop");
    }
    root.Sound.effects.land();
    riseTile(toIndex);
  }

  /**
   * ★マスに印を付ける（色だけでなく形でも分かるよう、星の印を重ねる）。
   * @param {Object} lines game_lines.js のデータ
   */
  function markStopSquares(lines) {
    lines.BOARD.forEach(function (type, index) {
      if (lines.SQUARES[type].stop) { tiles[index].dataset.mark = "★"; }
    });
  }

  root.Board3dView = { buildBoard: buildBoard, placeToken: placeToken, hopTo: hopTo, riseTile: riseTile,
    followCamera: followCamera, markStopSquares: markStopSquares, TOKEN_STAND_DEG: TOKEN_STAND_DEG };
})(typeof window !== "undefined" ? window : globalThis);
