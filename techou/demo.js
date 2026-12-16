// ためし用。URLに ?demo を付けたときだけ動き、サーバーには何も送らない。名前・金額・日程はすべて仮のもの。
"use strict";

var Demo = (function () {
  var want = window.TECHOU_DEMO || new URLSearchParams(location.search).get("demo");
  if (want === null || want === undefined) return null;

  var SCENES = { normal: "ふだんの月", change: "変更のお知らせ", cancel: "中止のお知らせ", open: "予定どおりのお知らせ", camp: "3月（泊まりを選べる）", wait: "参加費の案内まえ", login: "ログイン" };
  var scene = SCENES[want] ? want : "normal";
  var MONTHS = [["2027-03-27", "3月27・28日", "土・日"], ["2027-04-04", "4月4日", "日"], ["2027-05-09", "5月9日", "日"], ["2027-06-06", "6月6日", "日"], ["2027-07-04", "7月4日", "日"]];
  var db;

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
    var camp = m === 3, notready = scene === "wait" || m > 4;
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
      children: [{ name: "見本 はな", type: "hop", group: "②ホップ", hasSibling: true }, { name: "見本 そら", type: "hop", group: "①シード", hasSibling: true }],
      schedule: MONTHS.map(function (x) { var m = +x[0].split("-")[1]; return { month: m, date: x[0], label: x[1], dow: x[2], status: m < db.month ? "done" : m === db.month ? "next" : "wait" }; }),
      acts: { 3: act("いつもの公園", "『一年のしめくくりキャンプ』", "8:45", "15:00"), 4: act("いつもの公園", "「春のごはんと、名前ビンゴ」\nみんなで春のごはんを作ります。", scene === "change" ? "9:15" : "8:45", "15:00") },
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
    login_class: function (p) { return { names: ["見本 はな", "見本 そら"], classToken: "demo" }; },
    login_child: function (p) { return { token: "demo", classId: "kanayama", name: p.name }; }
  };

  reset();
  Server.call = function (action, params) {
    return new Promise(function (ok) { setTimeout(function () { ok(JSON.parse(JSON.stringify(API[action](params || {})))); }, action === "bootstrap" ? 150 : 350); });
  };
  Server.openCheckout = function () { setTimeout(function () { App.paidBack("demo"); }, 500); };
  var mem = {};
  Store.get = function (k) { return k in mem ? JSON.parse(mem[k]) : null; };
  Store.set = function (k, v) { if (v === undefined || v === null) delete mem[k]; else mem[k] = JSON.stringify(v); };
  if (scene !== "login") Session.write({ token: "demo", role: "parent", classId: "kanayama", name: "見本 はな" });

  return {
    scenes: SCENES, get scene() { return scene; }, now: function () { return new Date(scene === "camp" ? "2027-03-18T09:00:00" : "2027-03-26T09:00:00"); },
    pick: function (s) { scene = s; mem = {}; reset(); if (s !== "login") Session.write({ token: "demo", role: "parent", classId: "kanayama", name: "見本 はな" }); App.restart(); }
  };
})();
