/**
 * voice.js：声を鳴らす。voice/<id>.mp3 があればその声、無い行だけブラウザの読み上げで同じ文を読む。
 * 主な関数：buildLineMap（id → 行）・prepareSpeech（読み上げ用の文と高さ・速さ）・play・stop
 * 画面の文と声の文は同じ（say_lines.js の SAY_LINES から作る）。AIは使わない。
 * 使うファイル：app.js・各 *_view.js・tests/
 */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var SayLines = isNode ? require("./say_lines.js") : root.SayLines;

  var VOICE_DIR = "voice/";
  var DEFAULT_SPEAKER = "narrator";
  var lineMap = buildLineMap(SayLines.SAY_LINES);
  var fileExists = {};   // id → mp3 があるか（調べたあとの答えを覚える）
  var currentAudio = null;

  /**
   * 声の一覧を id で引けるようにする。
   * @param {Object[]} sayLines SAY_LINES
   * @returns {Object} id → { id, speaker, text }
   */
  function buildLineMap(sayLines) {
    var map = {};
    sayLines.forEach(function (line) { map[line.id] = line; });
    return map;
  }

  /**
   * id から画面に出す文を返す（声の文と同じ）。
   * @param {string} id 行のid
   * @returns {string}
   */
  function textOf(id) { return lineMap[id] ? lineMap[id].text : ""; }

  /**
   * 読み上げ用の文・高さ・速さを決める（話し手ごとに変える）。「！」「？」は読み上げが乱れないよう「。」にする。
   * @param {string} id 行のid
   * @returns {?Object} { text, pitch, rate }（行が無ければ null）
   */
  function prepareSpeech(id) {
    var line = lineMap[id];
    if (!line) { return null; }
    var speaker = SayLines.SPEAKERS[line.speaker] || SayLines.SPEAKERS[DEFAULT_SPEAKER];
    return { text: line.text.replace(/[！？]/g, "。"), pitch: speaker.pitch, rate: speaker.rate };
  }

  /**
   * いま鳴っている声を止める。
   */
  function stop() {
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    if (typeof speechSynthesis !== "undefined") { speechSynthesis.cancel(); }
  }

  /**
   * ブラウザの読み上げで読む（mp3 が無いとき）。
   * @param {string} id 行のid
   */
  function speakFallback(id) {
    var plan = prepareSpeech(id);
    if (!plan || typeof speechSynthesis === "undefined") { return; }
    var utterance = new SpeechSynthesisUtterance(plan.text);
    utterance.lang = "ja-JP";
    utterance.pitch = plan.pitch;
    utterance.rate = plan.rate;
    speechSynthesis.speak(utterance);
  }

  /**
   * 声を鳴らす。mp3 を先に試し、無い・鳴らせないときだけ読み上げに切り替える。
   * @param {string} id 行のid
   */
  function play(id) {
    if (!lineMap[id]) { return; }
    stop();
    if (fileExists[id] === false || typeof Audio === "undefined") { speakFallback(id); return; }
    var audio = new Audio(VOICE_DIR + id + ".mp3");
    currentAudio = audio;
    var fellBack = false;
    var fallBack = function () {
      if (fellBack) { return; }
      fellBack = true;
      fileExists[id] = false;
      if (currentAudio === audio) { currentAudio = null; speakFallback(id); }
    };
    audio.addEventListener("error", fallBack, { once: true });
    audio.play().then(function () { fileExists[id] = true; }).catch(function (error) {
      if (error && error.name !== "AbortError") { fallBack(); }
    });
  }

  var api = { buildLineMap: buildLineMap, textOf: textOf, prepareSpeech: prepareSpeech, play: play, stop: stop };
  if (isNode) { module.exports = api; }
  else { root.Voice = api; }
})(typeof window !== "undefined" ? window : globalThis);
