/* MathVerse — T05 visualizations: inference.js
   Modules: mv-sampling-methods, mv-sampling-dist, mv-confidence-interval,
            mv-hypo-loop, mv-pvalue-shade                                   */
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
  var GOLD = "#d4af37", LGOLD = "#e8c96a", DGOLD = "#c9a53a", GREY = "#a8a49b", SILVER = "#c2beb4", WHITE = "#eceae4";
  var JADE = "#58b98c", CRIMSON = "#e0635e"; // semantics only: correct/accept, wrong/reject
  function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
  function gammln(z) {
    var g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - gammln(1 - z);
    z -= 1;
    var x = 0.99999999999980993, i;
    for (i = 0; i < g.length; i++) x += g[i] / (z + i + 1);
    var t = z + g.length - 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function gser(a, x) { // lower regularized gamma P(a, x)
    var ap = a, sum = 1 / a, del = sum, n;
    for (n = 1; n <= 400; n++) {
      ap++; del *= x / ap; sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-14) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - gammln(a));
  }
  function gcf(a, x) { // upper regularized gamma Q(a, x)
    var FPMIN = 1e-300, b = x + 1 - a, c = 1 / FPMIN, dd = 1 / b, h = dd, an, i;
    for (i = 1; i <= 400; i++) {
      an = -i * (i - a);
      b += 2;
      dd = an * dd + b; if (Math.abs(dd) < FPMIN) dd = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      dd = 1 / dd; h *= dd * c;
      if (Math.abs(dd * c - 1) < 1e-14) break;
    }
    return Math.exp(-x + a * Math.log(x) - gammln(a)) * h;
  }
  // Phi and its tail via the incomplete gamma: Q(1/2, x^2/2) = erfc(|x|/sqrt2)/2
  function gammq(a, x) { return x < a + 1 ? 1 - gser(a, x) : gcf(a, x); }
  function normSf(x) { var a2 = 0.5 * x * x; return x >= 0 ? 0.5 * gammq(0.5, a2) : 1 - 0.5 * gammq(0.5, a2); }
  function normCdf(x) { var a2 = 0.5 * x * x; return x >= 0 ? 1 - 0.5 * gammq(0.5, a2) : 0.5 * gammq(0.5, a2); }
  function invNorm(p) { // Acklam's rational guess + Newton refinement against the erf CDF
    var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    var b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    var c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    var d = [7.784695709041462e-03, 3.224339334812356e-01, 2.445658606969072e+00, 3.754408661907416e+00];
    var pl = 0.02425, q, r, x;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p <= 1 - pl) { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    else { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    var i, pdf;
    for (i = 0; i < 2; i++) { // Newton polish against the machine-precision CDF
      pdf = normPdf(x);
      if (pdf > 0) x -= (normCdf(x) - p) / pdf;
    }
    return x;
  }
  // shade area under normal pdf between xa and xb on a MV2D canvas
  function shadeNorm(cv, xa, xb, color) {
    cv.ctx.fillStyle = color;
    cv.ctx.beginPath(); cv.ctx.moveTo(cv.X(xa), cv.Y(0));
    for (var x = xa; x <= xb + 1e-9; x += (xb - xa) / 120) cv.ctx.lineTo(cv.X(x), cv.Y(normPdf(x)));
    cv.ctx.lineTo(cv.X(xb), cv.Y(0)); cv.ctx.closePath(); cv.ctx.fill();
  }

  /* ============ sampling methods: simple / stratified / cluster / systematic ============ */
  MathVerseViz.register("mv-sampling-methods", function (host) {
    head(host, "layers", "Sampling methods: four ways to pick who gets counted", "48 units, 3 strata (colors), 8 clusters (columns). Same target n — very different guarantees.");
    var ROWS = 6, COLS = 8, N = ROWS * COLS;
    var stratum = function (r) { return r < 2 ? 0 : r < 4 ? 1 : 2; };
    var SCOL = [GOLD, SILVER, DGOLD];
    var ctl = MVUI.controls(host, [
      { id: "m", type: "select", label: "method", options: [
        ["simple", "Simple random: every unit equal odds"],
        ["strat", "Stratified: sample inside each stratum"],
        ["cluster", "Cluster: pick whole columns"],
        ["sys", "Systematic: every k-th unit"]], value: "simple" },
      { id: "n", type: "slider", label: "target sample size", min: 4, max: 24, step: 1, value: 12 },
      { id: "btns", type: "buttons", buttons: [{ label: "Resample", onClick: resample }] }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -1, x1: 9, y0: -1, y1: 7 }, height: 340 });
    var picked = [], seed = 11;
    function resample() { seed = Math.floor(Math.random() * 1e9); pick(); draw(); }
    function pick() {
      var m = ctl.get("m"), n = Math.round(ctl.get("n"));
      var r = MVU.mulberry32(seed);
      picked = [];
      if (m === "simple") {
        var used = {};
        while (picked.length < n) { var i = Math.floor(r() * N) % N; if (!used[i]) { used[i] = 1; picked.push(i); } }
      } else if (m === "strat") {
        [0, 1, 2].forEach(function (s) {
          var units = []; for (var i = 0; i < N; i++) if (stratum(Math.floor(i / COLS)) === s) units.push(i);
          var take = Math.round(n / 3), used2 = {};
          while (picked.filter(function (i) { return stratum(Math.floor(i / COLS)) === s; }).length < take) {
            var j = Math.floor(r() * units.length) % units.length;
            if (!used2[units[j]]) { used2[units[j]] = 1; picked.push(units[j]); }
          }
        });
      } else if (m === "cluster") {
        var cols = []; for (var c = 0; c < COLS; c++) cols.push(c);
        while (picked.length < n && cols.length) {
          var ci = Math.floor(r() * cols.length) % cols.length;
          var col = cols.splice(ci, 1)[0];
          for (var rr = 0; rr < ROWS; rr++) picked.push(rr * COLS + col);
        }
      } else {
        var k = Math.max(1, Math.floor(N / n)), start = Math.floor(r() * k) % k;
        for (var i2 = start; i2 < N; i2 += k) picked.push(i2);
      }
    }
    function draw() {
      pick();
      cv.clear();
      for (var i = 0; i < N; i++) {
        var r = Math.floor(i / COLS), c = i % COLS;
        var on = picked.indexOf(i) >= 0;
        cv.point(c, ROWS - 1 - r, on ? WHITE : SCOL[stratum(r)], on ? 8 : 6);
        if (on) { cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 1.6; cv.ctx.beginPath(); cv.ctx.arc(cv.X(c), cv.Y(ROWS - 1 - r), 11, 0, Math.PI * 2); cv.ctx.stroke(); }
      }
      for (var s2 = 0; s2 < 3; s2++) cv.text("stratum " + (s2 + 1), -0.9, 5.1 - s2 * 2, SCOL[s2], 11);
      var nGot = picked.length;
      ro.set("method: <b>" + ctl.get("m") + "</b> &nbsp;·&nbsp; requested \\(n = \\) <b>" + Math.round(ctl.get("n")) + "</b>, drew <b>" + nGot + "</b> units" +
        "<br>" + ({ simple: "every unit had equal odds — simple, but small n can miss a whole stratum by luck",
                    strat: "each stratum contributed its share — representativeness by construction",
                    cluster: "whole columns drawn at once — cheap travel, but only the sampled columns inform the estimate",
                    sys: "every k-th unit from a random start — spreads the sample, but periodic data can fool it" }[ctl.get("m")]));
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { seed = Math.floor(Math.random() * 1e9); draw(); });
    ctl.setReset(function () { ctl.set("m", "simple"); ctl.set("n", 12); seed = 11; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the population is identical; the SELECTION MECHANISM changes. Simple random can, by bad luck, draw 10 of its 12 from one stratum — the gold ring marks show it. Stratified forces each color to contribute (share balanced by design). Cluster samples whole columns: you only ever see the columns you drew, so between-cluster variation is what hurts. Systematic marches in lock-step — elegant unless your data repeats with the same period as \\(k\\). Every method here is unbiased; they differ in variance and in what can go silently wrong.");
  });

  /* ============ sampling distribution: draw many samples, histogram of means ============ */
  MathVerseViz.register("mv-sampling-dist", function (host) {
    head(host, "chart", "The sampling distribution of the mean", "Draw hundreds of samples from one population and histogram their means — the noise of samples becomes the shape of the CLT.");
    var POPS = {
      die: { name: "fair die (1-6)", mu: 3.5, sg: Math.sqrt(35 / 12), draw: function (r) { return 1 + Math.floor(r() * 6) % 6; } },
      skew: { name: "skewed 1-10 (tail right)", mu: 3.895, sg: 2.914, draw: function (r) { var u = r(); return Math.max(1, Math.min(10, Math.floor(10 * u * u) + 1)); } },
      uni: { name: "uniform 0-10", mu: 5, sg: 10 / Math.sqrt(12), draw: function (r) { return 10 * r(); } }
    };
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "sample size n", min: 1, max: 50, step: 1, value: 5 },
      { id: "pop", type: "select", label: "population", options: [
        ["die", "Fair die (symmetric)"], ["skew", "Skewed right"], ["uni", "Uniform 0-10"]], value: "skew" },
      { id: "btns", type: "buttons", buttons: [
        { label: "Draw 100 samples", onClick: function () { go(100); } },
        { label: "Draw 1000 samples", onClick: function () { go(1000); } }] },
      { id: "norm", type: "checkbox", label: "overlay normal(μ, SE)", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -1.5, x1: 11.5, y0: -0.1, y1: 1.3 }, height: 320 });
    var means = [];
    function go(k) {
      var pop = POPS[ctl.get("pop")], n = Math.round(ctl.get("n"));
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      for (var it = 0; it < k; it++) {
        var s = 0;
        for (var i = 0; i < n; i++) s += pop.draw(r);
        means.push(s / n);
      }
      if (means.length > 3000) means = means.slice(-3000);
      draw();
    }
    function draw() {
      var pop = POPS[ctl.get("pop")], n = Math.round(ctl.get("n"));
      cv.clear(); cv.axes(1, 0.25);
      var se = pop.sg / Math.sqrt(n);
      if (means.length) {
        var B = 60, lo = -1, w = 12.5 / B, cnt = [];
        for (var i = 0; i < B; i++) cnt.push(0);
        means.forEach(function (m) { var b = Math.min(B - 1, Math.max(0, Math.floor((m - lo) / w))); cnt[b]++; });
        var mx = Math.max.apply(null, cnt);
        for (var b2 = 0; b2 < B; b2++) if (cnt[b2]) {
          var h = cnt[b2] / mx * 1.1;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.7);
          var x0 = cv.X(lo + b2 * w), x1 = cv.X(lo + (b2 + 1) * w);
          cv.ctx.fillRect(x0, cv.Y(h), x1 - x0, cv.Y(0) - cv.Y(h));
        }
      }
      if (ctl.get("norm")) {
        cv.plot(function (x) { return normPdf((x - pop.mu) / se) * se * 1.1; }, GOLD, 2.4, [6, 4]);
      }
      cv.line(pop.mu, 0, pop.mu, 1.22, WHITE, 1.8);
      cv.text("μ = " + MVU.fmt(pop.mu, 2), pop.mu, 1.26, WHITE, 12);
      // mini population strip
      for (var j = 0; j < 120; j++) {
        var xv = pop.draw(MVU.mulberry32(1000 + j));
        cv.point(xv, 0.06 + ((j * 0.37) % 1) * 0.06, GREY, 2.5);
      }
      cv.text("population (one draw each dot)", -1.2, 0.16, GREY, 10);
      var emp = means.length > 1 ? sdSample(means) : null;
      ro.set("population: <b>" + pop.name + "</b> &nbsp;·&nbsp; \\(\\mu = \\) " + MVU.fmt(pop.mu, 2) + ", \\(\\sigma = \\) " + MVU.fmt(pop.sg, 2) +
        "<br>\\(n = \\) <b>" + n + "</b> → theoretical \\(\\text{SE} = \\sigma/\\sqrt{n} = \\) <b>" + MVU.fmt(se, 3) + "</b>" +
        (emp ? " &nbsp;·&nbsp; empirical SD of the drawn means = <b>" + MVU.fmt(emp, 3) + "</b> (" + means.length + " draws)" : "") +
        "<br>" + (n >= 30 ? "n ≥ 30: the mean-histogram is essentially normal whatever the population — the CLT at work" : means.length && emp && emp / se < 1.15 ? "shape tightening around μ as promised" : "draw samples and watch the means assemble a bell"));
      MVU.renderMath(host);
    }
    function sdSample(a) {
      var m = 0; a.forEach(function (v) { m += v; }); m /= a.length;
      var s = 0; a.forEach(function (v) { s += (v - m) * (v - m); });
      return Math.sqrt(s / (a.length - 1));
    }
    ctl.on("__change", function () { means = []; draw(); });
    ctl.setReset(function () { ctl.set("n", 5); ctl.set("pop", "skew"); ctl.set("norm", true); means = []; draw(); });
    draw();
    note(host, "<b>What to notice:</b> single draws of the skewed population live mostly on the left (see the grey strip) — but their MEANS assemble into a tidy, symmetric hump centered on \\(\\mu\\). That jump from skew to bell is the Central Limit Theorem, and its width is exactly \\(\\sigma/\\sqrt{n}\\): slide \\(n\\) up and the theoretical dashed normal tightens in lock-step with the empirical bars (compare the two SDs in the readout). With the die at \\(n = 1\\) the histogram is the raw population — flat and spiky; by \\(n = 30\\) it is the dashed curve. The CLT is why one formula, \\(\\bar{x} \\pm 1.96\\,\\text{SE}\\), works on almost any data.");
  });

  /* ============ confidence interval: repeated samples, capture / miss ============ */
  MathVerseViz.register("mv-confidence-interval", function (host) {
    head(host, "target", "Confidence intervals: the long-run capture game", "The truth is fixed at μ = 50. Draw samples, build intervals — gold captures, crimson misses. Watch the rate match the dial.");
    var MU = 50, SG = 8, NN = 25;
    var ctl = MVUI.controls(host, [
      { id: "conf", type: "slider", label: "confidence level %", min: 80, max: 99, step: 1, value: 95 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Draw 1 sample", onClick: function () { go(1); } },
        { label: "Draw 50 samples", onClick: function () { go(50); } }] },
      { id: "truth", type: "checkbox", label: "show true μ line", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: 43, x1: 57, y0: -1.2, y1: 6.4 }, height: 340 });
    var cis = [], capt = 0, tot = 0;
    function go(k) {
      var conf = ctl.get("conf") / 100;
      var zst = invNorm(1 - (1 - conf) / 2);
      var se = SG / Math.sqrt(NN);
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      for (var i = 0; i < k; i++) {
        var s = 0;
        for (var j = 0; j < NN; j++) s += MU + SG * invNorm(0.00005 + r() * 0.9999); // normal draws via inverse CDF (both tails)
        var xb = s / NN, lo = xb - zst * se, hi = xb + zst * se;
        var ok = lo <= MU && MU <= hi;
        cis.push({ lo: lo, hi: hi, ok: ok });
        if (cis.length > 38) cis.shift();
        capt += ok ? 1 : 0; tot += 1;
      }
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(2, 1);
      if (ctl.get("truth")) {
        cv.line(MU, -1, MU, 6.3, SILVER, 2.2);
        cv.text("true μ = 50", MU + 0.1, 6.1, SILVER, 12);
      }
      cis.forEach(function (ci, i) {
        var y = 0.35 + (cis.length - 1 - i) * 0.155;
        cv.line(ci.lo, y, ci.hi, y, ci.ok ? GOLD : CRIMSON, 2.6);
        cv.point(ci.lo, y, ci.ok ? GOLD : CRIMSON, 3); cv.point(ci.hi, y, ci.ok ? GOLD : CRIMSON, 3);
      });
      var rate = tot ? capt / tot : null;
      ro.set("level <b>" + Math.round(ctl.get("conf")) + "%</b> → \\(z^* = \\) <b>" + MVU.fmt(invNorm(1 - (1 - ctl.get("conf") / 100) / 2), 3) + "</b>, \\(\\text{SE} = 8/\\sqrt{25} = 1.6\\)" +
        "<br>long-run: <b>" + capt + " of " + tot + "</b> captured" + (rate !== null ? " (" + MVU.fmt(rate * 100, 1) + "%)" : "") +
        " &nbsp;·&nbsp; " + (rate === null ? "draw samples to start the game" : Math.abs(rate * 100 - ctl.get("conf")) < 7 ? "<span style='color:" + JADE + "'>tracking the dial — the procedure is honest</span>" : "keep drawing: the rate converges slowly to the dial"));
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { cis = []; capt = 0; tot = 0; draw(); });
    ctl.setReset(function () { ctl.set("conf", 95); ctl.set("truth", true); cis = []; capt = 0; tot = 0; draw(); });
    draw();
    note(host, "<b>What to notice:</b> each drawn interval is one net: gold nets caught the silver μ line, crimson nets missed — and nothing about a single net tells you in advance which kind it is. The counter converges on the dial: at 95% about 5 nets in 100 miss forever, no matter how many you draw. Slide the level down to 80%: every net shrinks and misses multiply — confidence is literally net width. The interpretation is about the PROCEDURE (the pile), never about one already-thrown net.");
  });

  /* ============ hypothesis loop: z curve, rejection regions, verdict ============ */
  MathVerseViz.register("mv-hypo-loop", function (host) {
    head(host, "zap", "The hypothesis-testing loop on the z curve", "Set alpha and the sides, place the observed statistic, and read the pre-drawn verdict: reject or fail to reject.");
    var ctl = MVUI.controls(host, [
      { id: "z", type: "slider", label: "observed z statistic", min: -4, max: 4, step: 0.01, value: 1.5 },
      { id: "a", type: "select", label: "alpha", options: [["0.01", "α = 0.01"], ["0.05", "α = 0.05"], ["0.10", "α = 0.10"]], value: "0.05" },
      { id: "side", type: "select", label: "alternative", options: [
        ["two", "two-sided (≠)"], ["right", "one-sided (>)"], ["left", "one-sided (<)"]], value: "two" }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -4, x1: 4, y0: -0.08, y1: 0.48 }, height: 320 });
    function draw() {
      var z = ctl.get("z"), a = +ctl.get("a"), side = ctl.get("side");
      cv.clear(); cv.axes(1, 0.1);
      var crit = invNorm(1 - a / 2);
      // rejection region(s): crimson — the wrong world / convict zone
      if (side === "two") { shadeNorm(cv, crit, 4, MVU.rgba(CRIMSON, 0.35)); shadeNorm(cv, -4, -crit, MVU.rgba(CRIMSON, 0.35)); }
      else if (side === "right") shadeNorm(cv, invNorm(1 - a), 4, MVU.rgba(CRIMSON, 0.35));
      else shadeNorm(cv, -4, invNorm(a), MVU.rgba(CRIMSON, 0.35));
      cv.plot(normPdf, GOLD, 2.6);
      cv.line(z, 0, z, normPdf(z) + 0.05, WHITE, 2.4);
      cv.point(z, normPdf(z), WHITE, 5);
      cv.text("z = " + MVU.fmt(z, 2), z, normPdf(z) + 0.055, WHITE, 12);
      var c2 = side === "two" ? crit : side === "right" ? invNorm(1 - a) : invNorm(a);
      cv.text("z* = " + MVU.fmt(c2, 3), c2 + (side === "left" ? -1.15 : 0.12), 0.32, CRIMSON, 12);
      var rej = side === "two" ? Math.abs(z) >= crit : side === "right" ? z >= c2 : z <= c2;
      var p = side === "two" ? 2 * normSf(Math.abs(z)) : side === "right" ? normSf(z) : normCdf(z);
      ro.set("\\(z = \\) <b>" + MVU.fmt(z, 2) + "</b> &nbsp;·&nbsp; \\(\\alpha = \\) <b>" + a + "</b> &nbsp;·&nbsp; critical \\(z^* = \\) <b>" + MVU.fmt(c2, 3) + "</b> &nbsp;·&nbsp; p-value \\(= \\) <b>" + (p < 0.0001 ? p.toExponential(1) : MVU.fmt(p, 4)) + "</b>" +
        "<br>verdict: " + (rej ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT H₀ — the statistic landed in the crimson conviction zone</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT H₀ — the statistic sits in the acquittal zone</span>") +
        " &nbsp;·&nbsp; \\(\\alpha = \\) " + (a * 100) + "% of the curve is pre-painted crimson");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("z", 1.5); ctl.set("a", "0.05"); ctl.set("side", "two"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the crimson zones are painted BEFORE the statistic arrives — that pre-commitment is what makes \\(\\alpha\\) an honest error rate. Slide \\(z\\): nothing changes until the white marker crosses a zone boundary, then the verdict flips instantly (\\(z = 1.96\\) at \\(\\alpha = 0.05\\) two-sided is exactly the edge). Switch to one-sided: one zone grows (1.645), the other disappears — more power in the declared direction, zero in the other. The p-value readout is the shaded area the statistic implies; it and the zone rule are the same decision in two clothes.");
  });

  /* ============ p-value shading under H0 ============ */
  MathVerseViz.register("mv-pvalue-shade", function (host) {
    head(host, "search", "P-values: shading the surprise under H₀", "Slide the test statistic and watch the shaded tail shrink — the p-value is the probability of landing that far out in the null world.");
    var ctl = MVUI.controls(host, [
      { id: "z", type: "slider", label: "test statistic z", min: 0, max: 3.5, step: 0.01, value: 2.1 },
      { id: "side", type: "select", label: "tails", options: [
        ["two", "two-sided"], ["right", "one-sided (right)"], ["left", "one-sided (left)"]], value: "two" },
      { id: "a", type: "slider", label: "alpha marker", min: 0.01, max: 0.15, step: 0.005, value: 0.05 }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -3.6, x1: 3.6, y0: -0.08, y1: 0.46 }, height: 320 });
    function draw() {
      var z = ctl.get("z"), side = ctl.get("side"), a = ctl.get("a");
      cv.clear(); cv.axes(1, 0.1);
      var p, edges;
      if (side === "two") { p = 2 * normSf(z); edges = [[-3.6, -z], [z, 3.6]]; }
      else if (side === "right") { p = normSf(z); edges = [[z, 3.6]]; }
      else { p = normCdf(-z); edges = [[-3.6, -z]]; }
      edges.forEach(function (e) { shadeNorm(cv, e[0], Math.min(3.6, Math.max(-3.6, e[1])), MVU.rgba(LGOLD, 0.5)); });
      var zst = invNorm(1 - a / 2);
      cv.plot(normPdf, GOLD, 2.6);
      // alpha thresholds as crimson edge lines
      [-zst, zst].forEach(function (c) {
        cv.line(c, 0, c, 0.45, CRIMSON, 1.8, [4, 3]);
      });
      cv.line(z * (side === "left" ? -1 : 1), 0, z * (side === "left" ? -1 : 1), normPdf(z) + 0.04, WHITE, 2.4);
      cv.text("z = " + MVU.fmt(z, 2), z, normPdf(z) + 0.05, WHITE, 12);
      cv.text("±z* (" + MVU.fmt(a, 3) + ")", zst, 0.44, CRIMSON, 11);
      ro.set("p-value \\(= \\) <b>" + (p < 0.0001 ? p.toExponential(1) : MVU.fmt(p, 4)) + "</b> (" + side + ") &nbsp;·&nbsp; \\(\\alpha = \\) <b>" + MVU.fmt(a, 3) + "</b>" +
        "<br>verdict: " + (p <= a ? "<span style='color:" + CRIMSON + ";font-weight:700'>p ≤ α → reject H₀</span>" : "<span style='color:" + JADE + ";font-weight:700'>p > α → fail to reject H₀</span>") +
        " — the shaded gold area is the chance a pure no-effect world produces a statistic this extreme");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("z", 2.1); ctl.set("side", "two"); ctl.set("a", 0.05); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the p-value is an AREA under the null curve — nothing more, nothing less. Slide \\(z\\) from 2.1 to 1.5: the gold area balloons from 0.036 to 0.134, and the verdict flips at exactly the crimson \\(z^*\\) fence (\\(\\alpha\\) marker). Two-sided doubles the one-sided area — same statistic, stricter court. The p-value says how surprising the DATA is if \\(H_0\\) is true; it never says how likely \\(H_0\\) is — that reversal is the single most common misreading in statistics.");
  });
})();
