/**
 * helpers.js：テストで共通に使う道具（決まった乱数・ファイルの読み込み・禁止語の設定）。
 * 使うファイル：このフォルダの *.test.js
 */
"use strict";

const fs = require("fs");
const path = require("path");

const WEB_DIR = path.join(__dirname, "..", "web");

// 投資の助言・断定にあたる言葉（AC-29）。カードの文に入っていてはいけない。お金・投資を扱わないゲームなので、広めに止める
const FORBIDDEN_ADVICE_WORDS = [
  "銘柄", "買うべき", "売るべき", "買い時", "売り時", "必ず儲", "必ずもうか", "確実に儲", "絶対に儲",
  "元本保証", "利回り", "株価", "ビットコイン", "FX", "ポートフォリオ", "NISA", "投資信託", "儲かる", "投資の助言"
];

// 実在する市販ゲームの名前（AC-29）。すごろくの「型」だけを借りるので、名前は出さない
const FORBIDDEN_GAME_NAMES = ["人生ゲーム", "モノポリー", "桃太郎電鉄", "桃鉄", "ドラクエ", "マリオ", "ポケモン", "大富豪", "ルーレット"];

// 金額を示す一般的な言葉（AC-31）。カードの文・ページに入っていてはいけない。
// 個人や仕事に関わる言葉は、ここには書かない。
// 検査は ci/confidential_check.py と、そこに渡す言葉の一覧（CI の設定・手元のファイル）に任せる。
// 公開してはいけない社内の呼び名は、このファイルに書かない。環境変数 CONFIDENTIAL_WORDS（CIでは Secrets）と、
// 手元では DIARY_CONFIDENTIAL_WORDS_FILE が指すファイル（1行に1語）から読む。無いときは、その確認を飛ばす
const FORBIDDEN_SECRET_WORDS = ["億円", "万円"];

/**
 * 外から渡された機密の言葉（1行に1語）を読む。
 * @returns {string[]} 言葉の一覧（無ければ空）
 */
function loadConfidentialWords() {
  let text = process.env.CONFIDENTIAL_WORDS || "";
  const filePath = process.env.DIARY_CONFIDENTIAL_WORDS_FILE;
  if (filePath && fs.existsSync(filePath)) { text += "\n" + fs.readFileSync(filePath, "utf-8"); }
  return text.split(/\r?\n/).map((word) => word.trim()).filter((word) => word && !word.startsWith("#"));
}

/**
 * 決まった順番の乱数を返す関数を作る（同じ種なら同じ並び）。
 * @param {number} seed 種
 * @returns {function(): number} 0以上1未満の数を返す関数
 */
function makeSeededRng(seed) {
  let state = seed >>> 0;
  return function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 並んだ値を順に返す乱数（テストで結果を完全に決めたいとき）。使い切ったら最後の値を返す。
 * @param {number[]} values 返したい値
 * @returns {function(): number}
 */
function makeFixedRng(values) {
  let index = 0;
  return function () {
    const value = values[Math.min(index, values.length - 1)];
    index += 1;
    return value;
  };
}

/**
 * web フォルダの中のファイルを文字として読む。
 * @param {string} fileName ファイル名
 * @returns {string}
 */
function readWeb(fileName) {
  return fs.readFileSync(path.join(WEB_DIR, fileName), "utf-8");
}

/**
 * web フォルダの中のファイル名の一覧（.js・.css・.html）。
 * @returns {string[]}
 */
function listWebFiles() {
  return fs.readdirSync(WEB_DIR).filter((name) => /\.(js|css|html)$/.test(name));
}

/**
 * web フォルダの .js をテスト用に読み込む。
 * @param {string} fileName ファイル名
 * @returns {Object} そのファイルが書き出す中身
 */
function load(fileName) {
  return require(path.join(WEB_DIR, fileName));
}

module.exports = {
  WEB_DIR,
  FORBIDDEN_ADVICE_WORDS,
  FORBIDDEN_GAME_NAMES,
  FORBIDDEN_SECRET_WORDS,
  loadConfidentialWords,
  makeSeededRng,
  makeFixedRng,
  readWeb,
  listWebFiles,
  load
};
