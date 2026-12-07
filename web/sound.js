/**
 * sound.js：効果音（ブラウザの中で作る音）。最初は消音。右上の「おと」を押すと出る。
 * 主な関数：toggle・isOn・effects（roll・hop・land・stamp・fanfare・sparkle・yay・shake＝手の中のカタカタ・bounce＝はねる音（だんだん低く小さく）・diceStop＝目が決まった音）
 * 音は Web Audio（ブラウザの音を作る機能）で作る。音のファイルは使わない。急がせる音は作らない。
 * 使うファイル：app.js・dice3d_view.js・dice_throw.js・roll_control.js・board3d_view.js・curtain_view.js
 */
(function (root) {
  "use strict";

  var DEFAULT_VOLUME = 0.12;
  var enabled = false;
  var context = null;

  /**
   * 1つの音を鳴らす（消音のときは何もしない）。
   * @param {number} frequency 高さ（Hz）
   * @param {number} duration 長さ（秒）
   * @param {number} delay 鳴らし始めるまでの秒
   * @param {string} type 音の形
   * @param {number} volume 大きさ
   */
  function tone(frequency, duration, delay, type, volume) {
    if (!enabled) { return; }
    var AudioContextClass = root.AudioContext || root.webkitAudioContext;
    if (!AudioContextClass) { return; }
    context = context || new AudioContextClass();
    var start = context.currentTime + delay;
    var oscillator = context.createOscillator();
    var gain = context.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume || DEFAULT_VOLUME, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  var effects = {
    roll: function () { for (var step = 0; step < 6; step += 1) { tone(300 + step * 40, 0.05, step * 0.09, "triangle", 0.08); } },
    hop: function () { tone(660, 0.1, 0, "sine", 0.09); },
    land: function () { tone(170, 0.12, 0, "sine", 0.14); tone(110, 0.1, 0.03, "triangle", 0.1); },
    stamp: function () { tone(330, 0.08, 0); tone(660, 0.14, 0.06); },
    fanfare: function () {
      [392, 523, 659, 784].forEach(function (frequency, step) { tone(frequency, 0.16, step * 0.1, "square", 0.045); });
      tone(1047, 0.45, 0.42, "triangle", 0.1);
    },
    sparkle: function () { [1319, 1568, 1976].forEach(function (frequency, step) { tone(frequency, 0.15, step * 0.12, "sine", 0.07); }); },
    shake: function () { tone(880, 0.03, 0, "square", 0.035); tone(660, 0.03, 0.06, "square", 0.03); },
    bounce: function (hopIndex) {
      var step = hopIndex || 0;   // はねるたびに低く・小さくなる
      tone(230 - step * 35, 0.09, 0, "sine", 0.16 - step * 0.03);
      tone(140, 0.07, 0.02, "triangle", 0.09 - step * 0.02);
    },
    diceStop: function () { tone(523, 0.1, 0, "triangle", 0.1); tone(784, 0.18, 0.08, "triangle", 0.1); },
    yay: function () { [523, 659, 784, 1047].forEach(function (frequency, step) { tone(frequency, 0.22, step * 0.14, "triangle", 0.1); }); }
  };

  /**
   * 音を出す／消す。
   * @returns {boolean} いま出す設定か
   */
  function toggle() {
    enabled = !enabled;
    if (enabled) { effects.hop(); }
    return enabled;
  }

  /**
   * 音が出る設定か。
   * @returns {boolean}
   */
  function isOn() { return enabled; }

  root.Sound = { toggle: toggle, isOn: isOn, effects: effects };
})(typeof window !== "undefined" ? window : globalThis);
