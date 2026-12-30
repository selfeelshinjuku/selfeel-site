/* =========================================================
   セルフィール新宿 本番サイト 共通スクリプト
   - ページトップへ戻る
   - トップページの男女タブ
   - スクロール時のフェードイン
   - 画像の二段構え解決（ライブJSONの img → 同梱 images.json）
   - コース詳細ページの料金計算と予約引き継ぎ
   ========================================================= */
(function () {
  "use strict";

  var GAS_URL = "https://script.google.com/macros/s/AKfycbwjqPciyK083tSIHRThsHAlGMXj3nI42kS1mHvuTkOpS_eGZCA6yJPuhFi0HkbxIWlVSw/exec";
  var RESERVE_URL = "https://selfeelshinjuku.github.io/yoyaku2/";

  function driveThumb(idOrUrl, w) {
    if (!idOrUrl) return null;
    var v = String(idOrUrl).trim();
    if (!v) return null;
    if (/^https?:\/\//.test(v)) return v;
    if (/^[A-Za-z0-9_-]{10,}$/.test(v)) {
      return "https://drive.google.com/thumbnail?id=" + v + "&sz=w" + (w || 800);
    }
    return null;
  }

  /* タブレット/Retina向け: 表示幅に応じて大きい画像を選べるようsrcsetを付ける。
     小さいサムネイル(表示幅200px未満)は対象外で、通信量を増やさない。 */
  function setResponsive(el, id) {
    if (!id || !/^[A-Za-z0-9_-]{10,}$/.test(id)) return;
    var w = el.clientWidth || 0;
    if (w && w < 200) return;
    var base = "https://drive.google.com/thumbnail?id=" + id + "&sz=w";
    el.setAttribute("srcset", base + "800 800w, " + base + "1200 1200w, " + base + "1600 1600w, " + base + "2000 2000w");
    el.setAttribute("sizes", w ? Math.ceil(w) + "px" : "(max-width: 1024px) 100vw, 1140px");
  }
  function enhanceStaticImages() {
    document.querySelectorAll('img[src*="drive.google.com/thumbnail"]').forEach(function (el) {
      if (el.hasAttribute("srcset")) return;
      var m = (el.getAttribute("src") || "").match(/[?&]id=([A-Za-z0-9_-]+)/);
      if (m) setResponsive(el, m[1]);
    });
  }

  /* ---------- ページトップへ戻る ---------- */
  var toTop = document.getElementById("toTop");
  if (toTop) {
    toTop.addEventListener("click", function () {
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* ---------- トップページ：男女タブ ---------- */
  var tabMen = document.getElementById("tab-men");
  var tabWomen = document.getElementById("tab-women");
  if (tabMen && tabWomen) {
    var tabs = { men: tabMen, women: tabWomen };
    var panels = {
      men: document.getElementById("panel-men"),
      women: document.getElementById("panel-women")
    };
    var select = function (key) {
      Object.keys(tabs).forEach(function (k) {
        var on = k === key;
        tabs[k].setAttribute("aria-selected", on ? "true" : "false");
        if (panels[k]) {
          panels[k].classList.toggle("active", on);
          if (on) panels[k].removeAttribute("hidden");
          else panels[k].setAttribute("hidden", "");
        }
      });
    };
    tabMen.addEventListener("click", function () { select("men"); });
    tabWomen.addEventListener("click", function () { select("women"); });
    document.querySelectorAll("[data-goto-tab]").forEach(function (a) {
      a.addEventListener("click", function () { select(a.getAttribute("data-goto-tab")); });
    });
  }

  /* ---------- フェードイン ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      }, { threshold: 0.12 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add("in"); });
    }
  }

  /* ---------- 画像の二段構え解決 ----------
     1) ライブJSON（予約マスター）に img があれば最優先
     2) なければ同梱 images.json の対応表
     どちらも取れなければ、HTMLに書かれた初期表示のまま */
  var localImagesPromise = null;
  function applyImages(live) {
    var targets = document.querySelectorAll("[data-img-course],[data-img-option],[data-img-common]");
    if (!targets.length) return;
    if (!localImagesPromise) {
      localImagesPromise = fetch("images.json", { cache: "no-cache" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    localImagesPromise
      .then(function (local) {
        targets.forEach(function (el) {
          var url = null;
          var imgId = null;
          var ck = el.getAttribute("data-img-course");
          var ok = el.getAttribute("data-img-option");
          var mk = el.getAttribute("data-img-common");
          if (live && ck && live.courses) {
            var c = null;
            for (var i = 0; i < live.courses.length; i++) {
              if (live.courses[i].id === ck) { c = live.courses[i]; break; }
            }
            if (c && c.img) { url = driveThumb(c.img, 1200); imgId = c.img; }
          }
          if (!url && live && ok && live.options) {
            for (var j = 0; j < live.options.length; j++) {
              if (live.options[j].id === ok && live.options[j].img) {
                url = driveThumb(live.options[j].img, 1200); imgId = live.options[j].img;
                break;
              }
            }
          }
          if (!url && local) {
            var id = null;
            if (ck && local.courses) id = local.courses[ck];
            if (!id && ok && local.options) id = local.options[ok];
            if (!id && mk && local.common) id = local.common[mk];
            if (id) { url = driveThumb(id, 1200); imgId = id; }
          }
          if (url && el.getAttribute("src") !== url) el.setAttribute("src", url);
          if (imgId) setResponsive(el, String(imgId).trim());
        });
      });
  }
  enhanceStaticImages();

  /* ---------- お知らせ（スプレッドシート連動） ----------
     ライブJSONに news があれば、[data-news-live] の中身を差し替える。
     取れない・空のときは、HTMLに書かれた同梱表示のまま（フォールバック）。
     本文の行分けルール（「お知らせ」シートの書き方）:
       ・「。」「！」「？」で終わる行は、文章の段落（<p>）にする
       ・それ以外の行は、続く行とまとめて1行ずつのリスト（.news-lines）にする
       ・空行は区切りとして扱う */
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function newsTextHtml(t) {
    var re = /https?:\/\/[^\s<>"'）】」]+/g;
    var out = "", last = 0, m;
    while ((m = re.exec(t)) !== null) {
      var url = m[0].replace(/[、。,.!?！？]+$/, "");
      out += escHtml(t.slice(last, m.index));
      out += '<a href="' + escHtml(url) + '" style="color:#d96c2c;text-decoration:underline;word-break:break-all;">' + escHtml(url) + "</a>";
      last = m.index + url.length;
    }
    out += escHtml(t.slice(last));
    return out;
  }
  function newsBodyHtml(body) {
    var lines = String(body == null ? "" : body).split(/\r?\n/);
    var out = [];
    var list = [];
    function flush() {
      if (list.length) {
        out.push('<ul class="news-lines">' + list.map(function (t) {
          return "<li>" + newsTextHtml(t) + "</li>";
        }).join("") + "</ul>");
        list = [];
      }
    }
    lines.forEach(function (raw) {
      var t = raw.trim();
      if (!t) { flush(); return; }
      if (/[。！？!?]$/.test(t)) { flush(); out.push("<p>" + newsTextHtml(t) + "</p>"); }
      else list.push(t);
    });
    flush();
    return out.join("");
  }
  function newsDateLabel(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    return m[1] + "." + m[2] + "/" + parseInt(m[3], 10);
  }
  function renderNews(live) {
    var boxes = document.querySelectorAll("[data-news-live]");
    if (!boxes.length || !live || !live.news || !live.news.length) return;
    var items = live.news.slice().sort(function (a, b) {
      var da = String(a.date || ""), db = String(b.date || "");
      return da < db ? 1 : (da > db ? -1 : 0);
    });
    boxes.forEach(function (box) {
      var limit = parseInt(box.getAttribute("data-news-limit") || "0", 10);
      var list = limit > 0 ? items.slice(0, limit) : items;
      if (!list.length) return;
      box.innerHTML = list.map(function (n) {
        var tag = n.tag ? '<span class="tag">' + escHtml(n.tag) + "</span>" : "";
        return '<article class="news-item">' +
          '<time datetime="' + escHtml(n.date || "") + '">' + escHtml(newsDateLabel(n.date)) + "</time>" +
          "<h3>■" + escHtml(n.title || "") + tag + "</h3>" +
          '<div class="news-body">' + newsBodyHtml(n.body) + "</div>" +
          "</article>";
      }).join("");
    });
  }


  /* ---------- 料金（予約マスター連動） ----------
     ライブJSONの courses / options で、ページ内の料金表示を書き換える。
     取れないときはHTMLの同梱表示のまま。対象:
       ・コース一覧カード（.course-card、画像の data-img-course で特定）
       ・トップのおすすめカード（.rec-card、詳細リンクで特定）
       ・コース詳細の料金ボタン（.price-btn、ファイル名 cXX.html で特定）
       ・オプション（.opt-btn / .opt-card）
     初回価格はマスターにあれば表示、無ければ表示を消す。 */
  function fmtYen(n) { return Number(n || 0).toLocaleString("ja-JP"); }
  function fmtMins(mins) {
    mins = Number(mins || 0);
    if (mins < 60) return mins + "分";
    var h = Math.floor(mins / 60), m = mins % 60;
    return m === 0 ? h + "時間" : h + "時間" + m + "分";
  }
  function setFirstPrice(container, cls, firstPrice, afterEl) {
    var el = container.querySelector("." + cls);
    if (firstPrice && Number(firstPrice) > 0) {
      if (!el) {
        el = document.createElement("span");
        el.className = cls;
        if (afterEl && afterEl.parentNode === container) {
          container.insertBefore(el, afterEl.nextSibling);
        } else {
          container.appendChild(el);
        }
      }
      el.textContent = "初回 " + fmtYen(firstPrice) + "円";
    } else if (el) {
      el.remove();
    }
  }
  function applyPrices(live) {
    if (!live || !live.courses) return;
    var byId = {};
    live.courses.forEach(function (c) { byId[c.id] = c; });
    var optById = {};
    (live.options || []).forEach(function (o) { optById[o.id] = o; });

    /* コース一覧カード */
    document.querySelectorAll(".course-card").forEach(function (card) {
      var img = card.querySelector("[data-img-course]");
      var c = img ? byId[img.getAttribute("data-img-course")] : null;
      if (!c || !c.variants) return;
      card.querySelectorAll(".prices .row").forEach(function (row, i) {
        var v = c.variants[i];
        if (!v) return;
        var spans = row.querySelectorAll(":scope > span");
        if (spans[0]) spans[0].textContent = fmtMins(v.time);
        var yen = row.querySelector(".yen");
        if (yen) yen.textContent = fmtYen(v.price) + "円";
        var holder = yen ? yen.parentNode : row;
        setFirstPrice(holder, "first", v.firstPrice, yen);
      });
    });

    /* トップのおすすめカード（表示中の時間に合う variant の料金） */
    document.querySelectorAll(".rec-card").forEach(function (card) {
      var link = card.querySelector('a[href^="c"]');
      var m = link ? /^(c\d\d)\.html/.exec(link.getAttribute("href") || "") : null;
      var c = m ? byId[m[1].toUpperCase()] : null;
      if (!c || !c.variants || !c.variants.length) return;
      var timeEl = card.querySelector(".price-row .time");
      var priceEl = card.querySelector(".price-row .price");
      if (!priceEl) return;
      var label = timeEl ? timeEl.textContent.trim() : "";
      var v = null;
      c.variants.forEach(function (x) { if (fmtMins(x.time) === label) v = x; });
      if (!v) v = c.variants[0];
      var small = priceEl.querySelector("small");
      priceEl.textContent = fmtYen(v.price);
      if (small) priceEl.appendChild(small);
      else priceEl.insertAdjacentHTML("beforeend", "<small>円</small>");
    });

    /* コース詳細の料金ボタン */
    var pm = /\/(c\d\d)\.html/.exec(window.location.pathname);
    if (pm) {
      var dc = byId[pm[1].toUpperCase()];
      if (dc && dc.variants) {
        document.querySelectorAll(".price-btn").forEach(function (btn) {
          var v = dc.variants[parseInt(btn.getAttribute("data-vi"), 10) || 0];
          if (!v) return;
          var mins = btn.querySelector(".mins");
          if (mins) mins.textContent = fmtMins(v.time);
          var yen = btn.querySelector(".yen");
          if (yen) yen.textContent = fmtYen(v.price) + "円";
          setFirstPrice(btn, "p-first", v.firstPrice, yen);
          var tag = btn.querySelector(".rec-tag");
          if (v.badge) {
            if (!tag) {
              tag = document.createElement("span");
              tag.className = "rec-tag";
              btn.insertBefore(tag, btn.firstChild);
            }
            tag.textContent = v.badge;
          } else if (tag) {
            tag.remove();
          }
        });
      }
    }

    /* オプション（詳細ページの選択ボタン） */
    document.querySelectorAll(".opt-btn[data-oid]").forEach(function (btn) {
      var o = optById[btn.getAttribute("data-oid")];
      if (!o) return;
      btn.setAttribute("data-price", String(o.price));
      var pr = btn.querySelector(".o-price");
      if (pr) pr.textContent = "+" + fmtYen(o.price) + "円";
    });
    /* オプション（一覧カード） */
    document.querySelectorAll(".opt-card").forEach(function (card) {
      var img = card.querySelector("[data-img-option]");
      var o = img ? optById[img.getAttribute("data-img-option")] : null;
      if (!o) return;
      var pr = card.querySelector(".price");
      if (pr) {
        pr.textContent = pr.textContent.replace(/\+[\d,]+円/, "+" + fmtYen(o.price) + "円");
      }
    });

    /* 詳細ページの料金計算（pageData）へも反映 */
    if (window.__applyLivePrices) window.__applyLivePrices(live);
  }


  /* ---------- おすすめコース（予約マスター連動） ----------
     コースシート「おすすめポイント」に一言が入っているコースを、
     男性／女性コース一覧の「おすすめコース」欄に並べる。
     並び順はマスターの表示順（JSONの順）。カードは同じページの
     カテゴリ欄のカードを複製するので、料金・画像もそのまま追随する。
     おすすめポイントが空のときはHTMLの同梱表示のまま。 */
  function applyRecommended(live) {
    if (!live || !live.courses) return;
    var gender = /\/men\.html/.test(window.location.pathname) ? "男性"
      : /\/women\.html/.test(window.location.pathname) ? "女性" : null;
    if (!gender) return;
    var heads = document.querySelectorAll(".cat-sec .cat-head h2");
    var grid = null;
    heads.forEach(function (h) {
      if (!grid && h.textContent.trim() === "おすすめコース") {
        var sec = h.closest(".cat-sec");
        if (sec) grid = sec.querySelector(".grid");
      }
    });
    if (!grid) return;
    var recs = live.courses.filter(function (c) {
      return c.gender === gender && c.point && String(c.point).trim();
    });
    if (!recs.length) return;
    var cards = [];
    recs.forEach(function (c) {
      var src = null;
      document.querySelectorAll(".course-card").forEach(function (card) {
        if (src || grid.contains(card)) return;
        var img = card.querySelector("[data-img-course]");
        if (img && img.getAttribute("data-img-course") === c.id) src = card;
      });
      if (!src) return;
      var clone = src.cloneNode(true);
      clone.classList.add("rec");
      var badge = clone.querySelector(".badge");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "badge";
        var photo = clone.querySelector(".photo");
        if (photo && photo.nextSibling) clone.insertBefore(badge, photo.nextSibling);
        else clone.insertBefore(badge, clone.firstChild);
      }
      badge.textContent = "おすすめ";
      var catchEl = clone.querySelector(".catch");
      if (catchEl) catchEl.textContent = String(c.point).trim();
      cards.push(clone);
    });
    if (!cards.length) return;
    grid.innerHTML = "";
    cards.forEach(function (card) { grid.appendChild(card); });
  }

  /* ライブJSON取得（2026-12-13 表示速度対策）
     GAS取得は数秒かかるため、前回の結果をブラウザに一時保存しておき、
     次回はまず保存分で即表示して、裏で最新を取り直して差し替える。
     保存分が古すぎる（7日超）・無い・壊れている場合は従来通り取得のみ。
     取得に失敗したときは保存分の表示をそのまま残す（無ければ同梱表示）。 */
  var LIVE_CACHE_KEY = "selfeel-live-v2";
  var LIVE_CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
  function readLiveCache() {
    try {
      var raw = window.localStorage.getItem(LIVE_CACHE_KEY);
      if (!raw) return null;
      var saved = JSON.parse(raw);
      if (!saved || !saved.data || !saved.t) return null;
      if (Date.now() - saved.t > LIVE_CACHE_MAX_AGE) return null;
      return saved.data;
    } catch (e) { return null; }
  }
  function saveLiveCache(data) {
    try {
      window.localStorage.setItem(LIVE_CACHE_KEY,
        JSON.stringify({ t: Date.now(), data: data }));
    } catch (e) { /* 保存できなくても表示には影響しない */ }
  }
  var liveData = readLiveCache();
  if (liveData) { applyImages(liveData); renderNews(liveData); applyPrices(liveData); applyRecommended(liveData); }
  try {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    fetch(GAS_URL, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (timer) clearTimeout(timer);
        if (j && (j.news || j.courses)) {
          saveLiveCache(j);
          liveData = j;
          applyImages(liveData);
          renderNews(liveData);
          applyPrices(liveData);
          applyRecommended(liveData);
        } else if (!liveData) {
          applyImages(null);
        }
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        if (!liveData) applyImages(null);
      });
  } catch (e) {
    if (!liveData) applyImages(null);
  }

  /* ---------- コース詳細：料金選択・オプション・予約引き継ぎ ---------- */
  var dataEl = document.getElementById("pageData");
  if (dataEl) {
    var P = null;
    try { P = JSON.parse(dataEl.textContent); } catch (e) { P = null; }
    if (P) {
      var selVi = -1; // 時間は初期状態を無選択にする（2026-12-08 ユーザー指示）
      var selOpts = {}; // optionId -> price
      var sumTime = document.getElementById("sumTime");
      var sumOpts = document.getElementById("sumOpts");
      var sumTotal = document.getElementById("sumTotal");
      var bookBtn = document.getElementById("bookBtn");
      var tileBook = document.getElementById("tileBook");
      var yen = function (n) { return n.toLocaleString("ja-JP"); };
      /* 所要時間の表記統一（2026-12-03決定）：60分以上は「◯時間」「◯時間◯分」 */
      var fmtTime = function (mins) {
        if (mins < 60) return mins + "分";
        var h = Math.floor(mins / 60), m = mins % 60;
        return m === 0 ? h + "時間" : h + "時間" + m + "分";
      };

      function reserveUrl() {
        var ids = Object.keys(selOpts);
        var u = RESERVE_URL + "?g=" + encodeURIComponent(P.gender) + "&c=" +
          encodeURIComponent(P.courseId + ":" + selVi);
        if (ids.length) u += "&o=" + encodeURIComponent(ids.join(","));
        return u;
      }
      function render() {
        var v = selVi >= 0 ? P.variants[selVi] : null;
        var optTotal = 0;
        var names = [];
        Object.keys(selOpts).forEach(function (id) {
          optTotal += selOpts[id].price;
          names.push(selOpts[id].name + "（+" + yen(selOpts[id].price) + "円）");
        });
        if (sumTime) sumTime.textContent = v ? fmtTime(v.time) + "（" + yen(v.price) + "円）" : "まだ選ばれていません";
        if (sumOpts) sumOpts.textContent = names.length ? names.join("、") : "なし";
        if (sumTotal) sumTotal.textContent = v ? yen(v.price + optTotal) : "―";
        if (bookBtn) {
          if (v) {
            bookBtn.setAttribute("href", reserveUrl());
            bookBtn.textContent = "この内容で予約する";
            bookBtn.classList.remove("is-waiting");
          } else {
            bookBtn.setAttribute("href", "#priceGrid");
            bookBtn.textContent = "まずは時間を選んでください";
            bookBtn.classList.add("is-waiting");
          }
        }
        if (tileBook) tileBook.setAttribute("href", v ? reserveUrl() : RESERVE_URL);
      }
      if (bookBtn) {
        bookBtn.addEventListener("click", function (e) {
          if (selVi >= 0) return;
          e.preventDefault();
          var g = document.getElementById("priceGrid");
          if (!g) return;
          g.scrollIntoView({ behavior: "smooth", block: "center" });
          var guide = g.parentElement ? g.parentElement.querySelector(".select-guide") : null;
          if (guide) {
            guide.classList.remove("flash");
            void guide.offsetWidth;
            guide.classList.add("flash");
          }
          var first = g.querySelector(".price-btn");
          if (first) first.focus({ preventScroll: true });
        });
      }
      var priceGrid = document.getElementById("priceGrid");
      if (priceGrid) {
        priceGrid.addEventListener("click", function (e) {
          var btn = e.target.closest(".price-btn");
          if (!btn) return;
          priceGrid.querySelectorAll(".price-btn").forEach(function (b) {
            b.setAttribute("aria-pressed", "false");
          });
          btn.setAttribute("aria-pressed", "true");
          selVi = parseInt(btn.getAttribute("data-vi"), 10) || 0;
          render();
        });
      }
      var optGrid = document.getElementById("optGrid");
      if (optGrid) {
        optGrid.addEventListener("click", function (e) {
          var btn = e.target.closest(".opt-btn");
          if (!btn) return;
          var on = btn.getAttribute("aria-pressed") === "true";
          btn.setAttribute("aria-pressed", on ? "false" : "true");
          var oid = btn.getAttribute("data-oid");
          if (on) { delete selOpts[oid]; }
          else {
            selOpts[oid] = {
              name: btn.getAttribute("data-name"),
              price: parseInt(btn.getAttribute("data-price"), 10) || 0
            };
          }
          render();
        });
      }

      /* ライブJSONの料金を計算用データへ反映（選択中オプションも追随） */
      window.__applyLivePrices = function (live) {
        if (!live || !live.courses) return;
        live.courses.forEach(function (c) {
          if (c.id !== P.courseId || !c.variants) return;
          c.variants.forEach(function (v, i) {
            if (P.variants[i]) {
              P.variants[i].time = v.time;
              P.variants[i].price = v.price;
              P.variants[i].firstPrice = v.firstPrice || 0;
            }
          });
        });
        (live.options || []).forEach(function (o) {
          if (selOpts[o.id]) selOpts[o.id].price = o.price;
        });
        render();
      };
      if (liveData) window.__applyLivePrices(liveData);
      render();
    }
  }

  /* ---------- 予約状況オーバーレイ ----------
     各ページの「予約状況」ボタン（data-avail-open）で、空き状況だけを
     小さな別窓（オーバーレイ）で開く。ページ遷移しないので、
     コース紹介などを見ながら開閉できる。JS無効時は通常リンクとして
     availability.html へ遷移する。 */
  var availLinks = document.querySelectorAll("[data-avail-open]");
  if (availLinks.length && !document.documentElement.classList.contains("avail-embed")) {
    var availOverlay = document.createElement("div");
    availOverlay.className = "avail-overlay";
    availOverlay.innerHTML =
      '<div class="avail-backdrop" data-avail-close></div>' +
      '<div class="avail-dialog" role="dialog" aria-modal="true" aria-label="予約状況">' +
      '<div class="avail-head"><span class="avail-title">予約状況</span>' +
      '<button type="button" class="avail-close" data-avail-close aria-label="閉じる">&times;</button></div>' +
      '<iframe class="avail-iframe" title="予約状況"></iframe>' +
      "</div>";
    document.body.appendChild(availOverlay);
    var availIframe = availOverlay.querySelector(".avail-iframe");
    var availLoaded = false;
    var openAvail = function () {
      if (!availLoaded) {
        availIframe.src = "availability.html?embed=1";
        availLoaded = true;
      }
      availOverlay.classList.add("open");
      document.documentElement.classList.add("avail-lock");
    };
    var closeAvail = function () {
      availOverlay.classList.remove("open");
      document.documentElement.classList.remove("avail-lock");
    };
    availLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        openAvail();
      });
    });
    availOverlay.addEventListener("click", function (e) {
      if (e.target.closest("[data-avail-close]")) closeAvail();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && availOverlay.classList.contains("open")) closeAvail();
    });
  }
})();

/* コンシェルジュ案内シート（2026-12-12） */
(function () {
  var bar = document.querySelector(".mobile-bar");
  if (!bar) return;
  var link = null;
  bar.querySelectorAll("a").forEach(function (a) {
    if ((a.textContent || "").indexOf("コンシェルジュ") !== -1) link = a;
  });
  if (!link) return;
  var RESERVE = "https://selfeelshinjuku.github.io/yoyaku2/";
  var CONCIERGE = "https://selfeelshinjuku.github.io/concierge-sp7/";
  var quick = [
    ["予約状況", "空きを確認する", "availability.html"],
    ["予約フォーム", "そのまま申し込む", RESERVE],
    ["コンシェルジュ<br>予約", "質問に答えてコース選び", CONCIERGE],
    ["占い", "今日のあなたを占います", "https://selfeelshinjuku.github.io/uranai-10/index.html/"]
  ];
  var cats = [
    ["予約関連", [
      ["予約フォーム", "すぐに予約を申し込む", RESERVE],
      ["コンシェルジュ予約", "質問に答えてコース選び", CONCIERGE],
      ["予約状況の確認", "空き状況を見る", "availability.html"],
      ["予約方法・初めての方へ", "流れと注意点", "guide.html"]
    ]],
    ["コース関連", [
      ["男性コース", "男性向けコース一覧", "men.html"],
      ["女性コース", "女性向けコース一覧", "women.html"],
      ["レッスンコース", "学ぶ・みつめる", "lesson.html"],
      ["アイテム一覧", "サロン専売商品等のご案内", "items.html"]
    ]],
    ["サロン関連", [
      ["場所・アクセス", "サロンへの行き方", "access.html"],
      ["サロンについて", "コンセプトと特徴", "about.html"],
      ["お知らせ", "最新のお知らせ", "news.html"],
      ["ご感想・サロンから・ご質問", "ラウンジで感想や質問をどうぞ", "https://selfeelshinjuku.github.io/side-u/lounge.html"]
    ]],
    ["コンテンツ", [
      ["SIDE-U", "いつも、あなたの横に", "https://selfeelshinjuku.github.io/side-u/"],
      ["ご感想・サロンから・ご質問", "ラウンジで感想や質問をどうぞ", "https://selfeelshinjuku.github.io/side-u/lounge.html"],
      ["スタンプ・宝探し", "SIDE-Uエントランスで受付", "https://selfeelshinjuku.github.io/side-u/#game-guide"],
      ["占いコンシェルジュ", "今日のあなたを占います", "https://selfeelshinjuku.github.io/uranai-10/index.html/"],
      ["ライブラリー", "むせちゃんが改装作業中", "https://selfeelshinjuku.github.io/side-u/library.html"],
      ["ほっとスイッチ", "おやすみ前の時間", "https://selfeelshinjuku.github.io/hot-switch/"],
      ["ヒーリング音楽", "サロンの癒し音楽や自然音", "https://selfeelshinjuku.github.io/selfeel-music/"],
      ["ポピュラー音楽", "AI音楽を楽しむ", "https://selfeelshinjuku.github.io/selfeel-pops/"],
      ["セルフラワー", "今の自分を見つめる花", "https://selfeelshinjuku.github.io/selflower-05.5/index.html/"]
    ]]
  ];
  var overlay = document.createElement("div");
  overlay.className = "concierge-overlay";
  var html = '<div class="concierge-backdrop" data-concierge-close></div>' +
    '<div class="concierge-sheet" role="dialog" aria-modal="true" aria-label="コンシェルジュ案内">' +
    '<button type="button" class="concierge-close" data-concierge-close aria-label="閉じる">&times;</button>' +
    ((link.querySelector('img') ? '<img class="concierge-face" src="' + link.querySelector('img').src + '" alt="ミニふじくん" />' : '') +
    '<p class="concierge-greet">いらっしゃいませ。</p>') +
    '<p class="concierge-sub">コンシェルジュのミニふじくんです♪<br>どのような事をお探しですか？</p>' +
    '<p class="concierge-note">⇩タップすると、そのページへ直行できます</p>' +
    '<div class="concierge-quick">';
  quick.forEach(function (q) {
    html += '<a class="concierge-q' + (q[3] || '') + '" href="' + q[2] + '"><b>' + q[0] + '</b><span>' + q[1] + '</span></a>';
  });
  html += '</div>';
  cats.forEach(function (c, i) {
    html += '<button type="button" class="concierge-cat" data-cat="' + i + '">' + c[0] + '<span>＋</span></button>' +
      '<div class="concierge-items" data-items="' + i + '">';
    c[1].forEach(function (it) {
      html += '<a class="concierge-item" href="' + it[2] + '"><b>' + it[0] + '</b><span>' + it[1] + '</span></a>';
    });
    html += '</div>';
  });
  html += '<a class="concierge-item concierge-inquiry" href="https://ws.formzu.net/sfgen/S63670117/" target="_blank" rel="noopener"><b>その他のお問い合わせ</b><span>お問い合わせフォームへ</span></a>' +
    '<a class="concierge-item concierge-inquiry" href="https://line.me/R/ti/p/@qyc6052b" target="_blank" rel="noopener"><b>LINE公式アカウント</b><span>予約後の変更・ご相談はこちらへ</span></a>' +
    '</div>';
  overlay.innerHTML = html;
  document.body.appendChild(overlay);
  var open = function () {
    overlay.querySelectorAll(".concierge-q.is-selected").forEach(function (q) { q.classList.remove("is-selected"); });
    overlay.classList.add("open");
    document.documentElement.classList.add("concierge-lock");
  };
  var close = function () {
    overlay.classList.remove("open");
    document.documentElement.classList.remove("concierge-lock");
  };
  link.addEventListener("click", function (e) {
    e.preventDefault();
    open();
  });
  /* パソコン版コンシェルジュ入口（2026-12-26）
     スマホ・タブレットは下部バーにコンシェルジュがあるため、
     バーが出ないパソコン表示のときだけ「予約状況」の隣に出す。
     サブページは上部バー（sticky）の予約状況の左隣、
     トップページは左下の予約状況フローティングの右隣。
     全ページ共通の site.js から出すので各ページの貼り替えは不要で、
     見た目もここで付けるため style.css の貼り替えも不要。 */
  var faceSrc = (link.querySelector("img") ? link.querySelector("img").src :
    "https://drive.google.com/thumbnail?id=1fXO7VgvY_e2V-NlGqqZzpPXtLsj0XgiO&sz=w200");
  var pcStyle = document.createElement("style");
  pcStyle.textContent =
    ".pc-concierge-btn{display:none;align-items:center;gap:8px;flex:0 0 auto;" +
    "min-height:44px;padding:5px 16px 5px 6px;border-radius:999px;cursor:pointer;" +
    "background:var(--card);color:var(--terra-deep);border:1.5px solid var(--terra-soft);" +
    "font-size:14px;font-weight:700;letter-spacing:.06em;line-height:1;white-space:nowrap;" +
    "box-shadow:0 4px 14px rgba(66,40,15,.16);transition:background .2s ease,border-color .2s ease}" +
    ".pc-concierge-btn:hover{background:var(--accent-soft);border-color:var(--terra)}" +
    ".pc-concierge-btn img{width:32px;height:32px;border-radius:50%;object-fit:cover;object-position:center 18%;display:block}" +
    ".pc-concierge-btn.float-concierge{position:fixed;left:150px;bottom:26px;z-index:65}" +
    "@media (min-width:821px){.pc-concierge-btn{display:inline-flex}}" +
    "@media (min-width:821px) and (max-width:1400px) and (any-pointer:coarse){.pc-concierge-btn{display:none}}" +
    ".avail-embed .pc-concierge-btn{display:none!important}";
  document.head.appendChild(pcStyle);
  var makePcBtn = function (extraClass) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "pc-concierge-btn" + (extraClass ? " " + extraClass : "");
    b.setAttribute("aria-label", "コンシェルジュ案内を開く");
    b.innerHTML = '<img src="' + faceSrc + '" alt="" /><span>コンシェルジュ</span>';
    b.addEventListener("click", open);
    return b;
  };
  var statusBtn = document.querySelector(".topbar .status-btn");
  if (statusBtn) {
    statusBtn.parentNode.insertBefore(makePcBtn(""), statusBtn);
  }
  var floatStatus = document.querySelector(".float-status");
  if (floatStatus) {
    var floatBtn = makePcBtn("float-concierge");
    document.body.appendChild(floatBtn);
    var placeFloatBtn = function () {
      floatBtn.style.left = (floatStatus.offsetLeft + floatStatus.offsetWidth + 10) + "px";
    };
    placeFloatBtn();
    window.addEventListener("resize", placeFloatBtn);
  }
  var selectQuick = function (e) {
    var q = e.target.closest(".concierge-q");
    if (!q) return;
    overlay.querySelectorAll(".concierge-q.is-selected").forEach(function (o) { o.classList.remove("is-selected"); });
    q.classList.add("is-selected");
  };
  overlay.addEventListener("pointerdown", selectQuick);
  overlay.addEventListener("click", function (e) {
    selectQuick(e);
    if (e.target.closest("[data-concierge-close]")) { close(); return; }
    var cat = e.target.closest(".concierge-cat");
    if (cat) {
      var box = overlay.querySelector('[data-items="' + cat.dataset.cat + '"]');
      var opened = box.classList.toggle("open");
      cat.querySelector("span").textContent = opened ? "－" : "＋";
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("open")) close();
  });
})();

/* 直前のサイト・訪問回数・滞在時間の記録と予約フォームへの引き継ぎ（2026-12-28）
   外部サイト（Google検索・Instagram・selfeel.org等）からサロンサイトへ
   来たとき、直前のサイトを同じタブ内で覚える。サイト内移動では上書きしない。
   あわせて、同じブラウザでの訪問回数（タブを開き直すたびに1回）・初回訪問日・
   今回の訪問開始時刻を記録する。予約フォーム（yoyaku2）へのリンクに
   ?ref=&vc=&vf=&vs= として付け、申込通知メール（サロン宛て）だけに
   表示される。画面には出ない。
   検索の言葉は取得できない。直前が分からない場合は unknown（不明）。 */
(function () {
  "use strict";
  function validRef(v) {
    return /^[a-z0-9][a-z0-9.-]{0,63}$/.test(v || "") ? v : "";
  }
  function refFromReferrer(refUrl) {
    try {
      if (!refUrl) return "";
      var u = new URL(refUrl);
      var host = u.hostname.toLowerCase();
      if (host === "selfeel.net" || host === "www.selfeel.net") return ""; // サイト内移動
      if (host === "selfeelshinjuku.github.io") {
        var seg = (u.pathname.split("/").filter(Boolean)[0] || "").toLowerCase();
        return seg === "yoyaku2" ? "" : validRef(seg);
      }
      return validRef(host);
    } catch (e) { return ""; }
  }
  var stored = "";
  try { stored = validRef(sessionStorage.getItem("selfeel_ref") || ""); } catch (e) {}
  var fromOutside = refFromReferrer(document.referrer);
  if (fromOutside) {
    // 外部から入ってきたときは、その直前サイトを記録する
    stored = fromOutside;
    try { sessionStorage.setItem("selfeel_ref", stored); } catch (e) {}
  } else if (!stored) {
    stored = "unknown";
    try { sessionStorage.setItem("selfeel_ref", stored); } catch (e) {}
  }
  // 訪問回数・初回訪問日・今回の訪問開始時刻（同じブラウザでの記録）
  // サイト内を何ページ見ても1回。タブを閉じて開き直すと次の訪問として数える。
  var visitCount = 0, firstVisit = "", visitStart = 0;
  function todayStr(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  try {
    var nowMs = Date.now();
    var sessStart = Number(sessionStorage.getItem("selfeel_visit_start") || 0);
    visitCount = parseInt(localStorage.getItem("selfeel_visit_count") || "0", 10) || 0;
    firstVisit = localStorage.getItem("selfeel_first_visit") || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(firstVisit)) firstVisit = "";
    if (!sessStart || sessStart > nowMs) {
      visitCount += 1;
      if (!firstVisit) firstVisit = todayStr(new Date(nowMs));
      sessStart = nowMs;
      localStorage.setItem("selfeel_visit_count", String(visitCount));
      localStorage.setItem("selfeel_first_visit", firstVisit);
      sessionStorage.setItem("selfeel_visit_start", String(sessStart));
    }
    if (visitCount < 1) { visitCount = 1; firstVisit = todayStr(new Date(nowMs)); }
    visitStart = Math.floor(sessStart / 1000);
  } catch (e) {}
  function decorate(a) {
    try {
      var u = new URL(a.href);
      if (u.hostname !== "selfeelshinjuku.github.io") return;
      if (u.pathname.indexOf("/yoyaku2") !== 0) return;
      var changed = false;
      if (u.searchParams.get("ref") !== stored) { u.searchParams.set("ref", stored); changed = true; }
      if (visitCount > 0 && firstVisit && visitStart > 0) {
        if (u.searchParams.get("vc") !== String(visitCount)) { u.searchParams.set("vc", String(visitCount)); changed = true; }
        if (u.searchParams.get("vf") !== firstVisit) { u.searchParams.set("vf", firstVisit); changed = true; }
        if (u.searchParams.get("vs") !== String(visitStart)) { u.searchParams.set("vs", String(visitStart)); changed = true; }
      }
      if (changed) a.href = u.toString();
    } catch (e) {}
  }
  document.querySelectorAll('a[href*="yoyaku2"]').forEach(decorate);
  // 後からhrefが書き換わるリンク（コース詳細の予約ボタン等）にも付ける
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (a) decorate(a);
  }, true);
})();

/* フッターの「ミニふじくんのつぶやき」リンクを除去（2026-12-28）
   全111ページのフッター（footer.sub-foot > nav 直下）に同じリンクが
   入っているため、HTMLを111ファイル貼り替えず、共通のここで消す。
   リンク単体で囲む要素はないので、消しても空の枠は残らず、
   nav は flex（折り返し・中央寄せ）のため残りが詰まって並び直すだけ。
   フッター内かつリンク先が tsubuyaki.html かつ表示文字が一致するもの
   だけを消すので、本文中の「つぶやき」リンク等には触れない。
   site.js は各ページの </body> 直前で読み込まれるため、
   フッターは読み込み時点で存在する。 */
(function () {
  "use strict";
  document.querySelectorAll("footer a[href]").forEach(function (a) {
    var href = (a.getAttribute("href") || "").split(/[?#]/)[0];
    if (/(^|\/)tsubuyaki\.html$/.test(href) &&
        a.textContent.trim() === "ミニふじくんのつぶやき") {
      a.remove();
    }
  });
})();

/* フッターに English Guide リンク追加（2026-12-30） */
(function () {
  "use strict";
  document.querySelectorAll("footer nav").forEach(function (nav) {
    if (nav.querySelector('a[href$="english.html"]')) return;
    var a = document.createElement("a");
    a.href = "english.html";
    a.textContent = "English Guide";
    nav.appendChild(a);
  });
})();
