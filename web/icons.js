/**
 * icons.js：絵柄（線と面だけの小さなSVG）を返す。マス・おだい・品物・調子・星・コインの絵。
 * 主な関数：svg（絵柄 → SVG文字列）・goodsSvg（品物の絵）・coinSvg・starSvg・guestSvg
 * 絵は決まったSVG文字列で、利用者の入力は混ざらない。品物の絵は色をそのまま書いてあるので、共有画像にも使える。
 * 使うファイル：shop_svg.js・各 *_view.js・share_image.js
 */
(function (root) {
  "use strict";

  // 絵柄（24×24の中。色は currentColor ＝ 文字色。一部は色つき）
  var PATHS = {
    clock: "<circle cx=\"12\" cy=\"12\" r=\"9.5\" fill=\"currentColor\"/><path d=\"M12 7v5l3.5 2.2\" stroke=\"#fff\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/>",
    smile: "<circle cx=\"12\" cy=\"12\" r=\"9.5\" fill=\"currentColor\"/><circle cx=\"9\" cy=\"10\" r=\"1.4\" fill=\"#fff\"/><circle cx=\"15\" cy=\"10\" r=\"1.4\" fill=\"#fff\"/><path d=\"M8 14c1.2 1.8 2.5 2.6 4 2.6s2.8-.8 4-2.6\" stroke=\"#fff\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/>",
    sun: "<circle cx=\"12\" cy=\"12\" r=\"5.6\" fill=\"currentColor\"/><path d=\"M12 1.8v2.8M12 19.4v2.8M1.8 12h2.8M19.4 12h2.8M4.8 4.8l2 2M17.2 17.2l2 2M4.8 19.2l2-2M17.2 6.8l2-2\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>",
    heart: "<path d=\"M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z\" fill=\"currentColor\"/>",
    star: "<path d=\"M12 2.8l2.7 5.7 6.2.8-4.6 4.2 1.3 6.2L12 16.6l-5.6 3.1 1.3-6.2L3.1 9.3l6.2-.8z\" fill=\"currentColor\"/>",
    medal: "<path d=\"M8 2h3l1 5-3 1zM16 2h-3l-1 5 3 1z\" fill=\"currentColor\" opacity=\".6\"/><circle cx=\"12\" cy=\"15\" r=\"7\" fill=\"currentColor\"/><path d=\"M12 11l1.2 2.5 2.7.3-2 1.8.6 2.7-2.5-1.4-2.5 1.4.6-2.7-2-1.8 2.7-.3z\" fill=\"#fff\"/>",
    balloon: "<ellipse cx=\"12\" cy=\"9\" rx=\"6.3\" ry=\"7.2\" fill=\"currentColor\"/><path d=\"M12 16.2l-1.3 1.7h2.6z\" fill=\"currentColor\"/><path d=\"M12 18c0 1.8-1.6 2.4-.8 4.2\" stroke=\"currentColor\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"9.6\" cy=\"6.4\" rx=\"1.4\" ry=\"2.1\" fill=\"#fff\" opacity=\".55\"/>",
    megaphone: "<path d=\"M3 9.5v5h3.2l9.3 5.2V4.3L6.2 9.5z\" fill=\"currentColor\"/><path d=\"M6.5 14.5l1.6 5h2.6l-1.5-5\" fill=\"currentColor\"/><path d=\"M18.5 8.5c1 .9 1.6 2.1 1.6 3.5s-.6 2.6-1.6 3.5\" stroke=\"currentColor\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/>",
    cookie: "<circle cx=\"12\" cy=\"12\" r=\"9.5\" fill=\"currentColor\"/><g fill=\"#fff\" opacity=\".85\"><circle cx=\"8.6\" cy=\"9\" r=\"1.4\"/><circle cx=\"15\" cy=\"9.6\" r=\"1.3\"/><circle cx=\"10.4\" cy=\"15\" r=\"1.3\"/><circle cx=\"15.6\" cy=\"15.4\" r=\"1.1\"/></g>",
    gear: "<g fill=\"currentColor\"><rect x=\"10.4\" y=\"1.8\" width=\"3.2\" height=\"5\" rx=\"1\"/><rect x=\"10.4\" y=\"17.2\" width=\"3.2\" height=\"5\" rx=\"1\"/><rect x=\"1.8\" y=\"10.4\" width=\"5\" height=\"3.2\" rx=\"1\"/><rect x=\"17.2\" y=\"10.4\" width=\"5\" height=\"3.2\" rx=\"1\"/><g transform=\"rotate(45 12 12)\"><rect x=\"10.4\" y=\"2.4\" width=\"3.2\" height=\"4.4\" rx=\"1\"/><rect x=\"10.4\" y=\"17.2\" width=\"3.2\" height=\"4.4\" rx=\"1\"/><rect x=\"2.4\" y=\"10.4\" width=\"4.4\" height=\"3.2\" rx=\"1\"/><rect x=\"17.2\" y=\"10.4\" width=\"4.4\" height=\"3.2\" rx=\"1\"/></g><circle cx=\"12\" cy=\"12\" r=\"6.6\"/></g><circle cx=\"12\" cy=\"12\" r=\"2.6\" fill=\"#fff\"/>",
    queue: "<g fill=\"currentColor\"><circle cx=\"5.5\" cy=\"8\" r=\"2.6\"/><circle cx=\"12\" cy=\"8\" r=\"2.6\"/><circle cx=\"18.5\" cy=\"8\" r=\"2.6\"/><path d=\"M1.8 19c0-3.4 1.6-5.6 3.7-5.6s3.7 2.2 3.7 5.6zM8.3 19c0-3.4 1.6-5.6 3.7-5.6s3.7 2.2 3.7 5.6zM14.8 19c0-3.4 1.6-5.6 3.7-5.6s3.7 2.2 3.7 5.6z\"/></g>",
    bowl: "<path d=\"M2.5 11h19a9.5 8.5 0 0 1-19 0z\" fill=\"currentColor\"/><path d=\"M15 2.5l-3 7.5\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>",
    calendar: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\" fill=\"currentColor\"/><g fill=\"#fff\"><circle cx=\"8\" cy=\"13\" r=\"1.5\"/><circle cx=\"12\" cy=\"13\" r=\"1.5\"/><circle cx=\"16\" cy=\"13\" r=\"1.5\"/><circle cx=\"8\" cy=\"17.2\" r=\"1.5\"/></g><path d=\"M8 3v4M16 3v4\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M3 9h18\" stroke=\"#fff\" stroke-width=\"1.5\" opacity=\".7\"/>",
    friends: "<g fill=\"currentColor\"><circle cx=\"8\" cy=\"7\" r=\"3.2\"/><circle cx=\"16\" cy=\"7\" r=\"3.2\"/><path d=\"M2.5 20.5c0-4.6 2.4-7.4 5.5-7.4s5.5 2.8 5.5 7.4zM10.5 20.5c0-4.6 2.4-7.4 5.5-7.4s5.5 2.8 5.5 7.4z\"/></g>",
    sunrise: "<path d=\"M4.5 17.5a7.5 7.5 0 0 1 15 0z\" fill=\"currentColor\"/><path d=\"M2 20h20\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M12 3.5v3M4.8 7.5l2 2M19.2 7.5l-2 2\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>",
    speech: "<path d=\"M4 4.5h16a2.2 2.2 0 0 1 2.2 2.2v8.6a2.2 2.2 0 0 1-2.2 2.2h-8l-5 4v-4H4a2.2 2.2 0 0 1-2.2-2.2V6.7A2.2 2.2 0 0 1 4 4.5z\" fill=\"currentColor\"/><g fill=\"#fff\"><circle cx=\"8\" cy=\"11\" r=\"1.5\"/><circle cx=\"12\" cy=\"11\" r=\"1.5\"/><circle cx=\"16\" cy=\"11\" r=\"1.5\"/></g>",
    note: "<path d=\"M9 17.5V5.2l11-2.2v12.4\" stroke=\"currentColor\" stroke-width=\"2.4\" fill=\"none\" stroke-linejoin=\"round\"/><ellipse cx=\"6.4\" cy=\"17.8\" rx=\"3.2\" ry=\"2.5\" fill=\"currentColor\"/><ellipse cx=\"17.4\" cy=\"15.6\" rx=\"3.2\" ry=\"2.5\" fill=\"currentColor\"/>",
    gift: "<rect x=\"3\" y=\"9.5\" width=\"18\" height=\"11.5\" rx=\"2\" fill=\"currentColor\"/><rect x=\"2\" y=\"7\" width=\"20\" height=\"4.2\" rx=\"1.5\" fill=\"currentColor\"/><path d=\"M12 7v14\" stroke=\"#fff\" stroke-width=\"2.2\"/><path d=\"M12 7c-1-3.2-5.5-4.2-5.5-1.5S10 7 12 7zm0 0c1-3.2 5.5-4.2 5.5-1.5S14 7 12 7z\" fill=\"currentColor\"/>",
    moon: "<path d=\"M20 14.6A8.6 8.6 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"5\" r=\"1.2\" fill=\"currentColor\"/>",
    flower: "<g fill=\"currentColor\"><circle cx=\"12\" cy=\"6.3\" r=\"3.2\"/><circle cx=\"17.3\" cy=\"10\" r=\"3.2\"/><circle cx=\"15.3\" cy=\"15.8\" r=\"3.2\"/><circle cx=\"8.7\" cy=\"15.8\" r=\"3.2\"/><circle cx=\"6.7\" cy=\"10\" r=\"3.2\"/></g><circle cx=\"12\" cy=\"11.6\" r=\"2.6\" fill=\"#fff\"/>",
    hammer: "<rect x=\"3.5\" y=\"3.5\" width=\"12\" height=\"6.2\" rx=\"1.8\" fill=\"currentColor\"/><rect x=\"8.4\" y=\"8.8\" width=\"3.6\" height=\"12.4\" rx=\"1.6\" fill=\"currentColor\"/>",
    pencil: "<path d=\"M3.5 20.5l1-5L15.6 4.4l4 4L8.5 19.5z\" fill=\"currentColor\"/><path d=\"M13.6 6.4l4 4\" stroke=\"#fff\" stroke-width=\"1.6\"/>",
    umbrella: "<path d=\"M2.2 12.2a9.8 8.2 0 0 1 19.6 0z\" fill=\"currentColor\"/><path d=\"M12 12.2v6.3a2.1 2.1 0 0 1-4.2 0\" stroke=\"currentColor\" stroke-width=\"2.3\" fill=\"none\" stroke-linecap=\"round\"/>",
    blocks: "<g fill=\"currentColor\"><rect x=\"2.8\" y=\"12\" width=\"8.4\" height=\"8.4\" rx=\"1.6\"/><rect x=\"12.8\" y=\"12\" width=\"8.4\" height=\"8.4\" rx=\"1.6\"/><rect x=\"7.8\" y=\"2.8\" width=\"8.4\" height=\"8.4\" rx=\"1.6\"/></g>",
    door: "<rect x=\"5\" y=\"2.8\" width=\"14\" height=\"18.6\" rx=\"2\" fill=\"currentColor\"/><circle cx=\"15.6\" cy=\"12.6\" r=\"1.5\" fill=\"#fff\"/>",
    flag: "<path d=\"M5.5 21.5V2.8\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M6.5 3.8h12.5l-3 4.3 3 4.3H6.5z\" fill=\"currentColor\"/>",
    cake: "<rect x=\"3.5\" y=\"11\" width=\"17\" height=\"9.5\" rx=\"2\" fill=\"currentColor\"/><path d=\"M3.5 14.2c2 1.6 4.2 1.6 5.6 0s3.9-1.6 5.7 0 3.6 1.6 5.7 0\" stroke=\"#fff\" stroke-width=\"1.6\" fill=\"none\"/><path d=\"M12 5.4v5\" stroke=\"currentColor\" stroke-width=\"2\"/><ellipse cx=\"12\" cy=\"4\" rx=\"1.4\" ry=\"1.9\" fill=\"currentColor\"/>",
    cup: "<path d=\"M3.5 8h13.5v6a5.2 5.2 0 0 1-5.2 5.2H8.7A5.2 5.2 0 0 1 3.5 14z\" fill=\"currentColor\"/><path d=\"M17 10h1.6a2.6 2.6 0 0 1 0 5.2H17\" stroke=\"currentColor\" stroke-width=\"2.1\" fill=\"none\"/><path d=\"M8 2.8c0 1.6 1 1.6 1 3.2M12 2.8c0 1.6 1 1.6 1 3.2\" stroke=\"currentColor\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/>",
    cat: "<path d=\"M5 9.2l1-5.2 4 3.2h4l4-3.2 1 5.2c1 1.2 1.5 2.6 1.5 4.2 0 4.3-3.8 7.4-8.5 7.4S3.5 17.7 3.5 13.4c0-1.6.5-3 1.5-4.2z\" fill=\"currentColor\"/><g fill=\"#fff\"><circle cx=\"9.3\" cy=\"12.6\" r=\"1.3\"/><circle cx=\"14.7\" cy=\"12.6\" r=\"1.3\"/></g><path d=\"M11 15.6h2l-1 1.1z\" fill=\"#fff\"/>",
    rainbow: "<g fill=\"none\" stroke-linecap=\"round\" stroke-width=\"2.6\"><path d=\"M2.5 18.5a9.5 9.5 0 0 1 19 0\" stroke=\"#c43f6e\"/><path d=\"M6 18.5a6 6 0 0 1 12 0\" stroke=\"#e0a526\"/><path d=\"M9.3 18.5a2.7 2.7 0 0 1 5.4 0\" stroke=\"#2f6db0\"/></g>",
    wind: "<g stroke=\"currentColor\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M3 9h11a3 3 0 1 0-3-3\"/><path d=\"M3 14h15a3 3 0 1 1-3 3\"/><path d=\"M3 19h6\"/></g>",
    house: "<path d=\"M3 11.2l9-7.4 9 7.4v9.3a1 1 0 0 1-1 1h-5.2v-6.2H9.2v6.2H4a1 1 0 0 1-1-1z\" fill=\"currentColor\"/>",
    scale: "<path d=\"M12 3.5v16.5M6.5 20.5h11M4 7h16\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M4 7l-2.8 6.5h5.6zM20 7l-2.8 6.5h5.6z\" fill=\"currentColor\"/>",
    burst: "<path d=\"M12 1.8l2.4 5.3 5.7-1.4-2.9 5L21.5 15l-5.8.4L13.4 21 11 15.8 5.2 18l1.6-5.6L2.5 9.2l5.8-.9z\" fill=\"currentColor\"/><path d=\"M12 8.3v4\" stroke=\"#fff\" stroke-width=\"2.3\" stroke-linecap=\"round\"/><circle cx=\"12\" cy=\"14.9\" r=\"1.3\" fill=\"#fff\"/>",
    empty: "<path d=\"M3 10l2-5h14l2 5\" fill=\"currentColor\"/><rect x=\"4\" y=\"10\" width=\"16\" height=\"11\" rx=\"1.5\" fill=\"currentColor\" opacity=\".55\"/><rect x=\"9.5\" y=\"14\" width=\"5\" height=\"7\" rx=\"1\" fill=\"#fff\"/>",
    sign: "<rect x=\"3\" y=\"4\" width=\"18\" height=\"10\" rx=\"2\" fill=\"currentColor\"/><path d=\"M8 14v7M16 14v7\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M7 9h10\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\"/>",
    speaker: "<path d=\"M4 9h4l5-4v14l-5-4H4z\" fill=\"currentColor\"/><path d=\"M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12\" stroke=\"currentColor\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/>",
    soundoff: "<path d=\"M4 9h4l5-4v14l-5-4H4z\" fill=\"currentColor\"/><path d=\"M16 9.2l5 5.6M21 9.2l-5 5.6\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>",
    back: "<path d=\"M15 4.5L7.5 12l7.5 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    check: "<path d=\"M5 12.5l4.5 4.5L19 7.5\" stroke=\"currentColor\" stroke-width=\"3.2\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    undo: "<path d=\"M9 6L4 11l5 5\" stroke=\"currentColor\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4.5 11H14a5.5 5.5 0 0 1 0 11h-2.5\" stroke=\"currentColor\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\"/>",
    play: "<path d=\"M7 4.5v15l12-7.5z\" fill=\"currentColor\"/>",
    dice: "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"4.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\"/><g fill=\"currentColor\"><circle cx=\"8.2\" cy=\"8.2\" r=\"1.7\"/><circle cx=\"12\" cy=\"12\" r=\"1.7\"/><circle cx=\"15.8\" cy=\"15.8\" r=\"1.7\"/></g>",
    up: "<path d=\"M12 5l6.5 9h-13z\" fill=\"currentColor\"/>",
    down: "<path d=\"M12 19l6.5-9h-13z\" fill=\"currentColor\"/>",
    cart: "<path d=\"M3 9h18l-2 7H5z\" fill=\"currentColor\"/><path d=\"M4 4.5h16l1 3.5H3z\" fill=\"currentColor\" opacity=\".6\"/><circle cx=\"7.5\" cy=\"19\" r=\"2.2\" fill=\"currentColor\"/><circle cx=\"16.5\" cy=\"19\" r=\"2.2\" fill=\"currentColor\"/>",
    coin: "<circle cx=\"12\" cy=\"12\" r=\"9.5\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"6.6\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\" opacity=\".8\"/><path d=\"M12 8.2l1.2 2.5 2.7.3-2 1.8.6 2.7-2.5-1.4-2.5 1.4.6-2.7-2-1.8 2.7-.3z\" fill=\"#fff\"/>",
    basket: "<path d=\"M2.5 10h19l-2.2 10a1.5 1.5 0 0 1-1.5 1.2H6.2A1.5 1.5 0 0 1 4.7 20z\" fill=\"currentColor\"/><path d=\"M7 10l3.5-6M17 10l-3.5-6\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M8.5 13.5v4.5M12 13.5v4.5M15.5 13.5v4.5\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".8\"/>",
    tag: "<path d=\"M3 4.5h8.5l9.5 9.5-7 7-9.5-9.5V4.5z\" fill=\"currentColor\"/><circle cx=\"7.5\" cy=\"8.5\" r=\"1.8\" fill=\"#fff\"/>",
    shelf: "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\"/><path d=\"M3 12h18\" stroke=\"currentColor\" stroke-width=\"2.2\"/><g fill=\"currentColor\"><circle cx=\"8\" cy=\"8.8\" r=\"2.4\"/><rect x=\"13\" y=\"6.4\" width=\"5\" height=\"5\" rx=\"1\"/><rect x=\"6\" y=\"15\" width=\"4.5\" height=\"4\" rx=\"1\"/><circle cx=\"16\" cy=\"17\" r=\"2.2\"/></g>",
    hands: "<path d=\"M2 11l4-4 4 2 3-2 3 1 6 5-3 3-3-1-4 3c-1 .8-2.3.6-3-.3l-4-4.7z\" fill=\"currentColor\"/><path d=\"M9 13l3 3M11 11.5l3 3\" stroke=\"#fff\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>",
    guest: "<circle cx=\"12\" cy=\"7\" r=\"4.2\" fill=\"currentColor\"/><path d=\"M4 21c0-5 3.4-8.4 8-8.4S20 16 20 21z\" fill=\"currentColor\"/><path d=\"M15.5 3.5l3-1.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>",
    drop: "<path d=\"M12 2.5C9 7 5.5 10.5 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.5 15 7 12 2.5z\" fill=\"currentColor\"/><ellipse cx=\"9.6\" cy=\"14\" rx=\"1.4\" ry=\"2.4\" fill=\"#fff\" opacity=\".6\"/>",
    undo2: "<path d=\"M9 6L4 11l5 5\" stroke=\"currentColor\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4.5 11H14a5.5 5.5 0 0 1 0 11h-2.5\" stroke=\"currentColor\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\"/>",
    roll: "<ellipse cx=\"12\" cy=\"14\" rx=\"9\" ry=\"7\" fill=\"#d9913f\"/><ellipse cx=\"12\" cy=\"12.5\" rx=\"8\" ry=\"5.6\" fill=\"#e9a955\"/><path d=\"M8 11.5q4-2.5 8 0\" stroke=\"#fff3dc\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"/>",
    bread: "<g transform=\"rotate(-25 12 12)\"><ellipse cx=\"12\" cy=\"12\" rx=\"10.5\" ry=\"4.6\" fill=\"#c97f2e\"/><path d=\"M6 10.5l2 3M10 9.6l2 3.2M14 9.6l2 3.2\" stroke=\"#f6d8a8\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></g>",
    donut: "<circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"#d9913f\"/><path d=\"M3.6 11a8.4 8.4 0 0 1 16.8 0c0 2-1.4 1.6-2.4 2.6s-2.6 1-3.4 0-3.2-1-4.2 0-2.6 1-3.6 0S3.6 13 3.6 11z\" fill=\"#f28fb1\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"#fff7ea\"/><g fill=\"#fff\"><rect x=\"7\" y=\"7\" width=\"2\" height=\".9\" rx=\".4\" transform=\"rotate(30 8 7.5)\"/><rect x=\"15\" y=\"7.5\" width=\"2\" height=\".9\" rx=\".4\"/><rect x=\"16\" y=\"11\" width=\"2\" height=\".9\" rx=\".4\" transform=\"rotate(-40 17 11.5)\"/></g>",
    tulip: "<path d=\"M12 13v9\" stroke=\"#3f8a3e\" stroke-width=\"2\"/><path d=\"M12 19c-3-.4-5-2.4-5.6-5 2.6.2 4.6 1.8 5.6 5z\" fill=\"#5aa85a\"/><path d=\"M6.5 4.5l2.6 2.4L12 3.5l2.9 3.4 2.6-2.4V10a5.5 5.5 0 0 1-11 0z\" fill=\"#e2445f\"/>",
    sunflower: "<path d=\"M12 14v8\" stroke=\"#3f8a3e\" stroke-width=\"2\"/><g fill=\"#f2bb1d\"><circle cx=\"12\" cy=\"3.6\" r=\"2.6\"/><circle cx=\"17.4\" cy=\"5.8\" r=\"2.6\"/><circle cx=\"19.2\" cy=\"10.6\" r=\"2.6\"/><circle cx=\"6.6\" cy=\"5.8\" r=\"2.6\"/><circle cx=\"4.8\" cy=\"10.6\" r=\"2.6\"/><circle cx=\"16\" cy=\"14\" r=\"2.4\"/><circle cx=\"8\" cy=\"14\" r=\"2.4\"/></g><circle cx=\"12\" cy=\"9.6\" r=\"4.4\" fill=\"#7a4a1e\"/>",
    bouquet: "<path d=\"M7 12l5 10 5-10z\" fill=\"#9ccbe8\"/><circle cx=\"8.5\" cy=\"8\" r=\"3.2\" fill=\"#f28fb1\"/><circle cx=\"15.5\" cy=\"8\" r=\"3.2\" fill=\"#f2bb1d\"/><circle cx=\"12\" cy=\"5\" r=\"3.2\" fill=\"#e2445f\"/><circle cx=\"12\" cy=\"10.4\" r=\"2.8\" fill=\"#b48ae0\"/><path d=\"M9.5 15.5h5\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>",
    pot: "<path d=\"M12 12c-1-4-4.5-5.5-7-5 0 3 2.6 5.2 7 5zM12 12c1-4 4.5-5.5 7-5 0 3-2.6 5.2-7 5z\" fill=\"#5aa85a\"/><path d=\"M12 12V5\" stroke=\"#3f8a3e\" stroke-width=\"2\"/><path d=\"M5.5 13h13l-1.6 8.4a1 1 0 0 1-1 .8H8.1a1 1 0 0 1-1-.8z\" fill=\"#c8693a\"/><rect x=\"5\" y=\"12\" width=\"14\" height=\"3\" rx=\"1\" fill=\"#a9532a\"/>",
    ball: "<circle cx=\"12\" cy=\"12\" r=\"9.5\" fill=\"#f2bb1d\"/><path d=\"M2.8 10.5c6 2 12.4 2 18.4 0M3.4 15.5c5.6 1.6 11.6 1.6 17.2 0\" stroke=\"#e2445f\" stroke-width=\"2.4\" fill=\"none\"/><ellipse cx=\"8.5\" cy=\"6.6\" rx=\"2\" ry=\"1.2\" fill=\"#fff\" opacity=\".7\"/>",
    top: "<path d=\"M12 2.5v3\" stroke=\"#7a4a1e\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M3 10.5h18L12 21.5z\" fill=\"#5aa85a\"/><path d=\"M3 10.5q9-6 18 0z\" fill=\"#e2445f\"/><path d=\"M6.6 14.6h10.8\" stroke=\"#fff\" stroke-width=\"1.8\"/>",
    car: "<path d=\"M2.5 15v-3.2l2.4-.8 2.6-4h8.4l3.2 4 2.4.8V15a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1z\" fill=\"#2f6db0\"/><path d=\"M8.4 8h3.2v3H6.6zM13 8h2.4l2 3H13z\" fill=\"#cfe5f7\"/><circle cx=\"7\" cy=\"16.4\" r=\"2.6\" fill=\"#3b2f2a\"/><circle cx=\"17\" cy=\"16.4\" r=\"2.6\" fill=\"#3b2f2a\"/><circle cx=\"7\" cy=\"16.4\" r=\"1\" fill=\"#fff\"/><circle cx=\"17\" cy=\"16.4\" r=\"1\" fill=\"#fff\"/>"
  };

  // 品物の絵（色つき。実在の商品に似せない）
  var GOODS_PATHS = {
    roll: "<ellipse cx=\"12\" cy=\"14\" rx=\"9\" ry=\"7\" fill=\"#d9913f\"/><ellipse cx=\"12\" cy=\"12.5\" rx=\"8\" ry=\"5.6\" fill=\"#e9a955\"/><path d=\"M8 11.5q4-2.5 8 0\" stroke=\"#fff3dc\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"/>",
    bread: "<g transform=\"rotate(-25 12 12)\"><ellipse cx=\"12\" cy=\"12\" rx=\"10.5\" ry=\"4.6\" fill=\"#c97f2e\"/><path d=\"M6 10.5l2 3M10 9.6l2 3.2M14 9.6l2 3.2\" stroke=\"#f6d8a8\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></g>",
    donut: "<circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"#d9913f\"/><path d=\"M3.6 11a8.4 8.4 0 0 1 16.8 0c0 2-1.4 1.6-2.4 2.6s-2.6 1-3.4 0-3.2-1-4.2 0-2.6 1-3.6 0S3.6 13 3.6 11z\" fill=\"#f28fb1\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"#fff7ea\"/><g fill=\"#fff\"><rect x=\"7\" y=\"7\" width=\"2\" height=\".9\" rx=\".4\" transform=\"rotate(30 8 7.5)\"/><rect x=\"15\" y=\"7.5\" width=\"2\" height=\".9\" rx=\".4\"/><rect x=\"16\" y=\"11\" width=\"2\" height=\".9\" rx=\".4\" transform=\"rotate(-40 17 11.5)\"/></g>",
    cake: "<rect x=\"4\" y=\"11\" width=\"16\" height=\"9.5\" rx=\"2\" fill=\"#f7d7a8\"/><path d=\"M4 13.5c2 1.6 4.2 1.6 5.6 0s3.9-1.6 5.7 0 3.6 1.6 4.7 0V12a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1z\" fill=\"#fff\"/><rect x=\"4\" y=\"16.5\" width=\"16\" height=\"1.6\" fill=\"#f28fb1\"/><circle cx=\"12\" cy=\"8.6\" r=\"2.4\" fill=\"#d6344a\"/><path d=\"M12 6.4q1-2.4 3-2.6\" stroke=\"#3f7a2e\" stroke-width=\"1.3\" fill=\"none\"/>",
    tulip: "<path d=\"M12 13v9\" stroke=\"#3f8a3e\" stroke-width=\"2\"/><path d=\"M12 19c-3-.4-5-2.4-5.6-5 2.6.2 4.6 1.8 5.6 5z\" fill=\"#5aa85a\"/><path d=\"M6.5 4.5l2.6 2.4L12 3.5l2.9 3.4 2.6-2.4V10a5.5 5.5 0 0 1-11 0z\" fill=\"#e2445f\"/>",
    sunflower: "<path d=\"M12 14v8\" stroke=\"#3f8a3e\" stroke-width=\"2\"/><g fill=\"#f2bb1d\"><circle cx=\"12\" cy=\"3.6\" r=\"2.6\"/><circle cx=\"17.4\" cy=\"5.8\" r=\"2.6\"/><circle cx=\"19.2\" cy=\"10.6\" r=\"2.6\"/><circle cx=\"6.6\" cy=\"5.8\" r=\"2.6\"/><circle cx=\"4.8\" cy=\"10.6\" r=\"2.6\"/><circle cx=\"16\" cy=\"14\" r=\"2.4\"/><circle cx=\"8\" cy=\"14\" r=\"2.4\"/></g><circle cx=\"12\" cy=\"9.6\" r=\"4.4\" fill=\"#7a4a1e\"/>",
    bouquet: "<path d=\"M7 12l5 10 5-10z\" fill=\"#9ccbe8\"/><circle cx=\"8.5\" cy=\"8\" r=\"3.2\" fill=\"#f28fb1\"/><circle cx=\"15.5\" cy=\"8\" r=\"3.2\" fill=\"#f2bb1d\"/><circle cx=\"12\" cy=\"5\" r=\"3.2\" fill=\"#e2445f\"/><circle cx=\"12\" cy=\"10.4\" r=\"2.8\" fill=\"#b48ae0\"/><path d=\"M9.5 15.5h5\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>",
    pot: "<path d=\"M12 12c-1-4-4.5-5.5-7-5 0 3 2.6 5.2 7 5zM12 12c1-4 4.5-5.5 7-5 0 3-2.6 5.2-7 5z\" fill=\"#5aa85a\"/><path d=\"M12 12V5\" stroke=\"#3f8a3e\" stroke-width=\"2\"/><path d=\"M5.5 13h13l-1.6 8.4a1 1 0 0 1-1 .8H8.1a1 1 0 0 1-1-.8z\" fill=\"#c8693a\"/><rect x=\"5\" y=\"12\" width=\"14\" height=\"3\" rx=\"1\" fill=\"#a9532a\"/>",
    ball: "<circle cx=\"12\" cy=\"12\" r=\"9.5\" fill=\"#f2bb1d\"/><path d=\"M2.8 10.5c6 2 12.4 2 18.4 0M3.4 15.5c5.6 1.6 11.6 1.6 17.2 0\" stroke=\"#e2445f\" stroke-width=\"2.4\" fill=\"none\"/><ellipse cx=\"8.5\" cy=\"6.6\" rx=\"2\" ry=\"1.2\" fill=\"#fff\" opacity=\".7\"/>",
    blocks: "<rect x=\"2.5\" y=\"12.5\" width=\"9\" height=\"9\" rx=\"1.6\" fill=\"#e2445f\"/><rect x=\"12.5\" y=\"12.5\" width=\"9\" height=\"9\" rx=\"1.6\" fill=\"#2f6db0\"/><rect x=\"7.5\" y=\"3\" width=\"9\" height=\"9\" rx=\"1.6\" fill=\"#f2bb1d\"/>",
    top: "<path d=\"M12 2.5v3\" stroke=\"#7a4a1e\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M3 10.5h18L12 21.5z\" fill=\"#5aa85a\"/><path d=\"M3 10.5q9-6 18 0z\" fill=\"#e2445f\"/><path d=\"M6.6 14.6h10.8\" stroke=\"#fff\" stroke-width=\"1.8\"/>",
    car: "<path d=\"M2.5 15v-3.2l2.4-.8 2.6-4h8.4l3.2 4 2.4.8V15a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1z\" fill=\"#2f6db0\"/><path d=\"M8.4 8h3.2v3H6.6zM13 8h2.4l2 3H13z\" fill=\"#cfe5f7\"/><circle cx=\"7\" cy=\"16.4\" r=\"2.6\" fill=\"#3b2f2a\"/><circle cx=\"17\" cy=\"16.4\" r=\"2.6\" fill=\"#3b2f2a\"/><circle cx=\"7\" cy=\"16.4\" r=\"1\" fill=\"#fff\"/><circle cx=\"17\" cy=\"16.4\" r=\"1\" fill=\"#fff\"/>"
  };

  var GUEST_COLORS = [["#f6c7a1", "#5aa85a"], ["#e8b48a", "#e2445f"], ["#f3d0b0", "#2f6db0"], ["#d9a57c", "#b48ae0"]];

  /**
   * 絵柄のSVG文字列を返す。
   * @param {string} key 絵柄の名前
   * @param {string} [className] SVGに付ける class
   * @returns {string} SVG
   */
  function svg(key, className) {
    return '<svg class="' + (className || "ic") + '" viewBox="0 0 24 24" aria-hidden="true">' + (PATHS[key] || "") + "</svg>";
  }

  /**
   * 品物の絵（色つき）を返す。
   * @param {string} goodId 品物のid
   * @returns {string} SVG
   */
  function goodsSvg(goodId) {
    return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (GOODS_PATHS[goodId] || "") + "</svg>";
  }

  /**
   * コインの絵。数を入れると中に数字が出る（0なら星の印）。
   * @param {number} count 数字（0〜5）
   * @returns {string} SVG
   */
  function coinSvg(count) {
    var inner = count
      ? '<text x="12" y="16.2" text-anchor="middle" font-size="11" font-weight="900" fill="#7a4a00" font-family="system-ui,sans-serif">' + count + "</text>"
      : '<path d="M12 7.6l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="#fff"/>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f2bb1d"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#fff" stroke-width="1.4" opacity=".85"/>' + inner + "</svg>";
  }

  /**
   * 星の絵。もらった星は金、まだの星は点線。数字は出さない。
   * @param {boolean} on もらったか
   * @returns {string} SVG
   */
  function starSvg(on) {
    var fill = on ? "#f2bb1d" : "#ece3d2";
    var stroke = on ? "#a86a00" : "#c9b48f";
    var dash = on ? "" : ' stroke-dasharray="2 2"';
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.7 6.2.8-4.6 4.2 1.3 6.2L12 16.6l-5.6 3.1 1.3-6.2L3.1 9.3l6.2-.8z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6" stroke-linejoin="round"' + dash + "/></svg>";
  }

  /**
   * おきゃくさん（まるい子ども。色ちがい）の中身（svg タグの中）。
   * @param {number} index 色の番号
   * @returns {string} SVGの中身
   */
  function guestInner(index) {
    var colors = GUEST_COLORS[index % GUEST_COLORS.length];
    return '<path d="M8 46c0-9 5-14 12-14s12 5 12 14z" fill="' + colors[1] + '"/><circle cx="20" cy="19" r="12" fill="' + colors[0] + '"/><path d="M8.5 16a11.5 11.5 0 0 1 23 0c-4-3-9-4-14-2-3 1-6 2-9 2z" fill="#5b3a26"/><circle cx="15.6" cy="20" r="1.6" fill="#3b2f2a"/><circle cx="24.4" cy="20" r="1.6" fill="#3b2f2a"/><path d="M16.5 25q3.5 3 7 0" stroke="#3b2f2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
  }

  /**
   * おきゃくさんのSVG。
   * @param {number} index 色の番号
   * @returns {string} SVG
   */
  function guestSvg(index) {
    return '<svg class="who" viewBox="0 0 40 48" aria-hidden="true">' + guestInner(index) + "</svg>";
  }

  var api = { PATHS: PATHS, GOODS_PATHS: GOODS_PATHS, svg: svg, goodsSvg: goodsSvg, coinSvg: coinSvg, starSvg: starSvg, guestInner: guestInner, guestSvg: guestSvg };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Icons = api; }
})(typeof window !== "undefined" ? window : globalThis);
