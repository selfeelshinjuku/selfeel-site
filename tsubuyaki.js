/* =========================================================
   ミニふじくんのつぶやき 描画スクリプト
   [data-tsubuyaki] の要素に投稿カードを新しい順に描画する。
   data-limit="3" のように件数を絞れる。
   データの読み込みは二段構え（2026-12-09 スプレッドシート連動）:
     1) 予約マスターのライブJSON（GAS）の tsubuyaki を最優先
     2) 取れない・空のときは同梱 tsubuyaki.json にフォールバック
   投稿データの形式（どちらの経路も同じ）:
     [ { "author": "fujikun" | "muse",
         "name": "ミニふじくん", "role": "コンシェルジュ",
         "date": "2026-12-05T15:40:00+09:00",
         "text": "本文（改行可）" }, ... ]
   ========================================================= */
(function () {
  "use strict";
  var FUJI_AVATAR = "https://drive.google.com/thumbnail?id=1fXO7VgvY_e2V-NlGqqZzpPXtLsj0XgiO&sz=w400";
  var MUSE_AVATAR = "https://drive.google.com/thumbnail?id=13sXYvy6hZrJtIurLi8nYUQxEBvILPCAz&sz=w400";
  var boxes = document.querySelectorAll("[data-tsubuyaki]");
  if (!boxes.length) return;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmt(dstr) {
    var d = new Date(dstr);
    if (isNaN(d.getTime())) return esc(dstr);
    var hh = ("0" + d.getHours()).slice(-2);
    var mm = ("0" + d.getMinutes()).slice(-2);
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " + hh + ":" + mm;
  }
  function textHtml(t) {
    /* 投稿本文は変えず、表示だけ文ごとの段落に分ける（2026-12-07 追加指示）。
       改行は段落の区切りとして扱い、各文を <p> にして余白を持たせる。 */
    var chunks = String(t == null ? "" : t).split(/\n+/);
    var ps = [];
    chunks.forEach(function (c) {
      var re = /[^。]*。/g, m, last = 0, sentences = [];
      while ((m = re.exec(c)) !== null) { sentences.push(m[0]); last = re.lastIndex; }
      if (c.slice(last).trim() !== "") sentences.push(c.slice(last));
      sentences.forEach(function (s) {
        if (s.trim() !== "") ps.push("<p>" + esc(s) + "</p>");
      });
    });
    if (!ps.length) ps.push("<p>" + esc(t) + "</p>");
    return '<div class="ts-text">' + ps.join("") + "</div>";
  }
  function card(p) {
    var avatar;
    if (p.author === "muse") {
      avatar = '<img class="ts-avatar" src="' + MUSE_AVATAR + '" alt="" loading="lazy" />';
    } else {
      avatar = '<img class="ts-avatar" src="' + FUJI_AVATAR + '" alt="" loading="lazy" style="object-position:center 18%" />';
    }
    return '<article class="ts-post">' + avatar +
      '<div class="ts-main"><div class="ts-head">' +
      '<span class="ts-name">' + esc(p.name) + '</span>' +
      '<span class="ts-role">' + esc(p.role) + '</span>' +
      '<time class="ts-time" datetime="' + esc(p.date) + '">' + fmt(p.date) + '</time>' +
      '</div>' + textHtml(p.text) + '</div></article>';
  }
  function render(posts) {
    var sorted = posts.slice().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
    boxes.forEach(function (box) {
      var limit = parseInt(box.getAttribute("data-limit") || "0", 10);
      var list = limit > 0 ? sorted.slice(0, limit) : sorted;
      box.innerHTML = list.length
        ? list.map(card).join("")
        : '<p class="ts-note">つぶやきは、もう少ししたら始まります。</p>';
    });
  }
  var GAS_URL = "https://script.google.com/macros/s/AKfycbwjqPciyK083tSIHRThsHAlGMXj3nI42kS1mHvuTkOpS_eGZCA6yJPuhFi0HkbxIWlVSw/exec";
  function fromBundled() {
    return fetch("tsubuyaki.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) { return (data && data.posts) || []; });
  }
  function showError() {
    boxes.forEach(function (box) {
      box.innerHTML = '<p class="ts-note">つぶやきを読み込めませんでした。少し時間をおいて、もう一度開いてみてください。</p>';
    });
  }
  boxes.forEach(function (box) {
    box.innerHTML = '<p class="ts-note">つぶやきを読み込んでいます…</p>';
  });
  fetch(GAS_URL, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (data) {
      var posts = (data && data.tsubuyaki) || [];
      if (posts.length) { render(posts); return; }
      fromBundled().then(render).catch(showError);
    })
    .catch(function () {
      fromBundled().then(render).catch(showError);
    });
})();
