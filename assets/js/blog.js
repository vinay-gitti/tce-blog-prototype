/* Tata ClassEdge Blog prototype — plain JS, no frameworks. */
(function () {
  "use strict";

  var POSTS = (window.TCE_POSTS || []).slice();
  var byNewest = function (a, b) { return a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0; };
  POSTS.sort(byNewest);

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Same-length normalisation so match positions map back onto the original title.
  var LOOKALIKE = { "А": "a", "В": "b", "Е": "e", "К": "k", "М": "m", "Н": "h", "О": "o",
    "Р": "p", "С": "c", "Т": "t", "Х": "x", "а": "a", "е": "e", "о": "o", "р": "p",
    "с": "c", "х": "x", "‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-" };
  function norm(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) { var ch = s[i]; out += (LOOKALIKE[ch] || ch).toLowerCase().charAt(0) || ch; }
    return out;
  }
  function highlight(title, q) {
    if (!q) return esc(title);
    var n = norm(title), nq = norm(q), out = "", i = 0, at;
    while ((at = n.indexOf(nq, i)) !== -1) {
      out += esc(title.slice(i, at)) + "<mark>" + esc(title.slice(at, at + nq.length)) + "</mark>";
      i = at + nq.length;
    }
    return out + esc(title.slice(i));
  }
  function cardHTML(p, q) {
    return '<article class="tcb-card">' +
      '<a class="tcb-card-media" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' +
        '<img src="' + esc(p.thumb || p.img) + '" alt="" loading="lazy" width="768" height="432"></a>' +
      '<div class="tcb-card-body">' +
        '<span class="tcb-card-date">' + esc(p.date) + '</span>' +
        '<h3><a href="' + esc(p.url) + '">' + highlight(p.title, q) + '</a></h3>' +
        '<a class="tcb-readmore" href="' + esc(p.url) + '" aria-label="Read More: ' + esc(p.title) + '">Read More <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' +
      '</div></article>';
  }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* =========================================================
     Blog home
     ========================================================= */
  function initHome() {
    var grid = $("#tcb-grid");
    if (!grid) return;
    var PAGE = 6;
    var featured = POSTS[0];
    var state = { q: "", order: "desc", shown: PAGE };
    var search = $("#tcb-search"), status = $("#tcb-status"), more = $("#tcb-loadmore"),
        featuredWrap = $("#tcb-featured"), heading = $("#tcb-list-heading");

    // Featured (latest) post
    var f = $("#tcb-featured-slot");
    if (f && featured) {
      f.innerHTML =
        '<article class="tcb-featured-card">' +
          '<a class="tcb-featured-media" href="' + esc(featured.url) + '" tabindex="-1" aria-hidden="true">' +
            '<img src="' + esc(featured.img) + '" alt="" width="1920" height="1072"></a>' +
          '<div class="tcb-featured-body">' +
            '<span class="tcb-latest-pill">Latest</span>' +
            '<span class="tcb-card-date">' + esc(featured.date) + '</span>' +
            '<h2><a href="' + esc(featured.url) + '">' + esc(featured.title) + '</a></h2>' +
            '<a class="tcb-readmore" href="' + esc(featured.url) + '" aria-label="Read More: ' + esc(featured.title) + '">Read More <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' +
          '</div></article>';
    }

    function list() {
      var q = state.q.trim();
      var items = q
        ? POSTS.filter(function (p) { return norm(p.title).indexOf(norm(q)) !== -1 || norm(p.date).indexOf(norm(q)) !== -1; })
        : POSTS.filter(function (p) { return p !== featured; });
      items.sort(byNewest);
      if (state.order === "asc") items.reverse();
      return items;
    }

    function render(focusFrom) {
      var q = state.q.trim(), items = list(), visible = items.slice(0, state.shown);
      featuredWrap.hidden = !!q;
      heading.textContent = q ? "Search results" : "All articles";
      grid.innerHTML = visible.length
        ? visible.map(function (p) { return cardHTML(p, q); }).join("")
        : '<p class="tcb-empty">No articles match “' + esc(q) + '”. Try a different word.</p>';
      status.textContent = q
        ? items.length + (items.length === 1 ? " article" : " articles") + " found for “" + q + "”"
        : "Showing " + visible.length + " of " + items.length + " articles";
      more.hidden = items.length <= state.shown;
      if (typeof focusFrom === "number") {
        var link = grid.querySelectorAll(".tcb-card h3 a")[focusFrom];
        if (link) link.focus();
      }
    }

    var t;
    search.addEventListener("input", function () {
      clearTimeout(t);
      t = setTimeout(function () { state.q = search.value; state.shown = PAGE; render(); }, 120);
    });
    search.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { search.value = ""; state.q = ""; state.shown = PAGE; render(); }
    });
    $all(".tcb-sort button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.order = b.getAttribute("data-order");
        state.shown = PAGE;
        $all(".tcb-sort button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        render();
      });
    });
    more.addEventListener("click", function () {
      var from = state.shown;
      state.shown += PAGE;
      render(from);
    });
    render();
  }

  /* =========================================================
     Article pages
     ========================================================= */
  function initArticle() {
    var body = $(".tcb-body");
    if (!body) return;
    var id = document.body.getAttribute("data-post");
    var post = POSTS.filter(function (p) { return p.id === id; })[0];
    var shareUrl = post ? post.live : location.href;
    var shareTitle = post ? post.title : document.title;

    /* ---- Share bars ---- */
    var enc = encodeURIComponent;
    var links = [
      { cls: "is-whatsapp", icon: "fa-brands fa-whatsapp", label: "Share on WhatsApp", href: "https://api.whatsapp.com/send?text=" + enc(shareTitle + " " + shareUrl) },
      { cls: "is-linkedin", icon: "fa-brands fa-linkedin-in", label: "Share on LinkedIn", href: "https://www.linkedin.com/sharing/share-offsite/?url=" + enc(shareUrl) },
      { cls: "is-facebook", icon: "fa-brands fa-facebook-f", label: "Share on Facebook", href: "https://www.facebook.com/sharer/sharer.php?u=" + enc(shareUrl) },
      { cls: "is-x", icon: "fa-brands fa-x-twitter", label: "Share on X", href: "https://twitter.com/intent/tweet?text=" + enc(shareTitle) + "&url=" + enc(shareUrl) },
      { cls: "is-email", icon: "fa-solid fa-envelope", label: "Share by email", href: "mailto:?subject=" + enc(shareTitle) + "&body=" + enc(shareTitle + "\n\n" + shareUrl) }
    ];
    $all("[data-share]").forEach(function (bar) {
      var html = '<span class="tcb-share-label">Share:</span>';
      links.forEach(function (l) {
        var ext = l.href.indexOf("mailto:") === 0 ? "" : ' target="_blank" rel="noopener noreferrer"';
        html += '<a class="' + l.cls + '" href="' + esc(l.href) + '"' + ext + ' aria-label="' + l.label + '" title="' + l.label + '"><i class="' + l.icon + '" aria-hidden="true"></i></a>';
      });
      html += '<button type="button" class="is-copy" data-action="copy" aria-label="Copy link" title="Copy link"><i class="fa-solid fa-link" aria-hidden="true"></i></button>';
      html += '<button type="button" class="is-print" data-action="print" aria-label="Print this article" title="Print"><i class="fa-solid fa-print" aria-hidden="true"></i></button>';
      bar.innerHTML = html;
    });

    var toast = document.createElement("div");
    toast.className = "tcb-toast"; toast.setAttribute("role", "status"); toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
    var toastT;
    function showToast(msg) {
      toast.textContent = msg; toast.classList.add("is-on");
      clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("is-on"); }, 2200);
    }
    function fallbackCopy(text) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      showToast(ok ? "Link copied" : "Couldn’t copy — " + text);
    }
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-action]") : null;
      if (!btn) return;
      if (btn.getAttribute("data-action") === "print") { window.print(); }
      if (btn.getAttribute("data-action") === "copy") {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(shareUrl).then(function () { showToast("Link copied"); }, function () { fallbackCopy(shareUrl); });
        } else { fallbackCopy(shareUrl); }
      }
    });

    /* ---- Print: expand FAQs so answers are on paper ---- */
    var reopened = [];
    window.addEventListener("beforeprint", function () {
      reopened = $all("details:not([open])", body);
      reopened.forEach(function (d) { d.setAttribute("open", ""); });
    });
    window.addEventListener("afterprint", function () {
      reopened.forEach(function (d) { d.removeAttribute("open"); });
      reopened = [];
    });

    /* ---- "In this article" ---- */
    var heads = $all("h2[id], h3[id][data-toc]", body);
    function tocHTML() {
      var html = "<ol>", open = false;
      heads.forEach(function (h) {
        var sub = h.getAttribute("data-toc") === "sub";
        var label = h.getAttribute("data-toc-label") || h.textContent.replace(/\s+/g, " ").trim();
        var a = '<li><a href="#' + h.id + '" data-target="' + h.id + '">' + esc(label) + "</a>";
        if (sub && !open) { html = html.replace(/<\/li>$/, ""); html += "<ol>" + a + "</li>"; open = true; }
        else if (sub) { html += a + "</li>"; }
        else { if (open) { html += "</ol></li>"; open = false; } html += a + "</li>"; }
      });
      if (open) html += "</ol></li>";
      return html + "</ol>";
    }
    $all("[data-toc-list]").forEach(function (el) { el.innerHTML = tocHTML(); });
    var tocLinks = $all("[data-toc-list] a");
    tocLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        var d = a.closest("details"); if (d) d.removeAttribute("open");
      });
    });

    /* ---- Progress + active section ---- */
    var bar = $(".tcb-progress span"), barWrap = $(".tcb-progress"), start = $(".tcb-article-head");
    var ticking = false;
    function update() {
      ticking = false;
      var sy = window.scrollY || window.pageYOffset, vh = window.innerHeight;
      var top = start.getBoundingClientRect().top + sy;
      var end = body.getBoundingClientRect().bottom + sy - vh;
      var p = end > top ? Math.min(1, Math.max(0, (sy - top) / (end - top))) : 1;
      bar.style.width = (p * 100).toFixed(2) + "%";
      barWrap.setAttribute("aria-valuenow", String(Math.round(p * 100)));

      var current = null;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= 140) current = heads[i]; else break;
      }
      if (body.getBoundingClientRect().bottom < vh * 0.6) current = heads[heads.length - 1];
      tocLinks.forEach(function (a) {
        var on = !!current && a.getAttribute("data-target") === current.id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    }
    // update() is cheap (a few getBoundingClientRect calls), so run it directly on scroll.
    function onScroll() { update(); }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", function () { setTimeout(update, 50); });
    window.addEventListener("load", function () { update(); setTimeout(update, 300); });
    update();

    /* ---- Previous / Next (date order) + Continue reading ---- */
    var idx = POSTS.indexOf(post);
    var pn = $("#tcb-pn");
    if (pn && post) {
      var older = POSTS[idx + 1], newer = POSTS[idx - 1];
      function pnLink(p, kind) {
        if (!p) return '<span class="is-empty ' + (kind === "next" ? "is-next" : "") + '" aria-hidden="true"></span>';
        return '<a class="' + (kind === "next" ? "is-next" : "is-prev") + '" href="' + esc(p.url) + '" rel="' + kind + '">' +
          '<img src="' + esc(p.thumb || p.img) + '" alt="" loading="lazy">' +
          '<span><small>' + (kind === "next" ? 'Next article <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>' : '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Previous article') + '</small>' +
          '<strong>' + esc(p.title) + '</strong><span class="tcb-pn-date">' + esc(p.date) + '</span></span></a>';
      }
      pn.innerHTML = pnLink(older, "prev") + pnLink(newer, "next");
    }
    var cont = $("#tcb-continue-grid");
    if (cont) {
      cont.innerHTML = POSTS.filter(function (p) { return p !== post; }).slice(0, 3).map(function (p) { return cardHTML(p, ""); }).join("");
    }
  }

  /* =========================================================
     Placeholder page
     ========================================================= */
  function initPlaceholder() {
    var slot = $("#tcb-soon-post");
    if (!slot) return;
    var id = new URLSearchParams(location.search).get("post");
    var p = POSTS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    document.title = p.title + " | Tata ClassEdge (prototype)";
    slot.innerHTML =
      '<article class="tcb-card">' +
        '<span class="tcb-card-media"><img src="' + esc(p.thumb || p.img) + '" alt="" width="768" height="432"></span>' +
        '<div class="tcb-card-body"><span class="tcb-card-date">' + esc(p.date) + '</span><h3>' + esc(p.title) + '</h3></div>' +
      '</article>';
    var live = $("#tcb-soon-live");
    if (live) { live.href = p.live; live.hidden = false; }
  }

  function boot() { initHome(); initArticle(); initPlaceholder(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
