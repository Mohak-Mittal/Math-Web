/* ============================================================
   MathVerse — quiz.js
   Interactive quiz engine: multiple-choice + numeric questions,
   immediate feedback, detailed solutions, retry, score tracking.
   Quiz data shape (in lesson JSON at data.quiz):
   [ { "t":"mcq", "q":"…", "o":["…","…","…","…"], "c":0, "s":"solution…" },
     { "t":"num", "q":"…", "a":12.5, "tol":0.01, "s":"solution…" } ]
   Scores are stored per concept via MVStorage.recordQuiz().
   ============================================================ */
(function () {
  "use strict";

  function letters(i) { return "ABCD"[i] || String(i + 1); }

  function init(container, conceptKey, quizData, topicColor) {
    container.innerHTML = "";
    var wrap = window.MVU.el("div", "quiz-wrap");
    container.appendChild(wrap);

    var results = quizData.map(function () { return { answered: false, correct: false }; });

    function scoreNow() {
      var c = 0, a = 0;
      results.forEach(function (r) { if (r.answered) a++; if (r.correct) c++; });
      return { correct: c, answered: a };
    }

    var foot = window.MVU.el("div", "quiz-foot");

    function refreshFoot() {
      var sc = scoreNow();
      var best = window.MVStorage.rec(conceptKey).quizBest || 0;
      var doneAll = sc.answered === quizData.length;
      var pct = Math.round((sc.correct / quizData.length) * 100);
      var verdict = "";
      if (doneAll) {
        verdict = pct >= 80 ? "Excellent — concept mastered!" : pct >= 50 ? "Good — review the solutions and try again." : "Keep going — reread the lesson and retry.";
      }
      foot.innerHTML =
        '<div class="quiz-score">Score <span class="pct">' + sc.correct + "/" + quizData.length + "</span>" +
        (doneAll ? ' <span class="mono">(' + pct + "%)</span>" : "") + "</div>" +
        '<div class="muted grow">' + verdict + (best ? " Best: " + best + "%" : "") + "</div>" +
        '<button type="button" class="btn btn-ghost btn-sm" id="quiz-retry">' + window.MVU.icon("refresh", 14) + " Retry quiz</button>";
      if (doneAll) {
        window.MVStorage.recordQuiz(conceptKey, pct);
      }
      var retry = document.getElementById("quiz-retry");
      if (retry) retry.addEventListener("click", function () { init(container, conceptKey, quizData, topicColor); });
    }

    quizData.forEach(function (q, qi) {
      var card = window.MVU.el("div", "quiz-q");
      var typeBadge = q.t === "num" ? '<span class="badge violet">Numerical</span>' : '<span class="badge cyan">Multiple choice</span>';
      card.innerHTML =
        '<div class="q-head"><span class="q-num">Q' + (qi + 1) + '</span><div class="q-text">' + q.q + '</div><span class="q-type">' + typeBadge + "</span></div>" +
        '<div class="q-body"></div>';
      var body = card.querySelector(".q-body");
      var fb = window.MVU.el("div", "q-feedback");
      fb.innerHTML = '<div class="fb-title"></div><div class="fb-sol">' + q.s + "</div>";

      if (q.t === "num") {
        var row = window.MVU.el("div", "q-numrow");
        row.innerHTML = '<input type="text" inputmode="decimal" placeholder="Your answer…" aria-label="Numeric answer">' +
          '<button type="button" class="btn btn-primary btn-sm">Check answer</button>';
        body.appendChild(row);
        var inp = row.querySelector("input");
        var btn = row.querySelector("button");
        function check() {
          if (results[qi].answered) return;
          var v = window.MVU.num(inp.value);
          if (isNaN(v)) { inp.style.borderColor = "#e0635e"; return; }
          var tol = (typeof q.tol === "number") ? q.tol : Math.max(0.001, Math.abs(q.a) * 0.01);
          var ok = Math.abs(v - q.a) <= tol;
          results[qi] = { answered: true, correct: ok };
          inp.disabled = true; btn.disabled = true;
          fb.classList.add(ok ? "good" : "bad", "show");
          fb.querySelector(".fb-title").textContent = ok ? "✓ Correct!" : "✗ Not quite — correct answer: " + window.MVU.fmt(q.a, 4);
          card.style.borderColor = ok ? "rgba(88, 185, 140,0.5)" : "rgba(224, 99, 94,0.5)";
          refreshFoot();
        }
        btn.addEventListener("click", check);
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
      } else {
        q.o.forEach(function (opt, oi) {
          var b = window.MVU.el("button", "qopt");
          b.type = "button";
          b.innerHTML = '<span class="key">' + letters(oi) + "</span><span>" + opt + "</span>";
          b.addEventListener("click", function () {
            if (results[qi].answered) return;
            var ok = oi === q.c;
            results[qi] = { answered: true, correct: ok };
            Array.prototype.forEach.call(body.querySelectorAll(".qopt"), function (el, i) {
              el.disabled = true;
              if (i === q.c) el.classList.add("correct");
              else if (i === oi && !ok) el.classList.add("wrong");
              else el.classList.add("dim");
            });
            fb.classList.add(ok ? "good" : "bad", "show");
            fb.querySelector(".fb-title").textContent = ok ? "✓ Correct!" : "✗ Not quite — the correct answer is " + letters(q.c) + ".";
            card.style.borderColor = ok ? "rgba(88, 185, 140,0.5)" : "rgba(224, 99, 94,0.5)";
            refreshFoot();
          });
          body.appendChild(b);
        });
      }
      body.appendChild(fb);
      wrap.appendChild(card);
    });

    refreshFoot();
    wrap.appendChild(foot);
    window.MVU.renderMath(container);
  }

  window.MVQuiz = { init: init };
})();
