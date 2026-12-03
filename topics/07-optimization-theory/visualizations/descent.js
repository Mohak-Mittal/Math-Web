/* MathVerse — T07 visualizations: descent.js
   Modules: mv-gd-1d, mv-gd-2d-contour, mv-sgd-noise, mv-lr-schedule,
            mv-momentum-trace, mv-optimizer-race, mv-adam-step,
            mv-newton-vs-gd, mv-hessian-eigen
   Concepts served: 09-20. */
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
  /* marching-squares contour helper: draws f(x,y)=level lines over the view */
  function contours(cv, f, levels, color, lw) {
    var v = cv.view, nx = 90, ny = 60, i, j;
    var xs = [], ys = [], vals = [];
    for (i = 0; i <= nx; i++) xs.push(v.x0 + (v.x1 - v.x0) * i / nx);
    for (j = 0; j <= ny; j++) ys.push(v.y0 + (v.y1 - v.y0) * j / ny);
    for (j = 0; j <= ny; j++) {
      vals.push([]);
      for (i = 0; i <= nx; i++) vals[j].push(f(xs[i], ys[j]));
    }
    function interp(xa, ya, va, xb, yb, vb, L) { var t = (L - va) / (vb - va); return [xa + t * (xb - xa), ya + t * (yb - ya)]; }
    levels.forEach(function (L) {
      cv.ctx.strokeStyle = color; cv.ctx.lineWidth = lw || 1; cv.ctx.globalAlpha = 0.75;
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
        var v00 = vals[j][i], v10 = vals[j][i + 1], v01 = vals[j + 1][i], v11 = vals[j + 1][i + 1];
        var mn = Math.min(v00, v10, v01, v11), mx = Math.max(v00, v10, v01, v11);
        if (L < mn || L > mx) continue;
        var pts = [];
        if ((v00 - L) * (v10 - L) < 0) pts.push(interp(xs[i], ys[j], v00, xs[i + 1], ys[j], v10, L));
        if ((v10 - L) * (v11 - L) < 0) pts.push(interp(xs[i + 1], ys[j], v10, xs[i + 1], ys[j + 1], v11, L));
        if ((v11 - L) * (v01 - L) < 0) pts.push(interp(xs[i + 1], ys[j + 1], v11, xs[i], ys[j + 1], v01, L));
        if ((v01 - L) * (v00 - L) < 0) pts.push(interp(xs[i], ys[j + 1], v01, xs[i], ys[j], v00, L));
        if (pts.length >= 2) {
          cv.ctx.beginPath();
          cv.ctx.moveTo(cv.X(pts[0][0]), cv.Y(pts[0][1]));
          cv.ctx.lineTo(cv.X(pts[1][0]), cv.Y(pts[1][1]));
          cv.ctx.stroke();
          if (pts.length === 4) {
            cv.ctx.beginPath();
            cv.ctx.moveTo(cv.X(pts[2][0]), cv.Y(pts[2][1]));
            cv.ctx.lineTo(cv.X(pts[3][0]), cv.Y(pts[3][1]));
            cv.ctx.stroke();
          }
        }
      }
      cv.ctx.globalAlpha = 1;
    });
  }
  function gaussPair(r) {
    var u = Math.max(r(), 1e-9), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ============ gradient descent, 1D: step-by-step with eta slider ============ */
  MathVerseViz.register("mv-gd-1d", function (host) {
    head(host, "zap", "Gradient descent on \\(f(x)=x^2\\) — one η away from glory or disaster", "Step button takes ONE gradient step; Run walks many. Watch the ball on the curve and the trail of past positions.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -1, y1: 18 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "eta", type: "slider", label: "learning rate η", min: 0.01, max: 1.3, step: 0.01, value: 0.1 },
      { id: "x0", type: "slider", label: "start x0", min: -5, max: 5, step: 0.1, value: 4 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Step", onClick: step },
        { label: "Run 25 steps", onClick: run },
        { label: "Reset to x0", onClick: reset }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var x = 4, trail = [];
    function f(x) { return x * x; }
    function g(x) { return 2 * x; }
    function reset() { x = ctl.get("x0"); trail = [[x, f(x)]]; draw(); }
    function step() {
      var eta = ctl.get("eta");
      x = x - eta * g(x);
      trail.push([x, f(x)]);
      if (trail.length > 400) trail.shift();
      draw();
    }
    function run() { for (var k = 0; k < 25; k++) step(); }
    function draw() {
      cv.clear(); cv.axes(1, 2);
      cv.plot(f, "#c9a53a", 2.6);
      for (var k = 1; k < trail.length; k++) {
        cv.line(trail[k - 1][0], trail[k - 1][1] + 0.25, trail[k][0], trail[k][1] + 0.25, MVU.rgba("#d4af37", 0.5), 1.6);
      }
      trail.forEach(function (p, i) { if (i % 2 === 0 || i === trail.length - 1) cv.point(p[0], p[1] + 0.25, "#e2c25c", 3.4); });
      cv.point(x, f(x), "#a8a49b", 7);
      cv.arrow(x, f(x) + 0.5, x - ctl.get("eta") * g(x), f(Math.max(-5.8, Math.min(5.8, x - ctl.get("eta") * g(x)))) + 0.5, "#eceae4", 1.8);
      var danger = Math.abs(x) > Math.abs(ctl.get("x0")) + 0.01 && Math.abs(ctl.get("eta")) > 1;
      ro.set("position \\(x = \\) <b>" + MVU.fmt(x, 4) + "</b> &nbsp;·&nbsp; \\(f(x) = \\) <b>" + MVU.fmt(f(x), 4) + "</b> &nbsp;·&nbsp; gradient \\(f'(x) = \\) " + MVU.fmt(g(x), 3) +
        " &nbsp;·&nbsp; next step: \\(x - \\eta f'(x) = \\) " + MVU.fmt(x - ctl.get("eta") * g(x), 4) +
        (danger ? " &nbsp;·&nbsp; <b style='color:#e0635e'>\\(|x|\\) GROWING — η &gt; 1 diverges on this curve</b>" : trail.length > 1 ? " &nbsp;·&nbsp; steps taken: " + (trail.length - 1) : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("eta", 0.1); ctl.set("x0", 4); reset(); });
    reset();
    note(host, "<b>What to notice:</b> with \\(\\eta = 0.1\\) the positions go \\(4 \\to 3.2 \\to 2.56\\) — each step multiplies the error by \\(0.8\\). Set \\(\\eta = 0.5\\): ONE step lands exactly at 0 (the Newton rate \\(1/f''\\)). \\(\\eta = 1\\): the ball bounces \\(4 \\to -4\\) forever. \\(\\eta = 1.1\\): every step overshoots FARTHER — divergence, the classic NaN in real training. One slider, three fates.");
  });

  /* ============ 2D contour descent: the ravine zigzag ============ */
  MathVerseViz.register("mv-gd-2d-contour", function (host) {
    head(host, "orbit", "Descent on 2D contours — the ravine zigzag", "Contours of the loss; the path steps against the gradient. Switch the landscape and the learning rate to see glide, zigzag and divergence.");
    var cv = MV2D(host, { view: { x0: -5, x1: 5, y0: -3.4, y1: 3.4 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "land", type: "select", label: "loss", options: [["rav", "\\(x^2 + 10y^2\\) (ravine)"], ["bow", "\\(x^2 + y^2\\) (bowl)"]], value: "rav" },
      { id: "eta", type: "slider", label: "learning rate η", min: 0.01, max: 0.25, step: 0.005, value: 0.1 },
      { id: "steps", type: "slider", label: "steps", min: 1, max: 40, step: 1, value: 12 },
      { id: "btns", type: "buttons", buttons: [{ label: "Re-descend from (4, 2)", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var path = [];
    function FG() {
      if (ctl.get("land") === "rav") return { f: function (x, y) { return x * x + 10 * y * y; }, g: function (x, y) { return [2 * x, 20 * y]; }, levels: [0.5, 2, 5, 10, 18, 30, 50, 80] };
      return { f: function (x, y) { return x * x + y * y; }, g: function (x, y) { return [2 * x, 2 * y]; }, levels: [0.5, 1.5, 3, 5, 8, 12, 17, 23] };
    }
    function run() {
      var G = FG(), eta = ctl.get("eta"), n = Math.round(ctl.get("steps"));
      path = [[4, 2]];
      var px = 4, py = 2;
      for (var k = 0; k < n; k++) {
        var gr = G.g(px, py);
        px -= eta * gr[0]; py -= eta * gr[1];
        px = MVU.clamp(px, -4.8, 4.8); py = MVU.clamp(py, -3.2, 3.2);
        path.push([px, py]);
      }
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var G = FG();
      contours(cv, G.f, G.levels, "#d4af37", 1);
      for (var k = 0; k < path.length - 1; k++) cv.line(path[k][0], path[k][1], path[k + 1][0], path[k + 1][1], "#c9a53a", 2.4);
      path.forEach(function (p) { cv.point(p[0], p[1], "#a8a49b", 3.6); });
      cv.point(4, 2, "#eceae4", 6);
      cv.text("start", 4.2, 2.2, "#eceae4", 11);
      var last = path[path.length - 1];
      ro.set("after \\(" + (path.length - 1) + "\\) steps: position \\((" + MVU.fmt(last[0], 3) + ",\\ " + MVU.fmt(last[1], 3) + ")\\) &nbsp;·&nbsp; loss \\(= \\) <b>" + MVU.fmt(G.f(last[0], last[1]), 3) + "</b>" +
        (ctl.get("land") === "rav" && ctl.get("eta") >= 0.095 && ctl.get("eta") <= 0.105 ? " &nbsp;·&nbsp; note: y bounces between walls (η·20 ≈ 2, the oscillation boundary) while x glides" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", run);
    ctl.setReset(function () { ctl.set("land", "rav"); ctl.set("eta", 0.1); ctl.set("steps", 12); run(); });
    run();
    note(host, "<b>What to notice:</b> on the ravine \\(x^{2}+10y^{2}\\) with \\(\\eta = 0.1\\): \\(y\\) flips sign every step (\\(2 \\to -2 \\to 2\\)) — the walls are 10-times steeper and \\(\\eta\\cdot 20 = 2\\) sits exactly at the oscillation boundary — while \\(x\\) shrinks smoothly \\(4 \\to 3.2 \\to 2.56\\). The path zigzags across the valley instead of walking down it. Switch to the round bowl: same η glides straight in. Same algorithm, different conditioning, wildly different behavior.");
  });

  /* ============ SGD noise: full batch vs stochastic path ============ */
  MathVerseViz.register("mv-sgd-noise", function (host) {
    head(host, "graph", "SGD noise — full batch glides, single samples wiggle", "Both methods descend \\(f(x)=x^2\\) from \\(x_0=4\\): cyan uses the TRUE gradient, orange uses one noisy sample (unbiased, variance you control).");
    var cv = MV2D(host, { view: { x0: -1, x1: 25, y0: -1, y1: 9 }, height: 300 });
    var ctl = MVUI.controls(host, [
      { id: "sig", type: "slider", label: "gradient noise σ", min: 0, max: 6, step: 0.1, value: 2.5 },
      { id: "b", type: "slider", label: "batch size b", min: 1, max: 64, step: 1, value: 1 },
      { id: "eta", type: "slider", label: "learning rate η", min: 0.02, max: 0.3, step: 0.01, value: 0.1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Run 60 steps", onClick: run }, { label: "Regenerate noise", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null, fullP = [], sgdP = [];
    function run() {
      var eta = ctl.get("eta"), sig = ctl.get("sig"), b = Math.round(ctl.get("b"));
      var r = MVU.mulberry32(9001 + Math.floor(Math.random() * 1000));
      var xf = 4, xs = 4;
      fullP = [[0, 16]]; sgdP = [[0, 16]];
      for (var k = 1; k <= 60; k++) {
        xf = xf - eta * 2 * xf;
        var noise = gaussPair(r) * sig / Math.sqrt(b);
        xs = xs - eta * (2 * xs + noise);
        fullP.push([k, xf * xf]); sgdP.push([k, Math.max(0, xs * xs)]);
      }
      draw();
      drawChart();
      ro.set("theory: batch-mean noise variance \\(= \\sigma^2/b = \\) <b>" + MVU.fmt(sig * sig / b, 3) + "</b> (full batch: exactly 0) &nbsp;·&nbsp; final loss — full batch: <b>" + MVU.fmt(fullP[60][1], 4) + "</b>, stochastic: <b>" + MVU.fmt(sgdP[60][1], 4) + "</b>");
      MVU.renderMath(host);
    }
    function draw() {
      cv.clear(); cv.axes(5, 2);
      cv.plot(function (x) { return 16 * Math.exp(-0.09 * x); }, MVU.rgba("#8a867d", 0.6), 1.6, [4, 4]);
      for (var k = 1; k < fullP.length; k++) cv.line(fullP[k - 1][0], fullP[k - 1][1], fullP[k][0], fullP[k][1], "#a8a49b", 2.2);
      for (var k2 = 1; k2 < sgdP.length; k2++) cv.line(sgdP[k2 - 1][0], sgdP[k2 - 1][1], sgdP[k2][0], sgdP[k2][1], MVU.rgba("#e0635e", 0.9), 1.8);
      cv.text("loss", 1, 8.2, "#8a867d", 11);
      cv.text("steps →", 21, 0.5, "#8a867d", 11);
    }
    function drawChart() {
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "line", height: 220,
        labels: fullP.map(function (_, i) { return i; }),
        datasets: [
          { label: "full-batch position", data: fullP.map(function (p) { return +p[1].toFixed(3); }), color: "#a8a49b", points: false, fill: false },
          { label: "stochastic position", data: sgdP.map(function (p) { return +p[1].toFixed(3); }), color: "#e0635e", points: false, fill: false }
        ],
        yTitle: "f(x)", xTitle: "step", legend: true, maxXTicks: 12, animate: false
      });
    }
    ctl.on("__change", run);
    ctl.setReset(function () { ctl.set("sig", 2.5); ctl.set("b", 1); ctl.set("eta", 0.1); run(); });
    run();
    note(host, "<b>What to notice:</b> the cyan full-batch path is a smooth geometric glide. The orange path is jagged — every step is ONE example's gradient (truth + noise), yet on average it still heads downhill (unbiased!). Raise σ: wilder wiggle, same destination. Raise batch size to 32: the orange path straightens — variance \\(\\sigma^{2}/b\\) shrinks 32-fold at nearly no hardware cost. That trade is exactly why mini-batching rules deep learning.");
  });

  /* ============ learning-rate schedules ============ */
  MathVerseViz.register("mv-lr-schedule", function (host) {
    head(host, "clock", "Learning-rate schedules — pace the whole run", "Pick a schedule: the left chart shows η(t), the right shows the loss of GD under that exact schedule on a small quadratic.");
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;padding:6px 14px";
    host.appendChild(wrap);
    var c1 = document.createElement("div"); c1.style.cssText = "flex:1;min-width:240px";
    var c2 = document.createElement("div"); c2.style.cssText = "flex:1;min-width:240px";
    wrap.appendChild(c1); wrap.appendChild(c2);
    var ctl = MVUI.controls(host, [
      { id: "kind", type: "select", label: "schedule", options: [["const", "constant"], ["cos", "cosine decay"], ["step", "step decay (÷2 each third)"], ["exp", "exponential \\(\\gamma = 0.9\\)"], ["warm", "warmup + cosine"]], value: "cos" },
      { id: "emax", type: "slider", label: "peak η", min: 0.05, max: 1.5, step: 0.05, value: 1.1 },
      { id: "T", type: "slider", label: "horizon T (steps)", min: 10, max: 120, step: 5, value: 60 },
      { id: "btns", type: "buttons", buttons: [{ label: "Run training", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var chart1 = null, chart2 = null;
    function etaAt(t, T) {
      var emax = ctl.get("emax"), kind = ctl.get("kind");
      if (kind === "const") return emax;
      if (kind === "cos") return 0.5 * emax * (1 + Math.cos(Math.PI * t / T));
      if (kind === "step") return emax * (t < T / 3 ? 1 : t < 2 * T / 3 ? 0.5 : 0.25);
      if (kind === "exp") return emax * Math.pow(0.9, t);
      var w = Math.min(1, t / (T * 0.1)); // warmup over first 10%
      return w * 0.5 * emax * (1 + Math.cos(Math.PI * Math.max(0, t - T * 0.1) / (T * 0.9)));
    }
    function run() {
      var T = Math.round(ctl.get("T"));
      var etas = [], losses = [];
      var loss = [];
      // loss curves for three representative curvature-eta pairings? one clean 2D-free run on f(x)=x^2+3x^2... use scalar f(x)=x^2 from x=5
      var x = 5;
      for (var t = 0; t <= T; t++) {
        var e = etaAt(t, T);
        etas.push(+e.toFixed(4));
        losses.push(+((x * x)).toFixed(4));
        x = x - e * 2 * x;
        if (Math.abs(x) > 50) x = 50 * Math.sign(x);
      }
      if (chart1) chart1.destroy();
      chart1 = MVChart.create(c1, {
        type: "line", height: 250, labels: etas.map(function (_, i) { return i; }),
        datasets: [{ label: "η(t)", data: etas, color: "#d4af37", points: false, fill: false }],
        yTitle: "learning rate", xTitle: "step", legend: true, maxXTicks: 12, animate: false
      });
      if (chart2) chart2.destroy();
      chart2 = MVChart.create(c2, {
        type: "line", height: 250, labels: losses.map(function (_, i) { return i; }),
        datasets: [{ label: "training loss \\(f(x)=x^2\\)", data: losses, color: "#c9a53a", points: false, fill: false }],
        yTitle: "loss", xTitle: "step", legend: true, maxXTicks: 12, animate: false
      });
      var mid = etaAt(Math.round(T / 2), T);
      ro.set("\\(\\eta\\) at the halfway step: <b>" + MVU.fmt(mid, 4) + "</b> (cosine halves the peak) &nbsp;·&nbsp; final \\(|x|\\): <b>" + MVU.fmt(Math.abs(x), 4) + "</b>" + (ctl.get("kind") === "const" && ctl.get("emax") > 1 ? " — constant η &gt; 1 OSCILLATES/EXPLODES here; the same peak under decay is tamed once it shrinks" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", run);
    ctl.setReset(function () { ctl.set("kind", "cos"); ctl.set("emax", 1.1); ctl.set("T", 60); run(); });
    run();
    note(host, "<b>What to notice:</b> with a constant η the loss curve is a straight exponential glide — and if η crosses the stability bound it oscillates forever. Cosine halves the rate by the midpoint (\\(\\eta_{T/2} = \\eta_{\\max}/2\\)) and lands near 0: fast early, precise late. Step decay is its staircase cousin. Warmup spends the first 10 percent ramping — insurance for the noisy early steps. Same optimizer, same data: the schedule alone reshapes the whole run.");
  });

  /* ============ momentum trace vs plain GD ============ */
  MathVerseViz.register("mv-momentum-trace", function (host) {
    head(host, "zap", "Momentum — the heavy ball on \\(f(x)=x^2\\)", "Both walkers start at \\(x_0 = 4\\): cyan is plain GD, orange carries velocity \\(v = \\beta v + g\\). Same η for both — watch who wins.");
    var cv = MV2D(host, { view: { x0: -1, x1: 12, y0: -1, y1: 17 }, height: 320 });
    var ctl = MVUI.controls(host, [
      { id: "beta", type: "slider", label: "momentum β", min: 0, max: 0.99, step: 0.01, value: 0.9 },
      { id: "eta", type: "slider", label: "learning rate η", min: 0.02, max: 0.3, step: 0.01, value: 0.1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Run 5 steps", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function run() {
      var beta = ctl.get("beta"), eta = ctl.get("eta");
      var xg = 4, xm = 4, v = 0;
      var gP = [[0, 16]], mP = [[0, 16]], vs = [];
      for (var k = 1; k <= 5; k++) {
        xg = xg - eta * 2 * xg;
        gP.push([k, xg * xg]);
        v = beta * v + 2 * xm;
        xm = xm - eta * v;
        mP.push([k, xm * xm]);
        vs.push(+v.toFixed(3));
      }
      draw(gP, mP);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 180,
        labels: ["v1", "v2", "v3", "v4", "v5"],
        datasets: [{ label: "momentum velocity v", data: vs, color: "#e0635e", fillA: 0.6 }],
        yTitle: "velocity", beginZero: true, xTitle: "step"
      });
      var eff = eta / (1 - beta);
      ro.set("trace: \\(v_2 = \\) <b>" + MVU.fmt(vs[1], 2) + "</b>, \\(x_2^{\\text{mom}} = \\) <b>" + MVU.fmt(mP[2][1], 2) + "</b> vs plain GD \\(x_2 = \\) " + MVU.fmt(gP[2][1], 2) +
        " &nbsp;·&nbsp; effective learning rate \\(\\eta/(1-\\beta) = \\) <b>" + MVU.fmt(eff, 3) + "</b>" + (eff > 1.2 ? " (large — momentum also amplifies η)" : ""));
      MVU.renderMath(host);
    }
    function draw(gP, mP) {
      cv.clear(); cv.axes(1, 2);
      cv.plot(function (x) { return x * x; }, "#c9a53a", 2.4);
      for (var k = 1; k < gP.length; k++) {
        cv.line(Math.sqrt(gP[k - 1][0] ? gP[k - 1][1] : gP[k - 1][1]), 0, 0, 0, "#00000000", 0); // no-op keep
      }
      gP.forEach(function (p, i) { var xg = Math.sqrt(Math.max(0, p[1])); cv.point(xg * (i === 0 ? 1 : 1), p[1], "#a8a49b", 5); if (i) cv.text("GD" + i, xg + 0.15, p[1] - 0.5, "#a8a49b", 10); });
      mP.forEach(function (p, i) { var xm = Math.sqrt(Math.max(0, p[1])); cv.point(xm, p[1], "#e0635e", 5); if (i) cv.text("M" + i, xm + 0.15, p[1] + 0.5, "#e0635e", 10); });
      cv.text("f(x) = x²", 8.6, 15.2, "#8a867d", 12);
    }
    ctl.on("__change", run);
    ctl.setReset(function () { ctl.set("beta", 0.9); ctl.set("eta", 0.1); run(); });
    run();
    note(host, "<b>What to notice:</b> at \\(\\beta = 0.9\\): \\(v_1 = 8\\), \\(v_2 = 0.9(8) + 6.4 = 13.6\\) — velocity COMPOUNDS while the gradient shrinks, so by step 2 momentum sits at \\(x = 1.84\\) versus plain GD's \\(2.56\\). The velocity bars show the compounding; the effective rate \\(\\eta/(1-\\beta)\\) shows the catch — with \\(\\beta = 0.99\\) the same η becomes a \\(100\\times\\) stride, and the ball overshoots. Push β to 0.99 and watch the first steps leap past the minimum.");
  });

  /* ============ optimizer race on the ravine ============ */
  MathVerseViz.register("mv-optimizer-race", function (host) {
    head(host, "play", "Optimizer race on the ravine \\(x^2 + 10y^2\\)", "Five optimizers, same start (4, 2), same base η. Contours show the terrain; the scorecard reports each final loss.");
    var cv = MV2D(host, { view: { x0: -4.6, x1: 4.6, y0: -3.2, y1: 3.2 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "eta", type: "slider", label: "base η", min: 0.02, max: 0.2, step: 0.01, value: 0.1 },
      { id: "steps", type: "slider", label: "steps", min: 5, max: 60, step: 5, value: 30 },
      { id: "btns", type: "buttons", buttons: [{ label: "Race!", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var paths = [];
    function run() {
      var eta = ctl.get("eta"), n = Math.round(ctl.get("steps"));
      var f = function (x, y) { return x * x + 10 * y * y; };
      var g = function (x, y) { return [2 * x, 20 * y]; };
      var S = [
        { name: "GD", color: "#8a867d", init: function () { return { x: 4, y: 2, v: [0, 0], s: [0, 0], G: [0, 0], m: [0, 0], vv: [0, 0] }; },
          step: function (st) { var gr = g(st.x, st.y); st.x -= eta * gr[0]; st.y -= eta * gr[1]; } },
        { name: "Momentum", color: "#d4af37", init: function () { return { x: 4, y: 2, v: [0, 0] }; },
          step: function (st) { var gr = g(st.x, st.y); st.v[0] = 0.9 * st.v[0] + gr[0]; st.v[1] = 0.9 * st.v[1] + gr[1]; st.x -= eta * st.v[0]; st.y -= eta * st.v[1]; } },
        { name: "RMSProp", color: "#58b98c", init: function () { return { x: 4, y: 2, s: [0, 0] }; },
          step: function (st) { var gr = g(st.x, st.y); for (var i = 0; i < 2; i++) st.s[i] = 0.9 * st.s[i] + 0.1 * gr[i] * gr[i]; st.x -= eta * gr[0] / (Math.sqrt(st.s[0]) + 1e-8); st.y -= eta * gr[1] / (Math.sqrt(st.s[1]) + 1e-8); } },
        { name: "AdaGrad", color: "#e8c96a", init: function () { return { x: 4, y: 2, G: [0, 0] }; },
          step: function (st) { var gr = g(st.x, st.y); for (var i = 0; i < 2; i++) st.G[i] += gr[i] * gr[i]; st.x -= eta * gr[0] / (Math.sqrt(st.G[0]) + 1e-8); st.y -= eta * gr[1] / (Math.sqrt(st.G[1]) + 1e-8); } },
        { name: "Adam", color: "#e0635e", init: function () { return { x: 4, y: 2, m: [0, 0], vv: [0, 0] }; },
          step: function (st) { var gr = g(st.x, st.y), t = st.t || (st.t = 0); st.t = t = t + 1;
            for (var i = 0; i < 2; i++) { st.m[i] = 0.9 * st.m[i] + 0.1 * gr[i]; st.vv[i] = 0.999 * st.vv[i] + 0.001 * gr[i] * gr[i]; }
            var mh0 = st.m[0] / (1 - Math.pow(0.9, st.t)), vh0 = Math.sqrt(st.vv[0] / (1 - Math.pow(0.999, st.t)));
            var mh1 = st.m[1] / (1 - Math.pow(0.9, st.t)), vh1 = Math.sqrt(st.vv[1] / (1 - Math.pow(0.999, st.t)));
            st.x -= eta * mh0 / (vh0 + 1e-8); st.y -= eta * mh1 / (vh1 + 1e-8); } }
      ];
      paths = S.map(function (o) { return { name: o.name, color: o.color, pts: [[4, 2]], st: o.init(), tick: o.step }; });
      for (var k = 0; k < n; k++) {
        paths.forEach(function (p) {
          p.tick(p.st);
          p.st.x = MVU.clamp(p.st.x, -4.4, 4.4); p.st.y = MVU.clamp(p.st.y, -3, 3);
          p.pts.push([p.st.x, p.st.y]);
        });
      }
      draw();
      var score = paths.map(function (p) {
        var q = p.pts[p.pts.length - 1];
        return p.name + ": <b>" + MVU.fmt(f(q[0], q[1]), 4) + "</b>";
      }).join(" &nbsp;·&nbsp; ");
      ro.set("final loss after \\(" + n + "\\) steps — " + score + " &nbsp;·&nbsp; \\(f^{*} = 0\\) at the origin");
      MVU.renderMath(host);
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      contours(cv, function (x, y) { return x * x + 10 * y * y; }, [0.5, 2, 5, 10, 18, 30, 50], "#d4af37", 1);
      paths.forEach(function (p) {
        for (var k = 0; k < p.pts.length - 1; k++) cv.line(p.pts[k][0], p.pts[k][1], p.pts[k + 1][0], p.pts[k + 1][1], MVU.rgba(p.color, 0.9), 2);
        var q = p.pts[p.pts.length - 1];
        cv.point(q[0], q[1], p.color, 5.5);
        cv.text(p.name, q[0] + 0.12, q[1] - 0.3, p.color, 10);
      });
      cv.point(4, 2, "#eceae4", 6);
    }
    ctl.on("__change", run);
    ctl.setReset(function () { ctl.set("eta", 0.1); ctl.set("steps", 30); run(); });
    run();
    note(host, "<b>What to notice:</b> plain GD (grey) zigzags between the \\(y\\)-walls and barely descends the valley. Momentum (blue) damps the zigzag and glides along the floor. RMSProp, AdaGrad and Adam normalize each coordinate by its own gradient history — they take short careful steps on the steep \\(y\\)-axis and full steps on gentle \\(x\\): paths hug the valley. Watch the scorecard after 30+ steps: adaptivity turns a crawl into a sprint on ill-conditioned terrain — and AdaGrad's fading steps show up as the slowest of the three adaptives.");
  });

  /* ============ Adam step calculator ============ */
  MathVerseViz.register("mv-adam-step", function (host) {
    head(host, "calc", "Adam's first steps, bias-corrected — the math live", "\\(f(x)=x^2\\): choose the current point and rates. Adam's \\(m\\), \\(v\\), corrections \\(\\hat{m}, \\hat{v}\\) and the resulting step update every slider move.");
    var cv = MV2D(host, { view: { x0: 0, x1: 10, y0: -1, y1: 6 }, height: 300 });
    var ctl = MVUI.controls(host, [
      { id: "xk", type: "slider", label: "current x", min: 0.5, max: 9.5, step: 0.1, value: 4 },
      { id: "b1", type: "slider", label: "β1", min: 0, max: 0.99, step: 0.01, value: 0.9 },
      { id: "b2", type: "slider", label: "β2", min: 0.5, max: 0.999, step: 0.001, value: 0.999 },
      { id: "eta", type: "slider", label: "η", min: 0.01, max: 1, step: 0.01, value: 0.1 },
      { id: "t", type: "slider", label: "step number t (1 = first)", min: 1, max: 10, step: 1, value: 1 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 1);
      cv.plot(function (x) { return x * x / 20; }, "#c9a53a", 2.4);
      var xk = ctl.get("xk"), t = Math.round(ctl.get("t")), g = 2 * xk;
      var b1 = ctl.get("b1"), b2 = ctl.get("b2"), eta = ctl.get("eta");
      // simulate t steps of Adam from x=... for the trajectory (up to t), only plot final point for current t
      var m = 0, v = 0, x = xk;
      for (var s = 1; s <= t; s++) {
        var gg = 2 * x;
        m = b1 * m + (1 - b1) * gg;
        v = b2 * v + (1 - b2) * gg * gg;
        var mh = m / (1 - Math.pow(b1, s)), vh = v / (1 - Math.pow(b2, s));
        x = x - eta * mh / (Math.sqrt(vh) + 1e-8);
        if (s === t) {
          cv.point(xk, gg * gg / 40, "#e2c25c", 6);
          cv.point(x, 2 * x * x / 40, "#a8a49b", 6.5);
          cv.arrow(xk, gg * gg / 40 + 0.15, x, 2 * x * x / 40 + 0.15, "#eceae4", 2);
          ro.set("gradient \\(g = 2x = \\) " + MVU.fmt(g, 2) + " &nbsp;·&nbsp; \\(m = \\) " + MVU.fmt(m, 4) + ", \\(\\hat{m} = \\) <b>" + MVU.fmt(mh, 3) + "</b> &nbsp;·&nbsp; \\(v = \\) " + MVU.fmt(v, 5) + ", \\(\\hat{v} = \\) <b>" + MVU.fmt(vh, 2) + "</b>" +
            "<br>step \\(= \\eta\\,\\hat{m}/(\\sqrt{\\hat{v}} + \\epsilon) = \\) <b>" + MVU.fmt(eta * mh / (Math.sqrt(vh) + 1e-8), 4) + "</b> &nbsp;·&nbsp; new \\(x = \\) <b>" + MVU.fmt(x, 4) + "</b>" +
            (t === 1 ? " &nbsp;·&nbsp; at \\(t=1\\): \\(\\hat{m} = g\\), \\(\\hat{v} = g^2\\) exactly — bias correction makes the FIRST step size exactly \\(\\eta\\)" : " &nbsp;·&nbsp; later steps blend \\(t\\) gradients of history"));
        }
      }
      if (t > 1) ro.set(ro.el.innerHTML); // keep last computed readout from loop
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("xk", 4); ctl.set("b1", 0.9); ctl.set("b2", 0.999); ctl.set("eta", 0.1); ctl.set("t", 1); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(t=1\\) with defaults, \\(m = 0.8\\) but \\(\\hat{m} = 0.8/(1-0.9) = 8\\) — the correction EXACTLY undoes the zero-start, so the first Adam step is precisely \\(\\eta\\) long regardless of gradient size: scale-free from step one. Slide \\(t\\) up: \\(\\hat{m}\\) becomes a longer average (momentum) while \\(\\hat{v}\\) (~1000-step memory) stabilizes the normalizer. Change the current point: the step barely changes — that invariance is Adam's superpower and its controversy.");
  });

  /* ============ Newton vs GD with Taylor parabola ============ */
  MathVerseViz.register("mv-newton-vs-gd", function (host) {
    head(host, "calc", "Newton vs gradient descent — curvature chooses the stride", "\\(f(x) = x^4/4\\): cyan walks by gradients, orange jumps to the bottom of the local parabola (the dashed quadratic fit). Step both along.");
    var cv = MV2D(host, { view: { x0: -0.5, x1: 2.6, y0: -0.4, y1: 4.4 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "x0", type: "slider", label: "start x0", min: 0.6, max: 2.4, step: 0.05, value: 2 },
      { id: "eta", type: "slider", label: "GD η", min: 0.01, max: 0.3, step: 0.01, value: 0.1 },
      { id: "btns", type: "buttons", buttons: [
        { label: "One round (GD + Newton)", onClick: round },
        { label: "Reset to x0", onClick: reset }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var xg, xn, tg, tn;
    function f(x) { return x * x * x * x / 4; }
    function reset() { xg = ctl.get("x0"); xn = ctl.get("x0"); tg = 0; tn = 0; draw(); }
    function round() {
      xg = xg - ctl.get("eta") * Math.pow(xg, 3); tg++;
      xn = xn - Math.pow(xn, 3) / (3 * xn * xn); tn++;
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(0.5, 1);
      cv.plot(f, "#c9a53a", 2.6);
      // Taylor parabola at Newton's point: f + f' p + f'' p^2 / 2
      var a = f(xn), b = Math.pow(xn, 3), c = 3 * xn * xn / 2;
      cv.plot(function (x) { return a + b * (x - xn) + c * (x - xn) * (x - xn); }, MVU.rgba("#e2c25c", 0.8), 1.6, [5, 4]);
      cv.point(xg, f(xg), "#a8a49b", 6); cv.text("GD " + tg, xg + 0.06, f(xg) + 0.25, "#a8a49b", 10);
      cv.point(xn, f(xn), "#e0635e", 6); cv.text("N " + tn, xn + 0.06, f(xn) - 0.35, "#e0635e", 10);
      ro.set("GD: \\(x_{" + tg + "} = \\) <b>" + MVU.fmt(xg, 4) + "</b> (\\(f = \\) " + MVU.fmt(f(xg), 4) + ") &nbsp;·&nbsp; Newton: \\(x_{" + tn + "} = \\) <b>" + MVU.fmt(xn, 4) + "</b> (\\(f = \\) " + MVU.fmt(f(xn), 4) + ")" +
        "<br>Newton step computed: \\(f'/f'' = " + MVU.fmt(Math.pow(xn, 3), 3) + "/" + MVU.fmt(3 * xn * xn, 3) + " = \\) " + MVU.fmt(Math.pow(xn, 3) / (3 * xn * xn || 1e-9), 4) + " — the parabola's bottom, no η needed");
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { reset(); });
    ctl.setReset(function () { ctl.set("x0", 2); ctl.set("eta", 0.1); reset(); });
    reset();
    note(host, "<b>What to notice:</b> the dashed curve is the parabola matching \\(f\\)'s value, slope AND curvature at the orange point — Newton simply jumps to ITS minimum (\\(x - f'/f''\\)). Each round: GD inches along (\\(2 \\to 1.2\\) with \\(\\eta = 0.1\\)) while Newton takes the curvature-sized leap (\\(2 \\to 1.33 \\to 0.89\\)). Near the minimum the orange error SQUARS each step — quadratic convergence — while cyan shrinks by a fixed factor. The price: Newton needed \\(f''\\), which deep networks cannot afford.");
  });

  /* ============ Hessian eigenvalues and conditioning ============ */
  MathVerseViz.register("mv-hessian-eigen", function (host) {
    head(host, "cube", "Hessian eigenvalues — the curvature map", "\\(f = a x^2 + c y^2\\): the eigenvalues of \\(H\\) are the curvatures along the axes. Watch the ellipse, the condition number, and GD's path change with them.");
    var cv = MV2D(host, { view: { x0: -4.6, x1: 4.6, y0: -3.2, y1: 3.2 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "a", type: "slider", label: "curvature a (x-direction)", min: 0.4, max: 20, step: 0.2, value: 2 },
      { id: "c", type: "slider", label: "curvature c (y-direction)", min: 0.4, max: 20, step: 0.2, value: 10 },
      { id: "steps", type: "slider", label: "GD steps", min: 2, max: 30, step: 1, value: 14 },
      { id: "btns", type: "buttons", buttons: [{ label: "Re-descend", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    function run() {
      var a = ctl.get("a"), c = ctl.get("c"), n = Math.round(ctl.get("steps"));
      var lmax = 2 * Math.max(a, c), lmin = 2 * Math.min(a, c);
      var eta = Math.min(0.9 / lmax, 0.2); // safe rate just under the stability bound
      var px = 3.6, py = 2.6, pts = [[px, py]];
      for (var k = 0; k < n; k++) { px -= eta * 2 * a * px; py -= eta * 2 * c * py; pts.push([px, py]); }
      draw(pts, lmax, lmin);
      ro.set("Hessian \\(H = \\text{diag}(" + MVU.fmt(2 * a, 1) + ", " + MVU.fmt(2 * c, 1) + ")\\) &nbsp;·&nbsp; eigenvalues \\(\\lambda = " + MVU.fmt(2 * a, 1) + ", " + MVU.fmt(2 * c, 1) + "\\) &nbsp;·&nbsp; condition number \\(\\kappa = \\) <b>" + MVU.fmt(lmax / lmin, 2) + "</b>" +
        "<br>GD's stable rate is capped by \\(2/\\lambda_{\\max} = \\) " + MVU.fmt(2 / lmax, 3) + " — progress along the FLAT direction then runs at rate \\(1 - \\eta\\lambda_{\\min}\\): the \\(\\kappa\\)-fold slowness" + (lmax / lmin > 4 ? " (visible as the path hugging walls)" : ""));
      MVU.renderMath(host);
    }
    function draw(pts, lmax, lmin) {
      var a = ctl.get("a"), c = ctl.get("c");
      cv.clear(); cv.axes(1, 1);
      contours(cv, function (x, y) { return a * x * x + c * y * y; }, [0.6, 2.5, 6, 11, 18, 27], "#d4af37", 1);
      // principal axes arrows scaled by 1/sqrt(lambda) (the Newton-stride preview)
      var s1 = 2.2 / Math.sqrt(2 * a), s2 = 2.2 / Math.sqrt(2 * c);
      cv.arrow(0, 0, s1, 0, "#a8a49b", 2.4);
      cv.arrow(0, 0, 0, s2, "#e8c96a", 2.4);
      cv.text("1/√λx", s1 + 0.15, 0.25, "#a8a49b", 10);
      cv.text("1/√λy", 0.2, s2 + 0.25, "#e8c96a", 10);
      for (var k = 0; k < pts.length - 1; k++) cv.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], "#c9a53a", 2.4);
      pts.forEach(function (p) { cv.point(p[0], p[1], "#e0635e", 3.4); });
    }
    ctl.on("__change", run);
    ctl.setReset(function () { ctl.set("a", 2); ctl.set("c", 10); ctl.set("steps", 14); run(); });
    run();
    note(host, "<b>What to notice:</b> eigenvalues ARE curvatures: \\(a = 2\\) means the slope doubles every unit along x. Equal curvatures (\\(a = c\\)) give circular contours and a straight GD path. Make \\(c = 20\\) while \\(a = 2\\): condition number 10, and the path visibly zigzags — GD's single η is strangled by the steep axis. The arrows mark \\(1/\\sqrt{\\lambda}\\): the stride Newton would take per direction (long on flat, short on steep) — exactly the imbalance that second-order and adaptive methods correct.");
  });
})();
