/* MathVerse — T04 visualizations: discrete.js
   Modules: mv-shape-gallery, mv-disc-vs-cont, mv-bernoulli-binomial,
            mv-geometric-negbin, mv-poisson-lambda, mv-hypergeo-draws,
            mv-uniform-dice                                            */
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
  function binom(n, k) {
    if (k < 0 || k > n) return 0;
    var r = 1;
    for (var i = 0; i < k; i++) r = r * (n - i) / (i + 1);
    return r;
  }
  function gammaFn(z) {
    // Lanczos approximation for positive real z
    var g = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaFn(1 - z));
    z -= 1;
    var x = 0.99999999999980993;
    for (var i = 0; i < g.length; i++) x += g[i] / (z + i + 1);
    var t = z + g.length - 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
  }

  /* ============ shape gallery: one parameter, many families ============ */
  MathVerseViz.register("mv-shape-gallery", function (host) {
    head(host, "chart", "Distribution shapes: one dial, many portraits", "Pick a family and slide its parameter — the whole probability portrait reshapes live.");
    var ctl = MVUI.controls(host, [
      { id: "fam", type: "select", label: "family", options: [
        ["die", "Discrete uniform (fair die)"],
        ["ber", "Bernoulli(p)"],
        ["bin", "Binomial(n = 20, p)"],
        ["geo", "Geometric(p)"],
        ["poi", "Poisson(λ)"],
        ["exp", "Exponential(λ) (density)"]], value: "bin" },
      { id: "p", type: "slider", label: "parameter", min: 0.05, max: 0.9, step: 0.05, value: 0.3 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function pmfOrPdf() {
      var p = ctl.get("p"), fam = ctl.get("fam");
      var labels = [], data = [], EX = 0, VX = 0, kind = "pmf";
      var i, k, w;
      if (fam === "die") { for (k = 1; k <= 6; k++) { labels.push(String(k)); data.push(1 / 6); } EX = 3.5; VX = 35 / 12; }
      else if (fam === "ber") { labels = ["0", "1"]; data = [1 - p, p]; EX = p; VX = p * (1 - p); }
      else if (fam === "bin") { for (k = 0; k <= 20; k++) { labels.push(String(k)); w = binom(20, k) * Math.pow(p, k) * Math.pow(1 - p, 20 - k); data.push(+w.toFixed(4)); EX += k * w; VX += k * k * w; } VX -= EX * EX; }
      else if (fam === "geo") { for (k = 1; k <= 20; k++) { labels.push(String(k)); w = Math.pow(1 - p, k - 1) * p; data.push(+w.toFixed(4)); EX += k * w; VX += k * k * w; } VX -= EX * EX; }
      else if (fam === "poi") { var L = Math.round(p * 15); var cum = 0; for (k = 0; k <= 25; k++) { labels.push(String(k)); w = Math.exp(-L) * Math.pow(L, k) / gammaFn(k + 1); data.push(+w.toFixed(4)); EX += k * w; cum += w; } VX = L; kind = "pmf"; }
      else { kind = "pdf"; for (i = 0; i <= 40; i++) { var x = i * 0.2; labels.push(MVU.fmt(x, 1)); data.push(+(p * Math.exp(-p * x)).toFixed(4)); } EX = 1 / p; VX = 1 / (p * p); }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: kind === "pdf" ? "line" : "bar", height: 300,
        labels: labels, maxXTicks: 14,
        datasets: [{ label: kind === "pdf" ? "f(x)" : "p(x)", data: data, color: "#58b98c", fillA: 0.65, points: kind === "pdf" }],
        yTitle: kind === "pdf" ? "density" : "probability", xTitle: "value", beginZero: true
      });
      ro.set("\\(\\mathbb{E}[X] = \\) <b>" + MVU.fmt(EX, 3) + "</b> &nbsp;·&nbsp; \\(\\text{Var}(X) = \\) <b>" + MVU.fmt(VX, 3) + "</b> &nbsp;·&nbsp; \\(\\sigma = \\) <b>" + MVU.fmt(Math.sqrt(Math.max(VX, 0)), 3) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", pmfOrPdf);
    ctl.setReset(function () { ctl.set("fam", "bin"); ctl.set("p", 0.3); pmfOrPdf(); });
    pmfOrPdf();
    note(host, "<b>What to notice:</b> every family is a shape, and its parameter is the dial that reshapes it. Slide the dial: Bernoulli swaps its two spikes, Binomial walks its hump toward \\(np\\), Geometric stretches its staircase tail, Poisson slides its lump and widens it (\\(\\sigma = \\sqrt{\\lambda}\\)), and the exponential flattens as its rate falls. Mean and variance update with the shape — they are consequences, not accidents.");
  });

  /* ============ discrete vs continuous: sum vs integrate ============ */
  MathVerseViz.register("mv-disc-vs-cont", function (host) {
    head(host, "layers", "Discrete sums vs continuous areas", "Toggle regime and shade an interval: bars add masses, the density's area integrates.");
    var cv = MV2D(host, { view: { x0: -0.8, x1: 6.8, y0: -0.25, y1: 1.15 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "reg", type: "select", label: "regime", options: [["d", "Discrete: fair die (PMF)"], ["c", "Continuous: Uniform(0, 6) (PDF)"]], value: "d" },
      { id: "a", type: "slider", label: "interval a", min: 0, max: 6, step: 0.25, value: 1 },
      { id: "b", type: "slider", label: "interval b", min: 0, max: 6, step: 0.25, value: 3 }
    ]);
    var ro = MVUI.readout(host);
    function shade(f, a, b, color) {
      cv.ctx.beginPath();
      cv.ctx.moveTo(cv.X(a), cv.Y(0));
      for (var x = a; x <= b + 1e-9; x += 0.01) cv.ctx.lineTo(cv.X(x), cv.Y(f(x)));
      cv.ctx.lineTo(cv.X(b), cv.Y(0));
      cv.ctx.closePath();
      cv.ctx.fillStyle = color; cv.ctx.fill();
    }
    function draw() {
      cv.clear(); cv.axes(1, 0.25);
      var reg = ctl.get("reg");
      var a = Math.min(ctl.get("a"), ctl.get("b")), b = Math.max(ctl.get("a"), ctl.get("b"));
      var prob;
      if (reg === "d") {
        var f = function (x) { var k = Math.round(x); return (k >= 1 && k <= 6 && Math.abs(x - k) < 1e-9) ? 1 / 6 : 0; };
        for (var k = 1; k <= 6; k++) {
          var hit = (k >= Math.ceil(a - 1e-9) && k <= b + 1e-9);
          cv.ctx.fillStyle = hit ? MVU.rgba("#58b98c", 0.75) : MVU.rgba("#d4af37", 0.35);
          var x0 = cv.X(k - 0.32), x1 = cv.X(k + 0.32);
          cv.ctx.fillRect(x0, cv.Y(1 / 6), x1 - x0, cv.Y(0) - cv.Y(1 / 6));
        }
        cv.text("p(x) = 1/6 at x = 1..6", 4.6, 0.9, "#b5b1a8", 12);
        var lo = Math.ceil(a - 1e-9), hi = Math.floor(b + 1e-9);
        if (hi < lo) hi = lo - 1;
        var m = Math.max(0, hi - lo + 1);
        prob = m / 6;
        // staircase CDF
        cv.plot(function (x) { return Math.min(1, Math.max(0, Math.floor(x + 1e-9) / 6)); }, "#e8c96a", 2, [5, 4], 0, 6.4);
        cv.text("F(x): staircase", 5.2, 0.62, "#e8c96a", 11);
        ro.set("DISCRETE: \\(P(a \\le X \\le b) = \\sum p(x) = \\) <b>" + MVU.fmt(prob, 3) + "</b> &nbsp;·&nbsp; masses in \\([" + MVU.fmt(a, 2) + ", " + MVU.fmt(b, 2) + "]\\): <b>" + m + "</b> of 6" +
          "<br>green bars = masses counted; dashed gold = the staircase CDF");
      } else {
        var fc = function (x) { return (x >= 0 && x <= 6) ? 1 / 6 : 0; };
        shade(fc, Math.max(a, 0), Math.min(b, 6), MVU.rgba("#58b98c", 0.45));
        cv.plot(fc, "#d4af37", 2.6, [], 0, 6);
        cv.text("f(x) = 1/6 flat on [0, 6]", 3.6, 0.95, "#b5b1a8", 12);
        prob = (Math.min(b, 6) - Math.max(a, 0)) / 6;
        cv.plot(function (x) { return Math.min(1, Math.max(0, x / 6)); }, "#e8c96a", 2, [5, 4], 0, 6.4);
        cv.text("F(x): smooth ramp", 4.4, 0.42, "#e8c96a", 11);
        ro.set("CONTINUOUS: \\(P(a \\le X \\le b) = \\int_a^b f(x)\\,dx = \\) <b>" + MVU.fmt(Math.max(prob, 0), 3) + "</b> &nbsp;·&nbsp; \\(P(X = c) = 0\\) for any single point" +
          "<br>green area = probability; dashed gold = the ramping CDF");
      }
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("reg", "d"); ctl.set("a", 1); ctl.set("b", 3); draw(); });
    draw();
    note(host, "<b>What to notice:</b> same question, two dialects. Discrete: slide \\(a\\) across \\(b = 2.5\\) and nothing changes until a bar edge is crossed — masses jump. Continuous: every millimeter of the slider moves the green area smoothly, and a zero-width slice has zero probability. The CDF carries both: staircase here, straight ramp there.");
  });

  /* ============ Bernoulli / Binomial PMF simulator ============ */
  MathVerseViz.register("mv-bernoulli-binomial", function (host) {
    head(host, "dice", "Bernoulli → Binomial: n trials, k successes", "Set n and p; the PMF bars are exact, the Simulate button throws real trials. n = 1 is the bare Bernoulli.");
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "trials n", min: 1, max: 40, step: 1, value: 10 },
      { id: "p", type: "slider", label: "success p", min: 0.05, max: 0.95, step: 0.05, value: 0.3 },
      { id: "k", type: "slider", label: "ask P(X = k)", min: 0, max: 40, step: 1, value: 3 },
      { id: "btns", type: "buttons", buttons: [{ label: "Simulate 500 runs", onClick: simulate }] }
    ]);
    var ro = MVUI.readout(host);
    var sim = null, chart = null;
    function pmf(n, p, k) { return binom(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k); }
    function draw() {
      var n = Math.round(ctl.get("n")), p = ctl.get("p");
      var labels = [], theo = [], freq = null;
      for (var k = 0; k <= n; k++) { labels.push(String(k)); theo.push(+pmf(n, p, k).toFixed(4)); }
      if (sim) {
        freq = labels.map(function (lab) { return sim[+lab] !== undefined ? +sim[+lab].toFixed(4) : null; });
      }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: labels, maxXTicks: 16,
        datasets: [
          { label: "theoretical PMF", data: theo, color: "#58b98c", fillA: 0.6 },
          { label: "simulated 500 runs", data: freq || labels.map(function () { return null; }), color: "#a8a49b", fillA: 0.35, extra: { hidden: !sim } }
        ],
        yTitle: "probability / frequency", xTitle: "successes k", beginZero: true
      });
      var kq = Math.min(Math.round(ctl.get("k")), n);
      var mean = n * p, vaR = n * p * (1 - p);
      ro.set("\\(n = \\) <b>" + n + "</b>\\(, \\; p = \\) <b>" + MVU.fmt(p, 2) + "</b> &nbsp;·&nbsp; \\(P(X = " + kq + ") = \\binom{" + n + "}{" + kq + "}" + (p === 0.3 ? "" : "") + "\\,p^{" + kq + "}(1-p)^{" + (n - kq) + "} = \\) <b>" + MVU.fmt(pmf(n, p, kq), 4) + "</b>" +
        "<br>\\(\\mathbb{E}[X] = np = \\) <b>" + MVU.fmt(mean, 2) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = np(1-p) = \\) <b>" + MVU.fmt(vaR, 3) + "</b> &nbsp;·&nbsp; \\(\\sigma = \\) <b>" + MVU.fmt(Math.sqrt(vaR), 3) + "</b>" + (n === 1 ? " &nbsp;·&nbsp; n = 1: this is the bare <b>Bernoulli</b>" : ""));
      MVU.renderMath(host);
    }
    function simulate() {
      var n = Math.round(ctl.get("n")), p = ctl.get("p");
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var counts = {};
      for (var run = 0; run < 500; run++) {
        var s = 0;
        for (var i = 0; i < n; i++) if (r() < p) s++;
        counts[s] = (counts[s] || 0) + 1 / 500;
      }
      sim = counts;
      draw();
    }
    ctl.on("__change", function () { sim = null; draw(); });
    ctl.setReset(function () { ctl.set("n", 10); ctl.set("p", 0.3); ctl.set("k", 3); sim = null; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the hump centers at \\(np\\) and its width grows like \\(\\sqrt{np(1-p)}\\). Press Simulate: cyan empirical bars wobble around the green exact ones — 500 runs is enough to see the shape, not perfection. Set \\(n = 1\\): a two-spike Bernoulli. Set \\(p = 0.5\\): perfect symmetry; move \\(p\\) and the hump leans.");
  });

  /* ============ Geometric / Negative binomial waits ============ */
  MathVerseViz.register("mv-geometric-negbin", function (host) {
    head(host, "clock", "Geometric → Negative binomial: waiting for the r-th success", "r = 1 is the plain geometric wait; raise r to wait for several successes. Bars are exact PMF mass.");
    var ctl = MVUI.controls(host, [
      { id: "r", type: "slider", label: "successes r", min: 1, max: 8, step: 1, value: 1 },
      { id: "p", type: "slider", label: "per-trial p", min: 0.05, max: 0.9, step: 0.05, value: 0.25 },
      { id: "btns", type: "buttons", buttons: [{ label: "Simulate 500 waits", onClick: simulate }] }
    ]);
    var ro = MVUI.readout(host);
    var sim = null, chart = null;
    function pmf(r, p, k) {
      // number of trials k to reach r-th success (last trial is a success)
      if (k < r) return 0;
      return binom(k - 1, r - 1) * Math.pow(p, r) * Math.pow(1 - p, k - r);
    }
    function draw() {
      var r = Math.round(ctl.get("r")), p = ctl.get("p");
      var K = r + Math.ceil(3 * Math.sqrt(r * (1 - p)) / p) + 6;
      var labels = [], theo = [], freq = null;
      for (var k = r; k <= K; k++) { labels.push(String(k)); theo.push(+pmf(r, p, k).toFixed(4)); }
      if (sim) freq = labels.map(function (lab) { return sim[+lab] !== undefined ? +sim[+lab].toFixed(4) : null; });
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: labels, maxXTicks: 16,
        datasets: [
          { label: "theoretical PMF", data: theo, color: "#58b98c", fillA: 0.6 },
          { label: "simulated 500 waits", data: freq || labels.map(function () { return null; }), color: "#a8a49b", fillA: 0.35, extra: { hidden: !sim } }
        ],
        yTitle: "probability / frequency", xTitle: "trials k", beginZero: true
      });
      var mean = r / p, vaR = r * (1 - p) / (p * p);
      ro.set("\\(r = \\) <b>" + r + "</b>\\(, \\; p = \\) <b>" + MVU.fmt(p, 2) + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[X] = r/p = \\) <b>" + MVU.fmt(mean, 2) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = r(1-p)/p^2 = \\) <b>" + MVU.fmt(vaR, 2) + "</b>" +
        "<br>\\(P(X = k) = \\binom{k-1}{" + (r - 1) + "}\\,p^{" + r + "}(1-p)^{k-" + r + "}\\)" + (r === 1 ? " &nbsp;·&nbsp; r = 1: the plain <b>geometric</b> wait" : ""));
      MVU.renderMath(host);
    }
    function simulate() {
      var r = Math.round(ctl.get("r")), p = ctl.get("p");
      var rng = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var counts = {};
      for (var run = 0; run < 500; run++) {
        var succ = 0, trials = 0;
        while (succ < r && trials < 400) { trials++; if (rng() < p) succ++; }
        counts[trials] = (counts[trials] || 0) + 1 / 500;
      }
      sim = counts;
      draw();
    }
    ctl.on("__change", function () { sim = null; draw(); });
    ctl.setReset(function () { ctl.set("r", 1); ctl.set("p", 0.25); sim = null; draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(r = 1\\) the bars fall in a pure geometric staircase — failure, failure, ..., then hit. Raise \\(r\\): the mass slides right toward \\(r/p\\) and the hump rounds out (the CLT collecting \\(r\\) waits). Small \\(p\\) means a long, heavy right tail: the mean \\(1/p\\) is dragged by rare cold streaks, and the simulated cyan bars confirm how lopsided waiting can be.");
  });
  /* ============ Poisson intensity slider ============ */
  MathVerseViz.register("mv-poisson-lambda", function (host) {
    head(host, "wave", "Poisson(λ): one dial, mean = variance = λ", "Slide the rate λ — the lump slides to λ and widens like √λ; the normal ghost shows the large-λ limit.");
    var ctl = MVUI.controls(host, [
      { id: "lam", type: "slider", label: "rate λ", min: 0.5, max: 15, step: 0.5, value: 3 },
      { id: "showNormal", type: "checkbox", label: "overlay normal(λ, λ)", value: false }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var L = ctl.get("lam");
      var kmax = Math.ceil(L + 4 * Math.sqrt(L)) + 2;
      var labels = [], mass = [], gauss = [];
      for (var k = 0; k <= kmax; k++) {
        labels.push(String(k));
        mass.push(+(Math.exp(-L) * Math.pow(L, k) / gammaFn(k + 1)).toFixed(4));
        gauss.push(+(Math.exp(-Math.pow(k - L, 2) / (2 * L)) / Math.sqrt(2 * Math.PI * L)).toFixed(4));
      }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: labels, maxXTicks: 16,
        datasets: [
          { label: "Poisson PMF", data: mass, color: "#58b98c", fillA: 0.65 },
          { label: "normal(λ, λ) ghost", data: gauss, color: "#e8c96a", fill: false, points: false, extra: { type: "line", hidden: !ctl.get("showNormal"), borderDash: [6, 4] } }
        ],
        yTitle: "probability", xTitle: "count k", beginZero: true
      });
      ro.set("\\(\\lambda = \\) <b>" + MVU.fmt(L, 1) + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[X] = \\lambda = \\) <b>" + MVU.fmt(L, 1) + "</b> &nbsp;·&nbsp; \\(\\text{Var}(X) = \\lambda = \\) <b>" + MVU.fmt(L, 1) + "</b> &nbsp;·&nbsp; \\(\\sigma = \\sqrt{\\lambda} = \\) <b>" + MVU.fmt(Math.sqrt(L), 3) + "</b>" +
        "<br>\\(P(X = 0) = e^{-\\lambda} = \\) <b>" + MVU.fmt(Math.exp(-L), 4) + "</b> &nbsp;·&nbsp; \\(P(X \\le 1) = \\) <b>" + MVU.fmt(Math.exp(-L) * (1 + L), 4) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("lam", 3); ctl.set("showNormal", false); draw(); });
    draw();
    note(host, "<b>What to notice:</b> only \\(\\lambda\\) exists — it sets the center (\\(\\lambda\\)), the width (\\(\\sqrt{\\lambda}\\)), and the zero-case \\(e^{-\\lambda}\\) at once. At \\(\\lambda = 0.5\\) the mass spikes at 0 (the J-shape); by \\(\\lambda = 15\\) the bars nestle into the dashed normal ghost — the CLT absorbing the rare-event law. Small rates look random; big rates look bell-shaped.");
  });

  /* ============ Hypergeometric draws with finite-population correction ============ */
  MathVerseViz.register("mv-hypergeo-draws", function (host) {
    head(host, "layers", "Hypergeometric: drawing without replacement", "Tag K of N items, draw n: bars are exact; the cyan ghost is the binomial that ignores the shrinking pool.");
    var ctl = MVUI.controls(host, [
      { id: "N", type: "slider", label: "population N", min: 10, max: 60, step: 5, value: 20 },
      { id: "K", type: "slider", label: "tagged K", min: 1, max: 30, step: 1, value: 5 },
      { id: "n", type: "slider", label: "draws n", min: 1, max: 15, step: 1, value: 4 },
      { id: "showBin", type: "checkbox", label: "overlay binomial(n, K/N)", value: true }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var N = Math.round(ctl.get("N"));
      var K = Math.min(Math.round(ctl.get("K")), N - 1);
      var n = Math.min(Math.round(ctl.get("n")), N);
      var C = function (a, b) { return binom(a, b); };
      var Ctot = C(N, n);
      var lo = Math.max(0, n - (N - K)), hi = Math.min(n, K);
      var labels = [], hyper = [], bin = [];
      for (var k = lo; k <= hi; k++) {
        labels.push(String(k));
        hyper.push(+(C(K, k) * C(N - K, n - k) / Ctot).toFixed(4));
        bin.push(+(binom(n, k) * Math.pow(K / N, k) * Math.pow(1 - K / N, n - k)).toFixed(4));
      }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: labels, maxXTicks: 14,
        datasets: [
          { label: "hypergeometric PMF", data: hyper, color: "#58b98c", fillA: 0.65 },
          { label: "binomial (with replacement)", data: bin, color: "#a8a49b", fill: false, points: true, extra: { type: "line", hidden: !ctl.get("showBin") } }
        ],
        yTitle: "probability", xTitle: "tagged items drawn k", beginZero: true
      });
      var q = K / N;
      var mean = n * q;
      var vH = n * q * (1 - q) * (N - n) / (N - 1);
      var vB = n * q * (1 - q);
      ro.set("\\(N = \\) <b>" + N + "</b>, \\(K = \\) <b>" + K + "</b>, \\(n = \\) <b>" + n + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[X] = nK/N = \\) <b>" + MVU.fmt(mean, 3) + "</b>" +
        "<br>\\(\\text{Var}_{hyp} = \\) <b>" + MVU.fmt(vH, 4) + "</b> vs binomial \\(\\text{Var} = \\) <b>" + MVU.fmt(vB, 4) + "</b> &nbsp;·&nbsp; correction \\(\\frac{N-n}{N-1} = \\) <b>" + MVU.fmt((N - n) / (N - 1), 3) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("N", 20); ctl.set("K", 5); ctl.set("n", 4); ctl.set("showBin", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> both models share the center \\(nK/N\\) — the average draw sees the same tag fraction. The difference is the spread: without replacement the pool REMEMBERS, so the green bars are tighter (correction \\((N-n)/(N-1) < 1\\)). Push \\(N\\) to 60 with \\(n = 4\\): the correction approaches 1 and the cyan binomial ghost melts onto the green bars — big pools behave like infinite ones.");
  });

  /* ============ Uniform: flat PMF and flat PDF ============ */
  MathVerseViz.register("mv-uniform-dice", function (host) {
    head(host, "dice", "Uniform: the flat family (discrete and continuous)", "Flat bars or a flat density — probability is width times height, and the mean is always the midpoint.");
    var ctl = MVUI.controls(host, [
      { id: "reg", type: "select", label: "version", options: [["d", "Discrete: values a..b (like a die)"], ["c", "Continuous: Uniform(a, b)"]], value: "d" },
      { id: "a", type: "slider", label: "a (start)", min: 0, max: 10, step: 1, value: 1 },
      { id: "b", type: "slider", label: "b (end)", min: 1, max: 12, step: 1, value: 6 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var a = Math.min(Math.round(ctl.get("a")), Math.round(ctl.get("b")));
      var b = Math.max(Math.round(ctl.get("a")), Math.round(ctl.get("b")));
      var reg = ctl.get("reg");
      var labels = [], data = [], n = b - a + 1;
      var i, mean, vaR, density = null;
      if (reg === "d") {
        for (i = a; i <= b; i++) { labels.push(String(i)); data.push(+(1 / n).toFixed(4)); }
        mean = (a + b) / 2; vaR = (n * n - 1) / 12;
        density = "P(x) = 1/" + n;
      } else {
        for (i = 0; i <= 24; i++) {
          var x = a - 1 + i * ((b - a + 2) / 24);
          labels.push(MVU.fmt(x, 1));
          data.push(+(x >= a && x <= b ? 1 / (b - a) : 0).toFixed(4));
        }
        mean = (a + b) / 2; vaR = Math.pow(b - a, 2) / 12;
        density = "f(x) = 1/(b−a) on [a, b]";
      }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: reg === "d" ? "bar" : "line", height: 300, labels: labels, maxXTicks: 14,
        datasets: [{ label: density, data: data, color: "#58b98c", fillA: 0.6, points: reg === "c" ? false : undefined }],
        yTitle: reg === "d" ? "probability" : "density", xTitle: "value", beginZero: true
      });
      ro.set("\\(\\mathbb{E}[X] = (a+b)/2 = \\) <b>" + MVU.fmt(mean, 2) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = \\) <b>" + MVU.fmt(vaR, 3) + "</b> &nbsp;·&nbsp; \\(\\sigma = \\) <b>" + MVU.fmt(Math.sqrt(vaR), 3) + "</b>" +
        "<br>" + (reg === "d" ? "every one of the \\(" + n + "\\) values carries mass \\(1/" + n + "\\)" : "probability of a slice = width × \\(1/(b-a)\\) — e.g. half the interval holds \\(P = 0.5\\)"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("reg", "d"); ctl.set("a", 1); ctl.set("b", 6); draw(); });
    draw();
    note(host, "<b>What to notice:</b> flatness is total honesty — no value favored, so the mean is exactly the midpoint \\((a+b)/2\\) in both versions. Widen the range \\(b - a\\): the continuous density must SHRINK (\\(1/(b-a)\\)) to keep area 1, while variance grows like \\((b-a)^2/12\\) — the /12 is the family's fingerprint. Discrete uses \\((n^2-1)/12\\); same spirit, one accounting rule for counting.");
  });
})();
