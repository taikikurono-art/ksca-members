// 画面に何を出すかの決まり。画面の見た目からは切りはなしてあり、これだけで確かめられる。
"use strict";

var Rules = {
  // いまやること：answer（出欠）→ maybe（検討中）→ pay / wait（お支払い）→ ready（準備）。ほかに rest（お休み）、done（終了）
  stage: function (q, e) {
    if (e && e.status === "done") return "done";
    if (q.members.some(function (c) { return Rules.needsAnswer(q, c); })) return "answer";
    if (q.members.some(function (c) { return c.answer === "maybe"; })) return "maybe";
    if (q.members.every(function (c) { return c.answer === "no"; }) && q.status !== "unpaid" && q.status !== "partial") return "rest";
    if (q.status === "unpaid" || q.status === "partial") return Rules.canPay(q) ? "pay" : "wait";
    if (q.status === "notready" || q.status === "waiting") return "wait";
    return "ready";        // paid・legacy・none
  },
  needsAnswer: function (q, c) { return !c.answer || (!!q.courseEvent && c.answer === "yes" && !c.course); },
  canPay: function (q) { return q.undecided.length === 0 && q.due > 0 && q.status !== "notready"; },
  stepNo: { answer: 0, maybe: 0, pay: 1, wait: 1, ready: 2 },
  discount: function (q) {
    return q.items.reduce(function (s, it) { return s + (it.kind === "child" ? it.base - it.amount : 0); }, 0);
  },
  daysLeft: function (date, now) {
    var p = date.split("-"), n = now || new Date();
    return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
  },
  daysText: function (n) { return n < 0 ? "" : n === 0 ? "きょうです" : n === 1 ? "あしたです" : "あと" + n + "日"; },
  // 「春のごはんと…」のように、内容の文から題名だけを取り出す
  theme: function (text) {
    var t = String(text || ""), m = t.match(/[「『]([^」』]+)[」』]/);
    if (m) return m[1];
    t = t.split(/\n|—|－/)[0].trim();
    return t.length > 24 ? t.slice(0, 24) + "…" : t;
  },
  // 活動の文を、題名（「」や『』の中）と説明に分ける
  split: function (text) {
    var t = String(text || "").trim(), m = t.match(/[「『]([^」』]+)[」』]/);
    if (!m) return { title: "", text: t };
    return { title: m[1], text: (t.slice(0, m.index) + t.slice(m.index + m[0].length)).replace(/^[\s　—－-]+|[\s　]+$/g, "") };
  },
  // グループごとのテーマ。サーバーが groups（シード・ホップ・ウィング・ソアー）を送ってくればそれを、
  // まだのあいだは HOP・SOAR の2つを使う。2つが同じ内容なら1つにまとめる
  groups: function (act, hasSoar) {
    if (!act) return [];
    var one = function (key, name, text) { return Object.assign({ key: key, name: name }, Rules.split(text)); };
    if (act.groups && act.groups.length) return act.groups.filter(function (g) { return g.text; }).map(function (g) { return one(g.key, g.name, g.text); });
    var hop = String(act.hop || "").trim(), soar = hasSoar ? String(act.soar || "").trim() : "";
    if (hop && soar && hop !== soar) return [one("hop", "HOP", hop), one("soar", "SOAR", soar)];
    return hop || soar ? [one("", "", hop || soar)] : [];
  },
  // 2027年4月からは、持ち物のいちばん上に「クスカてちょう」を入れる
  items: function (list, date) {
    list = (list || []).slice();
    if (date >= "2027-04-01" && !list.some(function (x) { return String(x).indexOf("クスカてちょう") >= 0; })) list.unshift("クスカてちょう（活動ファイル）");
    return list;
  },
  // 同じお知らせかどうかの目印。文面が変わったら、もう一度「わかりました」を聞く
  newsKey: function (n, date) { return [date, n.status, n.message || ""].join("|"); }
};
if (typeof module !== "undefined") module.exports = Rules;
