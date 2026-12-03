/* ============================================================
   MathVerse — search.js
   Global + in-page concept search over curriculum/concept-index.js
   (window.MV_INDEX). Fuzzy scoring: title prefix > title match >
   keyword match > summary match.
   ============================================================ */
(function () {
  "use strict";

  function index() { return window.MV_INDEX || []; }

  function score(q, item) {
    q = q.toLowerCase().trim();
    if (!q) return 0;
    var t = item.title.toLowerCase();
    var s = 0;
    if (t === q) s += 120;
    else if (t.indexOf(q) === 0) s += 90;
    else if (t.indexOf(q) >= 0) s += 60;
    var kws = (item.keywords || []).join(" ").toLowerCase();
    if (kws.indexOf(q) >= 0) s += 34;
    if ((item.summary || "").toLowerCase().indexOf(q) >= 0) s += 18;
    // every space-separated word must appear somewhere
    var words = q.split(/\s+/);
    var hay = (t + " " + kws + " " + (item.summary || "").toLowerCase());
    var allIn = words.every(function (w) { return hay.indexOf(w) >= 0; });
    if (!allIn && s === 0) return 0;
    return s + (allIn ? 6 : 0);
  }

  function query(q, limit) {
    var res = index().map(function (item) {
      return { item: item, sc: score(q, item) };
    }).filter(function (r) { return r.sc > 0; });
    res.sort(function (a, b) { return b.sc - a.sc || a.item.title.localeCompare(b.item.title); });
    return res.slice(0, limit || 8).map(function (r) { return r.item; });
  }

  function itemHtml(item) {
    var tcol = window.MVU.topicColors[(item.topicId || "").slice(-2)] || "#d4af37";
    return '<div class="sr-item" data-href="' + item.file + '">' +
      '<div class="t">' + window.MVU.esc(item.title) + "</div>" +
      '<div class="d"><span style="color:' + tcol + ';font-weight:700">' + window.MVU.esc(item.topicShort) + "</span> · " + window.MVU.esc(item.summary || "") + "</div></div>";
  }

  function wireBox(input, resultsBox) {
    if (!input || input.__wired) return;
    input.__wired = true;
    var sel = -1, cur = [];
    function render(list) {
      cur = list; sel = -1;
      if (!list.length) {
        resultsBox.innerHTML = '<div class="sr-empty">No matching concept found.</div>';
      } else {
        resultsBox.innerHTML = list.map(itemHtml).join("");
        Array.prototype.forEach.call(resultsBox.querySelectorAll(".sr-item"), function (el, i) {
          el.addEventListener("mousedown", function (e) {
            e.preventDefault();
            window.location.href = el.getAttribute("data-href");
          });
        });
      }
      resultsBox.classList.add("open");
    }
    input.addEventListener("input", function () {
      var q = input.value;
      if (q.trim().length < 2) { resultsBox.classList.remove("open"); return; }
      render(query(q, 9));
    });
    input.addEventListener("focus", function () {
      if (input.value.trim().length >= 2 && cur.length) resultsBox.classList.add("open");
    });
    input.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(resultsBox.querySelectorAll(".sr-item"));
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!items.length) return;
        sel = e.key === "ArrowDown" ? Math.min(sel + 1, items.length - 1) : Math.max(sel - 1, 0);
        items.forEach(function (el, i) { el.classList.toggle("sel", i === sel); });
        items[sel].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (sel >= 0 && items[sel]) window.location.href = items[sel].getAttribute("data-href");
        else if (items.length === 1) window.location.href = items[0].getAttribute("data-href");
        else if (cur.length) window.location.href = cur[0].file;
      } else if (e.key === "Escape") {
        resultsBox.classList.remove("open");
        input.blur();
      }
    });
    document.addEventListener("click", function (e) {
      if (!resultsBox.contains(e.target) && e.target !== input) resultsBox.classList.remove("open");
    });
  }

  window.MVSearch = {
    query: query,
    bindHeader: function () {
      wireBox(document.getElementById("global-search"), document.getElementById("search-results"));
    },
    bind: wireBox,
    /* "/" focuses the header search from any page */
    bindHotkey: function () {
      document.addEventListener("keydown", function (e) {
        var target = e.target || {};
        var typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
        if (e.key === "/" && !typing) {
          var inp = document.getElementById("global-search");
          if (inp) { e.preventDefault(); inp.focus(); }
        }
      });
    }
  };
})();
