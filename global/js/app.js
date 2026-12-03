/* ============================================================
   MathVerse — app.js
   Page entry point. Renders shared chrome, then dispatches by
   body[data-page]: home | topic | exercises (lesson pages are
   handled by lesson.js). Refreshes progress UI on change.
   ============================================================ */
(function () {
  "use strict";

  function tcol(topicId) { return MVU.topicColors[(topicId || "").slice(-2)] || "#d4af37"; }

  /* ================= HOME ================= */
  function initHome() {
    var topics = (window.CURRICULUM || { topics: [] }).topics;
    var overall = MVProgress.overall();

    /* hero stats line */
    var hs = document.getElementById("hero-stats");
    if (hs) {
      hs.innerHTML = topics.map(function (t) {
        return '<span class="badge" style="background:' + MVU.rgba(tcol(t.id), 0.13) + ";color:" + tcol(t.id) + ';border-color:' + MVU.rgba(tcol(t.id), 0.35) + '">' + MVU.esc(t.short) + "</span>";
      }).join("") + '<span class="badge">' + overall.total + " concepts</span>";
    }

    /* hero 3D background — subtle rotating math wireframes */
    var hc = document.getElementById("hero-canvas");
    if (hc && window.THREE) {
      var T = window.THREE;
      var renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(hc.clientWidth, hc.clientHeight);
      hc.appendChild(renderer.domElement);
      var scene = new T.Scene();
      var cam = new T.PerspectiveCamera(55, hc.clientWidth / hc.clientHeight, 0.1, 100);
      cam.position.set(0, 0, 13);
      var g1 = new T.Mesh(new T.TorusKnotGeometry(3.1, 0.9, 110, 18), new T.MeshBasicMaterial({ color: 0xd4af37, wireframe: true, transparent: true, opacity: 0.34 }));
      var g2 = new T.Mesh(new T.IcosahedronGeometry(2.0, 1), new T.MeshBasicMaterial({ color: 0xe8c96a, wireframe: true, transparent: true, opacity: 0.3 }));
      var g3 = new T.Mesh(new T.TorusGeometry(4.6, 0.02, 8, 90), new T.MeshBasicMaterial({ color: 0xa8a49b, transparent: true, opacity: 0.5 }));
      g2.position.set(6.4, 1.6, -2);
      g3.rotation.x = Math.PI / 2.4;
      scene.add(g1, g2, g3);
      (function animate() {
        if (!document.body.contains(renderer.domElement)) return;
        requestAnimationFrame(animate);
        g1.rotation.x += 0.0022; g1.rotation.y += 0.0028;
        g2.rotation.x -= 0.0035; g2.rotation.y += 0.004;
        g3.rotation.z += 0.0016;
        renderer.render(scene, cam);
      })();
      window.addEventListener("resize", function () {
        if (!hc.clientWidth) return;
        renderer.setSize(hc.clientWidth, hc.clientHeight);
        cam.aspect = hc.clientWidth / hc.clientHeight;
        cam.updateProjectionMatrix();
      });
    }

    /* continue learning */
    var cont = document.getElementById("continue-slot");
    if (cont) {
      var key = MVProgress.continueTarget();
      if (key) {
        var item = MVProgress.lookup(key);
        var rec = MVStorage.rec(key);
        var href = item ? item.file : "index.html";
        var donePct = 0;
        if (rec.checklist && rec.checklist.length) donePct = MVU.pct(rec.checklist.filter(Boolean).length, rec.checklist.length);
        cont.innerHTML =
          '<div class="cc-txt"><div class="muted" style="text-transform:uppercase;letter-spacing:0.14em;font-size:0.66rem;font-weight:800">Continue learning</div>' +
          '<h3 style="margin:4px 0">' + MVU.esc(item ? item.title : "Start today") + "</h3>" +
          '<div class="muted">' + (item ? MVU.esc(item.topicTitle) + " · Concept " + item.n + (donePct ? " · lesson " + donePct + "% checked" : "") : "") + "</div>" +
          '<div class="pbar thin mt-2" style="max-width:420px"><div style="width:' + donePct + '%"></div></div></div>' +
          '<a class="btn btn-primary" href="' + href + '">' + MVU.icon("play", 14) + " " + (donePct ? "Resume lesson" : "Start lesson") + "</a>";
      } else {
        cont.innerHTML = '<div class="cc-txt"><h3>All concepts mastered — extraordinary! 🏆</h3><div class="muted">Review your notes or revisit any visualization.</div></div>';
      }
    }

    /* subject cards */
    var grid = document.getElementById("subject-grid");
    var icons = { "01": "cube", "02": "wave", "03": "dice", "04": "bell", "05": "chart", "06": "zap", "07": "target", "08": "graph", "09": "orbit" };
    grid.innerHTML = topics.map(function (t, i) {
      var st = MVProgress.topicStats(t.id);
      var sched = t.status === "scheduled";
      var c = tcol(t.id);
      var meta = sched ? ((t.plannedCount || 0) + " concepts planned") : (st.total + " concepts · " + st.pct + "% complete");
      return '<a class="subject-card anim-in d' + ((i % 6) + 1) + ' reveal" style="--sc:' + c + '" href="' + t.dir + '/index.html">' +
        '<div class="icon">' + MVU.icon(icons[t.id] || "cube", 22) + "</div>" +
        '<div class="num">' + MVU.esc(t.label) + (sched ? ' <span class="badge amber" style="margin-left:6px">Coming soon</span>' : "") + "</div>" +
        "<h3>" + MVU.esc(t.title) + "</h3>" +
        '<div class="desc">' + MVU.esc(t.description) + "</div>" +
        '<div class="pbar thin"><div style="width:' + st.pct + '%"></div></div>' +
        '<div class="row"><span class="meta">' + meta + '</span><span class="meta">' + MVU.icon("arrowR", 14) + "</span></div>" +
        "</a>";
    }).join("");

    /* roadmap */
    var rm = document.getElementById("roadmap-list");
    rm.innerHTML = topics.map(function (t, i) {
      var st = MVProgress.topicStats(t.id);
      var sched = t.status === "scheduled";
      var label = sched ? "Preview" : st.done === 0 ? "Start" : st.done === st.total ? "Review" : "Continue";
      var meta = sched ? ((t.plannedCount || 0) + " concepts planned — lessons in build")
        : (st.total + " concepts · " + st.done + " mastered" + (st.quizAvg ? " · avg quiz " + st.quizAvg + "%" : ""));
      return '<div class="rm-step" data-n="' + (i + 1) + '" style="--sc:' + tcol(t.id) + '">' +
        '<div class="card hover rm-card">' +
        '<div class="info"><h3>' + MVU.esc(t.title) + (sched ? ' <span class="badge amber" style="vertical-align:middle;margin-left:8px">Scheduled</span>' : "") + '</h3><div class="meta">' + meta + "</div></div>" +
        '<div class="pwrap"><div class="pbar thin"><div style="width:' + st.pct + '%"></div></div><div class="prog-label"><span>' + st.pct + "%</span><span>" + st.done + "/" + st.total + "</span></div></div>" +
        '<a class="btn btn-ghost btn-sm" href="' + t.dir + '/index.html">' + label + " " + MVU.icon("arrowR", 13) + "</a></div></div>";
    }).join("");

    /* stats */
    var stg = document.getElementById("stat-grid");
    var o = MVProgress.overall();
    stg.innerHTML = [
      [o.done + " / " + o.total, "Concepts mastered"],
      [o.quizTaken, "Quizzes attempted"],
      [o.quizAvg + "%", "Average quiz score"],
      [o.streak + " 🔥", "Day learning streak"],
      [o.notes, "Concepts with notes"],
      [o.bookmarks, "Bookmarked lessons"],
      [o.visits, "Lesson visits"],
      [o.pct + "%", "Overall progress"]
    ].map(function (p) {
      return '<div class="card stat-card reveal"><div class="v">' + p[0] + '</div><div class="k">' + p[1] + "</div></div>";
    }).join("");

    /* per-topic completion chart */
    var cv = document.getElementById("topic-progress-chart");
    if (cv && window.Chart) {
      MVChart.create(cv, {
        type: "bar",
        height: 240,
        labels: topics.map(function (t) { return t.short; }),
        datasets: [{ label: "Concepts mastered", data: topics.map(function (t) { return MVProgress.topicStats(t.id).done; }), fillA: 0.6 }],
        yTitle: "Concepts", maxXTicks: 9
      });
    }

    /* recently studied */
    var rec = document.getElementById("recent-slot");
    var recent = (MVStorage.get().recent || []).map(MVProgress.lookup).filter(Boolean);
    rec.innerHTML = recent.length ? '<div class="recent-chips">' + recent.slice(0, 8).map(function (it) {
      return '<a class="chip" href="' + it.file + '"><span class="t" style="color:' + tcol(it.topicId) + '">' + MVU.esc(it.topicShort) + "</span>" + MVU.esc(it.title) + "</a>";
    }).join("") + "</div>" : '<p class="muted">Nothing yet — open any lesson and it will appear here.</p>';

    /* bookmarks */
    var bms = document.getElementById("bookmarks-slot");
    var marks = (MVStorage.get().bookmarks || []).map(MVProgress.lookup).filter(Boolean);
    bms.innerHTML = marks.length ? '<div class="recent-chips">' + marks.map(function (it) {
      return '<a class="chip" href="' + it.file + '">' + MVU.icon("bookmark", 12) + MVU.esc(it.title) + "</a>";
    }).join("") + "</div>" : '<p class="muted">No bookmarks yet — tap “Bookmark” inside any lesson.</p>';

    /* hero search */
    var hsi = document.getElementById("hero-search-input");
    if (hsi) MVSearch.bind(hsi, document.getElementById("hero-search-results"));

    MVU.renderMath(document.body);
    MVU.reveal();
  }

  /* ================= TOPIC ================= */
  function initTopic() {
    var node = document.getElementById("topic-data");
    if (!node) return;
    var data = JSON.parse(node.textContent);
    var c = tcol(data.id);
    document.documentElement.style.setProperty("--tacc", c);
    document.documentElement.style.setProperty("--tsoft", MVU.rgba(c, 0.16));

    MVNav.crumbs([{ label: data.short, label2: true }].map(function () { return { label: "Topics" }; }).concat([{ label: data.title }]));

    /* hero */
    var st = MVProgress.topicStats(data.id);
    var sched = data.status === "scheduled";
    var nShown = data.concepts.length || (data.planned || []).length;
    var iconMap = { "01": "cube", "02": "wave", "03": "dice", "04": "bell", "05": "chart", "06": "zap", "07": "target", "08": "graph", "09": "orbit" };
    document.getElementById("topic-hero").innerHTML =
      '<div class="icon-big">' + MVU.icon(iconMap[data.id] || "cube", 30) + "</div>" +
      '<h1>' + MVU.esc(data.title) + (sched ? ' <span class="badge amber" style="vertical-align:middle;font-size:0.7rem">Scheduled</span>' : "") + "</h1>" +
      '<p class="desc">' + MVU.esc(data.description) + "</p>" +
      '<div class="topic-meta">' +
      '<span class="tm">' + MVU.icon("book", 15) + "<b>" + nShown + "</b> " + (sched ? "concepts planned" : "concepts") + "</span>" +
      '<span class="tm">' + MVU.icon("check", 15) + "<b>" + st.done + "</b> mastered</span>" +
      '<span class="tm">' + MVU.icon("target", 15) + "avg quiz <b>" + (st.quizAvg || "—") + (st.quizAvg ? "%" : "") + "</b></span>" +
      '<span class="tm">' + MVU.icon("clock", 15) + "≈ <b>" + Math.max(1, Math.round(nShown * 25 / 60)) + " h</b> total</span>" +
      "</div>" +
      '<div class="mt-3" style="max-width:480px"><div class="pbar"><div style="width:' + st.pct + '%"></div></div><div class="prog-label"><span>' + st.pct + '% complete</span><span>' + st.done + "/" + data.concepts.length + "</span></div></div>";

    var list = document.getElementById("concept-list");
    if (sched) {
      document.getElementById("topic-start").innerHTML =
        '<span class="badge amber">' + MVU.icon("clock", 13) + " Under construction — lessons for this topic arrive in the next update. Nothing here is faked: the full concept plan is listed below.</span>";
      document.getElementById("filter-chips").classList.add("hidden");
      list.innerHTML = (data.planned || []).map(function (title, i) {
        return '<div class="concept-row" style="opacity:0.8;cursor:default">' +
          '<span class="c-n">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span class="c-body"><span class="c-title">' + MVU.esc(title) + '</span><span class="c-sum">Planned lesson — being authored</span></span>' +
          '<span class="c-status"><span class="badge amber">Coming soon</span></span></div>';
      }).join("");
    } else {
    var first = data.concepts.find(function (x) { return !MVProgress.isComplete(x.key); });
    var target = first || data.concepts[0];
    document.getElementById("topic-start").innerHTML =
      '<a class="btn btn-primary" href="concepts/' + target.slug + '.html">' + MVU.icon("play", 14) + (st.done === 0 ? " Start first concept" : " Continue") + "</a>" +
      '<a class="btn btn-ghost" href="exercises/index.html">' + MVU.icon("target", 14) + " Practice hub</a>";

    /* concept list with filters */
    var filter = "all";
    function draw() {
      list.innerHTML = data.concepts.map(function (cpt, i) {
        var done = MVStorage.isComplete(cpt.key);
        var started = MVProgress.isStarted(cpt.key);
        if (filter === "todo" && done) return "";
        if (filter === "done" && !done) return "";
        var rec = MVStorage.rec(cpt.key);
        var badge = done ? '<span class="badge green">' + MVU.icon("check", 11) + " Mastered</span>"
          : started ? '<span class="badge amber">In progress</span>' : "";
        var quiz = rec.quizBest ? '<span class="mono muted">quiz ' + rec.quizBest + "%</span>" : "";
        return '<a class="concept-row" href="concepts/' + cpt.slug + '.html">' +
          '<span class="c-n">' + String(cpt.n).padStart(2, "0") + "</span>" +
          '<span class="c-body"><span class="c-title">' + MVU.esc(cpt.title) + '</span><span class="c-sum">' + MVU.esc(cpt.summary || "") + "</span></span>" +
          '<span class="c-status">' + quiz + badge + '<span class="status-dot ' + (done ? "done" : started ? "started" : "") + '"></span></span></a>';
      }).join("");
    }
    MVU.qsa(".filter-chips .chip").forEach(function (ch) {
      ch.addEventListener("click", function () {
        MVU.qsa(".filter-chips .chip").forEach(function (x) { x.classList.remove("on"); });
        ch.classList.add("on");
        filter = ch.getAttribute("data-f");
        draw();
      });
    });
    draw();
    }

    /* prev/next topic */
    var tn = document.getElementById("topic-nav-bottom");
    var topics = (window.CURRICULUM || { topics: [] }).topics;
    var i = topics.findIndex(function (t) { return t.id === data.id; });
    var prev = topics[i - 1], next = topics[i + 1];
    tn.innerHTML =
      (prev ? '<a class="pager-card" href="../' + prev.dir + '/index.html"><span class="dir">' + MVU.icon("arrowL", 13) + " Previous topic</span><span class=\"p-title\">" + MVU.esc(prev.title) + "</span></a>"
        : '<div class="pager-card disabled"><span class="dir">Previous topic</span><span class="p-title">This is the first topic</span></div>') +
      (next ? '<a class="pager-card next" href="../' + next.dir + '/index.html"><span class="dir">Next topic ' + MVU.icon("arrowR", 13) + '</span><span class="p-title">' + MVU.esc(next.title) + "</span></a>"
        : '<div class="pager-card disabled next"><span class="dir">Next topic</span><span class="p-title">This is the final topic</span></div>');

    MVU.renderMath(document.body);
    MVU.reveal();
  }

  /* ================= EXERCISES HUB ================= */
  function initExercises() {
    var node = document.getElementById("topic-data");
    if (!node) return;
    var data = JSON.parse(node.textContent);
    var c = tcol(data.id);
    document.documentElement.style.setProperty("--tacc", c);
    MVNav.crumbs([{ label: "Topics" }, { label: data.title, href: "../index.html" }, { label: "Practice hub" }]);

    var host = document.getElementById("ex-list");
    host.innerHTML = data.concepts.map(function (cpt) {
      var rec = MVStorage.rec(cpt.key);
      var attempts = rec.quizAttempts || 0;
      var best = rec.quizBest || 0;
      var badge = attempts === 0 ? '<span class="badge">Not attempted</span>'
        : best >= 80 ? '<span class="badge green">Strong</span>'
        : best >= 50 ? '<span class="badge amber">Developing</span>'
        : '<span class="badge red">Needs review</span>';
      return '<div class="ex-row"><span class="e-n">' + String(cpt.n).padStart(2, "0") + "</span>" +
        '<span class="e-title">' + MVU.esc(cpt.title) + "</span>" +
        '<span class="e-score">best <b>' + best + "%</b> · " + attempts + " attempt" + (attempts === 1 ? "" : "s") + "</span>" + badge +
        '<a class="btn btn-ghost btn-sm" href="../concepts/' + cpt.slug + '.html#sec-quiz">Practice ' + MVU.icon("arrowR", 13) + "</a></div>";
    }).join("");
  }

  /* ================= boot ================= */
  function boot() {
    MVNav.render();
    MVSearch.bindHotkey();
    var page = document.body.getAttribute("data-page");
    if (page === "home") initHome();
    else if (page === "topic") initTopic();
    else if (page === "exercises") initExercises();
    else if (page === "lesson" && window.MVLesson) window.MVLesson.init();

    window.addEventListener("mv-progress-changed", function () {
      var ring = document.querySelector(".mv-ring");
      if (ring && window.MVProgress) {
        var o = window.MVProgress.overall();
        ring.style.setProperty("--pct", o.pct);
        ring.querySelector(".pct-label").textContent = o.pct;
      }
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
