/* MathVerse — T03 visualizations: experiments.js
   Modules: mv-coin-dice, mv-events-venn, mv-conditional-tree, mv-bayes-grid */
(function () {
  "use strict";
  function head(host, ico, title, hint) {
    var d = document.createElement("div");
    d.className = "viz-head";
    d.innerHTML = '<span class="v-ico">' + MVU.icon(ico, 15) + '</span><span class="v-title">' + title + '</span><span class="v-hint">' + hint + "</span>";
    host.appendChild(d);
  }
  function note(host, html) {
    var d = document.createElement("div");
    d.className = "viz-note";
    d.innerHTML = html;
    host.appendChild(d);
  }

  /* ============ coin / dice simulator: classical vs empirical ============ */
  MathVerseViz.register("mv-coin-dice", function (host) {
    head(host, "dice", "Random experiments: sample spaces in action", "Flip or roll many times and watch empirical frequencies converge to theory.");
    var ctl = MVUI.controls(host, [
      { id: "exp", type: "select", label: "experiment", options: [["coin", "coin flip (2 outcomes)"], ["die", "die roll (6 outcomes)"]], value: "coin" },
      { id: "n", type: "slider", label: "trials per run", min: 10, max: 5000, step: 10, value: 100 },
      { id: "btns", type: "buttons", buttons: [{ label: "Run experiment", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null, labels = [], emp = [], theo = [];
    function resetData() {
      labels = ctl.get("exp") === "coin" ? ["Heads", "Tails"] : ["1", "2", "3", "4", "5", "6"];
      emp = labels.map(function () { return 0; });
      theo = labels.map(function () { return 1 / labels.length; });
      drawChart();
    }
    function run() {
      var n = Math.round(ctl.get("n")), K = labels.length;
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      for (var i = 0; i < n; i++) emp[Math.floor(r() * K)]++;
      drawChart();
      var html = labels.map(function (l, i) {
        return l + ": <b>" + MVU.fmt(emp[i] / n, 4) + "</b> (theory " + MVU.fmt(theo[i], 4) + ")";
      }).join(" &nbsp;·&nbsp; ");
      ro.set(html + " &nbsp;·&nbsp; total \\(P(\\Omega) = \\) <b>1 ✓</b> — press run repeatedly: the gaps shrink (LLN).");
      MVU.renderMath(host);
    }
    function drawChart() {
      if (chart) chart.destroy();
      // manual chart into a stage
      var stage = host.querySelector(".mv-cd-stage");
      if (!stage) {
        stage = document.createElement("div");
        stage.className = "mv-cd-stage viz-stage";
        host.appendChild(stage);
      }
      stage.innerHTML = "";
      var cv = document.createElement("canvas");
      cv.className = "chart-cv"; cv.style.height = "300px";
      stage.appendChild(cv);
      chart = MVChart.create(stage, {
        type: "bar", height: 300, labels: labels,
        datasets: [
          { label: "Empirical frequency", data: emp.map(function (v) { return +(v / Math.max(1, emp.reduce(function (a, b) { return a + b; }, 0))).toFixed(4); }), color: "#a8a49b", fillA: 0.6 },
          { label: "Theoretical probability", data: theo.map(function (v) { return +v.toFixed(4); }), color: "#e0635e", type: "line", points: false, fill: false }
        ],
        yTitle: "probability", beginZero: true
      });
    }
    ctl.on("__change", resetData);
    ctl.setReset(function () { ctl.set("exp", "coin"); resetData(); });
    resetData();
    note(host, "<b>What to notice:</b> each run re-draws the empirical bars; theory lines stay fixed. The empirical frequencies obey the axioms (all outcomes covered, summing to 1) but only CONVERGE to the classical \\(1/|\\Omega|\\) as trials accumulate — classical vs empirical probability, side by side.");
  });

  /* ============ Venn diagram with adjustable probabilities ============ */
  MathVerseViz.register("mv-events-venn", function (host) {
    head(host, "layers", "Events as sets: union, intersection, complements", "Set \\(P(A)\\), \\(P(B)\\), \\(P(A\\cap B)\\) — every region lights up with its probability.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -4, y1: 4 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "pa", type: "slider", label: "P(A)", min: 0.05, max: 0.95, step: 0.01, value: 0.5 },
      { id: "pb", type: "slider", label: "P(B)", min: 0.05, max: 0.95, step: 0.01, value: 0.4 },
      { id: "pi", type: "slider", label: "P(A ∩ B)", min: 0, max: 0.4, step: 0.01, value: 0.2 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Disjoint", onClick: function () { ctl.set("pi", 0); draw(); } },
        { label: "Independent", onClick: function () { var p = ctl.get("pa") * ctl.get("pb"); ctl.set("pi", Math.round(p * 100) / 100); draw(); } },
        { label: "A ⊆ B", onClick: function () { ctl.set("pi", ctl.get("pa")); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function area2p(r) { return r * r * Math.PI / 30; }
    function draw() {
      cv.clear();
      var pa = ctl.get("pa"), pb = ctl.get("pb");
      var pi = MVU.clamp(ctl.get("pi"), Math.max(0, pa + pb - 1), Math.min(pa, pb));
      var rA = Math.sqrt(30 * pa / Math.PI) * 2.2, rB = Math.sqrt(30 * pb / Math.PI) * 2.2;
      var A = [-1.7, 0], B = [1.7, 0];
      // fill
      cv.ctx.save();
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(A[0]), cv.Y(A[1]), rA * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.fillStyle = MVU.rgba("#d4af37", 0.45); cv.ctx.fill();
      cv.ctx.restore();
      cv.ctx.save();
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(B[0]), cv.Y(B[1]), rB * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.fillStyle = MVU.rgba("#e2c25c", 0.45); cv.ctx.fill();
      cv.ctx.restore();
      // overlap region
      cv.ctx.save();
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(A[0]), cv.Y(A[1]), rA * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.clip();
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(B[0]), cv.Y(B[1]), rB * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.fillStyle = MVU.rgba("#a8a49b", 0.85); cv.ctx.fill();
      cv.ctx.restore();
      // outlines
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(A[0]), cv.Y(A[1]), rA * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.strokeStyle = "#d4af37"; cv.ctx.lineWidth = 2.4; cv.ctx.stroke();
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(B[0]), cv.Y(B[1]), rB * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.strokeStyle = "#e2c25c"; cv.ctx.stroke();
      cv.text("A", A[0] - rA * 0.55, 0, "#d4af37", 16);
      cv.text("B", B[0] + rB * 0.55, 0, "#e2c25c", 16);
      var union = pa + pb - pi, neither = 1 - union;
      var indep = Math.abs(pi - pa * pb) < 0.005;
      var disjoint = pi < 0.005;
      ro.set("P(A∪B) = <b>" + MVU.fmt(union, 3) + "</b> &nbsp;·&nbsp; P(A∩B) = <b>" + MVU.fmt(pi, 3) + "</b> &nbsp;·&nbsp; P(neither) = <b>" + MVU.fmt(neither, 3) + "</b> &nbsp;·&nbsp; P(A|B) = <b>" + MVU.fmt(pb > 0 ? pi / pb : 0, 3) + "</b>" +
        "<br>" + (disjoint ? "<b>Disjoint</b>: no overlap — addition rule with no correction." : indep ? "<b>Independent</b>: overlap = P(A)·P(B) ✓" : "Dependent: overlap ≠ P(A)·P(B) = " + MVU.fmt(pa * pb, 3)));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("pa", 0.5); ctl.set("pb", 0.4); ctl.set("pi", 0.2); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the cyan lens is the intersection — \\(P(A) + P(B)\\) double-counts exactly it, hence the subtraction in the addition rule. Press <i>Disjoint</i> (lens vanishes; addition clean), <i>Independent</i> (lens = product), and slide overlap to the max \\(\\min(P(A),P(B))\\): \\(A\\subseteq B\\).");
  });

  /* ============ conditional probability tree ============ */
  MathVerseViz.register("mv-conditional-tree", function (host) {
    head(host, "tree", "Probability trees: conditioning made visible", "Sick/healthy split, then test outcomes — joint leaf probabilities computed live.");
    var cv = MV2D(host, { view: { x0: -0.5, x1: 10.5, y0: -5, y1: 5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "prev", type: "slider", label: "prevalence P(sick)", min: 0.01, max: 0.9, step: 0.01, value: 0.1 },
      { id: "sens", type: "slider", label: "sensitivity P(+|sick)", min: 0.5, max: 1, step: 0.01, value: 0.9 },
      { id: "fpr", type: "slider", label: "false-positive P(+|healthy)", min: 0, max: 0.5, step: 0.01, value: 0.05 },
      { id: "btns", type: "buttons", buttons: [{ label: "Reveal P(sick | +)", onClick: function () {} }] }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear();
      var p = ctl.get("prev"), se = ctl.get("sens"), fp = ctl.get("fpr");
      var root = [0.6, 0], sick = [3.4, 2.6], heal = [3.4, -2.6];
      var sp = [7.2, 3.6], sn = [7.2, 1.6], hp = [7.2, -1.6], hn = [7.2, -3.6];
      cv.point(root[0], root[1], "#eceae4", 7);
      cv.text("patient", root[0] - 0.1, root[1] + 0.45, "#eceae4", 13);
      cv.arrow(root[0], root[1], sick[0], sick[1], "#e0635e", 2.6);
      cv.arrow(root[0], root[1], heal[0], heal[1], "#d4af37", 2.6);
      cv.text("sick " + MVU.fmt(p, 2), 1.7, 1.8, "#e0635e", 12);
      cv.text("healthy " + MVU.fmt(1 - p, 2), 1.7, -1.8, "#d4af37", 12);
      cv.point(sick[0], sick[1], "#e0635e", 6); cv.point(heal[0], heal[1], "#d4af37", 6);
      cv.text("sick", sick[0] - 0.35, sick[1] + 0.4, "#e0635e", 12);
      cv.text("healthy", heal[0] - 0.55, heal[1] - 0.45, "#d4af37", 12);
      [[sick, sp, se, "+ " + MVU.fmt(se, 2), "#a8a49b"], [sick, sn, 1 - se, "− " + MVU.fmt(1 - se, 2), "#84817a"],
       [heal, hp, fp, "+ " + MVU.fmt(fp, 2), "#a8a49b"], [heal, hn, 1 - fp, "− " + MVU.fmt(1 - fp, 2), "#84817a"]].forEach(function (e) {
        cv.arrow(e[0][0], e[0][1], e[1][0], e[1][1], e[4], 2);
        cv.text(e[3], (e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2 + 0.3, e[4], 11);
      });
      var leaves = [[sp, p * se, "sick & +", "#a8a49b"], [sn, p * (1 - se), "sick & −", "#84817a"],
                    [hp, (1 - p) * fp, "healthy & +", "#e8c96a"], [hn, (1 - p) * (1 - fp), "healthy & −", "#84817a"]];
      leaves.forEach(function (l) {
        cv.point(l[0][0], l[0][1], l[3], 6);
        cv.text(l[2] + " = " + MVU.fmt(l[1], 4), l[0][0] + 0.25, l[0][1], l[3], 12);
      });
      var ppos = p * se + (1 - p) * fp;
      var post = ppos > 0 ? p * se / ppos : 0;
      ro.set("P(+) = <b>" + MVU.fmt(ppos, 4) + "</b> &nbsp;·&nbsp; P(sick | +) = " + MVU.fmt(p * se, 4) + " / " + MVU.fmt(ppos, 4) + " = <b>" + MVU.fmt(post, 4) + "</b>" +
        "<br>" + (post < 0.5 ? "Even with a strong test, a positive result is LESS than 50% disease — the base rate rules rare events." : "High posterior — prevalence is large enough for the test to dominate."));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("prev", 0.1); ctl.set("sens", 0.9); ctl.set("fpr", 0.05); draw(); });
    draw();
    note(host, "<b>What to notice:</b> each leaf multiplies along its path (multiplication rule) and all four leaves sum to exactly 1. \\(P(\\text{sick}\\mid+)\\) divides the sick&+ leaf by the total + column — conditional probability as a slice of the tree. Push prevalence down to 0.01 and watch the posterior collapse.");
  });

  /* ============ Bayes frequency grid (1000 people) ============ */
  MathVerseViz.register("mv-bayes-grid", function (host) {
    head(host, "bell", "Bayes' theorem: the 1000-person picture", "Each square is one person. Slide the test parameters and count who actually is sick among the positives.");
    var cv = MV2D(host, { view: { x0: -0.2, x1: 10.2, y0: -0.5, y1: 6.5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "prev", type: "slider", label: "prevalence", min: 0.005, max: 0.5, step: 0.005, value: 0.01 },
      { id: "sens", type: "slider", label: "sensitivity", min: 0.5, max: 1, step: 0.01, value: 0.99 },
      { id: "fpr", type: "slider", label: "false-positive rate", min: 0, max: 0.2, step: 0.005, value: 0.02 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear();
      var N = 1000, prev = ctl.get("prev"), se = ctl.get("sens"), fp = ctl.get("fpr");
      var sick = Math.round(N * prev), healthy = N - sick;
      var sp = Math.round(sick * se), sn = sick - sp;
      var hp = Math.round(healthy * fp), hn = healthy - hp;
      var cols = 40, s = (cv.wp / cols) * 0.98;
      var idx = 0;
      var groups = [
        { n: sp, c: "#e0635e", tag: "sick & + (true positive)" },
        { n: sn, c: "#e0635e", dim: true, tag: "" },
        { n: hp, c: "#a8a49b", tag: "healthy & + (FALSE positive)" },
        { n: hn, c: "#d4af37", dim: true, tag: "" }
      ];
      groups.forEach(function (g) {
        for (var i = 0; i < g.n; i++) {
          var col = idx % cols, row = Math.floor(idx / cols);
          var x = 0.2 + col * s, y = 5.8 - row * s;
          cv.ctx.fillStyle = g.dim ? MVU.rgba(g.c, 0.28) : g.c;
          cv.ctx.fillRect(cv.X(x), cv.Y(y + s), s, s);
          idx++;
        }
      });
      var ppos = sp + hp, post = ppos > 0 ? sp / ppos : 0;
      ro.set("sick & positive: <b>" + sp + "</b> &nbsp;·&nbsp; healthy & positive: <b style='color:#a8a49b'>" + hp + "</b> &nbsp;·&nbsp; total positives " + ppos +
        "<br>P(sick | +) = <b>" + MVU.fmt(post, 4) + "</b> — of all pink+cyan squares, the fraction that is true pink. Sensitivity " + MVU.fmt(se, 2) + " ≠ posterior " + MVU.fmt(post, 2) + "!");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("prev", 0.01); ctl.set("sens", 0.99); ctl.set("fpr", 0.02); draw(); });
    draw();
    note(host, "<b>What to notice:</b> with prevalence 1% only ~10 squares are truly sick — even at 99% sensitivity, the small pink cluster is swamped by ~20 cyan false positives. The posterior \\(P(\\text{sick}\\mid+)\\) counts colors, not test ads. This single picture is the base-rate fallacy cure.");
  });
})();
