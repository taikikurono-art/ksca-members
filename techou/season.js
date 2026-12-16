// ホームの季節の絵。活動の月で変わる。
"use strict";

var Season = (function () {
  function rep(list, f) { return list.map(f).join(""); }
  // 木のてっぺんに花や葉のかたまりをのせる
  function round(x, y, s, c1, c2, trunk) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path d="M-4 0 L-2 -34 L-14 -48 M-1 -30 L12 -46 M4 0 L2 -34" stroke="' + trunk + '" stroke-width="6" stroke-linecap="round" fill="none"/>' +
      '<circle cx="-18" cy="-52" r="17" fill="' + c1 + '"/><circle cx="16" cy="-50" r="18" fill="' + c1 + '"/><circle cx="0" cy="-68" r="21" fill="' + c1 + '"/><circle cx="-8" cy="-58" r="11" fill="' + c2 + '"/><circle cx="14" cy="-64" r="10" fill="' + c2 + '"/></g>';
  }
  function firs(c, snow) {
    return rep([[48, 284, 58], [72, 290, 46], [354, 284, 52]], function (t) {
      var x = t[0], y = t[1], h = t[2], w = h * 0.31;
      return '<path d="M' + (x - w) + " " + y + " L" + x + " " + (y - h) + " L" + (x + w) + " " + y + 'Z" fill="' + c + '"/>' +
        (snow ? '<path d="M' + x + " " + (y - h) + " L" + (x - w * 0.55) + " " + (y - h * 0.45) + " L" + (x - w * 0.15) + " " + (y - h * 0.56) + " L" + (x + w * 0.2) + " " + (y - h * 0.42) + " L" + (x + w * 0.55) + " " + (y - h * 0.45) + 'Z" fill="#FFFFFF"/>' : "");
    });
  }
  function scatter(pts, f) { return rep(pts, function (p) { return '<g transform="translate(' + p[0] + " " + p[1] + ") rotate(" + p[2] + ')">' + f + "</g>"; }); }
  var AIR = [[238, -14, 20], [372, 14, 70], [282, 66, -30], [226, 94, 10], [360, 92, 40], [300, 150, 80], [196, 150, -20], [128, 168, 35], [30, 176, 60], [378, 178, 15], [88, 200, -50], [320, 204, 30]];

  var G = { m: "#8FBDAE", h1: "#5A9A78", h2: "#2F7D59", sun: "#F5A94E", cap: "#F7F5E8" };
  var ART = {
    sakura: { label: "桜", sky: ["#B5DCEB", "#FDE3E4"], m: "#A9CBC6", h1: "#93C08A", h2: "#5C9F63", sun: "#F7B85C", deco: function () {
      return round(50, 288, 1.15, "#F6B3C4", "#FBD3DD", "#7A5646") + round(104, 292, 0.72, "#F3A3B8", "#FBD3DD", "#7A5646") + round(352, 286, 1, "#F6B3C4", "#FBD3DD", "#7A5646") +
        scatter(AIR, '<path d="M0 -5 C5 -3 5 4 0 6 C-5 4 -5 -3 0 -5Z" fill="#F199B2"/>');
    } },
    fresh: { label: "新緑とこいのぼり", sky: ["#9FD6E6", "#EAF4CF"], m: "#93C7A8", h1: "#7DBB6B", h2: "#3F9150", deco: function () {
      var koi = function (y, c, w) { return '<path d="M58 ' + y + " h" + w + " l14 -8 -4 8 4 8 -14 0 h-" + (w - 2) + " q-6 -4 0 -8Z\" transform=\"translate(0 0)\" fill=\"" + c + '"/><circle cx="67" cy="' + (y + 3) + '" r="2.4" fill="#FFFFFF"/>'; };
      return firs("#2C7A47") + '<path d="M54 292 V176" stroke="#7B5B3A" stroke-width="5" stroke-linecap="round"/><circle cx="54" cy="174" r="5" fill="#F5C24E"/>' + koi(184, "#2F4B5C", 52) + koi(203, "#D9523F", 44) + koi(222, "#3B86B8", 36);
    } },
    rainy: { label: "あじさい", sky: ["#B4CBD8", "#E4ECE6"], m: "#97B6B4", h1: "#6BA287", h2: "#387F63", sun: "#EFC98A", deco: function () {
      var f = function (x, y, r, c, d) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>' + rep([[-0.45, -0.3], [0.1, -0.5], [0.5, -0.1], [-0.15, 0.1], [0.3, 0.42], [-0.5, 0.36]], function (p) { return '<circle cx="' + (x + p[0] * r) + '" cy="' + (y + p[1] * r) + '" r="' + r * 0.2 + '" fill="' + d + '"/>'; }); };
      return firs("#2B6B55") + '<path d="M0 306 q30 -34 70 -22 q40 -4 52 26Z" fill="#2E6E50"/>' + f(26, 272, 19, "#7C8FD6", "#AAB7EA") + f(64, 264, 22, "#A98BD0", "#CDB7E6") + f(98, 282, 17, "#6FA5DC", "#A5CBEF") +
        '<ellipse cx="306" cy="76" rx="40" ry="14" fill="#F4F7F7"/><ellipse cx="338" cy="66" rx="30" ry="15" fill="#FFFFFF"/>' + scatter([[228, -10, 0], [262, 22, 0], [372, 30, 0], [284, 112, 0], [352, 108, 0], [236, 142, 0]], '<path d="M0 -7 C4 -1 5 2 0 5 C-5 2 -4 -1 0 -7Z" fill="#6FA0BC"/>');
    } },
    summer: { label: "入道雲とひまわり", sky: ["#6FC0EA", "#D6F0F2"], m: "#7DB9AE", h1: "#55A66B", h2: "#238052", sun: "#FFCB45", deco: function () {
      var sun = function (x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path d="M0 0 V52" stroke="#2F7A3C" stroke-width="5"/><path d="M0 34 q16 -14 22 -2 q-8 10 -22 2Z" fill="#3B9148"/>' + rep([0, 30, 60, 90, 120, 150], function (a) { return '<ellipse rx="6" ry="20" fill="#FFC22E" transform="rotate(' + a + ')"/>'; }) + '<circle r="10" fill="#7A4A1E"/></g>'; };
      return '<g fill="#FFFFFF"><circle cx="20" cy="196" r="26"/><circle cx="56" cy="178" r="32"/><circle cx="98" cy="192" r="26"/><circle cx="126" cy="208" r="18"/></g>' + '<path d="M0 250 C70 214 140 226 206 246 S330 262 390 226 V372 H0Z" fill="#55A66B"/><path d="M0 292 C90 258 190 276 260 292 S350 296 390 280 V372 H0Z" fill="#238052"/>' +
        sun(30, 256, 1) + sun(72, 244, 1.15) + sun(112, 262, 0.9) + sun(356, 250, 1);
    } },
    susuki: { label: "すすきと赤とんぼ", sky: ["#BFD9E0", "#FBE3B8"], m: "#A9B9A2", h1: "#A8AE6C", h2: "#78893F", sun: "#F2994A", deco: function () {
      var g = function (x, h, b) { return '<path d="M' + x + " 304 q" + b / 3 + " " + -h / 2 + " " + b + " " + -h + '" stroke="#8C7A3E" stroke-width="3" fill="none"/><path d="M' + (x + b) + " " + (304 - h) + " q" + (b > 0 ? 20 : -20) + " 4 " + (b > 0 ? 24 : -24) + " 30 q" + (b > 0 ? -18 : 18) + " -8 " + (b > 0 ? -24 : 24) + ' -30Z" fill="#F6E7C2"/>'; };
      var fly = function (x, y, r) { return '<g transform="translate(' + x + " " + y + ") rotate(" + r + ')"><path d="M0 0 H26" stroke="#C4392B" stroke-width="4" stroke-linecap="round"/><circle cx="-2" r="4" fill="#A82C20"/><ellipse cx="6" cy="-9" rx="4" ry="10" fill="#FFFFFF" opacity=".85"/><ellipse cx="6" cy="9" rx="4" ry="10" fill="#FFFFFF" opacity=".85"/></g>'; };
      return g(20, 92, 14) + g(38, 112, 10) + g(58, 88, 22) + g(78, 70, 18) + g(366, 92, -16) + g(350, 74, -12) + fly(246, 20, -18) + fly(290, 150, 14) + fly(150, 172, -8);
    } },
    momiji: { label: "もみじ", sky: ["#BBD8DE", "#FBE0BC"], m: "#B9AE98", h1: "#C99A4B", h2: "#8C6A34", sun: "#F2994A", deco: function () {
      return round(48, 288, 1.15, "#D8502E", "#EE7B3A", "#5F4030") + round(102, 292, 0.74, "#EDA02F", "#F7C257", "#5F4030") + round(352, 286, 1, "#C23E2A", "#E4692F", "#5F4030") +
        scatter(AIR, '<path d="M0 -7 L2 -2 L7 -3 L4 1 L6 6 L0 4 L-6 6 L-4 1 L-7 -3 L-2 -2Z" fill="#DD5A2B"/>');
    } },
    snow: { label: "雪", sky: ["#B9D3E3", "#EEF3F5"], m: "#B4C9D6", h1: "#DCE8EE", h2: "#F7FAFB", sun: "#F7C98A", cap: "#FFFFFF", deco: function () {
      return firs("#3C7566", true) + '<circle cx="112" cy="284" r="15" fill="#FFFFFF" stroke="#C9D8E0" stroke-width="2"/><circle cx="112" cy="261" r="11" fill="#FFFFFF" stroke="#C9D8E0" stroke-width="2"/><path d="M103 270 q9 6 18 0 l3 12" stroke="#D2493A" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="108" cy="259" r="1.7" fill="#16291F"/><circle cx="116" cy="259" r="1.7" fill="#16291F"/><path d="M112 262 l8 2 -8 2Z" fill="#EE8A35"/>' +
        scatter(AIR.concat([[60, 60, 0], [160, 130, 0], [250, 40, 0]]), '<circle r="3.6" fill="#FFFFFF"/>');
    } }
  };
  var MONTH = { 1: "snow", 2: "snow", 3: "sakura", 4: "sakura", 5: "fresh", 6: "rainy", 7: "summer", 8: "summer", 9: "susuki", 10: "momiji", 11: "momiji", 12: "snow" };

  function art(month, rain) {
    var key = MONTH[month] || "fresh", a = Object.assign({}, G, ART[key]);
    return '<svg class="art" data-season="' + key + '" viewBox="0 -44 390 410" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a.sky[0] + '"/><stop offset=".8" stop-color="' + a.sky[1] + '"/></linearGradient></defs>' +
      '<rect x="-400" y="-60" width="1200" height="432" fill="url(#sky)"/><circle cx="334" cy="62" r="28" fill="' + a.sun + '"/>' +
      '<path d="M0 246 L60 208 L104 232 L178 196 L222 216 L262 172 L312 222 L340 204 L390 236 V372 H0Z" fill="' + a.m + '"/><path d="M262 172 L240 196 L254 193 L264 204 L283 193Z" fill="' + a.cap + '"/>' +
      '<path d="M0 250 C70 214 140 226 206 246 S330 262 390 226 V372 H0Z" fill="' + a.h1 + '"/><path d="M0 292 C90 258 190 276 260 292 S350 296 390 280 V372 H0Z" fill="' + a.h2 + '"/>' +
      (a.deco || function () { return firs("#1E6B4E"); })() +
      '<path d="M212 300 L252 240 L292 300Z" fill="#FBF6E6"' + (key === "snow" ? ' stroke="#D9CFB4" stroke-width="2"' : "") + '/><path d="M252 240 L292 300 H264Z" fill="#E6DBBB"/><path d="M252 256 L264 300 H240Z" fill="#B5561F"/>' +
      '<path d="M158 302 q8 -22 14 -8 q8 -4 4 10Z" fill="#F08A3C"/><path d="M152 304 h30" stroke="#5A3A20" stroke-width="5" stroke-linecap="round"/>' +
      (rain ? '<rect x="-400" y="-60" width="1200" height="432" fill="#C3CFD3" opacity=".62"/><g transform="translate(6 -58)"><path d="M262 168 a24 24 0 0 1 8 -46 a34 34 0 0 1 64 -8 a28 28 0 0 1 30 54Z" fill="#F4F7F7"/><g stroke="#4F7C93" stroke-width="3" stroke-linecap="round"><path d="M280 182 l-6 16 M306 182 l-6 16 M332 182 l-6 16 M358 182 l-6 16 M292 208 l-6 16 M318 208 l-6 16 M344 208 l-6 16"/></g></g>' : "") + "</svg>";
  }
  return { art: art };
})();
