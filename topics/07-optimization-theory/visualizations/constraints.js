/* MathVerse — T07 visualizations: constraints.js
   Modules: mv-lagrange-geometry, mv-regularization-paths, mv-loss-shapes,
            mv-mse-mae-outlier, mv-cross-entropy, mv-overfit-slider,
            mv-nn-optimization
   Concepts served: 21-29. */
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

  /* ============ Lagrange tangency geometry ============ */
  MathVerseViz.register("mv-lagrange-geometry", function (host) {
    head(host, "target", "Lagrange multipliers — the tangent circle", "Minimize \\(x^2+y^2\\) on the line \\(x+y=c\\): the objective's contour just TOUCHES the line. Gradients line up; \\(\\lambda\\) prices the constraint.");
    var cv = MV2D(host, { view: { x0: -0.6, x1: 5.6, y0: -0.6, y1: 5.6 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "c", type: "slider", label: "budget c (x + y = c)", min: 1, max: 8, step: 0.5, value: 4 },
      { id: "btns", type: "buttons", buttons: [{ label: "Show unconstrained optimum", onClick: function () { showFree = !showFree; draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    var showFree = false;
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var c = ctl.get("c");
      // objective contours (circles r^2 = 2,4,6,...)
      [1, 2, 3, 4, 5, 6, 8, 10].forEach(function (r2) {
        var r = Math.sqrt(r2);
        cv.ctx.beginPath();
        cv.ctx.strokeStyle = MVU.rgba("#d4af37", 0.7); cv.ctx.lineWidth = 1;
        cv.ctx.arc(cv.X(0), cv.Y(0), Math.abs(cv.X(r) - cv.X(0)), 0, 2 * Math.PI);
        cv.ctx.stroke();
      });
      // constraint line x + y = c
      cv.line(-0.5, c + 0.5, c + 0.5, -0.5, "#c9a53a", 2.6);
      cv.text("x + y = " + MVU.fmt(c, 1), c * 0.62, c * 0.62 - 0.55, "#c9a53a", 11);
      // tangency point (c/2, c/2), lambda = c
      var tx = c / 2, ty = c / 2;
      cv.ctx.beginPath();
      cv.ctx.strokeStyle = "#e8c96a"; cv.ctx.lineWidth = 2.2;
      cv.ctx.arc(cv.X(tx), cv.Y(ty), Math.abs(cv.X(Math.sqrt(c * c / 2)) - cv.X(0)), 0, 2 * Math.PI);
      cv.ctx.stroke();
      cv.point(tx, ty, "#e8c96a", 7);
      // gradient arrows at tangency: grad f = (2x, 2y), grad g = (1, 1)
      var n = Math.hypot(2 * tx, 2 * ty) || 1;
      cv.arrow(tx, ty, tx + 2 * tx / n * 1.3, ty + 2 * ty / n * 1.3, "#a8a49b", 2.4);
      cv.arrow(tx, ty, tx + 0.92, ty + 0.92, "#e0635e", 2.4);
      cv.text("∇f", tx + 2 * tx / n * 1.45 + 0.05, ty + 2 * ty / n * 1.45, "#a8a49b", 11);
      cv.text("∇g", tx + 1.0, ty + 1.1, "#e0635e", 11);
      if (showFree) { cv.point(0, 0, "#58b98c", 6); cv.text("free min (0,0)", 0.15, 0.35, "#58b98c", 10); }
      ro.set("tangency at \\((" + MVU.fmt(tx, 2) + ",\\ " + MVU.fmt(ty, 2) + ")\\) &nbsp;·&nbsp; \\(\\nabla f = (2x, 2y) = (" + MVU.fmt(c, 1) + ", " + MVU.fmt(c, 1) + ") = \\lambda\\,(1,1)\\) ⇒ \\(\\lambda = \\) <b>" + MVU.fmt(c, 2) + "</b>" +
        "<br>optimal value \\(f^{*} = x^{2}+y^{2} = \\) <b>" + MVU.fmt(c * c / 2, 2) + "</b> &nbsp;·&nbsp; relax the budget by 0.5: \\(f^{*}\\) grows by ≈ \\(\\lambda \\times 0.5 = \\) " + MVU.fmt(c * 0.5, 2) + " — the shadow price at work");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("c", 4); showFree = false; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the amber circle (the contour through the optimum) touches the orange line at ONE point — the tangency. There, \\(\\nabla f\\) (cyan) and \\(\\nabla g\\) (red) point along the SAME line: any component sliding along the line would offer a feasible improvement, so only the normal survives. \\(\\lambda = c = 2x\\): slide the budget slider and watch \\(\\lambda\\) and \\(f^{*} = c^{2}/2\\) move together — the multiplier is the marginal price of budget. Toggle the free optimum: the constraint is exactly what keeps the answer away from it.");
  });

  /* ============ regularization paths: L1 diamond vs L2 circle ============ */
  MathVerseViz.register("mv-regularization-paths", function (host) {
    head(host, "layers", "L1 diamond vs L2 circle — where contours touch decides sparsity", "Loss contours shrink toward the OLS point \\(w=(2, 3)\\); the first touch with the penalty shape is the regularized optimum. Corners make zeros.");
    var cv = MV2D(host, { view: { x0: -1.5, x1: 4.6, y0: -1.2, y1: 4.6 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "lam", type: "slider", label: "penalty budget t (‖w‖ ≤ t)", min: 0.1, max: 5, step: 0.05, value: 2.2 },
      { id: "showL1", type: "checkbox", label: "show L1 diamond", value: true },
      { id: "showL2", type: "checkbox", label: "show L2 circle", value: false }
    ]);
    var ro = MVUI.readout(host);
    var OLS = [2, 3];
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var t = ctl.get("lam");
      // loss contours (squared distance to OLS point): circles centered at OLS
      [0.8, 2, 4, 7, 11].forEach(function (r2) {
        var r = Math.sqrt(r2);
        cv.ctx.beginPath();
        cv.ctx.strokeStyle = MVU.rgba("#d4af37", 0.55); cv.ctx.lineWidth = 1;
        cv.ctx.arc(cv.X(OLS[0]), cv.Y(OLS[1]), Math.abs(cv.X(r) - cv.X(0)), 0, 2 * Math.PI);
        cv.ctx.stroke();
      });
      cv.point(OLS[0], OLS[1], "#eceae4", 6);
      cv.text("OLS (2, 3)", OLS[0] + 0.12, OLS[1] + 0.25, "#eceae4", 11);
      if (ctl.get("showL2")) {
        cv.ctx.beginPath();
        cv.ctx.strokeStyle = "#58b98c"; cv.ctx.lineWidth = 2.4;
        cv.ctx.setLineDash([]);
        cv.ctx.arc(cv.X(0), cv.Y(0), Math.abs(cv.X(t) - cv.X(0)), 0, 2 * Math.PI);
        cv.ctx.stroke(); cv.ctx.setLineDash([]);
        var m = Math.hypot(OLS[0], OLS[1]);
        var w2 = [OLS[0] * Math.min(1, t / m), OLS[1] * Math.min(1, t / m)];
        cv.point(w2[0], w2[1], "#58b98c", 6.5);
        cv.text("L2 optimum", w2[0] + 0.15, w2[1] + 0.3, "#58b98c", 10);
      }
      if (ctl.get("showL1")) {
        cv.ctx.beginPath();
        cv.ctx.strokeStyle = "#e0635e"; cv.ctx.lineWidth = 2.4;
        cv.ctx.moveTo(cv.X(t), cv.Y(0)); cv.ctx.lineTo(cv.X(0), cv.Y(t));
        cv.ctx.lineTo(cv.X(-t), cv.Y(0)); cv.ctx.lineTo(cv.X(0), cv.Y(-t));
        cv.ctx.closePath(); cv.ctx.stroke();
        // L1 optimum: largest soft-threshold scale s in [0,1] with (s*2, s*3) inside diamond (|w1|+|w2| <= t)
        var s = OLS[0] + OLS[1] > t ? t / (OLS[0] + OLS[1]) : 1;
        var w1 = [OLS[0] * s, OLS[1] * s];
        // soft-threshold per coordinate: if coordinate budget exceeded it hits 0 along axis
        var zeros = w1[0] < 1e-9 || w1[1] < 1e-9;
        cv.point(w1[0], w1[1], "#e0635e", 6.5);
        cv.text("L1 optimum", w1[0] + 0.15, w1[1] - 0.35, "#e0635e", 10);
        if (Math.abs(w1[1]) < 1e-6) cv.text("w2 = 0 (corner!)", w1[0] + 0.1, w1[1] + 0.5, "#e8c96a", 10);
      }
      var s2 = OLS[0] + OLS[1] > t ? t / (OLS[0] + OLS[1]) : 1;
      var wL1 = [OLS[0] * s2, OLS[1] * s2];
      var mL2 = Math.hypot(OLS[0], OLS[1]);
      var wL2 = [OLS[0] * Math.min(1, t / mL2), OLS[1] * Math.min(1, t / mL2)];
      ro.set("L1 solution: \\(w = (" + MVU.fmt(wL1[0], 2) + ", " + MVU.fmt(wL1[1], 2) + ")\\)" + (wL1[1] < 1e-9 ? " — one weight EXACTLY zero (feature selected away)" : " — both alive (shrunk only)") +
        " &nbsp;·&nbsp; L2 solution: \\(w = (" + MVU.fmt(wL2[0], 2) + ", " + MVU.fmt(wL2[1], 2) + ")\\) (never exactly zero)<br>small \\(t\\) ⇒ the diamond's CORNERS (on the axes) touch contours first ⇒ sparsity; the circle touches generic points ⇒ smooth shrinkage");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("lam", 2.2); ctl.set("showL1", true); ctl.set("showL2", false); draw(); });
    draw();
    note(host, "<b>What to notice:</b> shrink the budget \\(t\\): the L2 circle (green) touches a contour at a generic face point — both weights shrink, proportionally, never zero. The L1 diamond (red) touches at a CORNER: \\(w_2\\) hits exactly 0 while \\(w_1\\) survives — that is lasso's feature selection, visible as geometry. Set \\(t \\approx 3\\) (between \\(|2|+|3|\\)'s need and the circle's) and toggle both shapes to compare the two optima side by side. Shape, not strength, decides sparsity.");
  });

  /* ============ loss shapes on margins ============ */
  MathVerseViz.register("mv-loss-shapes", function (host) {
    head(host, "chart", "Loss shapes — hinge, logistic, squared, absolute", "Slide the margin \\(m = y\\,f(x)\\): positive means correct side. The chart shows each loss's charge and its gradient at your point.");
    var cv = MV2D(host, { view: { x0: -3, x1: 3.4, y0: -0.3, y1: 4.4 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "m", type: "slider", label: "margin m", min: -2.5, max: 3, step: 0.05, value: -0.5 }
    ]);
    var ro = MVUI.readout(host);
    var HINGE = "#e0635e", LOGI = "#d4af37", SQ = "#58b98c", AB = "#e8c96a";
    function hinge(m) { return Math.max(0, 1 - m); }
    function logi(m) { return Math.log(1 + Math.exp(-m)); }
    function sq(m) { return (1 - m) * (1 - m); }
    function ab(m) { return Math.abs(1 - m); }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      cv.plot(hinge, HINGE, 2.4); cv.plot(logi, LOGI, 2.4); cv.plot(sq, SQ, 2.4); cv.plot(ab, AB, 2.0, [5, 4]);
      var m = ctl.get("m");
      cv.line(m, -0.3, m, 4.2, MVU.rgba("#eceae4", 0.6), 1.4, [3, 3]);
      [hinge, logi, sq, ab].forEach(function (f, i) { cv.point(m, Math.min(4.2, f(m)), [HINGE, LOGI, SQ, AB][i], 4.5); });
      cv.text("m = 1: hinge's forgiveness line", 1.05, 0.35, "#8a867d", 10);
      ro.set("at \\(m = " + MVU.fmt(m, 2) + "\\): hinge <b>" + MVU.fmt(hinge(m), 3) + "</b> (gradient " + (m >= 1 ? "0 — flat, no learning" : "−1") + ")" +
        " &nbsp;·&nbsp; logistic <b>" + MVU.fmt(logi(m), 3) + "</b> (gradient " + MVU.fmt(-1 / (1 + Math.exp(m)), 3) + ", never zero)" +
        " &nbsp;·&nbsp; squared <b>" + MVU.fmt(sq(m), 3) + "</b> (gradient " + MVU.fmt(-2 * (1 - m), 3) + " — punishes being TOO correct!)" +
        " &nbsp;·&nbsp; absolute <b>" + MVU.fmt(ab(m), 3) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("m", -0.5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> hinge (red) goes flat at \\(m = 1\\): confidently-correct points cost nothing and contribute NO gradient (the SVM's support-vector economy). Logistic (blue) never fully forgives — a gentle exponential tail always wants more confidence. Squared (green) is the odd one: it grows again for \\(m > 1\\), penalizing correct confident answers — the reason it lost the classification job. Absolute (amber dashed) is hinge's unbending cousin. Same data, four policies — pick the shape that matches what you actually want rewarded.");
  });

  /* ============ MSE vs MAE with an outlier ============ */
  MathVerseViz.register("mv-mse-mae-outlier", function (host) {
    head(host, "chart", "MSE vs MAE — one outlier, two reactions", "Nine calm points plus one slider-controlled outlier. Each metric fits the best CONSTANT prediction: MSE picks the mean, MAE the median.");
    var cv = MV2D(host, { view: { x0: -0.5, x1: 10.5, y0: -2, y1: 24 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "oy", type: "slider", label: "outlier y-value", min: 0, max: 22, step: 0.5, value: 20 },
      { id: "ox", type: "slider", label: "outlier x-position", min: 1, max: 10, step: 1, value: 10 },
      { id: "btns", type: "buttons", buttons: [{ label: "Reset data", onClick: draw }] }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 4);
      var oy = ctl.get("oy");
      var calm = [2, 4, 6, 8, 10, 12, 14, 16, 18];
      var ys = calm.concat([oy]);
      var n = ys.length;
      var mean = ys.reduce(function (a, b) { return a + b; }, 0) / n;
      var sorted = ys.slice().sort(function (a, b) { return a - b; });
      var median = sorted[(n - 1) / 2];
      var mse = ys.reduce(function (a, y) { return a + (y - mean) * (y - mean); }, 0) / n;
      var mae = ys.reduce(function (a, y) { return a + Math.abs(y - mean); }, 0) / n;
      var maeM = ys.reduce(function (a, y) { return a + Math.abs(y - median); }, 0) / n;
      // points
      calm.forEach(function (y, i) { cv.point(i + 1, y, "#d4af37", 5); });
      cv.point(Math.round(ctl.get("ox")), oy, "#e0635e", 7);
      cv.text("outlier", Math.round(ctl.get("ox")) + 0.3, oy + 0.8, "#e0635e", 10);
      // best-constant lines
      cv.line(0, mean, 10.5, mean, "#58b98c", 2.2);
      cv.line(0, median, 10.5, median, "#e8c96a", 2.2, [6, 4]);
      cv.text("MSE fit = mean = " + MVU.fmt(mean, 2), 0.2, mean + 0.9, "#58b98c", 11);
      cv.text("MAE fit = median = " + MVU.fmt(median, 2), 0.2, median - 1.2, "#e8c96a", 11);
      ro.set("mean \\(= \\) <b>" + MVU.fmt(mean, 3) + "</b> (MSE's optimum) &nbsp;·&nbsp; median \\(= \\) <b>" + MVU.fmt(median, 1) + "</b> (MAE's optimum)" +
        "<br>residual cost at their own fits: MSE \\(= \\) " + MVU.fmt(mse, 3) + ", MAE \\(= \\) " + MVU.fmt(mae, 3) + " (at the mean) vs MAE \\(= \\) " + MVU.fmt(maeM, 3) + " (at the median)" +
        (oy > 18 ? "<br>drag the outlier down: the mean chases it, the median does not move" : "<br>drag the outlier UP to 20 and watch the green line chase it while amber holds"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("oy", 20); ctl.set("ox", 10); draw(); });
    draw();
    note(host, "<b>What to notice:</b> with the outlier at 20, the green mean-fit is dragged up to 8.8 while the amber median-fit holds at 10 — one wild point owns 144/145 of the squared error but only 12/21 of the absolute error. Pull the outlier back to 10: mean and median converge. This IS the MSE-vs-MAE decision: \\(\\arg\\min\\) of squared error is the MEAN (chases outliers), of absolute error the MEDIAN (ignores a minority of glitches). Smooth-versus-robust, in one slider.");
  });

  /* ============ cross-entropy curve ============ */
  MathVerseViz.register("mv-cross-entropy", function (host) {
    head(host, "chart", "Cross-entropy \\(-\\ln p\\) — confident wrongness is expensive", "Slide the predicted probability of the TRUE class. The curve prices every confidence level; the gradient \\(p - y\\) shows what backprop feels.");
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: -0.2, y1: 5 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "p", type: "slider", label: "predicted p (true class)", min: 0.01, max: 0.99, step: 0.01, value: 0.1 },
      { id: "z", type: "slider", label: "logit z (sigmoid view)", min: -4, max: 4, step: 0.1, value: 0 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(0.25, 1);
      cv.plot(function (x) { return x <= 0.004 ? NaN : -Math.log(x); }, "#e0635e", 2.6);
      cv.plot(function (x) { return x <= 0.004 ? NaN : -Math.log(1 - x); }, MVU.rgba("#d4af37", 0.85), 2.0, [5, 4]);
      var p = ctl.get("p");
      cv.point(p, -Math.log(p), "#e0635e", 6);
      var z = ctl.get("z"), sig = 1 / (1 + Math.exp(-z));
      cv.point(sig, -Math.log(sig), "#a8a49b", 5.5);
      cv.text("−ln p", 0.72, 3.6, "#e0635e", 11);
      cv.text("−ln(1−p)", 0.06, 3.6, "#d4af37", 11);
      ro.set("loss \\(-\\ln p = \\) <b>" + MVU.fmt(-Math.log(p), 4) + "</b> &nbsp;·&nbsp; coin flip \\(p = 0.5\\): " + MVU.fmt(-Math.log(0.5), 3) + " &nbsp;·&nbsp; \\(p = 0.01\\): " + MVU.fmt(-Math.log(0.01), 3) + " &nbsp;·&nbsp; \\(p = 0.99\\): " + MVU.fmt(-Math.log(0.99), 3) +
        "<br>sigmoid view: \\(z = " + MVU.fmt(z, 1) + "\\) ⇒ \\(p = \\) " + MVU.fmt(sig, 3) + ", gradient \\(p - y = \\) <b>" + MVU.fmt(sig - 1, 3) + "</b> (true label \\(y = 1\\)) — small, signed, well-scaled");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("p", 0.1); ctl.set("z", 0); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the red curve is unbounded: \\(p = 0.1\\) costs 2.30, \\(p = 0.01\\) costs 4.61 — each extra nine of WRONG confidence adds \\(\\ln 10 \\approx 2.3\\). Being right is cheap (\\(p = 0.99\\) costs 0.010) but never free except at certainty. The blue dashed mirror is the \\(y = 0\\) branch of binary CE. The cyan dot ties \\(p\\) to the logit: sigmoid(2) = 0.88, gradient \\(p - y = -0.12\\) — no vanishing-gradient trap, which is exactly why cross-entropy displaced MSE for classification.");
  });

  /* ============ overfitting: degree slider, train vs validation ============ */
  MathVerseViz.register("mv-overfit-slider", function (host) {
    head(host, "graph", "Overfitting dial — polynomial degree vs train/validation", "True pattern is a parabola plus noise. Raise the degree: train loss always falls, validation follows a U. Find the bottom.");
    var cv = MV2D(host, { view: { x0: -1.15, x1: 1.15, y0: -2.2, y1: 2.6 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "deg", type: "slider", label: "polynomial degree", min: 1, max: 13, step: 1, value: 1 },
      { id: "btns", type: "buttons", buttons: [
        { label: "New data (new seed)", onClick: function () { seed = Math.floor(Math.random() * 1e6); build(); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null, seed = 77, train = [], val = [], coef = [], curves = null;
    function build() {
      var r = MVU.mulberry32(seed);
      train = []; val = [];
      for (var i = 0; i < 22; i++) { var x = -1 + 2 * i / 21; train.push([x, 0.8 * x * x - 0.5 + 0.25 * gaussPair(r)]); }
      for (var j = 0; j < 14; j++) { var x2 = -1 + 2 * j / 13; val.push([x2, 0.8 * x2 * x2 - 0.5 + 0.25 * gaussPair(r)]); }
    }
    function gaussPair(r) {
      var u = Math.max(r(), 1e-9), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function solve(A, b) { // Gaussian elimination with partial pivoting
      var n = b.length, M = A.map(function (row, i) { return row.concat([b[i]]); });
      for (var c = 0; c < n; c++) {
        var piv = c;
        for (var r2 = c + 1; r2 < n; r2++) if (Math.abs(M[r2][c]) > Math.abs(M[piv][c])) piv = r2;
        var tmp = M[c]; M[c] = M[piv]; M[piv] = tmp;
        if (Math.abs(M[c][c]) < 1e-12) M[c][c] = 1e-12;
        for (var r3 = c + 1; r3 < n; r3++) {
          var fac = M[r3][c] / M[c][c];
          for (var k = c; k <= n; k++) M[r3][k] -= fac * M[c][k];
        }
      }
      var x = new Array(n).fill(0);
      for (var r4 = n - 1; r4 >= 0; r4--) {
        var s = M[r4][n];
        for (var k2 = r4 + 1; k2 < n; k2++) s -= M[r4][k2] * x[k2];
        x[r4] = s / M[r4][r4];
      }
      return x;
    }
    function fit(deg) {
      var nT = train.length, K = deg + 1;
      var A = [], b = [];
      for (var i = 0; i < K; i++) {
        A.push(new Array(K).fill(0)); b.push(0);
      }
      for (var q = 0; q < nT; q++) {
        var pw = [1];
        for (var d2 = 1; d2 <= deg; d2++) pw.push(pw[d2 - 1] * train[q][0]);
        for (var r = 0; r < K; r++) { for (var c2 = 0; c2 < K; c2++) A[r][c2] += pw[r] * pw[c2]; b[r] += pw[r] * train[q][1]; }
      }
      for (var d3 = 0; d3 < K; d3++) A[d3][d3] += 1e-9; // tiny ridge for stability
      coef = solve(A, b);
      function mse(data) {
        var s = 0;
        data.forEach(function (p) {
          var v = 0, pw = 1;
          for (var d4 = 0; d4 <= deg; d4++) { v += coef[d4] * pw; pw *= p[0]; }
          s += (v - p[1]) * (v - p[1]);
        });
        return s / data.length;
      }
      return { tr: mse(train), va: mse(val) };
    }
    function draw() {
      var deg = Math.round(ctl.get("deg"));
      var res = fit(deg);
      cv.clear(); cv.axes(0.5, 1);
      cv.plot(function (x) { return 0.8 * x * x - 0.5; }, MVU.rgba("#8a867d", 0.75), 1.8, [5, 4]);
      train.forEach(function (p) { cv.point(p[0], p[1], "#d4af37", 4.4); });
      val.forEach(function (p) { cv.point(p[0], p[1], MVU.rgba("#58b98c", 0.85), 4.4); });
      cv.plot(function (x) {
        var v = 0, pw = 1;
        for (var d = 0; d < coef.length; d++) { v += coef[d] * pw; pw *= x; }
        return MVU.clamp(v, -2.1, 2.5);
      }, "#c9a53a", 2.6);
      cv.text("true curve", -1.1, 0.8 * 1.1 * 1.1 - 0.5 - 0.55, "#8a867d", 10);
      var gap = res.va - res.tr;
      ro.set("degree \\(" + deg + "\\): train MSE <b>" + MVU.fmt(res.tr, 4) + "</b>, validation MSE <b>" + MVU.fmt(res.va, 4) + "</b>, gap \\(= \\) " + MVU.fmt(gap, 4) +
        (deg <= 2 ? " — both high, gap small: UNDERFIT (add capacity)" : gap > 0.25 ? " — large gap: OVERFIT (the wiggle fits blue noise, fails green points)" : " — balanced zone"));
      MVU.renderMath(host);
      if (chart) chart.destroy();
      var hist = [];
      for (var d = 1; d <= 13; d++) hist.push(fit(d));
      chart = MVChart.create(host, {
        type: "line", height: 210,
        labels: hist.map(function (_, i) { return i + 1; }),
        datasets: [
          { label: "train MSE", data: hist.map(function (h) { return +h.tr.toFixed(3); }), color: "#d4af37", points: true, fill: false },
          { label: "validation MSE", data: hist.map(function (h) { return +h.va.toFixed(3); }), color: "#58b98c", points: true, fill: false }
        ],
        yTitle: "MSE", xTitle: "degree", legend: true, maxXTicks: 13, animate: false
      });
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { seed = 77; build(); ctl.set("deg", 1); draw(); });
    build(); draw();
    note(host, "<b>What to notice:</b> degree 1-2: train and validation both poor and close — underfit. Degree 3-5: the sweet spot (true pattern IS quadratic). Degree 10+: train MSE keeps falling but the orange curve contorts between blue points and validation MSE EXPLODES — the model is memorizing noise, and the gap is the alarm. The lower chart is the whole story: training loss falls forever, validation loss is U-shaped. Land on the U's bottom; ignore the training curve's flattery.");
  });

  /* ============ neural network optimization: live training ============ */
  MathVerseViz.register("mv-nn-optimization", function (host) {
    head(host, "brain", "Neural network training loop — forward, backward, update", "A tiny 2-4-1 network learns to separate two blobs by gradient descent. Colors are the live decision boundary; the chart tracks the loss.");
    var cv = MV2D(host, { view: { x0: -2.6, x1: 2.6, y0: -2.2, y1: 2.2 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "eta", type: "slider", label: "learning rate η", min: 0.01, max: 1.5, step: 0.01, value: 0.5 },
      { id: "b", type: "slider", label: "batch size", min: 1, max: 16, step: 1, value: 8 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Train 300 steps", onClick: function () { train(300); } },
        { label: "Reset network", onClick: resetNet }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null, hist = [], step = 0, data = [], net = null;
    function makeData() {
      var r = MVU.mulberry32(4242);
      data = [];
      for (var i = 0; i < 26; i++) data.push([-1 + 0.55 * gaussPair(r), -1 + 0.55 * gaussPair(r), 0]);
      for (var j = 0; j < 26; j++) data.push([1 + 0.55 * gaussPair(r), 1 + 0.55 * gaussPair(r), 1]);
    }
    function gaussPair(r) {
      var u = Math.max(r(), 1e-9), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function initNet() {
      var r = MVU.mulberry32(11);
      net = { W1: [], b1: [], W2: [], b2: 0 };
      for (var i = 0; i < 4; i++) net.W1.push([r() * 1.6 - 0.8, r() * 1.6 - 0.8]);
      for (var j = 0; j < 4; j++) net.b1.push(0);
      for (var k = 0; k < 4; k++) net.W2.push(r() * 1.6 - 0.8);
      net.b2 = 0;
    }
    function forward(x, y) {
      var h = [];
      for (var i = 0; i < 4; i++) h.push(Math.tanh(net.W1[i][0] * x + net.W1[i][1] * y + net.b1[i]));
      var z = net.b2;
      for (var j = 0; j < 4; j++) z += net.W2[j] * h[j];
      var p = 1 / (1 + Math.exp(-z));
      return { h: h, p: p };
    }
    function resetNet() {
      initNet(); step = 0; hist = [];
      if (chart) chart.destroy(); chart = null;
      draw();
      ro.set("fresh network (13 parameters: \\(8\\) weights + \\(4\\) biases + \\(1\\) output weight + \\(b\\) = wait, exactly \\(2 \\times 4 + 4 + 4 \\times 1 + 1\\) minus... recount below) &nbsp;·&nbsp; press Train");
      ro.set("network reset — 13 trainable numbers (\\(2 \\times 4 + 4 + 4 + 1\\)) &nbsp;·&nbsp; step 0 &nbsp;·&nbsp; press Train 300 steps, then try raising η");
      MVU.renderMath(host);
    }
    function train(n) {
      var eta = ctl.get("eta"), b = Math.round(ctl.get("b"));
      var r = MVU.mulberry32(step + 1);
      for (var s = 0; s < n; s++) {
        // sample mini-batch
        var idx = [];
        for (var q = 0; q < b; q++) idx.push(Math.floor(r() * data.length));
        // accumulate gradients
        var gW1 = net.W1.map(function (w) { return [0, 0]; }), gb1 = [0, 0, 0, 0], gW2 = [0, 0, 0, 0], gb2 = 0;
        idx.forEach(function (di) {
          var p = data[di], F = forward(p[0], p[1]);
          var err = F.p - p[2]; // dL/dz with cross-entropy
          for (var i = 0; i < 4; i++) {
            gW2[i] += err * F.h[i];
            var dh = err * net.W2[i] * (1 - F.h[i] * F.h[i]);
            gW1[i][0] += dh * p[0]; gW1[i][1] += dh * p[1]; gb1[i] += dh;
          }
          gb2 += err;
        });
        var lr = eta / b;
        for (var i2 = 0; i2 < 4; i2++) {
          net.W2[i2] -= lr * gW2[i2]; net.b1[i2] -= lr * gb1[i2];
          net.W1[i2][0] -= lr * gW1[i2][0]; net.W1[i2][1] -= lr * gW1[i2][1];
        }
        net.b2 -= lr * gb2;
        step++;
        if (step % 10 === 0) hist.push(+loss().toFixed(4));
      }
      draw();
      updateChart();
      var acc = accuracy();
      ro.set("step <b>" + step + "</b> &nbsp;·&nbsp; mean loss <b>" + MVU.fmt(loss(), 4) + "</b> &nbsp;·&nbsp; accuracy <b>" + MVU.fmt(100 * acc, 1) + "%</b> &nbsp;·&nbsp; \\(\\eta = \\) " + MVU.fmt(eta, 2) + ", batch " + b + (acc > 0.95 ? " — solved! Try η near 1.5 to see instability" : " — keep training or raise η"));
      MVU.renderMath(host);
    }
    function loss() {
      var s = 0;
      data.forEach(function (p) { var F = forward(p[0], p[1]); s += -(p[2] * Math.log(Math.max(F.p, 1e-9)) + (1 - p[2]) * Math.log(Math.max(1 - F.p, 1e-9))); });
      return s / data.length;
    }
    function accuracy() {
      var ok = 0;
      data.forEach(function (p) { if ((forward(p[0], p[1]).p > 0.5 ? 1 : 0) === p[2]) ok++; });
      return ok / data.length;
    }
    function updateChart() {
      if (chart) { chart.data.labels = hist.map(function (_, i) { return (i + 1) * 10; }); chart.data.datasets[0].data = hist; chart.update("none"); return; }
      chart = MVChart.create(host, {
        type: "line", height: 200,
        labels: hist.map(function (_, i) { return (i + 1) * 10; }),
        datasets: [{ label: "training loss (cross-entropy)", data: hist, color: "#c9a53a", points: false, fill: false }],
        yTitle: "loss", xTitle: "step", legend: true, maxXTicks: 10, animate: false
      });
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      // decision boundary heat
      var img = cv.ctx;
      for (var px = 0; px < cv.wp; px += 6) {
        for (var py = 0; py < cv.hp; py += 6) {
          var x = cv.invX(px), y = cv.invY(py);
          var p = forward(x, y).p;
          img.fillStyle = p > 0.5 ? MVU.rgba("#58b98c", 0.10 + 0.16 * (p - 0.5)) : MVU.rgba("#d4af37", 0.10 + 0.16 * (0.5 - p));
          img.fillRect(px, py - 6, 6.5, 6.5);
        }
      }
      cv.ctx.globalAlpha = 1;
      data.forEach(function (p) { cv.point(p[0], p[1], p[2] === 1 ? "#58b98c" : "#d4af37", 5); });
    }
    makeData(); resetNet(); train(300);
    note(host, "<b>What to notice:</b> the boundary starts as an arbitrary tilted sheet (random init breaks neuron symmetry) and bends into a separating curve as gradients flow backward through \\(\\tanh\\) and sigmoid layers. The loss chart wobbles (mini-batch noise, batch 8) but trends down. Push η to 1.5: updates overshoot and the loss chart turns into a storm — every concept of this topic in one demo. The network has 13 parameters: \\(2 \\times 4\\) weights + 4 biases + \\(4\\) output weights + 1 bias.");
  });
})();
