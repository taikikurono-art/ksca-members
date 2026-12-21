// クスカてちょう：保護者のページ
"use strict";

var CLASSES = {
  kanayama: { label: "金山クラス", day: "日曜日" },
  ozone: { label: "大曽根クラス", day: "土曜日" }
};
var TYPES = { seed: "シード", hop: "ホップ", wing: "ウィング", soar: "ソアー" };
var ANS = { yes: "行く", no: "お休み", maybe: "検討中" };
var COURSE = { day: "日帰り", stay: "泊まり" };
var PARENT = { none: "子どものみ参加", together: "保護者も参加（集合から一緒）", local: "保護者も参加（現地集合）" };

var App = (function () {
  var $app = document.getElementById("app");
  var S;
  function fresh() {
    return { session: null, data: null, month: null, demoMonths: [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3], demoMonth: 0, editing: false, justPaid: false, busy: {}, draft: null, reqClass: "",
      login: { step: "class", classId: "", names: [], classToken: "", name: "", error: "", manual: false } };
  }

  // ---------- 小さな道具 ----------
  function esc(v) {
    return String(v === null || v === undefined ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function yen(n) { return Number(n || 0).toLocaleString("ja-JP") + "円"; }
  function join(list) { return list.join("と"); }
  function san(n) { return /さん$/.test(n) ? n : n + "さん"; }
  // クラスの札。名簿のグループ（シードなど）がサーバーから来ればそれを、来なければ今の区分（HOP・SOAR）を出す
  function tag(t, group) {
    var k = group && Object.keys(TYPES).filter(function (x) { return String(group).indexOf(TYPES[x]) >= 0; })[0];
    return '<span class="tag ' + esc(k || t) + '">' + esc(k ? TYPES[k] : String(t).toUpperCase()) + "</span>";
  }
  function now() { return Demo ? Demo.now() : new Date(); }
  function sched(m) { return S.data.schedule.filter(function (e) { return e.month === m; })[0] || null; }
  function dateText(e) { return e ? e.label + "（" + e.dow + "）" : ""; }
  // 「わかりました」を押したか：この端末か、サーバーの記録（ほかの端末で押した分）
  function isRead(k) { return !!Store.get("techou_news_" + k) || (S.data.newsRead || []).indexOf(k) >= 0; }
  function quote() { return S.data.quotes[S.month]; }
  function title(act, e) { return act ? Rules.theme(act.summary || act.hop || act.soar) : ""; }
  var CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  function clearDone() { [].forEach.call(document.querySelectorAll("#toast > .toast"), function (x) { x.remove(); }); }   // 前のお知らせは消して、1つだけ見せる
  function toast(msg, ok) {
    clearDone();
    var el = document.createElement("div");
    el.className = "toast" + (ok ? " ok" : "");
    el.innerHTML = (ok ? CHECK : "") + esc(msg);
    document.getElementById("toast").appendChild(el);
    setTimeout(function () { el.remove(); }, ok ? 2800 : 6000);
  }
  function btn(cls, act, label, data, off) {
    var d = Object.keys(data || {}).map(function (k) { return " data-" + k + '="' + esc(data[k]) + '"'; }).join("");
    return '<button type="button" class="' + cls + '" data-act="' + act + '"' + d + (off ? " disabled" : "") + ">" + label + "</button>";
  }
  var ICON = {
    logo: '<svg width="34" height="24" viewBox="0 0 40 28" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M2 26 L12 10 L18 18 L24 6 L32 18 L36 13 L39 26 Z"/></svg>',
    home: '<path d="M3 20 L12 5 L21 20Z M12 12 L15.5 20 H8.5Z"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10.5h17"/>',
    family: '<circle cx="8.5" cy="8" r="3.5"/><circle cx="17" cy="11" r="2.6"/><path d="M2 20 c0 -8 13 -8 13 0 M17 16.5 c3 0 5 1.5 5 3.5"/>'
  };
  function icon(k) { return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function thisMonth() { return now().getMonth() + 1; }
  var WX = {
    1: '<circle cx="16" cy="16" r="7" fill="#F5A22E"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3" stroke="#F5A22E" stroke-width="2.6" stroke-linecap="round"/>',
    2: '<path d="M9 24a6 6 0 0 1 0-12 8 8 0 0 1 15-1 6.5 6.5 0 0 1 0 13Z" fill="#8FA3AB"/>',
    3: '<path d="M9 19a5.5 5.5 0 0 1 0-11 7.5 7.5 0 0 1 14-1 6 6 0 0 1 1 12Z" fill="#8FA3AB"/><path d="M11 22l-2 6M17 22l-2 6M23 22l-2 6" stroke="#2F7FB8" stroke-width="2.6" stroke-linecap="round"/>',
    4: '<path d="M9 19a5.5 5.5 0 0 1 0-11 7.5 7.5 0 0 1 14-1 6 6 0 0 1 1 12Z" fill="#8FA3AB"/><g fill="#5FA6CF"><circle cx="10" cy="25" r="2.2"/><circle cx="17" cy="27" r="2.2"/><circle cx="23" cy="24" r="2.2"/></g>'
  };
  // 当日の天気。1週間前より近くなったら出す
  function weatherPill(e) {
    var d = Rules.daysLeft(e.date, now());
    if (d < 0) return "";
    if (d > 7) return '<div class="wx wait">天気予報は、1週間前から出ます</div>';
    var w = Weather.on(e.date);
    if (!w) return "";
    var label = Weather.name(w.code), wet = /雨|雪/.test(label);
    return '<a class="wx" href="' + esc(Weather.PAGE) + '" target="_blank" rel="noopener"><svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">' + (WX[String(w.code).charAt(0)] || WX[2]) + '</svg><span><b>' + esc(label) + '<small>名古屋</small></b><span class="nums">' +
      (w.max ? '<span class="hi">最高' + esc(w.max) + "°</span>" : "") + (w.min ? '<span class="lo">最低' + esc(w.min) + "°</span>" : "") + (w.pop !== "" ? "<span" + (wet ? ' class="lo"' : "") + ">雨" + esc(w.pop) + "%</span>" : "") +
      '<small>出典：気象庁</small></span></span></a>';
  }

  // ---------- 描く ----------
  function view() { return location.hash.replace(/^#\/?/, "") || "home"; }
  function go(v) { if (view() === v) draw(); else location.hash = v; window.scrollTo(0, 0); }

  function draw() {
    // 押したボタンの位置と、書きかけの文を残したまま描きなおす
    var a = document.activeElement, key = a && a.dataset && a.dataset.act ? [a.dataset.act, a.dataset.name || "", a.dataset.a || "", a.dataset.course || ""] : null;
    var html;
    if (!S.session) html = viewLogin();
    else if (!S.data) html = viewLoading();
    else html = ({ home: viewHome, guide: viewGuide, months: viewMonths, family: viewFamily }[view()] || viewHome)();
    $app.innerHTML = demoBar() + html;
    if (key) {
      var same = [].filter.call($app.querySelectorAll("[data-act]"), function (b) { return b.dataset.act === key[0] && (b.dataset.name || "") === key[1] && (b.dataset.a || "") === key[2] && (b.dataset.course || "") === key[3]; })[0];
      if (same) same.focus({ preventScroll: true });
    }
  }
  function demoBar() {
    if (!Demo) return "";
    return '<div class="demo"><label for="scene">ためし用（中身は仮）</label><select id="scene" data-change="scene">' + Object.keys(Demo.scenes).map(function (k) {
      return '<option value="' + k + '"' + (k === Demo.scene ? " selected" : "") + ">" + Demo.scenes[k] + "</option>";
    }).join("") + '<optgroup label="季節の絵">' + S.demoMonths.map(function (m) { return '<option value="m' + m + '"' + (S.demoMonth === m ? " selected" : "") + ">" + m + "月</option>"; }).join("") + "</optgroup></select></div>";
  }
  function nav(cur) {
    var a = function (id, ic, label) { return '<a href="#' + id + '"' + (cur === id ? ' aria-current="page"' : "") + ">" + icon(ic) + label + "</a>"; };
    return '<nav class="nav" aria-label="メニュー"><div>' + a("home", "home", "ホーム") + a("months", "cal", "日程") + a("family", "family", "かぞく") + "</div></nav>";
  }
  function lineBtn(cls, label) { return '<a class="' + cls + '" href="' + esc(CONFIG.LINE_URL) + '" target="_blank" rel="noopener">' + label + "</a>"; }

  function viewLoading() {
    return '<div class="wrap"><div class="hero">' + Season.art(thisMonth()) + '</div><main class="main" aria-busy="true"><div class="card lift"><span role="status">読み込んでいます…</span><div class="skel" style="height:28px;width:70%"></div><div class="skel" style="height:54px"></div></div></main></div>';
  }

  // ---------- ホーム ----------
  function viewHome() {
    var m = S.month, e = sched(m), act = S.data.acts[m], q = quote(), st = Rules.stage(q, e);
    var isNext = !!e && (e.status === "next" || e.status === "today");
    var news = isNext ? S.data.news.filter(function (n) { return n.status !== "normal"; }) : [];
    var cancel = news.filter(function (n) { return n.status === "cancel"; })[0];
    var unread = news.filter(function (n) { return n.status !== "cancel" && !isRead(Rules.newsKey(n, e.date)); })[0];
    var days = e ? Rules.daysText(Rules.daysLeft(e.date, now())) : "";

    var top = cancel ? "中止のお知らせ" : st === "done" ? "おわった活動" : isNext ? "つぎのクスカ　" + days : m + "月のクスカ　" + days;
    var wx = isNext && !cancel ? weatherPill(e) : "";
    // 空の広さは、天気の枠の大きさに合わせる
    var h = '<div class="wrap"><header class="hero' + (!wx ? "" : wx.indexOf("wx wait") >= 0 ? " sky-m" : " sky-l") + '">' + Season.art(m, !!cancel) + '<div class="hero-top"><div class="brand">' + ICON.logo + "クスカてちょう</div>" + lineBtn("pill-btn", "LINEで連絡") + "</div>" +
      '<div class="hero-text"><div class="t">' + esc(top) + "</div><h1" + (e && e.label.length > 7 ? ' class="long"' : "") + ">" + esc(cancel ? e.label + "は中止" : dateText(e) || m + "月") + '</h1><div class="s">' + esc(title(act, e)) + "</div>" + wx + "</div></header>";

    h += '<main class="main">';
    if (cancel) h += cancelCard(cancel, q, e);
    else if (unread) h += newsCard(unread, e);
    else {
      h += '<section class="card lift" aria-label="いまやること">' + (st in Rules.stepNo ? steps(S.editing ? 0 : Rules.stepNo[st]) : "") +
        (S.editing && st !== "done" ? answerPart(q, e, true) : { answer: answerPart, maybe: maybePart, pay: payPart, wait: waitPart, ready: readyPart, rest: restPart, done: donePart }[st](q, e)) + "</section>";
      if (st !== "done") h += (st === "answer" && !S.editing ? "" : aboutMore()) + extras(q, m);
    }
    return h + "</main>" + nav("home") + "</div>";
  }
  function steps(n) {
    return '<ol class="steps">' + ["出欠", "お支払い", "準備"].map(function (t, i) {
      return '<li class="' + (i < n ? "done" : i === n ? "now" : "") + '"' + (i === n ? ' aria-current="step"' : "") + ">" + t + "</li>";
    }).join("") + "</ol>";
  }
  // この日の活動：場所・時間・内容・グループごとのテーマ
  function mine(g) {
    return S.data.children.filter(function (c) { return g.key && (c.group ? String(c.group).indexOf(g.name) >= 0 || (g.name === "HOP" || g.name === "SOAR") && c.type === g.key : c.type === g.key); }).map(function (c) { return san(c.name); });
  }
  function about(act) {
    if (!act) return '<p class="note sun">活動の内容は、決まりしだいここに出ます。</p>';
    var list = Rules.groups(act, S.data.classInfo.hasSoar), sum = act.summary ? Rules.split(act.summary) : null;
    var para = function (g) { return (g.title ? "<b>" + esc(g.title) + "</b>" : "") + (g.text ? '<p class="pre">' + esc(g.text) + "</p>" : ""); };
    return '<dl class="about">' + (act.place ? "<dt>場所</dt><dd><b>" + esc(act.place) + "</b></dd>" : "") +
      (act.meetTime ? "<dt>時間</dt><dd><b>" + esc(act.meetTime) + "〜" + esc(act.dissolveTime || "") + "</b>" + (act.spot ? '<span class="small">　' + esc(act.spot) + "に集合</span>" : "") + "</dd>" : "") +
      (sum ? "<dt>内容</dt><dd>" + para(sum) + "</dd>" : list.length === 1 && !list[0].key ? "<dt>内容</dt><dd>" + para(list[0]) + "</dd>" : "") + "</dl>" +
      (list.length && list[0].key ? '<div class="groups"><h3>グループごとのテーマ</h3>' + list.map(function (g) {
        var who = mine(g);
        return '<div class="group ' + esc(g.key) + (who.length ? " mine" : "") + '"><div class="kid-n"><span class="tag ' + esc(g.key) + '">' + esc(g.name) + "</span>" + (who.length ? '<span class="small">' + esc(join(who)) + "</span>" : "") + "</div>" + para(g) + "</div>";
      }).join("") + "</div>" : "");
  }
  function aboutMore() {
    var act = S.data.acts[S.month];
    return act ? '<section class="card" style="padding:8px 18px"><details><summary>この日の活動とテーマ</summary><div style="display:flex;flex-direction:column;gap:14px;padding-bottom:12px">' + about(act) + "</div></details></section>" : "";
  }
  var SPIN = '<span class="spin" aria-hidden="true"></span>';
  function kidName(c) { return '<div class="kid-n">' + esc(san(c.name)) + tag(c.type, c.group) + "</div>"; }
  function answerButtons(q, c, noMaybe) {
    var busy = S.busy["ans:" + c.name];
    var opts = q.courseEvent ? [["yes", "day", "日帰りで行く"], ["yes", "stay", "泊まりで行く"]] : [["yes", "", ANS.yes]];
    if (!noMaybe) opts.push(["maybe", "", ANS.maybe]);
    opts.push(["no", "", ANS.no]);
    return '<div class="ans' + (q.courseEvent ? " course" : "") + '"' + (noMaybe && !q.courseEvent ? ' style="grid-template-columns:1.4fr 1fr"' : "") + ' role="group" aria-label="' + esc(san(c.name)) + 'の出欠">' + opts.map(function (o) {
      var v = busy || { a: c.answer, course: c.course || "" }, on = v.a === o[0] && (o[0] !== "yes" || v.course === o[1]);
      return '<button type="button" class="' + o[0] + '" data-act="answer" data-name="' + esc(c.name) + '" data-a="' + o[0] + '" data-course="' + o[1] + '" aria-pressed="' + on + '"' + (busy ? " disabled" : "") + ">" + (busy && on ? SPIN : "") + o[2] + "</button>";
    }).join("") + "</div>";
  }
  function rentalBox(q, c) {
    if (!q.courseEvent || c.answer !== "yes" || c.course !== "stay") return "";
    var full = !c.rental && q.rentalLeft <= 0;
    return '<label class="check' + (c.rental ? " on" : "") + '"><input type="checkbox" data-change="rental" data-name="' + esc(c.name) + '"' + (c.rental ? " checked" : "") + (full || S.busy["rent:" + c.name] ? " disabled" : "") + '><span>寝袋と椅子を借りる　' + yen(q.rentalFee) + (full ? '<span class="small"><br>満数になりました</span>' : "") + "</span></label>";
  }
  function answerPart(q, e, editing) {
    var left = q.members.filter(function (c) { return Rules.needsAnswer(q, c); }), some = left.length && left.length < q.members.length;
    var day = esc(e ? e.label : S.month + "月");
    return (editing ? "" : "<h2>" + day + "の活動</h2>" + about(S.data.acts[S.month]) + '<hr>') + "<h2>" + (editing ? day + "の出欠を変える" : "この日、来られますか？") + "</h2>" +
      (q.courseEvent ? '<div class="note"><b>日帰り</b>：1日目だけ。15時に大曽根駅で解散します（金山から参加の子も大曽根駅で解散）。<br><b>泊まり</b>：テントに泊まり、2日目の11時ごろに解散します。参加費 ' + yen(q.stayFee) + "。寝袋と椅子は " + yen(q.rentalFee) + "で借りられます（残り" + esc(q.rentalLeft) + "セット）。</div>" : "") +
      q.members.map(function (c) { return '<div class="kid">' + kidName(c) + answerButtons(q, c) + rentalBox(q, c) + "</div>"; }).join("") +
      '<div class="small" role="status">' + (some && !editing ? esc(join(left.map(function (c) { return san(c.name); }))) + "の答えがまだです。お休みの子も「お休み」を押してください。" : "押すとすぐに保存されます。") + "</div>" +
      (editing ? btn("btn p", "editDone", "これでよい", null, left.length > 0) : "");
  }
  function changeBtn() { return btn("btn t", "edit", "出欠を変える"); }
  function maybePart(q) {
    var list = q.members.filter(function (c) { return c.answer === "maybe"; });
    var going = q.members.some(function (c) { return c.answer === "yes"; });
    return "<h2>" + esc(join(list.map(function (c) { return san(c.name); }))) + "は検討中です</h2><p>予定がわかったら、ここを押してください。" + (going ? "みんな決まると、まとめてお支払いできます。" : "") + "</p>" +
      list.map(function (c) { return '<div class="kid">' + kidName(c) + answerButtons(q, c, true) + "</div>"; }).join("") + changeBtn();
  }
  function breakdown(q) {
    return '<details><summary>金額のうちわけ</summary>' + q.items.map(function (it) {
      var name = it.kind === "trial" ? "名簿にないきょうだいの体験　" + it.count + "人" : it.kind === "rental" ? san(it.name) + "　寝袋と椅子" : san(it.name) + (it.course ? "（" + COURSE[it.course] + "）" : "");
      var off = it.kind === "child" ? [["きょうだい割", it.sibling], ["教室割", it.jumpup], ["保護者参加割", it.parent]].filter(function (x) { return x[1]; }) : [];
      return '<div class="bill"><div class="row"><b>' + esc(name) + "</b><b>" + yen(it.amount) + "</b></div>" +
        (off.length ? '<div class="row small"><span>参加費</span><span>' + yen(it.base) + "</span></div>" : "") +
        off.map(function (x) { return '<div class="row off"><span>' + x[0] + "</span><span>−" + yen(x[1]) + "</span></div>"; }).join("") +
        (it.paid ? '<div class="small">お支払いずみ</div>' : "") + "</div>";
    }).join("") + (q.status === "partial" ? '<div class="bill"><div class="row"><span>お支払いずみ</span><span>−' + yen(q.paidAmount) + "</span></div></div>" : "") + "</details>";
  }
  function goingNames(q) { return join(q.members.filter(function (c) { return c.answer === "yes"; }).map(function (c) { return san(c.name); })); }
  function payPart(q) {
    var off = Rules.discount(q);
    return "<h2>" + (q.status === "partial" ? "追加のお支払いがあります" : esc(goingNames(q)) + "の参加、うけつけました") + "</h2>" +
      '<div><div class="row"><span>' + (q.status === "partial" ? "追加の金額" : "参加費") + '</span><span class="big">' + yen(q.due) + "</span></div>" +
      (off ? '<div class="small" style="text-align:right">割引 ' + yen(off) + " を引いた金額です</div>" : "") + "</div>" + breakdown(q) +
      btn("btn p", "checkout", S.busy.checkout ? SPIN + "お支払いの画面を開いています…" : "カードで支払う", null, S.busy.checkout) +
      '<div class="small">集合時間までにお願いします。カードの情報はクスカには残らず、決済会社（Stripe）が安全に扱います。</div>' + changeBtn();
  }
  function waitPart(q) {
    return "<h2>" + esc(goingNames(q)) + "の参加、うけつけました</h2><p>参加費が決まったら、ここからお支払いできます。いまやることはありません。</p>" + changeBtn();
  }
  function facts(act) {
    if (!act) return '<p>くわしい案内は、2週間前ごろにお知らせします。</p>';
    return '<div class="facts"><div><span class="small">集合</span><b>' + esc(act.meetTime || "—") + '</b></div><div><span class="small">解散</span><b>' + esc(act.dissolveTime || "—") + "</b></div>" +
      (act.spot ? '<div class="place"><span class="small">場所</span><b>' + esc(act.spot) + "</b></div>" : "") + "</div>";
  }
  function packState(m) {
    var e = sched(m), list = Rules.items(S.data.items[m], e ? e.date : ""), on = Store.get("techou_items_" + S.session.classId + "_" + (e ? e.date : m)) || {};
    return { list: list, on: on, n: list.filter(function (x) { return on[x]; }).length };
  }
  function readyPart(q) {
    var act = S.data.acts[S.month], p = packState(S.month), all = p.list.length && p.n === p.list.length;
    return "<h2>" + (S.justPaid ? "お支払いできました。<br>あとは準備だけです" : all ? "準備OKです" : act ? "あとは準備だけです" : "うけつけました") + "</h2>" + facts(act) +
      (q.refundCheck ? refundNote() : "") +
      (q.status === "legacy" ? '<div class="small">この月のお支払いは、以前の方法で管理しています。</div>' : q.paidAmount ? '<div class="small">' + yen(q.paidAmount) + " お支払いずみ</div>" : "") +
      (act ? '<a class="btn ' + (all ? "o" : "p") + '" href="#guide">' + (S.data.items[S.month] && S.data.items[S.month].length ? "持ち物をチェックする　" + p.n + "/" + p.list.length : "しおりを見る") + "</a>" : "") + changeBtn();
  }
  function refundNote() { return '<div class="note peach"><b>お支払いのあとに出欠が変わっています</b><br>お返しする金額は、先生からご連絡します。</div>'; }
  function nextOf() { return S.data.schedule.filter(function (x) { return x.date > sched(S.month).date; })[0]; }
  function restPart(q) {
    var n = nextOf();
    return "<h2>お休みで、うけつけました</h2>" + (q.refundCheck ? refundNote() : "") + (n ? "<p>つぎは" + esc(dateText(n)) + "です。また会えるのを待っています。</p>" : "") + btn("btn o", "edit", "出欠を変える");
  }
  function donePart(q) {
    return "<h2>この活動はおわりました</h2>" + q.members.map(function (c) { return '<div class="row"><span>' + esc(san(c.name)) + "</span><b>" + esc(c.answer === "yes" ? "参加" : c.answer === "no" ? "お休み" : "答えなし") + "</b></div>"; }).join("") +
      (q.paidAmount ? '<div class="row"><span>お支払い</span><b>' + yen(q.paidAmount) + "</b></div>" : "") + btn("btn o", "month", "つぎの活動へ", { m: S.data.defaultMonth });
  }
  function newsCard(n, e) {
    return '<section class="card lift" aria-label="お知らせ"><div class="label">' + (n.status === "change" ? "変更のお知らせ" : "お知らせ") + "</div><h2>" + esc(e.label) + (n.status === "change" ? "の予定が変わりました" : "は、予定どおり行います") + "</h2>" +
      (n.message ? '<p class="pre">' + esc(n.message) + "</p>" : "") + (n.status === "change" ? facts(S.data.acts[S.month]) : "") + btn("btn p", "readNews", "わかりました", { key: Rules.newsKey(n, e.date) }) + "</section>";
  }
  function cancelCard(n, q, e) {
    var next = nextOf(), key = Rules.newsKey(n, e.date), read = isRead(key);
    return '<section class="card lift" aria-label="中止のお知らせ"><h2>' + esc(e.label) + "の活動は中止です</h2>" + (n.message ? '<p class="pre">' + esc(n.message) + "</p>" : "") +
      (q.paidAmount ? '<div class="note"><div class="row"><b>お返しする参加費</b><b style="font-size:22px">' + yen(q.paidAmount) + '</b></div><div class="small">カードにお返しします。手続きはいりません。</div></div>' : "") +
      (next ? '<div class="row"><span>つぎのクスカ</span><b style="font-size:18px">' + esc(dateText(next)) + "</b></div>" : "") +
      (read ? '<div class="note" style="text-align:center">確認ずみです</div>' + (next ? btn("btn o", "month", "つぎの活動へ", { m: next.month }) : "") : btn("btn p", "readNews", "わかりました", { key: key })) + "</section>";
  }
  function extras(q, m) {
    var h = "";
    if (q.parentEvent) {
      var cur = Object.keys(PARENT).filter(function (k) { return PARENT[k] === q.parentAnswer; })[0];
      h += '<section class="card"><h3>保護者の参加</h3>' + Object.keys(PARENT).map(function (k) {
        return '<label class="check' + (cur === k ? " on" : "") + '"><input type="radio" name="parentAns" value="' + k + '" data-change="parentAnswer"' + (cur === k ? " checked" : "") + "><span>" + PARENT[k] + "</span></label>";
      }).join("") + '<div class="small">保護者も参加すると、参加費から1,000円引きになります。</div><h3>名簿にないきょうだいの体験</h3><div class="row" style="align-items:center">' +
        btn("btn o", "trial", "−", { d: -1 }, q.trialCount <= 0) + '<b class="big" style="white-space:nowrap">' + esc(q.trialCount) + "人</b>" + btn("btn o", "trial", "＋", { d: 1 }, q.trialCount >= 5) + '</div><div class="small">1人500円</div></section>';
    }
    var saved = S.data.notes[m] || "", text = S.draft === null ? saved : S.draft;
    return h + '<section class="card" style="padding:8px 18px"><details' + (S.draft !== null ? " open" : "") + "><summary>先生に伝えること" + (saved ? "（送信ずみ）" : "") + '</summary><div style="display:flex;flex-direction:column;gap:10px;padding-bottom:10px"><label class="small" for="note">遅れて合流する、体調、アレルギーなど</label><textarea id="note" rows="3" maxlength="300">' + esc(text) + "</textarea>" +
      btn("btn o", "note", S.busy.note ? SPIN + "送っています…" : "先生に送る", null, S.busy.note) + "</div></details></section>";
  }

  // ---------- しおり ----------
  function viewGuide() {
    var m = S.month, e = sched(m), act = S.data.acts[m], p = packState(m);
    var h = '<div class="wrap"><main class="main pad"><a class="back" href="#home">‹ もどる</a><div style="padding:0 6px"><h1>' + esc(e ? e.label : m + "月") + "のしおり</h1><div>" + esc(title(act, e)) + "</div></div>";
    if (!act) return h + '<section class="card"><p>くわしい案内は、2週間前ごろにお知らせします。</p></section></main>' + nav("home") + "</div>";
    h += '<dl class="time"><dt>集合</dt><dd><b>' + esc(act.meetTime || "—") + "</b>　" + esc(act.spot || "") + "</dd><dt>解散</dt><dd><b>" + esc(act.dissolveTime || "—") + "</b></dd>" + (act.place ? "<dt>行き先</dt><dd>" + esc(act.place) + "</dd>" : "") + (act.transport ? "<dt>交通費</dt><dd>" + esc(act.transport) + "</dd>" : "") + "</dl>";
    if (p.list.length) h += '<div class="row" style="padding:0 6px"><h2>持ち物</h2><b style="color:var(--green)" role="status">' + (p.n === p.list.length ? "準備OK" : "あと" + (p.list.length - p.n) + "こ") + "</b></div>" + '<div style="display:flex;flex-direction:column;gap:8px">' + p.list.map(function (x) {
      return '<label class="check' + (p.on[x] ? " on" : "") + '"><input type="checkbox" data-change="item" data-name="' + esc(x) + '"' + (p.on[x] ? " checked" : "") + "><span>" + esc(x) + "</span></label>";
    }).join("") + "</div>";
    h += '<section class="card"><h3>服装</h3><p class="pre">' + esc(act.clothes || "2週間前ごろにお知らせします。") + "</p></section>";
    h += '<section class="card"><h2>活動の内容</h2>' + about(act) + "</section>";
    h += '<section class="card"><h3>雨や警報のとき</h3><p>行うかどうかは、この画面のホームとLINEでお知らせします。</p>' + lineBtn("btn o", "お休み・遅刻をLINEで連絡する") + "</section>";
    return h + "</main>" + nav("home") + "</div>";
  }

  // ---------- 日程 ----------
  function viewMonths() {
    return '<div class="wrap"><main class="main pad"><h1 style="padding:0 6px">一年の日程</h1><div class="months">' + S.data.schedule.map(function (e) {
      var q = S.data.quotes[e.month], act = S.data.acts[e.month], st = q ? Rules.stage(q, e) : "done";
      var L = { answer: ["出欠を答える", "need"], maybe: ["検討中", "need"], pay: ["お支払い", "need"], wait: ["受付ずみ", ""], ready: ["受付ずみ", "ok"], rest: ["お休み", ""], done: ["おわり", ""] }[st];
      var next = e.status === "next" || e.status === "today";
      return '<button type="button" class="month' + (e.status === "done" ? " done" : next ? " next" : "") + '" data-act="month" data-m="' + e.month + '"><span class="d">' + esc(e.label) + "<small>" + esc(e.dow) + (e.dow.length > 1 ? "" : "曜日") + '</small></span><span class="b">' + (next ? '<span class="small">つぎのクスカ</span><br>' : "") + esc(title(act, e) || "内容はこれから") + '</span><span class="st ' + L[1] + '">' + L[0] + "</span></button>";
    }).join("") + "</div></main>" + nav("months") + "</div>";
  }

  // ---------- かぞく ----------
  function viewFamily() {
    var d = S.data, cls = S.reqClass || d.me.classId, sib = d.children.some(function (c) { return c.hasSibling; });
    var pending = d.requests.filter(function (r) { return r.status === "pending"; });
    var h = '<div class="wrap"><main class="main pad"><h1 style="padding:0 6px">かぞく</h1>' + d.children.map(function (c) {
      var last = c.name.trim().split(/[\s　]+/).pop();
      return '<div class="person"><span class="i" aria-hidden="true">' + esc(last.charAt(0)) + "</span><div><b>" + esc(san(c.name)) + "</b>" + tag(c.type, c.group) + ' <span class="small">' + esc(CLASSES[d.me.classId].label) + "</span></div>" +
        (typeof c.visits === "number" ? '<div class="pts"><b>' + esc(c.visits) + '</b><span class="small">ポイント</span></div>' : "") + "</div>";
    }).join("") + (sib ? '<div class="note">きょうだい割が付いています。どちらかがお休みの月も、1人500円引きです。</div>' : "") +
      pending.map(function (r) { return '<div class="note sun"><b>' + esc(san(r.target)) + "</b>を確認しています（" + esc(r.at) + "に申請）</div>"; }).join("");

    h += '<section class="card" style="gap:0;padding:6px 18px"><details><summary>きょうだいを追加する</summary><form data-form="sibling" style="display:flex;flex-direction:column;gap:12px;padding-bottom:14px"><p>クスカに通っているきょうだいを選んでください。先生が確認すると、この画面に出てきます。</p>' +
      '<div><label class="f" for="rc">クラス</label><select id="rc" data-change="reqClass">' + Object.keys(CLASSES).map(function (id) { return '<option value="' + id + '"' + (id === cls ? " selected" : "") + ">" + CLASSES[id].label + "</option>"; }).join("") + "</select></div>" +
      '<div><label class="f" for="rn">お名前</label><select id="rn" name="sib" required>' + nameOptions(cls) + '</select></div><button class="btn p">申請する</button></form></details>' +
      '<details style="border-top:1px solid var(--line)"><summary>お支払いの記録</summary>' + (d.payments.length ? d.payments.map(function (p) { return '<div class="bill"><div class="row"><b>' + esc(p.month) + "月分</b><b>" + yen(p.amount) + '</b></div><div class="small">' + esc(p.at) + "　カード</div></div>"; }).join("") : '<p style="padding-bottom:14px">まだありません。</p>') + "</details>" +
      '<details style="border-top:1px solid var(--line)"><summary>暗証番号を変える</summary><form data-form="pin" style="display:flex;flex-direction:column;gap:12px;padding-bottom:14px"><input type="text" name="username" autocomplete="username" value="' + esc("クスカ " + d.me.name) + '" tabindex="-1" aria-hidden="true" class="sr">' +
      pinField("cur", "いまの番号", "current-password") + pinField("next", "新しい番号（数字4けた）", "new-password") + pinField("next2", "新しい番号をもう一度", "new-password") + '<button class="btn p">変える</button></form></details></section>' +
      '<section class="card"><h3>割引について</h3><p><b>きょうだい割</b>　1人500円引き。<br><b>教室割</b>　JUMP UPなど、ほかの教室にも通っているお子さまが対象です。</p></section>' + btn("btn t", "logout", "ログアウト");
    return h + "</main>" + nav("family") + "</div>";
  }
  function nameOptions(cls) { return '<option value="">選んでください</option>' + (S.data.otherNames[cls] || []).map(function (n) { return '<option value="' + esc(n) + '">' + esc(san(n)) + "</option>"; }).join(""); }
  function pinField(id, label, ac) { return '<div><label class="f" for="' + id + '">' + label + '</label><input class="pin" id="' + id + '" name="' + id + '" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="' + ac + '" required></div>'; }

  // ---------- ログイン ----------
  function viewLogin() {
    var L = S.login, body, err = L.error ? '<div class="err" role="alert">' + esc(L.error) + "</div>" : "", j = Store.get("kusuka_join");
    if (L.step === "name") {
      body = '<form class="card" data-form="child"><h2>お子さまを選んでください</h2><input type="text" name="username" autocomplete="username" value="' + esc(L.name ? "クスカ " + L.name : "") + '" tabindex="-1" aria-hidden="true" class="sr">' +
        '<div><label class="f" for="child">お名前</label><select id="child" name="child" data-change="loginName" required><option value="">選んでください</option>' + L.names.map(function (n) { return '<option value="' + esc(n) + '"' + (n === L.name ? " selected" : "") + ">" + esc(san(n)) + "</option>"; }).join("") + '</select><div class="small">きょうだいは、1人選ぶとみんな出てきます</div></div>' +
        pinField("pin", "暗証番号（数字4けた）", "current-password") + err + '<button class="btn p"' + (L.busy ? " disabled" : "") + ">" + (L.busy ? SPIN + "確かめています…" : "ひらく") + "</button>" + lineBtn("btn t", "番号を忘れたとき（LINEで聞く）") + btn("btn t", "loginBack", "クラスを選びなおす") + "</form>";
    } else if (j && !L.manual) {
      body = '<section class="card"><h2>クラスを選んでください</h2><div class="two">' + Object.keys(CLASSES).map(function (id) { return btn("btn o", "joinClass", CLASSES[id].label + "<small>" + CLASSES[id].day + "</small>", { c: id }, L.busy); }).join("") + "</div>" + (L.busy ? '<div>' + SPIN + '開いています…</div>' : "") + err + "</section>";
    } else {
      body = '<form class="card" data-form="cls"><h2>クラスと合言葉を入れてください</h2><div><label class="f" for="cls">クラス</label><select id="cls" name="cls">' + Object.keys(CLASSES).map(function (id) { return '<option value="' + id + '"' + (id === L.classId ? " selected" : "") + ">" + CLASSES[id].label + "（" + CLASSES[id].day + "）</option>"; }).join("") + "</select></div>" +
        '<div><label class="f" for="pw">合言葉</label><input id="pw" name="pw" type="password" autocomplete="off" required><div class="small">LINEのリンクから開くと、入れなくてすみます</div></div>' + err + '<button class="btn p"' + (L.busy ? " disabled" : "") + ">" + (L.busy ? SPIN + "確かめています…" : "つぎへ") + "</button></form>";
    }
    return '<main class="login"><div class="brand">' + ICON.logo.replace('width="34" height="24"', 'width="80" height="56"') + "<h1>クスカてちょう</h1></div>" + body +
      (Demo ? "" : '<div class="foot"><a href="' + CONFIG.OLD_URL + '#/staff-login">先生の方</a><a href="' + CONFIG.OLD_URL + '#/admin-login">本部の方</a></div>') + "</main>";
  }
  async function loginClass(cls, pw, fromLink) {
    var L = S.login;
    if (L.busy) return;
    L.busy = true; L.error = ""; L.classId = cls; draw();
    try {
      var r = await call("login_class", { classId: cls, password: pw });
      Store.set("kusuka_join", { c: cls, k: pw });
      S.login = { step: "name", classId: cls, names: r.names, classToken: r.classToken, name: "", error: "" };
    } catch (err) {
      L.busy = false; L.error = err.message;
      if (fromLink && err.code === "password") { Store.set("kusuka_join"); L.manual = true; L.error = "リンクが古くなっています。LINEの新しいリンクから開くか、合言葉を入れてください。"; }
    }
    draw();
  }

  // ---------- 読み込み ----------
  function token(s) { S.session = s; Server.token = s ? s.token : ""; }
  function bootKey() { return "kusuka_boot_" + S.session.name; }
  function save() { Store.set(bootKey(), { ts: Date.now(), data: S.data }); }
  function logout(msg) {
    Store.set(bootKey());
    Session.write(null);
    var cls = S.session.classId;
    S = fresh(); token(null); S.login.classId = cls; S.login.error = msg || "";
    location.hash = ""; draw();
  }
  // 通信しているあいだ、画面の下に「保存しています…」などを出す。長くかかるときは、そのことも伝える
  var LABEL = { answer: "保存しています…", rental: "保存しています…", parent_answer: "保存しています…", trial_count: "保存しています…", note: "", create_checkout: "", confirm_payment: "お支払いを確かめています…", bootstrap: "最新の内容を確かめています…", sibling_request: "申請しています…", change_pin: "番号を変えています…", login_class: "", login_child: "" };
  // 空のものは、押したボタンの中に「…しています」が出るので、長くかかるときだけ下にも出す
  var working = [];
  function showWorking() {
    var el = document.getElementById("busy"), w = working[working.length - 1];
    el.innerHTML = w && (w.text || w.slow) ? '<div class="toast ok">' + SPIN + esc(w.slow ? (w.text || "処理しています…") + "（もう少しかかります）" : w.text) + "</div>" : "";
  }
  async function call(action, params) {
    var w = { text: action in LABEL ? LABEL[action] : "処理しています…", slow: false };
    var t = setTimeout(function () { w.slow = true; showWorking(); }, 5000);
    working.push(w); if (w.text) clearDone(); showWorking();
    try { return await Server.call(action, params); }
    finally { clearTimeout(t); working.splice(working.indexOf(w), 1); showWorking(); }
  }
  // サーバーを呼ぶ。失敗したら知らせて null を返す。ログインが切れていたら、ログイン画面にもどす
  async function ask(action, params) {
    try { return await call(action, params); }
    catch (err) {
      if (err.code === "auth" && S.session) logout(err.message); else toast(err.message || "うまくいきませんでした。もう一度お試しください。");
      return null;
    }
  }
  async function loadData() {
    var c = Store.get(bootKey());
    if (!S.data && c && c.data && Date.now() - c.ts < 86400000) { S.data = c.data; S.month = S.month || c.data.defaultMonth; draw(); }
    var d = await ask("bootstrap");
    if (!d) { if (S.session && !S.data) $app.innerHTML = demoBar() + '<main class="login"><section class="card"><h2>読み込めませんでした</h2><p>電波のよい場所で、もう一度お試しください。</p>' + btn("btn p", "reload", "もう一度読み込む") + "</section></main>"; return false; }
    S.data = d;
    if (!S.month || !sched(S.month)) S.month = d.defaultMonth;
    save(); draw();
    return true;
  }
  async function paidBack(sid) {
    var r = await ask("confirm_payment", { sessionId: sid });
    delete S.busy.checkout;
    if (r && r.status === "paid") { S.month = r.month; S.justPaid = true; S.editing = false; await loadData(); go("home"); }
    else { draw(); if (r) toast("お支払いの確認ができませんでした。時間をおいて、もう一度開いてください。"); }
  }
  // 名前ごとに、サーバーに送って新しい内訳を受けとる
  async function update(busyKey, action, params, what) {
    var m = S.month;
    S.busy[busyKey] = params; draw();
    var r = await ask(action, Object.assign({ month: m }, params));
    delete S.busy[busyKey];
    if (r && S.data) { S.data.quotes[m] = r.quote; save(); }
    if (S.data) draw();
    if (r) toast(what || "保存しました", true);
    return !!r;
  }
  function lineSheet() {
    var bg = document.createElement("div");
    bg.className = "sheet";
    bg.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="ls"><h2 id="ls">LINEでも教えてください</h2><p>活動まで1週間を切っています。お休みのことを、LINEでもひとこと送ってもらえると助かります。</p>' + lineBtn("btn p", "LINEで連絡する") + '<button type="button" class="btn t" data-close>とじる</button></div>';
    var close = function () { bg.remove(); document.removeEventListener("keydown", key); }, key = function (ev) { if (ev.key === "Escape") close(); };
    bg.addEventListener("click", function (ev) { if (ev.target === bg || ev.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", key);
    document.body.appendChild(bg); bg.querySelector("a").focus();
  }

  // ---------- 押したとき ----------
  var CLICK = {
    answer: async function (d) {
      var q = quote(), c = q.members.filter(function (x) { return x.name === d.name; })[0], m = S.month;
      if (!c || S.busy["ans:" + d.name] || (c.answer === d.a && (c.course || "") === d.course)) return;
      S.justPaid = false;
      var before = Rules.stage(q, sched(m));
      var ok = await update("ans:" + d.name, "answer", { childName: d.name, answer: d.a, course: d.course, a: d.a }, san(d.name) + "を「" + (d.course ? COURSE[d.course] + "で行く" : ANS[d.a]) + "」で保存しました");
      // 次の段（お支払いなど）に進んだら、カードの先頭を見せる
      if (ok && !S.editing && S.month === m && Rules.stage(quote(), sched(m)) !== before) { var top = $app.querySelector(".lift"); if (top) top.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
      var left = sched(m) ? Rules.daysLeft(sched(m).date, now()) : 99;
      if (ok && d.a === "no" && left >= 0 && left <= 7) lineSheet();
    },
    edit: function () { S.editing = true; S.justPaid = false; draw(); window.scrollTo(0, 0); },
    editDone: function () { S.editing = false; draw(); },
    month: function (d) { S.month = +d.m; S.editing = false; S.justPaid = false; S.draft = null; go("home"); },
    readNews: function (d) {
      Store.set("techou_news_" + d.key, Date.now()); draw();
      // 先生に「見た」と伝える。つながらなくても、この端末では見たことになっているので知らせない
      call("news_read", { key: d.key }).then(function () { (S.data.newsRead = S.data.newsRead || []).push(d.key); save(); }, function () {});
    },
    checkout: async function () {
      S.busy.checkout = true; draw();
      var r = await ask("create_checkout", { month: S.month, returnUrl: location.origin + location.pathname });
      if (r && r.url) Server.openCheckout(r.url); else { delete S.busy.checkout; if (S.data) draw(); }
    },
    trial: function (d) { update("trial", "trial_count", { count: Math.max(0, Math.min(5, quote().trialCount + +d.d)) }); },
    note: async function () {
      var m = S.month, t = document.getElementById("note").value;
      S.draft = t; S.busy.note = true; draw();
      var r = await ask("note", { month: m, text: t });
      delete S.busy.note;
      if (r) { S.data.notes[m] = t; S.draft = null; save(); toast("先生に送りました", true); }
      if (S.data) draw();
    },
    logout: function () { logout(); },
    reload: function () { draw(); loadData(); },
    loginBack: function () { S.login.step = "class"; S.login.error = ""; draw(); },
    joinClass: function (d) {
      var j = Store.get("kusuka_join");
      if (j && (!j.c || j.c === d.c)) return loginClass(d.c, j.k, true);
      S.login.manual = true; S.login.classId = d.c; S.login.error = ""; draw();   // 合言葉はクラスごとにちがうので、入れてもらう
    }
  };
  var CHANGE = {
    scene: function (el) {
      if (el.value.charAt(0) !== "m" || isNaN(+el.value.slice(1))) return Demo.pick(el.value);
      S.demoMonth = +el.value.slice(1); if (S.data && sched(S.demoMonth)) CLICK.month({ m: S.demoMonth });
    },
    rental: function (el) { update("rent:" + el.dataset.name, "rental", { childName: el.dataset.name, on: el.checked }); },
    parentAnswer: function (el) { update("parent", "parent_answer", { answer: el.value }); },
    item: function (el) {
      var e = sched(S.month), k = "techou_items_" + S.session.classId + "_" + (e ? e.date : S.month), on = Store.get(k) || {}, name = el.dataset.name;
      if (el.checked) on[name] = 1; else delete on[name];
      Store.set(k, on); draw();
      [].forEach.call($app.querySelectorAll("[data-change=item]"), function (x) { if (x.dataset.name === name) x.focus({ preventScroll: true }); });
    },
    reqClass: function (el) { S.reqClass = el.value; document.getElementById("rn").innerHTML = nameOptions(el.value); },
    loginName: function (el) { S.login.name = el.value; el.form.elements.username.value = el.value ? "クスカ " + el.value : ""; }
  };
  var SUBMIT = {
    cls: function (f) { loginClass(f.cls.value, f.pw.value); },
    child: async function (f) {
      var L = S.login, name = f.child.value, pin = f.pin.value;
      L.name = name; L.busy = true; L.error = ""; draw();
      try {
        var r = await call("login_child", { classToken: L.classToken, name: name, pin: pin });
        var s = { token: r.token, role: "parent", classId: r.classId, name: r.name };
        Session.write(s); token(s); S.data = null; S.month = null;
        go("home"); loadData(); Weather.load().then(function (ok) { if (ok && S.data && S.session) draw(); });
      } catch (err) {
        L.busy = false; L.error = err.message;
        if (err.code === "auth") L.step = "class";
        draw();
      }
    },
    sibling: async function (f) {
      var r = await ask("sibling_request", { targetClassId: S.reqClass || S.data.me.classId, targetName: f.sib.value });
      if (r) { S.data.requests = r.requests; save(); draw(); toast("申請しました。先生の確認をお待ちください。", true); }
    },
    pin: async function (f) {
      if (f.next.value !== f.next2.value) { toast("新しい番号が、2つで違っています"); return; }
      var r = await ask("change_pin", { current: f.cur.value, newPin: f.next.value });
      if (r) { var s = Object.assign({}, S.session, { token: r.token }); Session.write(s); token(s); draw(); toast("番号を変えました", true); }
    }
  };
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]");
    if (el && !el.disabled && CLICK[el.dataset.act]) CLICK[el.dataset.act](el.dataset);
  });
  document.addEventListener("change", function (ev) {
    var f = ev.target.dataset && CHANGE[ev.target.dataset.change];
    if (f) f(ev.target);
  });
  document.addEventListener("input", function (ev) { if (ev.target.id === "note") S.draft = ev.target.value; });
  document.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = SUBMIT[ev.target.dataset.form];
    if (f) f(ev.target);
  });
  window.addEventListener("hashchange", function () { draw(); window.scrollTo(0, 0); });

  // ---------- はじまり ----------
  async function start() {
    S = fresh();
    var u = new URLSearchParams(location.search), k = u.get("k"), c = u.get("c"), paid = u.get("paid"), sid = u.get("session_id");
    if (k) Store.set("kusuka_join", { c: CLASSES[c] ? c : "", k: k });
    if (k || paid !== null) history.replaceState({}, "", location.pathname + location.hash);   // 合言葉などをURLから消す
    token(Session.read());
    draw();
    if (!S.session) {
      var j = Store.get("kusuka_join");
      if (j && j.c) loginClass(j.c, j.k, true);
      return;
    }
    Weather.load().then(function (ok) { if (ok && S.data && S.session) draw(); });
    if (!(await loadData())) return;
    if (sid) paidBack(sid); else if (paid === "0") toast("お支払いは、まだ終わっていません。");
  }
  return { start: start, paidBack: paidBack, restart: function () { location.hash = ""; start(); } };
})();

// LINEの中で開いたときは、ふだんのブラウザで開きなおす
(function () {
  if (!Demo && /Line\//.test(navigator.userAgent) && location.href.indexOf("openExternalBrowser=1") < 0) {
    var u = new URL(location.href);
    u.searchParams.set("openExternalBrowser", "1");
    location.replace(u.href);
  } else App.start();
})();
