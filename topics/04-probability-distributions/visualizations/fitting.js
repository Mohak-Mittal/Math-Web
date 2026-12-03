/* MathVerse — T04 visualizations: fitting.js
   Modules: mv-multinomial-counts, mv-param-effects, mv-fit-demo,
            mv-mle-curve, mv-ml-dist-apps                             */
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
  function gammaLn(z) {
    var g = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - gammaLn(1 - z);
    z -= 1;
    var x = 0.99999999999980993;
    for (var i = 0; i < g.length; i++) x += g[i] / (z + i + 1);
    var t = z + g.length - 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function gammaFn(z) { return Math.exp(gammaLn(z)); }
  function normPdf(x, mu, sg) { return Math.exp(-Math.pow(x - mu, 2) / (2 * sg * sg)) / (sg * Math.sqrt(2 * Math.PI)); }

  /* ============ multinomial: counts that compete for a fixed budget ============ */
  MathVerseViz.register("mv-multinomial-counts", function (host) {
    head(host, "layers", "Multinomial: k bins fight over n trials", "Set the four category weights and n; expected counts are exact, Simulate throws real trials.");
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "trials n", min: 10, max: 300, step: 10, value: 60 },
      { id: "w1", type: "slider", label: "weight A", min: 0, max: 6, step: 1, value: 2 },
      { id: "w2", type: "slider", label: "weight B", min: 0, max: 6, step: 1, value: 2 },
      { id: "w3", type: "slider", label: "weight C", min: 0, max: 6, step: 1, value: 1 },
      { id: "w4", type: "slider", label: "weight D", min: 0, max: 6, step: 1, value: 1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Simulate", onClick: simulate }] }
    ]);
    var ro = MVUI.readout(host);
    var simCounts = null, chart = null;
    function probs() {
      var w = [1, 2, 3, 4].map(function (j) { return ctl.get("w" + j); });
      var S = w.reduce(function (a, b) { return a + b; }, 0) || 1;
      return w.map(function (v) { return v / S; });
    }
    function draw() {
      var n = Math.round(ctl.get("n"));
      var p = probs();
      var labels = ["A", "B", "C", "D"];
      var expected = p.map(function (pi) { return +(n * pi).toFixed(2); });
      var observed = simCounts ? simCounts.map(function (c) { return +c.toFixed(2); }) : labels.map(function () { return null; });
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: labels, maxXTicks: 8,
        datasets: [
          { label: "expected n·pᵢ", data: expected, color: "#58b98c", fillA: 0.65 },
          { label: "simulated counts", data: observed, color: "#a8a49b", fillA: 0.4, extra: { hidden: !simCounts } }
        ],
        yTitle: "count", xTitle: "category", beginZero: true
      });
      var cov = -n * p[0] * p[1];
      ro.set("\\(p = \\) <b>[" + p.map(function (v) { return MVU.fmt(v, 3); }).join(", ") + "]</b> &nbsp;·&nbsp; \\(\\sum p_i = 1\\)" +
        "<br>\\(\\mathbb{E}[N_i] = n p_i\\): <b>" + expected.join(", ") + "</b> &nbsp;·&nbsp; \\(\\text{Cov}(N_A, N_B) = -n p_A p_B = \\) <b>" + MVU.fmt(cov, 2) + "</b> (competition!)" +
        "<br>\\(\\text{Var}(N_i) = n p_i (1-p_i) = \\) <b>" + MVU.fmt(n * p[0] * (1 - p[0]), 2) + "</b> for category A");
      MVU.renderMath(host);
    }
    function simulate() {
      var n = Math.round(ctl.get("n"));
      var p = probs();
      var cum = [], acc = 0;
      p.forEach(function (pi) { acc += pi; cum.push(acc); });
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var counts = [0, 0, 0, 0];
      for (var i = 0; i < n; i++) {
        var u = r(), j = 0;
        while (j < 3 && u > cum[j]) j++;
        counts[j]++;
      }
      simCounts = counts;
      draw();
    }
    ctl.on("__change", function () { simCounts = null; draw(); });
    ctl.setReset(function () { ctl.set("n", 60); [1, 2, 3, 4].forEach(function (j) { ctl.set("w" + j, [2, 2, 1, 1][j - 1]); }); simCounts = null; draw(); });
    draw();
    note(host, "<b>What to notice:</b> weights normalize into probabilities \\(p_i\\), and expected counts are just \\(n p_i\\). Press Simulate: the cyan bars jitter around the green expectations. The subtle star is the covariance \\(-n p_i p_j\\): if category A over-performs, the others MUST under-perform — the counts are negatively correlated because \\(n\\) is a fixed budget. Every count alone is a plain binomial; the joint structure is what is new.");
  });

  /* ============ parameter anatomy: location, scale, shape ============ */
  MathVerseViz.register("mv-param-effects", function (host) {
    head(host, "calc", "Parameter anatomy: location slides, scale stretches, shape bends", "Pick a family; slider 1 is the location/shape dial, slider 2 the scale. Watch which moments obey.");
    var cv = MV2D(host, { view: { x0: -6, x1: 10, y0: -0.1, y1: 1.1 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "fam", type: "select", label: "family", options: [["no", "Normal(μ, σ)"], ["ga", "Gamma(k, θ)"], ["wb", "Weibull(k, λ)"]], value: "no" },
      { id: "p1", type: "slider", label: "dial 1 (μ or k)", min: 0.5, max: 6, step: 0.25, value: 0 },
      { id: "p2", type: "slider", label: "dial 2 (σ or θ)", min: 0.5, max: 3, step: 0.25, value: 1 }
    ]);
    var ro = MVUI.readout(host);
    function gpdf(x, k, th) {
      if (x <= 0) return 0;
      return Math.exp((k - 1) * Math.log(x) - x / th - gammaLn(k) - k * Math.log(th));
    }
    function draw() {
      var fam = ctl.get("fam"), p1 = ctl.get("p1"), p2 = ctl.get("p2");
      if (fam === "no") { cv.view.x0 = -6; cv.view.x1 = 10; cv.view.y1 = 1.1; }
      else { cv.view.x0 = -0.6; cv.view.x1 = 22; cv.view.y1 = 0.8; }
      cv.clear(); cv.axes(2, 0.25);
      var f, mean, vaR, d1, d2;
      if (fam === "no") {
        d1 = p1; d2 = p2;
        f = function (x) { return normPdf(x, d1, d2); };
        mean = d1; vaR = d2 * d2;
        ro.set("Normal: \\(\\mu\\) = <b>" + MVU.fmt(d1, 2) + "</b> (LOCATION — slides only) &nbsp;·&nbsp; \\(\\sigma\\) = <b>" + MVU.fmt(d2, 2) + "</b> (SCALE — stretches only)" +
          "<br>\\(\\mathbb{E} = \\mu = \\) <b>" + MVU.fmt(mean, 2) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = \\sigma^2 = \\) <b>" + MVU.fmt(vaR, 3) + "</b> — doubling \\(\\sigma\\) quadruples variance");
      } else if (fam === "ga") {
        d1 = Math.max(p1, 0.5); d2 = p2;
        f = function (x) { return gpdf(x, d1, d2); };
        mean = d1 * d2; vaR = d1 * d2 * d2;
        ro.set("Gamma: \\(k\\) = <b>" + MVU.fmt(d1, 2) + "</b> (SHAPE — bends the hump) &nbsp;·&nbsp; \\(\\theta\\) = <b>" + MVU.fmt(d2, 2) + "</b> (SCALE — stretches)" +
          "<br>\\(\\mathbb{E} = k\\theta = \\) <b>" + MVU.fmt(mean, 2) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = k\\theta^2 = \\) <b>" + MVU.fmt(vaR, 3) + "</b> &nbsp;·&nbsp; k = 1 is the exponential");
      } else {
        d1 = Math.max(p1, 0.3); d2 = p2;
        f = function (x) {
          if (x <= 0) return 0;
          return (d1 / d2) * Math.pow(x / d2, d1 - 1) * Math.exp(-Math.pow(x / d2, d1));
        };
        mean = d2 * gammaFn(1 + 1 / d1); vaR = null;
        ro.set("Weibull: \\(k\\) = <b>" + MVU.fmt(d1, 2) + "</b> (SHAPE — the aging dial) &nbsp;·&nbsp; \\(\\lambda\\) = <b>" + MVU.fmt(d2, 2) + "</b> (SCALE — the 63% point)" +
          "<br>mean \\(\\lambda\\Gamma(1+1/k) = \\) <b>" + MVU.fmt(mean, 2) + "</b> &nbsp;·&nbsp; hazard " + (d1 < 1 ? "FALLS (burn-in)" : d1 === 1 ? "constant (exponential)" : "RISES (wear-out)"));
      }
      cv.plot(f, "#d4af37", 2.6);
      cv.line(mean, 0, mean, Math.min(f(mean) + 0.1, cv.view.y1 - 0.05), MVU.rgba("#e8c96a", 0.9), 2, [5, 4]);
      cv.text("mean", mean + 0.15, cv.view.y1 - 0.12, "#e8c96a", 12);
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("fam", "no"); ctl.set("p1", 0); ctl.set("p2", 1); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the three jobs. Normal: \\(\\mu\\) never changes the width, \\(\\sigma\\) never changes the center — clean division of labor (that is the location-scale template \\(f(x) = \\frac{1}{\\sigma} g(\\frac{x-\\mu}{\\sigma})\\)). Gamma and Weibull add a SHAPE dial: \\(k\\) bends the curve itself, so mean and spread move together instead of independently. One dial (Poisson's \\(\\lambda\\)) would do all three jobs at once.");
  });
  /* ============ fitting: sample data vs candidate families ============ */
  MathVerseViz.register("mv-fit-demo", function (host) {
    head(host, "chart", "Distribution fitting: histogram vs candidate curves", "Fixed dataset (240 positive draws, skewed). Each candidate auto-fits by moments; the winner has the highest log-likelihood.");
    var ctl = MVUI.controls(host, [
      { id: "cand", type: "select", label: "candidate family", options: [["exp", "Exponential (by moments)"], ["ga", "Gamma (by moments)"], ["no", "Normal (by moments)"]], value: "exp" },
      { id: "btns", type: "buttons", buttons: [{ label: "Resample data", onClick: resample }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null, data = [];
    function resample() {
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      data = [];
      for (var i = 0; i < 240; i++) data.push(-Math.log(Math.max(1 - r(), 1e-12)) / 2); // Exp(rate 2)
      draw();
    }
    function stats(arr) {
      var n = arr.length, m = 0, s2 = 0, i;
      for (i = 0; i < n; i++) m += arr[i];
      m /= n;
      for (i = 0; i < n; i++) s2 += Math.pow(arr[i] - m, 2);
      s2 /= (n - 1);
      return { n: n, mean: m, sd: Math.sqrt(s2), var: s2 };
    }
    function fitAndLoglik(st) {
      // returns {pdf, label, est, loglik}
      if (ctl.get("cand") === "exp") {
        var lam = 1 / st.mean;
        var ll = st.n * Math.log(lam) - lam * st.mean * st.n;
        return { pdf: function (x) { return x >= 0 ? lam * Math.exp(-lam * x) : 0; }, est: "\\(\\hat{\\lambda} = 1/\\bar{x}\\)", loglik: ll, mean: 1 / lam, vaR: 1 / (lam * lam) };
      }
      if (ctl.get("cand") === "ga") {
        var k = Math.max(st.mean * st.mean / st.var, 0.3), th = st.var / st.mean;
        var lg = 0, i;
        for (i = 0; i < data.length; i++) lg += (k - 1) * Math.log(Math.max(data[i], 1e-9)) - data[i] / th;
        lg -= st.n * (gammaLn(k) + k * Math.log(th));
        return { pdf: function (x) { if (x <= 0) return 0; return Math.exp((k - 1) * Math.log(x) - x / th - gammaLn(k) - k * Math.log(th)); }, est: "\\(\\hat{k} = \\bar{x}^2/s^2, \\; \\hat{\\theta} = s^2/\\bar{x}\\)", loglik: lg, mean: k * th, vaR: k * th * th };
      }
      var mu = st.mean, sg = st.sd;
      var l2 = -st.n * Math.log(sg) - st.n / 2 * Math.log(2 * Math.PI) - st.n / 2;
      return { pdf: function (x) { return normPdf(x, mu, sg); }, est: "\\(\\hat{\\mu} = \\bar{x}, \\; \\hat{\\sigma} = s\\)", loglik: l2, mean: mu, vaR: sg * sg };
    }
    function draw() {
      var st = stats(data);
      var binW = 0.15, B = 26;
      var counts = new Array(B).fill(0);
      data.forEach(function (x) {
        var b = Math.floor(x / binW);
        if (b >= 0 && b < B) counts[b]++;
      });
      var labels = counts.map(function (_, i) { return MVU.fmt((i + 0.5) * binW, 2); });
      var frac = counts.map(function (c) { return +(c / st.n).toFixed(4); });
      var fit = fitAndLoglik(st);
      var curve = labels.map(function (_, i) { return +(fit.pdf((i + 0.5) * binW) * binW).toFixed(4); });
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 320, labels: labels, maxXTicks: 13,
        datasets: [
          { label: "sample histogram", data: frac, color: "#e2c25c", fillA: 0.7 },
          { label: "fitted density × bin width", data: curve, color: "#e8c96a", fill: false, points: false, extra: { type: "line" } }
        ],
        yTitle: "fraction / scaled density", xTitle: "value", beginZero: true
      });
      ro.set("data: \\(n = \\) <b>" + st.n + "</b>, \\(\\bar{x} = \\) <b>" + MVU.fmt(st.mean, 3) + "</b>, \\(s = \\) <b>" + MVU.fmt(st.sd, 3) + "</b> &nbsp;·&nbsp; " + fit.est +
        "<br>fitted \\(\\mathbb{E} = \\) <b>" + MVU.fmt(fit.mean, 3) + "</b>, \\(\\text{Var} = \\) <b>" + MVU.fmt(fit.vaR, 3) + "</b> &nbsp;·&nbsp; log-likelihood \\(\\ell = \\) <b>" + MVU.fmt(fit.loglik, 2) + "</b> (compare across families!)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("cand", "exp"); resample(); });
    resample();
    note(host, "<b>What to notice:</b> the data came from an Exponential — the moment-fitted exponential hugs the histogram and scores the highest log-likelihood. Switch to Normal: it cannot bend (symmetric, supports negatives) and pays for it with a worse \\(\\ell\\) and a curve that misses the spike at zero. Gamma splits the difference. That is the fitting loop: shape match, parameter estimate, log-likelihood as referee.");
  });

  /* ============ MLE: likelihood curve with its maximum ============ */
  MathVerseViz.register("mv-mle-curve", function (host) {
    head(host, "target", "Maximum likelihood: the peak picks the parameter", "Fix the data, slide the guess θ: the log-likelihood rises to its maximum exactly at the MLE — the sample mean / proportion.");
    var cv = MV2D(host, { view: { x0: 0.01, x1: 0.99, y0: -14, y1: -4 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "model", type: "select", label: "model", options: [["ber", "Bernoulli: k of n flips"], ["poi", "Poisson: sample mean"]], value: "ber" },
      { id: "k", type: "slider", label: "successes k", min: 0, max: 20, step: 1, value: 7 },
      { id: "n", type: "slider", label: "flips n", min: 10, max: 20, step: 1, value: 10 },
      { id: "m", type: "slider", label: "Poisson sample mean", min: 0.5, max: 8, step: 0.5, value: 3 },
      { id: "g", type: "slider", label: "guess θ", min: 0.05, max: 0.95, step: 0.01, value: 0.3 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      var model = ctl.get("model");
      var mle, loglik;
      if (model === "ber") {
        var k = Math.min(Math.round(ctl.get("k")), Math.round(ctl.get("n")));
        var n = Math.round(ctl.get("n"));
        var th = MVU.clamp(ctl.get("g"), 0.02, 0.98);
        mle = k / n;
        loglik = function (p) { return k * Math.log(Math.max(p, 1e-9)) + (n - k) * Math.log(Math.max(1 - p, 1e-9)); };
        cv.view.x0 = 0.01; cv.view.x1 = 0.99;
        var yLo = loglik(0.01), yHi = loglik(mle);
        cv.view.y0 = Math.min(yLo, yHi) - 1; cv.view.y1 = yHi + 0.6;
        cv.clear(); cv.axes(0.1, 1);
        cv.plot(loglik, "#d4af37", 2.6, [], 0.01, 0.99);
        cv.point(mle, yHi, "#58b98c", 6.5);
        cv.line(mle, cv.view.y0 + 0.2, mle, yHi, MVU.rgba("#58b98c", 0.8), 1.8, [4, 3]);
        cv.point(th, loglik(th), "#e0635e", 5.5);
        cv.text("MLE p = k/n = " + MVU.fmt(mle, 3), Math.min(mle + 0.03, 0.72), yHi - 0.9, "#58b98c", 12);
        ro.set("\\(\\ell(p) = k\\ln p + (n-k)\\ln(1-p)\\) &nbsp;·&nbsp; \\(\\hat{p} = k/n = \\) <b>" + MVU.fmt(mle, 3) + "</b>" +
          "<br>\\(\\ell(\\hat{p}) = \\) <b>" + MVU.fmt(yHi, 3) + "</b> &nbsp;·&nbsp; your guess \\(p = \\) <b>" + MVU.fmt(th, 2) + "</b> gives \\(\\ell = \\) <b>" + MVU.fmt(loglik(th), 3) + "</b> — lower, so the data is LESS probable under your guess");
      } else {
        var m = ctl.get("m");
        var lam = MVU.clamp(ctl.get("g"), 0.05, 9.5);
        mle = m;
        loglik = function (L) { return m * Math.log(Math.max(L, 1e-9)) - L; }; // per-observation: x̄ ln λ − λ
        cv.view.x0 = 0.01; cv.view.x1 = 9.8;
        cv.view.y0 = Math.min(loglik(0.01), m * Math.log(m) - m) - 2; cv.view.y1 = (m * Math.log(m) - m) + 0.6;
        cv.clear(); cv.axes(1, 1);
        cv.plot(loglik, "#d4af37", 2.6, [], 0.01, 9.8);
        cv.point(mle, m * Math.log(m) - m, "#58b98c", 6.5);
        cv.line(mle, cv.view.y0 + 0.2, mle, m * Math.log(m) - m, MVU.rgba("#58b98c", 0.8), 1.8, [4, 3]);
        cv.point(lam, loglik(lam), "#e0635e", 5.5);
        cv.text("MLE λ = x̄ = " + MVU.fmt(mle, 2), mle + 0.15, m * Math.log(m) - m - 0.8, "#58b98c", 12);
        ro.set("per-observation \\(\\ell(\\lambda) = \\bar{x}\\ln\\lambda - \\lambda\\) &nbsp;·&nbsp; \\(\\hat{\\lambda} = \\bar{x} = \\) <b>" + MVU.fmt(mle, 2) + "</b>" +
          "<br>\\(\\ell(\\hat{\\lambda}) = \\) <b>" + MVU.fmt(m * Math.log(m) - m, 3) + "</b> &nbsp;·&nbsp; your guess \\(\\lambda = \\) <b>" + MVU.fmt(lam, 2) + "</b> gives \\(\\ell = \\) <b>" + MVU.fmt(loglik(lam), 3) + "</b>");
      }
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("model", "ber"); ctl.set("k", 7); ctl.set("n", 10); ctl.set("m", 3); ctl.set("g", 0.3); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the data is frozen (the sliders ARE the data); the curve is a function of the parameter. The green dot rides the peak: Bernoulli peaks at \\(k/n\\), Poisson at \\(\\bar{x}\\) — the sample statistics, derived not decreed. Slide your red guess away from the peak and \\(\\ell\\) drops: your guess makes the observed data less probable. That gradient is exactly what training a model climbs.");
  });

  /* ============ distributions inside ML: softmax, temperature, loss ============ */
  MathVerseViz.register("mv-ml-dist-apps", function (host) {
    head(host, "brain", "ML's distribution machines: softmax, temperature, cross-entropy", "Three logits, one temperature: softmax makes a categorical distribution; cross-entropy prices the true class.");
    var ctl = MVUI.controls(host, [
      { id: "z1", type: "slider", label: "logit z1", min: 0, max: 5, step: 0.25, value: 2.5 },
      { id: "z2", type: "slider", label: "logit z2", min: 0, max: 5, step: 0.25, value: 1.5 },
      { id: "z3", type: "slider", label: "logit z3", min: 0, max: 5, step: 0.25, value: 0.5 },
      { id: "T", type: "slider", label: "temperature T", min: 0.2, max: 3, step: 0.1, value: 1 },
      { id: "cls", type: "select", label: "true class", options: [["1", "class 1"], ["2", "class 2"], ["3", "class 3"]], value: "1" }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var z = [ctl.get("z1"), ctl.get("z2"), ctl.get("z3")].map(function (v) { return v / ctl.get("T"); });
      var e = z.map(Math.exp);
      var S = e[0] + e[1] + e[2];
      var p = e.map(function (v) { return v / S; });
      var labels = ["class 1", "class 2", "class 3"];
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: labels, maxXTicks: 6,
        datasets: [{ label: "softmax P(class)", data: p.map(function (v) { return +v.toFixed(4); }), color: "#58b98c", fillA: 0.65 }],
        yTitle: "probability", xTitle: "class", beginZero: true
      });
      var ti = Math.round(+ctl.get("cls")) - 1;
      var loss = -Math.log(Math.max(p[ti], 1e-12));
      var zmax = Math.max.apply(null, z);
      var pmax = Math.exp(zmax) / z.reduce(function (a, v) { return a + Math.exp(v); }, 0);
      ro.set("\\(P(y{=}i) = e^{z_i/T} / \\sum_j e^{z_j/T}\\): <b>[" + p.map(function (v) { return MVU.fmt(v, 3); }).join(", ") + "]</b> \\(\\;\\sum = 1\\)" +
        "<br>true class " + (ti + 1) + ": cross-entropy \\(-\\ln p = \\) <b>" + MVU.fmt(loss, 4) + "</b>" + (p[ti] > 0.8 ? " (confident and right — cheap)" : p[ti] < 0.3 ? " (confidently wrong — expensive!)" : "") +
        "<br>\\(T = \\) <b>" + MVU.fmt(ctl.get("T"), 1) + "</b> &nbsp;·&nbsp; top probability <b>" + MVU.fmt(pmax, 3) + "</b> &nbsp;·&nbsp; \\(T > 1\\) flattens, \\(T \\to 0\\) sharpens toward argmax");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("z1", 2.5); ctl.set("z2", 1.5); ctl.set("z3", 0.5); ctl.set("T", 1); ctl.set("cls", "1"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> softmax converts scores into a legal distribution (bars sum to 1). Widen the logit gap: the top bar concentrates — and cross-entropy \\(-\\ln p\\) collapses toward 0. Set the true class to a low-probability class: the loss balloons, punishing confident errors. Raise \\(T\\): gaps shrink, the distribution flattens (more diverse sampling — the language-model creativity dial). And remember: MSE is the same story for regression, with Gaussian noise in the exponent.");
  });
})();
