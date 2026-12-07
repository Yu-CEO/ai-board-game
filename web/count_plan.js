/**
 * count_plan.js：数える3つ（ページを開いた・最後まで遊んだ・Xに投稿を押した）について、送るかどうかと送る値を決める（画面に触れない計算だけ）。
 * 主な関数：planPageView・planFinish・planShareX・isTrackingRefused・buildReferrerSite・buildCountUrl
 * 送るのは「決まった文字（ページの場所・ボタンの名前）」「前のページのサイト名だけ」「キャッシュ回避の乱数」だけ。
 * 選んだ答え・調子・サイコロの目・引いたカード・シールのタイプ・なかま・星・お店の種類は、この関数の引数にそもそも無い（送りようがない）。ページのURLの「?」以降も読まない。
 * 計測サービスは GoatCounter（Cookieなし）。使うファイル：count_send.js・tests/
 */
(function (root) {
  "use strict";

  var COUNT_HOST = "yuceo.goatcounter.com"; // 送り先。CSP（index.html）にもここだけを足している
  var PUBLIC_HOST = "yu-ceo.github.io"; // 公開サイトで開いたときだけ送る（手元の確認が数字に混ざらないように）
  var COUNT_PATH = "/count"; // GoatCounter が受け取る場所
  var PAGE_PATH = "/ai-board-game/"; // 来た人数として送るページの場所（決まった文字）
  var FINISH_EVENT_NAME = "ai-board-game-finish"; // 最後まで遊んだ（決まった文字）
  var SHARE_X_EVENT_NAME = "ai-board-game-share-x"; // 「Xに投稿」を押した（決まった文字）
  // 正規表現（文字のパターンで探す書き方）。前のページのURLから取り出した値のうち、「https:」のような形と、
  // 英数字・点・ハイフンだけのサイト名だけを通す。変な文字を送り先のURLに混ぜないため
  var REFERRER_PROTOCOL_PATTERN = /^[a-z][a-z0-9+.-]*:$/;
  var REFERRER_HOST_PATTERN = /^[a-z0-9.-]+$/;

  /**
   * ブラウザが「トラッキングしない」を求めているか。
   * @param {{doNotTrack: (string|null|undefined), globalPrivacyControl: (boolean|undefined)}} privacy ブラウザの設定
   * @returns {boolean} 求めていれば true
   */
  function isTrackingRefused(privacy) {
    if (!privacy) { return false; }
    return privacy.doNotTrack === "1" || privacy.globalPrivacyControl === true;
  }

  /**
   * 前のページのURLから、サイト名（例："https://www.tiktok.com"）だけを取り出す。
   * パスと「?」以降は捨てる（共有リンクの識別子を外へ送らないため）。
   * @param {string} referrer 前のページのURL
   * @returns {string} サイト名。読めないときは空文字
   */
  function buildReferrerSite(referrer) {
    if (typeof referrer !== "string" || referrer === "") { return ""; }
    var parsed;
    try { parsed = new URL(referrer); } catch (error) { return ""; }
    var protocol = parsed.protocol.toLowerCase();
    var hostName = parsed.hostname.toLowerCase();
    if (!REFERRER_PROTOCOL_PATTERN.test(protocol) || !REFERRER_HOST_PATTERN.test(hostName)) { return ""; }
    return protocol + "//" + hostName;
  }

  /**
   * 送信用のURLを組み立てる。送り先は固定で、値は p（場所か名前）・e（ボタンのとき）・r・rnd だけ。
   * @param {{name: string, isEvent: boolean, referrerSite: string, randomValue: string}} parts 送る値
   * @returns {string} 送信用のURL
   */
  function buildCountUrl(parts) {
    var query = "p=" + encodeURIComponent(parts.name);
    if (parts.isEvent) { query += "&e=true"; }
    query += "&r=" + encodeURIComponent(parts.referrerSite);
    query += "&rnd=" + encodeURIComponent(parts.randomValue);
    return "https://" + COUNT_HOST + COUNT_PATH + "?" + query;
  }

  /**
   * 送ってよい場所・設定かを確かめる（公開サイトの https で、「トラッキングしない」でないとき）。
   * @param {{protocol: string, hostname: string, doNotTrack: (string|null|undefined), globalPrivacyControl: (boolean|undefined)}} page
   *   ページとブラウザの情報
   * @returns {boolean} 送ってよければ true
   */
  function canSend(page) {
    if (!page || page.protocol !== "https:" || page.hostname !== PUBLIC_HOST) { return false; }
    return !isTrackingRefused(page);
  }

  /**
   * ページを開いたときの計測を決める。
   * @param {{protocol: string, hostname: string, referrer: string, doNotTrack: (string|null|undefined),
   *   globalPrivacyControl: (boolean|undefined), randomValue: string}} env ページとブラウザの情報（選んだ内容は入っていない）
   * @returns {{send: boolean, url: string}} 送るか・送信用URL（送らないときは空文字）
   */
  function planPageView(env) {
    if (!canSend(env)) { return { send: false, url: "" }; }
    var url = buildCountUrl({ name: PAGE_PATH, isEvent: false, referrerSite: buildReferrerSite(env.referrer), randomValue: env.randomValue });
    return { send: true, url: url };
  }

  /**
   * ボタン・出来事（イベント）を数えるときの計測を決める。前のページの情報は送らない。
   * @param {string} eventName 決まった名前（FINISH_EVENT_NAME か SHARE_X_EVENT_NAME）
   * @param {Object} env ページとブラウザの情報
   * @returns {{send: boolean, url: string}}
   */
  function planEvent(eventName, env) {
    if (!canSend(env)) { return { send: false, url: "" }; }
    var url = buildCountUrl({ name: eventName, isEvent: true, referrerSite: "", randomValue: env.randomValue });
    return { send: true, url: url };
  }

  /**
   * 結末が出た（最後まで遊んだ）ときの計測を決める。
   * @param {Object} env ページとブラウザの情報（選んだ内容・結末は入っていない）
   * @returns {{send: boolean, url: string}}
   */
  function planFinish(env) { return planEvent(FINISH_EVENT_NAME, env); }

  /**
   * 「Xに投稿」を押したときの計測を決める。
   * @param {Object} env ページとブラウザの情報
   * @returns {{send: boolean, url: string}}
   */
  function planShareX(env) { return planEvent(SHARE_X_EVENT_NAME, env); }

  var api = {
    COUNT_HOST: COUNT_HOST, PUBLIC_HOST: PUBLIC_HOST, PAGE_PATH: PAGE_PATH,
    FINISH_EVENT_NAME: FINISH_EVENT_NAME, SHARE_X_EVENT_NAME: SHARE_X_EVENT_NAME,
    planPageView: planPageView, planFinish: planFinish, planShareX: planShareX,
    isTrackingRefused: isTrackingRefused, buildReferrerSite: buildReferrerSite, buildCountUrl: buildCountUrl
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.CountPlan = api; }
})(typeof window !== "undefined" ? window : globalThis);
