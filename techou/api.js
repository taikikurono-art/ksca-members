// サーバーとの通信と、端末に覚えておくもの。
// 合言葉やトークンはURLに載せない。送り先と項目は、いまの出欠アプリと同じ。
"use strict";

var CONFIG = {
  GAS_URL: "https://script.google.com/macros/s/AKfycby3ldBnzepQBPSuXQXuMMrzH6kaA_aG4ZaxL0fnMwjasjmPQL1xNEuCacBOKTQNUQrH/exec",
  LINE_URL: "https://lin.ee/NIuLm2i",
  OLD_URL: "../"           // いまの出欠アプリ（先生・管理者のページはここ）
};

function ApiError(code, message) { this.code = code; this.message = message; }

var Server = {
  token: "",
  call: async function (action, params) {
    var body = Object.assign({ action: action }, params || {});
    if (Server.token && !body.token && action.indexOf("login_") !== 0) body.token = Server.token;
    var text, data;
    try {
      var res = await fetch(CONFIG.GAS_URL, { method: "POST", body: JSON.stringify(body), redirect: "follow" });
      text = await res.text();
    } catch (e) {
      throw new ApiError("network", "通信できませんでした。電波の良い場所でもう一度お試しください。");
    }
    try { data = JSON.parse(text); } catch (e) {
      throw new ApiError("server", "サーバーの応答を読み取れませんでした。時間をおいてお試しください。");
    }
    if (data && data.error) throw new ApiError(data.error, data.message || "エラーが発生しました。");
    return data;
  },
  openCheckout: function (url) { location.href = url; }
};

var Store = {
  get: function (k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  set: function (k, v) { try { if (v === undefined || v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

// ログイン。いまの出欠アプリで保護者としてログインずみなら、そのまま引きつぐ。
// 先生・管理者としてログインしている端末では、そちらのログインを消さない。
var Session = {
  NEW: "techou_session_v1", OLD: "kusuka_session_v1",
  read: function () {
    var s = Store.get(Session.NEW);
    if (s && s.token) return s;
    s = Store.get(Session.OLD);
    return s && s.token && s.role === "parent" ? s : null;
  },
  write: function (s) {
    var old = Store.get(Session.OLD);
    Store.set(Session.NEW, s);
    if (!old || old.role === "parent") Store.set(Session.OLD, s);
  }
};
