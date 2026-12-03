/* ============================================================
   MathVerse — lesson.js
   Renders one concept lesson from its embedded JSON (#lesson-data):
   the full 12-part structure (definition → mastery checklist),
   interactive visualization, quiz, personal notes, prev/next.
   ============================================================ */
(function () {
  "use strict";

  function parseData() {
    var node = document.getElementById("lesson-data");
    if (!node) return null;
    try { return JSON.parse(node.textContent); } catch (e) { return null; }
  }

  var SECTIONS = [
    ["definition", "What is it?", "brain"],
    ["why", "Why does it exist?", "target"],
    ["when", "When is it used?", "clock"],
    ["how", "How does it work?", "play"],
    ["math", "The mathematics", "calc"],
    ["params", "Parameters, symbols & outputs", "layers"],
    ["examples", "Worked examples", "book"],
    ["mistakes", "Common mistakes", "warn"],
    ["edge", "Edge cases & limitations", "info"],
    ["related", "Related concepts", "graph"],
    ["notes", "Your personal notes", "note"],
    ["mastery", "Mastery checklist", "check"]
  ];

  function sectionShell(idx, anchor) {
    var s = SECTIONS[idx];
    var el = document.createElement("section");
    el.className = "lsec";
    el.id = "sec-" + anchor;
    el.innerHTML = '<div class="lsec-head"><span class="n">' + String(idx + 1).padStart(2, "0") + "</span><h2>" + s[1] + "</h2></div>";
    var body = document.createElement("div");
    body.className = "lsec-body";
    el.appendChild(body);
    return { root: el, body: body, icon: s[2] };
  }

  function render(root, data) {
    var topicColor = MVU.topicColors[(data.topicId || "").slice(-2)] || "#d4af37";
    document.documentElement.style.setProperty("--tacc", topicColor);
    document.documentElement.style.setProperty("--tsoft", MVU.rgba(topicColor, 0.16));

    /* ---------- hero ---------- */
    var hero = MVU.qs("#lesson-hero");
    var bookmarked = MVStorage.isBookmarked(data.key);
    hero.innerHTML =
      '<div class="top-row">' +
      '<span class="badge" style="background:' + MVU.rgba(topicColor, 0.14) + ";color:" + topicColor + ";border-color:" + MVU.rgba(topicColor, 0.4) + '">' + MVU.esc(data.topicShort) + " · Concept " + data.n + "</span>" +
      '<span class="badge">' + "≈ " + data.minutes + " min</span>" +
      (data.viz ? '<span class="badge cyan">' + MVU.icon("cube", 12) + " Interactive visualization</span>" : "") +
      '<button class="btn btn-ghost btn-sm bookmark-btn" id="bookmark-btn">' + MVU.icon("bookmark", 14) + (bookmarked ? " Bookmarked" : " Bookmark") + "</button>" +
      "</div>" +
      "<h1>" + MVU.esc(data.title) + "</h1>" +
      '<p class="summary">' + data.summary + "</p>";

    var bmBtn = document.getElementById("bookmark-btn");
    bmBtn.addEventListener("click", function () {
      var now = MVStorage.toggleBookmark(data.key);
      bmBtn.innerHTML = MVU.icon("bookmark", 14) + (now ? " Bookmarked" : " Bookmark");
    });

    /* ---------- breadcrumbs & toc ---------- */
    MVNav.crumbs([
      { label: data.topicShort, href: "../index.html" },
      { label: data.title }
    ]);

    var toc = MVU.qs("#lesson-toc");
    toc.innerHTML = '<p class="toc-title">Lesson contents</p>' + SECTIONS.map(function (s, i) {
      return '<a href="#sec-' + s[0] + '">' + String(i + 1).padStart(2, "0") + " · " + s[1] + "</a>";
    }).join("") + (data.quiz && data.quiz.length ? '<a href="#sec-quiz">QZ · Knowledge check</a>' : "") + (data.viz ? '<a href="#sec-viz">VZ · Visualization</a>' : "");

    /* ---------- sections ---------- */
    var body = MVU.qs("#lesson-body");
    body.innerHTML = "";

    // 1 definition (+analogy)
    var s1 = sectionShell(0, "definition");
    s1.body.innerHTML = "<p>" + data.definition + "</p>" +
      (data.analogy ? '<div class="callout analogy"><div class="co-title">' + MVU.icon("spark", 13) + " Everyday analogy</div>" + data.analogy + "</div>" : "");
    body.appendChild(s1.root);

    // 2 why
    var s2 = sectionShell(1, "why");
    s2.body.innerHTML = "<p>" + data.why + "</p>";
    body.appendChild(s2.root);

    // 3 when + applications
    var s3 = sectionShell(2, "when");
    var appsHtml = "";
    if (data.applications && data.applications.length) {
      appsHtml = '<ul class="mv-app-list">' + data.applications.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ul>";
    }
    s3.body.innerHTML = "<p>" + data.when + "</p>" + appsHtml;
    body.appendChild(s3.root);

    // 4 how (steps)
    var s4 = sectionShell(3, "how");
    s4.body.innerHTML = '<ol class="how-steps">' + data.how.map(function (h) { return "<li>" + h + "</li>"; }).join("") + "</ol>";
    body.appendChild(s4.root);

    // visualization between how & math
    if (data.viz) {
      var vsec = document.createElement("section");
      vsec.className = "lsec";
      vsec.id = "sec-viz";
      vsec.innerHTML =
        '<div class="lsec-head"><span class="n" style="background:rgba(168, 164, 155,0.12);color:var(--acc-cyan);border-color:rgba(168, 164, 155,0.35)">' + MVU.icon("cube", 16) + "</span><h2>Interactive visualization</h2></div>" +
        '<div class="viz-box" data-viz="' + data.viz + '"' + (data.viz_params ? ' data-params=\'' + JSON.stringify(data.viz_params).replace(/'/g, "&#39;") + "'" : "") + "></div>" +
        '<p class="muted">Drag to rotate, scroll or pinch to zoom where 3D is shown. Every control updates the mathematics in real time.</p>';
      body.appendChild(vsec);
    }

    // 5 math (formula cards)
    var s5 = sectionShell(4, "math");
    s5.body.innerHTML = data.math.map(function (m) {
      return '<div class="formula-card"><div class="fx">' + m.f + '</div><div class="ex">' + m.e + "</div></div>";
    }).join("");
    body.appendChild(s5.root);

    // 6 params
    var s6 = sectionShell(5, "params");
    if (data.params && data.params.length) {
      s6.body.innerHTML = '<div class="table-wrap"><table class="ptable"><thead><tr><th>Symbol / parameter</th><th>Meaning</th></tr></thead><tbody>' +
        data.params.map(function (p) { return "<tr><td>" + p[0] + "</td><td>" + p[1] + "</td></tr>"; }).join("") + "</tbody></table></div>";
    } else {
      s6.body.innerHTML = "<p>This concept has no additional parameters.</p>";
    }
    body.appendChild(s6.root);

    // 7 examples with reveal solutions
    var s7 = sectionShell(6, "examples");
    s7.body.innerHTML = data.examples.map(function (ex, i) {
      var lvl = ["Beginner", "Intermediate", "Practical"][i % 3];
      return '<div class="ex-card"><div class="ex-head"><span class="badge ' + ["green", "cyan", "violet"][i % 3] + '">' + lvl + ' level</span></div>' +
        '<div class="ex-body"><div class="ex-q">' + ex.q + '</div>' +
        '<button type="button" class="ex-solution-toggle">Show solution ' + MVU.icon("chevron", 13) + "</button>" +
        '<div class="ex-solution"><div class="sol-title">Step-by-step solution</div>' + ex.a + "</div></div></div>";
    }).join("");
    MVU.qsa(".ex-solution-toggle", s7.body).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sol = btn.nextElementSibling;
        var open = sol.classList.toggle("open");
        btn.innerHTML = (open ? "Hide solution " : "Show solution ") + MVU.icon("chevron", 13);
      });
    });
    body.appendChild(s7.root);

    // 8 mistakes
    var s8 = sectionShell(7, "mistakes");
    s8.body.innerHTML = '<div class="mistake-grid">' + data.mistakes.map(function (m) {
      return '<div class="mistake-card"><div class="wrong"><div class="tag">✗ COMMON MISTAKE</div>' + m.w + '</div><div class="right"><div class="tag">✓ CORRECT UNDERSTANDING</div>' + m.r + "</div></div>";
    }).join("") + "</div>";
    body.appendChild(s8.root);

    // 9 edge cases
    var s9 = sectionShell(8, "edge");
    s9.body.innerHTML = "<ul>" + data.edge.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul>";
    body.appendChild(s9.root);

    // 10 related
    var s10 = sectionShell(9, "related");
    var idx = window.MV_INDEX || [];
    var html = "";
    (data.related || []).forEach(function (k) {
      var item = null;
      for (var i = 0; i < idx.length; i++) if (idx[i].key === k) { item = idx[i]; break; }
      if (!item) return;
      var tcol = MVU.topicColors[(item.topicId || "").slice(-2)] || "#d4af37";
      html += '<a class="chip" href="' + item.file + '"><span class="t" style="color:' + tcol + ';font-weight:800">' + MVU.esc(item.topicShort) + "</span>" + MVU.esc(item.title) + "</a>";
    });
    s10.body.innerHTML = html || '<p class="muted">This is a starting point of the curriculum — continue to the next lesson.</p>';
    body.appendChild(s10.root);

    // 11 notes
    var s11 = sectionShell(10, "notes");
    s11.body.innerHTML =
      '<textarea class="notes-area" id="notes-area" placeholder="Write your own notes, mnemonics or questions here. They are saved in your browser only."></textarea>' +
      '<div class="notes-foot"><button type="button" class="btn btn-primary btn-sm" id="notes-save">' + MVU.icon("note", 14) + " Save notes</button>" +
      '<span class="notes-status" id="notes-status"></span></div>';
    body.appendChild(s11.root);
    var ta = document.getElementById("notes-area");
    ta.value = MVStorage.getNotes(data.key);
    document.getElementById("notes-save").addEventListener("click", function () {
      MVStorage.setNotes(data.key, ta.value);
      var st = document.getElementById("notes-status");
      st.textContent = "Saved ✓ at " + new Date().toLocaleTimeString();
      setTimeout(function () { st.textContent = ""; }, 2600);
    });
    ta.addEventListener("input", MVU.debounce(function () {
      MVStorage.setNotes(data.key, ta.value);
    }, 1200));

    // 12 mastery checklist
    var s12 = sectionShell(11, "mastery");
    var saved = MVStorage.getChecklist(data.key);
    while (saved.length < data.checklist.length) saved.push(false);
    s12.body.innerHTML =
      '<div class="mastery-meter"><div class="pbar thin"><div style="width:0%"></div></div><span class="muted mono" id="mastery-count"></span></div>' +
      '<ul class="check-list">' + data.checklist.map(function (c, i) {
        return '<li class="check-item"><input type="checkbox" id="mc-' + i + '" ' + (saved[i] ? "checked" : "") + '><span class="box">✓</span><span class="txt">' + c + "</span></li>";
      }).join("") + "</ul>" +
      '<div class="complete-stamp" id="complete-stamp">' + MVU.icon("check", 18) + "<span>Concept mastered — marked complete in your progress.</span></div>";
    body.appendChild(s12.root);

    function updateMastery() {
      var boxes = MVU.qsa(".check-item input", s12.body);
      var states = boxes.map(function (b) { return b.checked; });
      var done = states.filter(Boolean).length;
      MVU.qs("#mastery-count").textContent = done + " / " + states.length;
      MVU.qs(".mastery-meter .pbar > div").style.width = MVU.pct(done, states.length) + "%";
      MVStorage.setChecklist(data.key, states);
      var complete = done === states.length;
      document.getElementById("complete-stamp").classList.toggle("show", complete);
      window.dispatchEvent(new CustomEvent("mv-progress-changed"));
    }
    MVU.qsa(".check-item", s12.body).forEach(function (li) {
      li.addEventListener("click", function (e) {
        if (e.target.tagName !== "INPUT") {
          var cb = li.querySelector("input");
          cb.checked = !cb.checked;
        }
        updateMastery();
      });
    });
    updateMastery();

    /* ---------- quiz ---------- */
    if (data.quiz && data.quiz.length) {
      var qsec = document.createElement("section");
      qsec.className = "lsec";
      qsec.id = "sec-quiz";
      qsec.innerHTML = '<div class="lsec-head"><span class="n" style="background:rgba(226, 194, 92,0.12);color:var(--acc-violet);border-color:rgba(226, 194, 92,0.35)">QZ</span><h2>Knowledge check — quiz</h2></div>' +
        '<p class="muted">Answer every question. Feedback and a full solution appear immediately; your best score is stored locally.</p><div id="quiz-root"></div>';
      body.appendChild(qsec);
      MVQuiz.init(document.getElementById("quiz-root"), data.key, data.quiz, topicColor);
    }

    /* ---------- prev / next ---------- */
    var pager = MVU.qs("#lesson-pager");
    var prevHtml = '<div class="pager-card ' + (data.prev ? "" : "disabled") + '"><span class="dir">' + MVU.icon("arrowL", 13) + " Previous</span><span class=\"p-title\">" + (data.prev ? MVU.esc(data.prev.title) : "This is the first lesson") + "</span></div>";
    var nextHtml = '<div class="pager-card next ' + (data.next ? "" : "disabled") + '"><span class="dir">Next ' + MVU.icon("arrowR", 13) + '</span><span class="p-title">' + (data.next ? MVU.esc(data.next.title) : "You finished the topic!") + "</span></div>";
    pager.innerHTML = (data.prev ? '<a class="pager-card" href="' + data.prev.file + '"><span class="dir">' + MVU.icon("arrowL", 13) + " Previous</span><span class=\"p-title\">" + MVU.esc(data.prev.title) + "</span></a>" : prevHtml) +
      (data.next ? '<a class="pager-card next" href="' + data.next.file + '"><span class="dir">Next ' + MVU.icon("arrowR", 13) + '</span><span class="p-title">' + MVU.esc(data.next.title) + "</span></a>" : nextHtml);

    /* ---------- track visit ---------- */
    MVStorage.trackVisit(data.key);

    /* ---------- math + viz ---------- */
    MVU.renderMath(document.body);
    window.MathVerseViz.mount(document.body);

    /* ---------- toc scroll spy ---------- */
    var links = MVU.qsa("#lesson-toc a");
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("active"); });
          var i = targets.indexOf(en.target);
          if (i >= 0) links[i].classList.add("active");
        }
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    targets.forEach(function (t) { if (t) io.observe(t); });
  }

  window.MVLesson = { init: function () {
    var data = parseData();
    if (!data) {
      document.getElementById("lesson-body").innerHTML = '<div class="callout danger"><div class="co-title">Lesson data missing</div>This lesson could not load its content.</div>';
      return;
    }
    render(document.body, data);
  } };
})();
