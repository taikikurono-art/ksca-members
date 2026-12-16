// ホームの絵。月ごとに1枚（home-01.webp 〜 home-12.webp）。4月から翌3月へ、焚き火のまわりに仲間がふえていく。
"use strict";

var Season = (function () {
  function rainArt() {
    return '<rect x="-400" y="-60" width="1200" height="432" fill="#C3CFD3" opacity=".62"/><g transform="translate(6 -58)"><path d="M262 168 a24 24 0 0 1 8 -46 a34 34 0 0 1 64 -8 a28 28 0 0 1 30 54Z" fill="#F4F7F7"/><g stroke="#4F7C93" stroke-width="3" stroke-linecap="round"><path d="M280 182 l-6 16 M306 182 l-6 16 M332 182 l-6 16 M358 182 l-6 16 M292 208 l-6 16 M318 208 l-6 16 M344 208 l-6 16"/></g></g>';
  }
  // 雨（中止のお知らせ）のときは、同じ絵の上に雲と雨をかさねる
  function art(month, rain) {
    var m = month >= 1 && month <= 12 ? month : 4;
    return '<img class="art" data-month="' + m + '" src="home-' + (m < 10 ? "0" : "") + m + '.webp?v=4" alt="">' +
      (rain ? '<svg class="art" viewBox="0 -44 390 410" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + rainArt() + "</svg>" : "");
  }
  return { art: art };
})();
