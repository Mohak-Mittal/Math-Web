/* ============================================================
   MathVerse — navigation.js
   Header, footer, breadcrumbs, mobile drawer, topics dropdown.
   All shared chrome is rendered here so no page duplicates it.
   ============================================================ */
(function () {
  "use strict";

  function topics() { return ((window.CURRICULUM || {}).topics) || []; }

  function topicHref(topicId) {
    var t = topics().filter(function (x) { return x.id === topicId; })[0];
    return t ? t.dir + "/index.html" : "index.html";
  }

  function pctRing(pct) {
    var p = Math.max(0, Math.min(100, pct || 0));
    return '<span class="mv-ring" style="--pct:' + p + '" title="Overall progress: ' + p + '%">' +
      '<svg viewBox="0 0 34 34" width="34" height="34"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#d4af37"/><stop offset="1" stop-color="#a8a49b"/></linearGradient></defs>' +
      '<circle class="bgc" cx="17" cy="17" r="14"/><circle class="fgc" cx="17" cy="17" r="14"/></svg>' +
      '<span class="pct-label">' + p + "</span></span>";
  }

  function header() {
    var root = document.getElementById("app-header");
    if (!root) return;
    var page = document.body.getAttribute("data-page") || "";
    var o = window.MVProgress ? window.MVProgress.overall() : { pct: 0 };
    var items = topics().map(function (t) {
      return '<a href="' + t.dir + '/index.html" class="' + (page === "topic" && document.body.getAttribute("data-topic") === t.id ? "active" : "") + '">' +
        '<span class="dot" style="background:' + (window.MVU.topicColors[t.id.slice(-2)] || "#d4af37") + '"></span>' + window.MVU.esc(t.short || t.title) + "</a>";
    }).join("");

    root.innerHTML =
      '<div class="mv-header-inner">' +
      '<a class="mv-brand" href="' + rootHome() + '"><span class="logo-dot">M</span><span>MathVerse<small>Visual math lab</small></span></a>' +
      '<nav class="mv-nav" aria-label="Topics">' +
      '<a href="' + rootHome() + '" class="' + (page === "home" ? "active" : "") + '">' + MVU.icon("home", 15) + ' Home</a>' +
      '<div class="mv-dropdown" id="topics-dd"><button type="button" class="mv-navitem">' + MVU.icon("layers", 15) + ' Topics ' + MVU.icon("chevron", 13) + "</button>" +
      '<div class="mv-dropdown-menu">' + topics().map(function (t) {
        var st = window.MVProgress ? window.MVProgress.topicStats(t.id) : { done: 0, total: 0 };
        return '<a class="mv-dropdown-item" href="' + t.dir + '/index.html"><span class="dot" style="background:' + (window.MVU.topicColors[t.id.slice(-2)] || "#d4af37") + '"></span>' +
          window.MVU.esc(t.title) + '<span class="cnt">' + st.done + "/" + st.total + "</span></a>";
      }).join("") + "</div></div>" +
      '<a href="' + rootHome() + '#roadmap" class="' + (page === "roadmap" ? "active" : "") + '">Roadmap</a>' +
      "</nav>" +
      '<div class="mv-header-right">' +
      '<div class="mv-search" style="max-width:300px"><span class="s-ico">' + MVU.icon("search", 15) + '</span><input id="global-search" type="search" placeholder="Search concepts…  ( / )" autocomplete="off" aria-label="Search concepts"><div class="mv-search-results" id="search-results"></div></div>' +
      pctRing(o.pct) +
      '<button class="mv-iconbtn" id="theme-toggle" aria-label="Toggle theme" title="Toggle dark / light theme"></button>' +
      '<button class="mv-iconbtn mv-burger" id="burger" aria-label="Open menu">' + MVU.icon("menu") + "</button>" +
      "</div></div>" +
      '<div class="mv-drawer" id="drawer"><a href="' + rootHome() + '">Home</a><a href="' + rootHome() + '#roadmap">Learning roadmap</a>' +
      topics().map(function (t) { return '<a href="' + t.dir + '/index.html">' + window.MVU.esc(t.title) + "</a>"; }).join("") + "</div>";

    // dropdown behavior
    var dd = document.getElementById("topics-dd");
    if (dd) {
      dd.querySelector("button").addEventListener("click", function (e) {
        e.stopPropagation();
        dd.classList.toggle("open");
      });
      document.addEventListener("click", function () { dd.classList.remove("open"); });
    }
    // burger
    var burger = document.getElementById("burger");
    var drawer = document.getElementById("drawer");
    if (burger && drawer) {
      burger.addEventListener("click", function () { drawer.classList.toggle("open"); });
      drawer.addEventListener("click", function (e) { if (e.target.tagName === "A") drawer.classList.remove("open"); });
    }
    // theme button
    if (window.MVTheme) window.MVTheme.init();
    // search
    if (window.MVSearch) window.MVSearch.bindHeader();
  }

  function rootHome() {
    // pages live at different depths; compute relative path back to project root
    var depth = Number(document.body.getAttribute("data-depth") || 0);
    if (depth === 0) return "index.html";
    return new Array(depth + 1).join("../") + "index.html";
  }

  function footer() {
    var root = document.getElementById("app-footer");
    if (!root) return;
    root.innerHTML =
      '<div class="mv-footer"><div class="mv-footer-inner">' +
      '<div><a class="mv-brand" href="' + rootHome() + '"><span class="logo-dot">M</span><span>MathVerse<small>Visual math lab</small></span></a>' +
      '<p class="tagline" style="margin-top:12px">' + ((window.CURRICULUM && window.CURRICULUM.tagline) || "Understand Mathematics. Visualize Everything. Build Intelligence.") + "</p>" +
      '<p class="muted">Level 01 — Mathematical Foundations for AI, Machine Learning &amp; Data Science.<br>All progress is stored locally in your browser.</p></div>' +
      '<div><h4>Curriculum</h4>' + topics().slice(0, 5).map(function (t) { return '<a href="' + t.dir + '/index.html">' + window.MVU.esc(t.title) + "</a>"; }).join("") + "</div>" +
      '<div><h4>More</h4>' + topics().slice(5).map(function (t) { return '<a href="' + t.dir + '/index.html">' + window.MVU.esc(t.title) + "</a>"; }).join("") +
      '<a href="' + rootHome() + '#roadmap">Learning roadmap</a><a href="' + rootHome() + '#stats">Your statistics</a></div>' +
      "</div>" +
      '<div class="mv-footer-bottom">MathVerse — built for learners who want to <i>see</i> mathematics. Works fully offline.</div></div>';
  }

  function crumbs(items) {
    var root = document.getElementById("breadcrumbs");
    if (!root) return;
    var html = '<a href="' + rootHome() + '">Home</a>';
    items.forEach(function (it) {
      html += '<span class="sep">/</span>';
      if (it.href) html += '<a href="' + it.href + '">' + window.MVU.esc(it.label) + "</a>";
      else html += '<span class="here">' + window.MVU.esc(it.label) + "</span>";
    });
    root.innerHTML = html;
    root.classList.add("mv-crumbs");
  }

  window.MVNav = {
    render: function () { header(); footer(); },
    crumbs: crumbs,
    topicHref: topicHref,
    rootHome: rootHome
  };
})();
