// 当日の天気予報（気象庁の、愛知県・名古屋の予報）。こちらからは何の情報も送らない。
// 気象庁の画面用のデータなので、形が変わることがある。読めないときは何も出さず、ほかの画面はそのまま動く。
"use strict";

var Weather = {
  URL: "https://www.jma.go.jp/bosai/forecast/data/forecast/230000.json",
  PAGE: "https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=230000",
  AREA: ["230010", "230000"], CITY: "51106",
  data: null,

  MAIN: { 1: "晴れ", 2: "くもり", 3: "雨", 4: "雪" },
  SUB: {
    101: "時々くもり", 102: "一時雨", 103: "時々雨", 104: "一時雪", 105: "時々雪", 106: "一時雨か雪", 107: "時々雨か雪", 108: "一時雷雨", 110: "のち時々くもり", 111: "のちくもり", 112: "のち一時雨", 113: "のち時々雨", 114: "のち雨", 115: "のち一時雪", 116: "のち時々雪", 117: "のち雪", 118: "のち雨か雪", 119: "のち雷雨", 120: "朝夕一時雨", 121: "朝のうち一時雨", 122: "夕方一時雨", 125: "午後は雷雨", 126: "昼ごろから雨", 127: "夕方から雨", 128: "夜は雨", 132: "朝夕くもり", 140: "時々雷雨", 160: "一時雪か雨", 170: "時々雪か雨", 181: "のち雪か雨",
    201: "時々晴れ", 202: "一時雨", 203: "時々雨", 204: "一時雪", 205: "時々雪", 206: "一時雨か雪", 207: "時々雨か雪", 208: "一時雷雨", 210: "のち時々晴れ", 211: "のち晴れ", 212: "のち一時雨", 213: "のち時々雨", 214: "のち雨", 215: "のち一時雪", 216: "のち時々雪", 217: "のち雪", 218: "のち雨か雪", 219: "のち雷雨", 220: "朝夕一時雨", 221: "朝のうち一時雨", 222: "夕方一時雨", 223: "日中時々晴れ", 224: "昼ごろから雨", 225: "夕方から雨", 226: "夜は雨", 228: "昼ごろから雪", 229: "夕方から雪", 230: "夜は雪", 240: "時々雷雨", 250: "時々雪", 260: "一時雪か雨", 270: "時々雪か雨", 281: "のち雪か雨",
    301: "時々晴れ", 302: "時々やむ", 303: "時々雪", 309: "一時雪", 311: "のち晴れ", 313: "のちくもり", 314: "のち時々雪", 315: "のち雪", 320: "のち晴れ", 321: "のちくもり", 323: "昼ごろから晴れ", 324: "夕方から晴れ", 325: "夜は晴れ", 326: "夕方から雪", 327: "夜は雪", 328: "一時強く降る",
    401: "時々晴れ", 402: "時々やむ", 403: "時々雨", 409: "一時雨", 411: "のち晴れ", 413: "のちくもり", 414: "のち雨", 420: "のち晴れ", 421: "のちくもり"
  },
  name: function (code) { return { 306: "大雨", 308: "暴風雨", 350: "雷雨", 304: "雨か雪", 340: "雪か雨", 405: "大雪", 407: "暴風雪" }[code] || (Weather.MAIN[String(code).charAt(0)] || "") + (Weather.SUB[code] || ""); },

  // 予報のデータから、その日（"2026-12-19"）の分だけを取り出す。なければ null
  pick: function (json, date) {
    var out = { code: "", max: "", min: "", pop: "" };
    var day = function (t) { return String(t).slice(0, 10) === date; };
    var area = function (ts, codes) { return ts.areas.filter(function (a) { return codes.indexOf(a.area.code) >= 0; })[0]; };
    json.forEach(function (part, n) {
      part.timeSeries.forEach(function (ts) {
        var a = area(ts, Weather.AREA), c = area(ts, [Weather.CITY]);
        ts.timeDefines.forEach(function (t, i) {
          if (!day(t)) return;
          if (a && a.weatherCodes && a.weatherCodes[i] && !out.code) out.code = a.weatherCodes[i];
          // 近い日は6時間ごとなので、活動する時間（6時〜18時）でいちばん高いものを使う
          if (a && a.pops && a.pops[i]) { var h = +String(t).slice(11, 13); if (n ? out.pop === "" : h >= 6 && h < 18) out.pop = String(Math.max(+a.pops[i], +out.pop || 0)); }
          if (c && c.temps && c.temps[i]) out[String(t).slice(11, 13) === "00" ? "min" : "max"] = c.temps[i];
          if (c && c.tempsMax && c.tempsMax[i] && !out.max) out.max = c.tempsMax[i];
          if (c && c.tempsMin && c.tempsMin[i] && !out.min) out.min = c.tempsMin[i];
        });
      });
    });
    if (out.min === out.max) out.min = "";   // 当日の朝のデータは、最低の欄にも最高気温が入っている
    return out.code ? out : null;
  },

  load: async function () {
    var c = Store.get("techou_weather");
    if (c && Date.now() - c.ts < 3600000) { Weather.data = c.data; return true; }
    try {
      var r = await fetch(Weather.URL);
      if (!r.ok) return false;
      Weather.data = await r.json();
      Store.set("techou_weather", { ts: Date.now(), data: Weather.data });
      return true;
    } catch (e) { return false; }
  },
  on: function (date) { try { return Weather.data ? Weather.pick(Weather.data, date) : null; } catch (e) { return null; } }
};
if (typeof module !== "undefined") module.exports = Weather;
