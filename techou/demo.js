// ためし用。URLに ?demo を付けたときだけ動き、サーバーには何も送らない。名前・金額・日程はすべて仮のもの。
"use strict";

var Demo = (function () {
  var want = window.TECHOU_DEMO || new URLSearchParams(location.search).get("demo");
  if (want === null || want === undefined) return null;

  var SCENES = { normal: "ふだんの月", change: "変更のお知らせ", cancel: "中止のお知らせ", open: "予定どおりのお知らせ", camp: "3月（泊まりを選べる）", wait: "参加費の案内まえ", live: "本物の天気予報で見る", login: "ログイン" };
  if (window.TECHOU_DEMO) delete SCENES.live;   // 外と通信できない場所では、本物の予報は出せない
  var scene = SCENES[want] ? want : "normal";
  var MONTHS = [["2027-03-27", "3月27・28日", "土・日"], ["2027-04-04", "4月4日", "日"], ["2027-05-09", "5月9日", "日"], ["2027-06-06", "6月6日", "日"], ["2027-07-04", "7月4日", "日"], ["2027-08-01", "8月1日", "日"], ["2027-09-05", "9月5日", "日"], ["2027-10-03", "10月3日", "日"], ["2027-11-21", "11月21日", "日"], ["2027-12-05", "12月5日", "日"], ["2028-01-16", "1月16日", "日"], ["2028-02-06", "2月6日", "日"]];
  var db;
  // 「本物の天気予報で見る」では、4月の回を3日後の日付に置きかえて、気象庁の予報をそのまま出す
  function soon() { var t = new Date(Date.now() + 3 * 86400000), p = function (n) { return ("0" + n).slice(-2); }; return { iso: t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()), label: (t.getMonth() + 1) + "月" + t.getDate() + "日", dow: "日月火水木金土".charAt(t.getDay()) }; }

  function reset() {
    var camp = scene === "camp", done = { a: "yes", b: "yes" };
    db = {
      ans: {}, paid: {}, rental: {}, parent: "", trial: 0, notes: {}, requests: [],
      month: camp ? 3 : 4
    };
    MONTHS.forEach(function (x) { db.ans[+x[0].split("-")[1]] = { "見本 はな": {}, "見本 そら": {} }; });
    if (scene === "change" || scene === "cancel") {
      Object.keys(db.ans[4]).forEach(function (n) { db.ans[4][n] = { answer: "yes", at: "3/20 19:02" }; });
      db.paid[4] = 12000;
    }
  }

  function quote(m) {
    var camp = m === 3, notready = scene === "wait" || (m !== 3 && m !== 4);
    var kids = [["見本 はな", "hop", "②ホップ"], ["見本 そら", "hop", "①シード"]].map(function (k) { return Object.assign({ name: k[0], type: k[1], group: k[2] }, db.ans[m][k[0]], { rental: !!db.rental[k[0]] && camp }); });
    var items = [], left = 4 - kids.filter(function (k) { return k.rental; }).length;
    kids.forEach(function (k) {
      if (k.answer !== "yes") return;
      var base = k.course === "stay" ? 12000 : 6500;
      items.push({ kind: "child", name: k.name, type: k.type, course: k.course || "", base: base, sibling: 500, jumpup: 0, parent: 0, amount: base - 500, paid: !!db.paid[m] });
      if (k.rental && k.course === "stay") items.push({ kind: "rental", name: k.name, amount: 1000, paid: !!db.paid[m] });
    });
    var total = items.reduce(function (s, i) { return s + i.amount; }, 0), paid = db.paid[m] || 0;
    var und = kids.filter(function (k) { return !k.answer || k.answer === "maybe"; }).map(function (k) { return k.name; });
    var status = und.length && !paid ? "waiting" : notready && total ? "notready" : paid ? (total > paid ? "partial" : "paid") : total ? "unpaid" : "none";
    return { members: kids, items: items, undecided: und, due: Math.max(0, total - paid), paidAmount: paid, status: status,
      refundCheck: paid > total, courseEvent: camp, stayFee: 12000, rentalFee: 1000, rentalLeft: left, parentEvent: false, parentAnswer: db.parent, trialCount: db.trial };
  }

  function boot() {
    var act = function (place, text, meet, end) { return { place: place, hop: text, soar: text, meetTime: meet, dissolveTime: end, spot: "JR金山駅 改札前", feeHop: 6500, feeSoar: 6500, transport: "ICカードで各自", clothes: "よごれてもいい長そで・長ズボン、歩きやすいくつ" }; };
    var quotes = {};
    MONTHS.forEach(function (x) { var m = +x[0].split("-")[1]; quotes[m] = quote(m); });
    var news = { change: [{ status: "change", message: "電車の時刻が変わったため、集合が 8:45 から 9:15 になります。場所と、15:00の解散は変わりません。" }], cancel: [{ status: "cancel", message: "大雨の予報のため、4月4日の活動を中止にします。楽しみにしてくれていたのに、ごめんなさい。" }], open: [{ status: "open", message: "小雨の予報ですが、行います。レインコートを持ってきてください。" }] }[scene] || [];
    return {
      me: { name: "見本 はな", classId: "kanayama" }, classInfo: { hasSoar: true },
      children: [{ name: "見本 はな", type: "hop", group: "②ホップ", hasSibling: true, visits: 8 }, { name: "見本 そら", type: "hop", group: "①シード", hasSibling: true, visits: 3 }],
      schedule: MONTHS.map(function (x) { var m = +x[0].split("-")[1]; if (scene === "live" && m === 4) { var t = soon(); x = [t.iso, t.label, t.dow]; }
        return { month: m, date: x[0], label: x[1], dow: x[2], status: m === 3 && db.month === 4 ? "done" : m === db.month ? "next" : "wait" }; }),
      acts: { 3: act("いつもの公園", "『一年のしめくくりキャンプ』", "8:45", "15:00"), 4: Object.assign(act("いつもの公園", "「春のごはんと、名前ビンゴ」", scene === "change" ? "9:15" : "8:45", "15:00"), {
        summary: "「春のごはんと、名前ビンゴ」\nみんなで春のごはんを作ります。午後は公園で、友だちの名前の音を探すビンゴをします。",
        groups: [{ key: "seed", name: "シード", text: "「野菜をあらって、ちぎる」\n手でさわって、春の野菜を知る" }, { key: "hop", name: "ホップ", text: "「野菜を切って、くばる」\n包丁の持ち方と、配ぜんの役目" }, { key: "wing", name: "ウィング", text: "「お米をといで、火をおこす」\n安全な火のつけ方を覚える" }, { key: "soar", name: "ソアー", text: "「こまっている人を、たすける」\nまわりを見て、自分たちで動く" }]
      }) },
      items: { 3: ["水筒", "帽子", "着替え", "軍手"], 4: ["水筒", "帽子", "着替え", "軍手", "ICカード（電車代）"] },
      quotes: quotes, notes: db.notes, news: news, requests: db.requests, defaultMonth: db.month,
      payments: Object.keys(db.paid).map(function (m) { return { month: +m, at: "2027/3/20", amount: db.paid[m] }; }),
      otherNames: { kanayama: ["見本 りく", "見本 ゆい"], ozone: ["見本 あおい"] }
    };
  }

  var API = {
    bootstrap: boot,
    answer: function (p) { db.ans[p.month][p.childName] = { answer: p.answer, course: p.course, at: "いま" }; if (p.course !== "stay") delete db.rental[p.childName]; return { quote: quote(p.month) }; },
    rental: function (p) { db.rental[p.childName] = p.on; return { quote: quote(p.month) }; },
    parent_answer: function (p) { db.parent = p.answer; return { quote: quote(p.month) }; },
    trial_count: function (p) { db.trial = p.count; return { quote: quote(p.month) }; },
    note: function (p) { db.notes[p.month] = p.text; return {}; },
    create_checkout: function (p) { db.paying = p.month; return { url: "demo" }; },
    confirm_payment: function () { var q = quote(db.paying); db.paid[db.paying] = q.due + q.paidAmount; return { status: "paid", month: db.paying }; },
    sibling_request: function (p) { db.requests = [{ status: "pending", target: p.targetName, targetClassId: p.targetClassId, at: "いま" }]; return { requests: db.requests }; },
    change_pin: function () { return { token: "demo" }; },
    news_read: function () { return { ok: true }; },
    login_class: function (p) { return { names: ["見本 はな", "見本 そら"], classToken: "demo" }; },
    login_child: function (p) { return { token: "demo", classId: "kanayama", name: p.name }; }
  };

  reset();
  Server.call = function (action, params) {
    return new Promise(function (ok) { setTimeout(function () { ok(JSON.parse(JSON.stringify(API[action](params || {})))); }, action === "bootstrap" ? 600 : 1300); });
  };
  Server.openCheckout = function () { setTimeout(function () { App.paidBack("demo"); }, 500); };
  var realWeather = Weather.load, sample = [{ timeSeries: [] }, { timeSeries: [{ timeDefines: ["2027-03-27T00:00:00+09:00", "2027-04-04T00:00:00+09:00"], areas: [{ area: { code: "230000" }, weatherCodes: ["101", "201"], pops: ["20", "30"] }] }, { timeDefines: ["2027-03-27T00:00:00+09:00", "2027-04-04T00:00:00+09:00"], areas: [{ area: { code: "51106" }, tempsMin: ["7", "9"], tempsMax: ["16", "18"] }] }] }];
  Weather.load = async function () { if (scene === "live") return realWeather(); Weather.data = sample; return true; };
  var mem = {};
  Store.get = function (k) { return k in mem ? JSON.parse(mem[k]) : null; };
  Store.set = function (k, v) { if (v === undefined || v === null) delete mem[k]; else mem[k] = JSON.stringify(v); };
  if (scene !== "login") Session.write({ token: "demo", role: "parent", classId: "kanayama", name: "見本 はな" });

  return {
    scenes: SCENES, get scene() { return scene; }, now: function () { return scene === "live" ? new Date() : new Date(scene === "camp" ? "2027-03-22T09:00:00" : scene === "wait" ? "2027-03-20T09:00:00" : "2027-03-30T09:00:00"); },
    pick: function (s) { scene = s; mem = {}; Weather.data = null; reset(); if (s !== "login") Session.write({ token: "demo", role: "parent", classId: "kanayama", name: "見本 はな" }); App.restart(); }
  };
})();
