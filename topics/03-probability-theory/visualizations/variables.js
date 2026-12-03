/* MathVerse — T03 visualizations: variables.js
   Modules: mv-rv-pmf, mv-continuous-rv, mv-covariance-scatter,
            mv-joint-marginal, mv-lln-clt                            */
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
  function gaussPair(r) {
    var u = Math.max(r(), 1e-9), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ============ PMF builder with E[X] and Var ============ */
  MathVerseViz.register("mv-rv-pmf", function (host) {
    head(host, "chart", "Random variable: PMF, expectation & variance", "Set the six outcome weights — the PMF normalizes, and E[X], E[X²], Var update live.");
    var ctl = MVUI.controls(host, [
      { id: "w1", type: "slider", label: "weight 1", min: 0, max: 10, step: 1, value: 1 },
      { id: "w2", type: "slider", label: "weight 2", min: 0, max: 10, step: 1, value: 1 },
      { id: "w3", type: "slider", label: "weight 3", min: 0, max: 10, step: 1, value: 1 },
      { id: "w4", type: "slider", label: "weight 4", min: 0, max: 10, step: 1, value: 1 },
      { id: "w5", type: "slider", label: "weight 5", min: 0, max: 10, step: 1, value: 1 },
      { id: "w6", type: "slider", label: "weight 6", min: 0, max: 10, step: 1, value: 1 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var w = [1, 2, 3, 4, 5, 6].map(function (k) { return ctl.get("w" + k); });
      var S = w.reduce(function (a, b) { return a + b; }, 0) || 1;
      var p = w.map(function (v) { return v / S; });
      var EX = 0, EX2 = 0;
      for (var k = 1; k <= 6; k++) { EX += k * p[k - 1]; EX2 += k * k * p[k - 1]; }
      var V = EX2 - EX * EX;
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300,
        labels: ["1", "2", "3", "4", "5", "6"],
        datasets: [{ label: "p(x)", data: p.map(function (v) { return +v.toFixed(3); }), color: "#a8a49b", fillA: 0.7 }],
        yTitle: "probability", beginZero: true, xTitle: "outcome x"
      });
      ro.set("\\(E[X] = \\) <b>" + MVU.fmt(EX, 3) + "</b> &nbsp;·&nbsp; \\(E[X^2] = \\) <b>" + MVU.fmt(EX2, 3) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = E[X^2]-\\mu^2 = \\) <b>" + MVU.fmt(V, 3) + "</b> &nbsp;·&nbsp; \\(\\sigma = \\) <b>" + MVU.fmt(Math.sqrt(V), 3) + "</b> &nbsp;·&nbsp; \\(\\sum p = 1\\) ✓");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { [1, 2, 3, 4, 5, 6].forEach(function (k) { ctl.set("w" + k, 1); }); draw(); });
    draw();
    note(host, "<b>What to notice:</b> weights normalize into the PMF (masses sum to 1 — axiom two). Equal weights give \\(\\mu = 3.5\\), \\(\\text{Var} \\approx 2.92\\). Make 1 and 6 huge: the mean stays near 3.5 but \\(\\sigma\\) EXPLODES — variance measures spread, not location. All-on-3: variance collapses to 0 (a constant).");
  });

  /* ============ continuous PDF with shaded interval ============ */
  MathVerseViz.register("mv-continuous-rv", function (host) {
    head(host, "wave", "Continuous variables: PDF areas & the CDF", "Shade an interval under the density — its area IS the probability; watch the CDF climb.");
    var cv = MV2D(host, { view: { x0: -4, x1: 6, y0: -0.1, y1: 2.2 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "f", type: "select", label: "density", options: [["un", "Uniform(0, 1)"], ["no", "Normal(0, 1)"], ["ex", "Exponential(1)"]], value: "no" },
      { id: "a", type: "slider", label: "interval a", min: -4, max: 5, step: 0.1, value: -1 },
      { id: "b", type: "slider", label: "interval b", min: -3, max: 6, step: 0.1, value: 1 }
    ]);
    var ro = MVUI.readout(host);
    var D = {
      un: { f: function (x) { return x >= 0 && x <= 1 ? 1 : 0; }, F: function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; } },
      no: { f: function (x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }, F: function (x) { return 0.5 * (1 + erf(x / Math.SQRT2)); } },
      ex: { f: function (x) { return x >= 0 ? Math.exp(-x) : 0; }, F: function (x) { return x < 0 ? 0 : 1 - Math.exp(-x); } }
    };
    function erf(x) {
      var t = 1 / (1 + 0.3275911 * Math.abs(x));
      var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return x >= 0 ? y : -y;
    }
    function draw() {
      cv.clear(); cv.axes(1, 0.5);
      var S = D[ctl.get("f")];
      // shaded interval
      var a = Math.min(ctl.get("a"), ctl.get("b")), b = Math.max(ctl.get("a"), ctl.get("b"));
      cv.ctx.beginPath();
      var first = true;
      for (var x = a; x <= b + 1e-9; x += 0.02) {
        var y = S.f(x);
        if (first) { cv.ctx.moveTo(cv.X(x), cv.Y(0)); first = false; }
        cv.ctx.lineTo(cv.X(x), cv.Y(y));
      }
      cv.ctx.lineTo(cv.X(b), cv.Y(0));
      cv.ctx.closePath();
      cv.ctx.fillStyle = MVU.rgba("#a8a49b", 0.4); cv.ctx.fill();
      cv.plot(S.f, "#d4af37", 2.6);
      cv.line(a, 0, a, S.f(a), MVU.rgba("#eceae4", 0.6), 1.4, [3, 3]);
      cv.line(b, 0, b, S.f(b), MVU.rgba("#eceae4", 0.6), 1.4, [3, 3]);
      var prob = S.F(b) - S.F(a);
      ro.set("\\(P(" + MVU.fmt(a, 1) + " \\u2264 X \\u2264 " + MVU.fmt(b, 1) + ") = F(b) - F(a) = \\) <b>" + MVU.fmt(prob, 4) + "</b> &nbsp;·&nbsp; \\(F(a) = \\) <b>" + MVU.fmt(S.F(a), 4) + "</b>, \\(F(b) = \\) <b>" + MVU.fmt(S.F(b), 4) + "</b> &nbsp;·&nbsp; \\(P(X = x) = 0\\) for every single point");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("f", "no"); ctl.set("a", -1); ctl.set("b", 1); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the shaded area is the probability — integrals, not point values (a single point's slice has zero width ⇒ zero probability). Uniform: flat density, probability = width. Exponential: decays toward 0, always positive. The CDF-difference identity \\(F(b)-F(a)\\) prices every interval.");
  });

  /* ============ covariance / correlation scatter ============ */
  MathVerseViz.register("mv-covariance-scatter", function (host) {
    head(host, "graph", "Covariance & correlation on a scatter", "Slide the correlation ρ — the cloud tilts; sample covariance and r update live.");
    var cv = MV2D(host, { view: { x0: -5, x1: 5, y0: -4, y1: 4 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "rho", type: "slider", label: "correlation ρ", min: -0.95, max: 0.95, step: 0.05, value: 0.7 },
      { id: "n", type: "slider", label: "points", min: 20, max: 400, step: 10, value: 150 },
      { id: "btns", type: "buttons", buttons: [{ label: "Regenerate", onClick: regenerate }] }
    ]);
    var ro = MVUI.readout(host);
    var pts = [];
    function regenerate() {
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var rho = ctl.get("rho"), n = Math.round(ctl.get("n"));
      pts = [];
      for (var i = 0; i < n; i++) {
        var z1 = gaussPair(r), z2 = gaussPair(r);
        pts.push([z1 * 1.8, (rho * z1 + Math.sqrt(1 - rho * rho) * z2) * 1.4]);
      }
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      pts.forEach(function (p) { cv.point(p[0], p[1], MVU.rgba("#e2c25c", 0.6), 3.4); });
      // fit line
      var n = pts.length, sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
      pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxy += p[0] * p[1]; sxx += p[0] * p[0]; syy += p[1] * p[1]; });
      var mx = sx / n, my = sy / n;
      var cov = sxy / n - mx * my;
      var vx = sxx / n - mx * mx, vy = syy / n - my * my;
      var rho = cov / Math.sqrt(Math.max(vx * vy, 1e-12));
      if (Math.abs(vx) > 1e-9) {
        var slope = cov / vx;
        cv.line(-4.8, my + slope * (-4.8 - mx), 4.8, my + slope * (4.8 - mx), MVU.rgba("#a8a49b", 0.85), 2.4);
      }
      ro.set("sample \\(\\text{Cov} = \\) <b>" + MVU.fmt(cov, 3) + "</b> &nbsp;·&nbsp; sample \\(\\rho = \\) <b>" + MVU.fmt(rho, 3) + "</b> &nbsp;·&nbsp; \\(\\sigma_X = \\) <b>" + MVU.fmt(Math.sqrt(vx), 2) + "</b>, \\(\\sigma_Y = \\) <b>" + MVU.fmt(Math.sqrt(vy), 2) + "</b>" +
        "<br>" + (rho > 0.3 ? "Tilted up: above-average X pairs with above-average Y (positive covariance)." : rho < -0.3 ? "Tilted down: opposition (negative covariance)." : "No linear tilt — but check the SHAPE: nonlinear dependence can hide from ρ."));
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { if (pts.length !== Math.round(ctl.get("n"))) regenerate(); else draw(); });
    ctl.setReset(function () { ctl.set("rho", 0.7); ctl.set("n", 150); regenerate(); });
    regenerate();
    note(host, "<b>What to notice:</b> \\(\\rho\\) controls the cloud's tilt; the cyan line is the least-squares trend its covariance implies. At \\(\\rho = 0\\) the fit is flat — yet any curved pattern would still be perfect dependence: zero correlation ≠ independence. The sample estimates converge to the slider's \\(\\rho\\) as \\(n\\) grows (LLN again).");
  });

  /* ============ joint table: marginals & conditionals ============ */
  MathVerseViz.register("mv-joint-marginal", function (host) {
    head(host, "layers", "Joint table → marginals & conditional rows", "Edit the six joint cells; row/column sums build the marginals, rows renormalize into conditionals.");
    var stage = document.createElement("div");
    stage.style.cssText = "padding:16px;overflow-x:auto";
    host.appendChild(stage);
    var P = [[0.10, 0.20], [0.30, 0.40]]; // P(X=x, Y=y), x,y in {1,2}
    var ro = MVUI.readout(host);
    function render() {
      var rx = [P[0][0] + P[0][1], P[1][0] + P[1][1]];
      var cy = [P[0][0] + P[1][0], P[0][1] + P[1][1]];
      var total = rx[0] + rx[1];
      var h = "<table style='border-collapse:collapse;font-family:var(--font-mono);font-size:0.92rem'><tr>" +
        "<td style='padding:6px 12px;color:var(--tx-3)'>P(X, Y)</td><td style='padding:6px 12px;color:#e2c25c;font-weight:700'>Y = 1</td><td style='padding:6px 12px;color:#e2c25c;font-weight:700'>Y = 2</td><td style='padding:6px 12px;color:#e8c96a;font-weight:700'>Σ → P(X)</td></tr>";
      for (var x = 0; x < 2; x++) {
        h += "<tr><td style='padding:6px 12px;color:#d4af37;font-weight:700'>X = " + (x + 1) + "</td>";
        for (var y = 0; y < 2; y++) {
          h += "<td style='padding:4px'><input type='text' value='" + P[x][y] + "' data-x='" + x + "' data-y='" + y + "' style='width:72px;background:var(--bg-input);border:1px solid var(--line);color:var(--tx-1);font-family:var(--font-mono);text-align:center;padding:6px;border-radius:6px'></td>";
        }
        h += "<td style='padding:6px 12px;color:#e8c96a'>" + MVU.fmt(rx[x], 3) + "</td></tr>";
      }
      h += "<tr><td style='padding:6px 12px;color:#e8c96a;font-weight:700'>Σ → P(Y)</td><td style='padding:6px 12px;color:#e8c96a'>" + MVU.fmt(cy[0], 3) + "</td><td style='padding:6px 12px;color:#e8c96a'>" + MVU.fmt(cy[1], 3) + "</td><td style='padding:6px 12px;color:#a8a49b;font-weight:700'>" + MVU.fmt(total, 3) + (Math.abs(total - 1) < 0.001 ? " ✓" : " ⚠ ≠ 1") + "</td></tr></table>";
      var c1 = rx[0] > 0 ? P[0][1] / rx[0] : 0, c2 = rx[1] > 0 ? P[1][1] / rx[1] : 0;
      h += "<div class='mono' style='margin-top:10px;color:var(--tx-2)'>P(Y=2 | X=1) = " + MVU.fmt(P[0][1], 2) + "/" + MVU.fmt(rx[0], 2) + " = <b style='color:#a8a49b'>" + MVU.fmt(c1, 3) + "</b> &nbsp;·&nbsp; P(Y=2 | X=2) = " + MVU.fmt(P[1][1], 2) + "/" + MVU.fmt(rx[1], 2) + " = <b style='color:#a8a49b'>" + MVU.fmt(c2, 3) + "</b>" +
        " &nbsp;·&nbsp; independence check cell (1,1): product-of-margins = <b>" + MVU.fmt(rx[0] * cy[0], 3) + "</b> vs joint <b>" + MVU.fmt(P[0][0], 3) + "</b></div>";
      stage.innerHTML = h;
      stage.querySelectorAll("input").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var v = MVU.num(inp.value);
          if (!isNaN(v) && v >= 0) P[+inp.dataset.x][+inp.dataset.y] = v;
          render();
        });
      });
      ro.set("Yellow margins sum each row/column (marginalization); the grand total must be exactly 1. Rows renormalized by their \\(P(x)\\) give the conditional distributions — equal rows would mean independence.");
      MVU.renderMath(host);
    }
    var rstBtn = document.createElement("div");
    rstBtn.style.cssText = "padding:0 16px 12px";
    rstBtn.innerHTML = "<button class='btn btn-ghost btn-sm'>" + MVU.icon("refresh", 13) + " Reset</button>";
    host.appendChild(rstBtn);
    rstBtn.querySelector("button").addEventListener("click", function () { P = [[0.10, 0.20], [0.30, 0.40]]; render(); });
    render();
    note(host, "<b>What to notice:</b> the warning flag appears whenever cells stop summing to 1 — normalization is checkable, not optional. Multiply two margins and compare with the joint cell: equality everywhere = independence; the defaults are slightly dependent (0.1 vs 0.12 product).");
  });

  /* ============ LLN + CLT dual demo ============ */
  MathVerseViz.register("mv-lln-clt", function (host) {
    head(host, "orbit", "LLN & CLT: averages calm down and turn Gaussian", "Left: one running average converging (LLN). Right: the histogram of many sample means (CLT).");
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;padding:10px 14px";
    host.appendChild(wrap);
    var c1 = document.createElement("div"); c1.style.cssText = "flex:1;min-width:260px";
    var c2 = document.createElement("div"); c2.style.cssText = "flex:1;min-width:260px";
    wrap.appendChild(c1); wrap.appendChild(c2);
    var ctl = MVUI.controls(host, [
      { id: "pop", type: "select", label: "population", options: [["un", "uniform 0–6"], ["ex", "skewed exponential"], ["bi", "bimodal"]], value: "ex" },
      { id: "n", type: "slider", label: "sample size n", min: 1, max: 60, step: 1, value: 5 },
      { id: "btns", type: "buttons", buttons: [{ label: "Draw 2000 sample means", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var pops = {
      un: { f: function (r) { return r() * 6; }, mu: 3, sd: Math.sqrt(3) },
      ex: { f: function (r) { return -Math.log(Math.max(r(), 1e-9)); }, mu: 1, sd: 1 },
      bi: { f: function (r) { return r() < 0.5 ? gaussPair(r) * 0.7 - 2 : gaussPair(r) * 0.7 + 2; }, mu: 0, sd: Math.sqrt(0.49 + 4) }
    };
    var runChart = null, histChart = null, runData = [], muLine = null;
    function drawRun() {
      var P = pops[ctl.get("pop")];
      if (runChart) runChart.destroy();
      runChart = MVChart.create(c1, {
        type: "line", height: 280, labels: runData.map(function (_, i) { return i + 1; }),
        datasets: [
          { label: "running average", data: runData, color: "#a8a49b", points: false, fill: false },
          { label: "true mean μ", data: runData.map(function () { return P.mu; }), color: "#e0635e", points: false, fill: false, extra: { borderDash: [6, 4] } }
        ],
        yTitle: "average", legend: true, maxXTicks: 12, animate: false
      });
    }
    function drawHist(means) {
      var P = pops[ctl.get("pop")];
      var k = means.length;
      var lo = P.mu - 4 * P.sd / Math.sqrt(Math.max(ctl.get("n"), 1)) * 1.5;
      var hi = P.mu + 4 * P.sd / Math.sqrt(Math.max(ctl.get("n"), 1)) * 1.5;
      if (lo >= hi) { lo = P.mu - 1; hi = P.mu + 1; }
      var B = 28, w = (hi - lo) / B;
      var counts = new Array(B).fill(0);
      means.forEach(function (m) {
        var b = Math.floor((m - lo) / w);
        if (b >= 0 && b < B) counts[b]++;
      });
      var labels = counts.map(function (_, i) { return MVU.fmt(lo + (i + 0.5) * w, 2); });
      if (histChart) histChart.destroy();
      histChart = MVChart.create(c2, {
        type: "bar", height: 280, labels: labels, maxXTicks: 10,
        datasets: [{ label: "sample means", data: counts, color: "#e2c25c", fillA: 0.7 }],
        yTitle: "count", beginZero: true, xTitle: "mean value"
      });
    }
    function run() {
      var P = pops[ctl.get("pop")];
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      // LLN stream (n=1 increments of running mean over 200 draws)
      runData = [];
      var sum = 0;
      for (var i = 1; i <= 200; i++) { sum += P.f(r); runData.push(+(sum / i).toFixed(3)); }
      drawRun();
      // CLT: 2000 sample means of size n
      var n = Math.round(ctl.get("n")), means = [];
      for (var k = 0; k < 2000; k++) {
        var s = 0;
        for (var j = 0; j < n; j++) s += P.f(r);
        means.push(s / n);
      }
      drawHist(means);
      var se = P.sd / Math.sqrt(n);
      ro.set("LLN: the average steadies on \\(\\mu = " + P.mu + "\\). CLT: means of \\(n = " + n + "\\) samples form a bell centered at \\(\\mu\\) with theoretical \\(\\sigma/\\sqrt{n} = " + MVU.fmt(se, 3) + "\\) — no matter the population's shape" + (n < 4 ? " (small n: still visibly skewed — the bell needs a few samples to assemble)." : "."));
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { runData = []; drawRun(); });
    ctl.setReset(function () { ctl.set("pop", "ex"); ctl.set("n", 5); run(); });
    run();
    note(host, "<b>What to notice:</b> the left chart wobbles violently then locks onto \\(\\mu\\) (LLN). The right chart is built from means of \\(n\\) draws: switch population to <i>skewed exponential</i> and push \\(n\\) from 1 to 30 — a lopsided population still produces a symmetric Gaussian histogram of means (CLT). This is why statistics can work without knowing the population.");
  });
})();
