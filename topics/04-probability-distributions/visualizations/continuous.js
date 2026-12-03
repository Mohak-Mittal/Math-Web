/* MathVerse — T04 visualizations: continuous.js
   Modules: mv-normal-curve, mv-z-score-transform, mv-exponential-decay,
            mv-gamma-morph, mv-beta-curve, mv-sampling-dist-gallery,
            mv-skewed-families, mv-mvn-cloud                          */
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
  function erf(x) {
    var t = 1 / (1 + 0.3275911 * Math.abs(x));
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x >= 0 ? y : -y;
  }
  function normCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  function normPdf(x, mu, sg) { return Math.exp(-Math.pow(x - mu, 2) / (2 * sg * sg)) / (sg * Math.sqrt(2 * Math.PI)); }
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
  function shade(cv, f, a, b, color) {
    cv.ctx.beginPath();
    cv.ctx.moveTo(cv.X(a), cv.Y(0));
    for (var x = a; x <= b + 1e-9; x += (cv.view.x1 - cv.view.x0) / 400) {
      var y = f(x);
      if (isFinite(y)) cv.ctx.lineTo(cv.X(x), cv.Y(Math.max(y, 0)));
    }
    cv.ctx.lineTo(cv.X(b), cv.Y(0));
    cv.ctx.closePath();
    cv.ctx.fillStyle = color;
    cv.ctx.fill();
  }

  /* ============ normal curve with μ, σ dials and shaded probability ============ */
  MathVerseViz.register("mv-normal-curve", function (host) {
    head(host, "bell", "Normal(μ, σ): slide the bell, shade a probability", "μ slides, σ widens; the shaded area between a and b is the probability — computed exactly.");
    var cv = MV2D(host, { view: { x0: -12, x1: 12, y0: -0.05, y1: 0.5 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "mu", type: "slider", label: "mean μ", min: -6, max: 6, step: 0.5, value: 0 },
      { id: "sg", type: "slider", label: "dev σ", min: 1, max: 4, step: 0.1, value: 2 },
      { id: "a", type: "slider", label: "interval a", min: -11, max: 11, step: 0.5, value: -2 },
      { id: "b", type: "slider", label: "interval b", min: -10, max: 11, step: 0.5, value: 2 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(2, 0.1);
      var mu = ctl.get("mu"), sg = ctl.get("sg");
      var a = Math.min(ctl.get("a"), ctl.get("b")), b = Math.max(ctl.get("a"), ctl.get("b"));
      var f = function (x) { return normPdf(x, mu, sg); };
      shade(cv, f, a, b, MVU.rgba("#58b98c", 0.45));
      cv.plot(f, "#d4af37", 2.6);
      cv.line(mu, 0, mu, f(mu), MVU.rgba("#e8c96a", 0.9), 2, [5, 4]);
      cv.text("μ", mu, f(mu) + 0.03, "#e8c96a", 13);
      var za = (a - mu) / sg, zb = (b - mu) / sg;
      var prob = normCdf(zb) - normCdf(za);
      ro.set("\\(P(" + MVU.fmt(a, 1) + " \\le X \\le " + MVU.fmt(b, 1) + ") = \\) <b>" + MVU.fmt(prob, 4) + "</b> &nbsp;·&nbsp; \\(z\\)-window: \\([" + MVU.fmt(za, 2) + ", " + MVU.fmt(zb, 2) + "]\\)" +
        "<br>\\(\\mu = \\) <b>" + MVU.fmt(mu, 1) + "</b>\\(, \\; \\sigma = \\) <b>" + MVU.fmt(sg, 1) + "</b> &nbsp;·&nbsp; \\(\\mu \\pm \\sigma\\): <b>68%</b>, \\(\\pm 2\\sigma\\): <b>95%</b>, \\(\\pm 3\\sigma\\): <b>99.7%</b> of the area");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("mu", 0); ctl.set("sg", 2); ctl.set("a", -2); ctl.set("b", 2); draw(); });
    draw();
    note(host, "<b>What to notice:</b> \\(\\mu\\) translates the bell without bending it; \\(\\sigma\\) stretches it — and the peak drops as \\(\\sigma\\) grows so the area stays 1. The green area IS the probability: set \\(a = \\mu - 1\\sigma\\), \\(b = \\mu + 1\\sigma\\) and read about 0.68. The dashed gold line marks the center; symmetric sliders give symmetric areas — that is what “no skew” means.");
  });

  /* ============ z-score transform: raw scale → standard scale ============ */
  MathVerseViz.register("mv-z-score-transform", function (host) {
    head(host, "target", "Z-scores: the exchange rate of rarity", "Move x, μ, σ — the point keeps its percentile while the ruler changes from raw units to standard deviations.");
    var cv = MV2D(host, { view: { x0: -4, x1: 8, y0: -0.15, y1: 0.62 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "x", type: "slider", label: "value x", min: -2, max: 8, step: 0.25, value: 5 },
      { id: "mu", type: "slider", label: "mean μ", min: 0, max: 6, step: 0.25, value: 3 },
      { id: "sg", type: "slider", label: "dev σ", min: 0.5, max: 3, step: 0.25, value: 1.5 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 0.2);
      var x = ctl.get("x"), mu = ctl.get("mu"), sg = ctl.get("sg");
      var f = function (t) { return normPdf(t, mu, sg); };
      var z = (x - mu) / sg;
      shade(cv, f, mu, x, MVU.rgba("#58b98c", 0.4));
      cv.plot(f, "#d4af37", 2.6);
      // twin axis: z ruler under the raw axis
      cv.ctx.strokeStyle = MVU.rgba("#a8a49b", 0.85); cv.ctx.lineWidth = 1.6;
      cv.ctx.beginPath();
      cv.ctx.moveTo(cv.X(mu - 4 * sg), cv.Y(-0.1)); cv.ctx.lineTo(cv.X(mu + 4 * sg), cv.Y(-0.1));
      cv.ctx.stroke();
      for (var t = -4; t <= 4; t++) {
        cv.ctx.beginPath();
        cv.ctx.moveTo(cv.X(mu + t * sg), cv.Y(-0.1));
        cv.ctx.lineTo(cv.X(mu + t * sg), cv.Y(-0.06));
        cv.ctx.stroke();
        cv.text(String(t), mu + t * sg, -0.155, "#a8a49b", 11);
      }
      cv.point(x, f(x), "#e0635e", 6);
      cv.line(x, 0, x, f(x), MVU.rgba("#e0635e", 0.9), 1.6, [4, 3]);
      var pct = normCdf(z) * 100;
      ro.set("\\(z = \\frac{x - \\mu}{\\sigma} = \\frac{" + MVU.fmt(x, 2) + " - " + MVU.fmt(mu, 2) + "}{" + MVU.fmt(sg, 2) + "} = \\) <b>" + MVU.fmt(z, 2) + "</b>" +
        "<br>percentile \\(P(Z \\le z) = \\) <b>" + MVU.fmt(pct, 1) + "%</b> &nbsp;·&nbsp; area from μ to x (green) = <b>" + MVU.fmt(Math.abs(normCdf(z) - normCdf(0)) * 100, 1) + "%</b> of the bell");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("x", 5); ctl.set("mu", 3); ctl.set("sg", 1.5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the cyan ruler below never moves relative to the bell — it is \\(\\sigma\\)-units counted from \\(\\mu\\). The red point's z is just its position on THAT ruler: slide \\(\\mu\\) and \\(\\sigma\\) while holding \\(x\\) and watch z (and the percentile) change. Two totally different scales can produce the same z — that is the whole point: z is the common currency of rarity.");
  });

  /* ============ exponential decay with memoryless highlight ============ */
  MathVerseViz.register("mv-exponential-decay", function (host) {
    head(host, "zap", "Exponential(λ): the memoryless clock", "Rate λ sets the decay; the restart button shows that surviving s resets the very same curve.");
    var cv = MV2D(host, { view: { x0: -0.3, x1: 6, y0: -0.1, y1: 2.6 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "lam", type: "slider", label: "rate λ", min: 0.25, max: 3, step: 0.25, value: 1 },
      { id: "t", type: "slider", label: "deadline t", min: 0, max: 6, step: 0.25, value: 1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Restart clock at s = 2", onClick: restart }] }
    ]);
    var ro = MVUI.readout(host);
    var shifted = false;
    function restart() { shifted = true; draw(); }
    function draw() {
      cv.clear(); cv.axes(1, 0.5);
      var lam = ctl.get("lam"), t = ctl.get("t");
      var f = function (x) { return x >= 0 ? lam * Math.exp(-lam * x) : 0; };
      var S = function (x) { return Math.exp(-lam * x); };
      var t0 = shifted ? 2 + t : t;
      if (!shifted) shade(cv, f, 0, t, MVU.rgba("#58b98c", 0.45));
      else shade(cv, f, 2, t0, MVU.rgba("#e2c25c", 0.5));
      cv.plot(f, "#d4af37", 2.6, [], 0, 6);
      cv.plot(function (x) { return S(x) * lam; }, "#e8c96a", 1.8, [6, 4], 0, 6);
      cv.text("f(x) = λ·e^(−λx)", 4.1, lam * Math.exp(-lam * 4.1) - 0.22, "#d4af37", 12);
      cv.text("λ·S(x) survival (scaled)", 3.4, lam * Math.exp(-lam * 3.4) + 0.14, "#e8c96a", 12);
      if (shifted) {
        cv.line(2, 0, 2, lam, MVU.rgba("#e2c25c", 0.9), 1.8, [4, 3]);
        cv.text("s = 2: clock restarts", 2.15, lam * 0.92, "#e2c25c", 12);
      }
      var pFresh = 1 - Math.exp(-lam * t);
      var pCond = 1 - Math.exp(-lam * t);
      ro.set("\\(\\lambda = \\) <b>" + MVU.fmt(lam, 2) + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[X] = 1/\\lambda = \\) <b>" + MVU.fmt(1 / lam, 2) + "</b> &nbsp;·&nbsp; \\(\\sigma = 1/\\lambda\\)" +
        "<br>" + (shifted
          ? "memoryless: \\(P(X \\le 2 + " + MVU.fmt(t, 2) + " \\mid X > 2) = \\) <b>" + MVU.fmt(pCond, 4) + "</b> — SAME as a fresh \\(P(X \\le " + MVU.fmt(t, 2) + ")\\)"
          : "\\(P(X \\le " + MVU.fmt(t, 2) + ") = 1 - e^{-\\lambda t} = \\) <b>" + MVU.fmt(pFresh, 4) + "</b> &nbsp;·&nbsp; \\(P(X > t) = e^{-\\lambda t}\\)"));
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { shifted = false; draw(); });
    ctl.setReset(function () { ctl.set("lam", 1); ctl.set("t", 1); shifted = false; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the density peaks at \\(x = 0\\) — the next event is most likely immediately; waiting builds no pressure. Press Restart at \\(s = 2\\): the purple shaded slice beyond the restart line carries the SAME probability as the fresh green slice of equal length — surviving \\(s\\) bought nothing. That is memorylessness, and it is why the exponential (with the geometric) is probability's only ageless clock.");
  });
  /* ============ gamma shape/scale morph ============ */
  MathVerseViz.register("mv-gamma-morph", function (host) {
    head(host, "orbit", "Gamma(k, θ): from exponential to bell", "k bends the hump into existence, θ stretches it; k = 1 is the exponential, integer k waits for the k-th event.");
    var cv = MV2D(host, { view: { x0: -0.4, x1: 16, y0: -0.05, y1: 0.85 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "k", type: "slider", label: "shape k", min: 0.5, max: 10, step: 0.5, value: 2 },
      { id: "th", type: "slider", label: "scale θ", min: 0.5, max: 3, step: 0.25, value: 1.5 },
      { id: "btns", type: "buttons", buttons: [{ label: "k = 1 (exponential)", onClick: function () { ctl.set("k", 1); draw(); } }, { label: "k = 5, θ = 2", onClick: function () { ctl.set("k", 5); ctl.set("th", 2); draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    function gpdf(x, k, th) {
      if (x <= 0) return 0;
      return Math.exp((k - 1) * Math.log(x) - x / th - gammaLn(k) - k * Math.log(th));
    }
    function draw() {
      cv.clear(); cv.axes(2, 0.2);
      var k = ctl.get("k"), th = ctl.get("th");
      var f = function (x) { return gpdf(x, k, th); };
      var mu = k * th;
      shade(cv, f, mu - Math.sqrt(k * th * th), mu + Math.sqrt(k * th * th), MVU.rgba("#58b98c", 0.35));
      cv.plot(f, "#d4af37", 2.6);
      cv.line(mu, 0, mu, f(mu), MVU.rgba("#e8c96a", 0.9), 2, [5, 4]);
      cv.text("mean kθ = " + MVU.fmt(mu, 2), mu + 0.2, Math.min(f(mu) + 0.06, 0.8), "#e8c96a", 12);
      ro.set("\\(k = \\) <b>" + MVU.fmt(k, 1) + "</b>\\(, \\; \\theta = \\) <b>" + MVU.fmt(th, 2) + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[X] = k\\theta = \\) <b>" + MVU.fmt(k * th, 3) + "</b> &nbsp;·&nbsp; \\(\\text{Var} = k\\theta^2 = \\) <b>" + MVU.fmt(k * th * th, 3) + "</b>" +
        "<br>\\(\\Gamma(k) = \\) <b>" + MVU.fmt(gammaFn(k), 3) + "</b> &nbsp;·&nbsp; green band = \\(\\pm\\sigma\\) around the mean" + (k === 1 ? " &nbsp;·&nbsp; k = 1: this is exactly the exponential" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("k", 2); ctl.set("th", 1.5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(k < 1\\) the curve explodes near 0 (a J-shape); at \\(k = 1\\) it is the exponential, decaying from its peak; from \\(k = 2\\) upward a hump forms at \\((k-1)\\theta\\) and drifts right as \\(k\\) grows. \\(\\theta\\) never bends anything — it only stretches: mean \\(k\\theta\\) and spread \\(\\sqrt{k}\\theta\\) scale together. Integer \\(k\\): the wait for the \\(k\\)-th event of a rate-\\(1/\\theta\\) Poisson process.");
  });

  /* ============ beta shapes on the unit interval ============ */
  MathVerseViz.register("mv-beta-curve", function (host) {
    head(host, "star", "Beta(α, β): beliefs about a probability", "α pulls mass toward 1, β toward 0; α = β = 1 is the flat ignorance prior. Update = just add counts.");
    var cv = MV2D(host, { view: { x0: -0.08, x1: 1.08, y0: -0.15, y1: 3.2 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "al", type: "slider", label: "α (wins)", min: 0.5, max: 12, step: 0.5, value: 2 },
      { id: "be", type: "slider", label: "β (losses)", min: 0.5, max: 12, step: 0.5, value: 2 },
      { id: "btns", type: "buttons", buttons: [
        { label: "flat prior (1, 1)", onClick: function () { ctl.set("al", 1); ctl.set("be", 1); draw(); } },
        { label: "U-shape (0.5, 0.5)", onClick: function () { ctl.set("al", 0.5); ctl.set("be", 0.5); draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    function bpdf(x, al, be) {
      if (x <= 0 || x >= 1) return 0;
      return Math.exp((al - 1) * Math.log(x) + (be - 1) * Math.log(1 - x) - (gammaLn(al) + gammaLn(be) - gammaLn(al + be)));
    }
    function draw() {
      cv.clear(); cv.axes(0.2, 1);
      var al = ctl.get("al"), be = ctl.get("be");
      var f = function (x) { return bpdf(x, al, be); };
      var mean = al / (al + be);
      shade(cv, f, 0, mean, MVU.rgba("#58b98c", 0.3));
      cv.plot(f, "#d4af37", 2.6);
      cv.line(mean, 0, mean, Math.min(f(mean) + 0.2, 3), MVU.rgba("#e8c96a", 0.9), 2, [5, 4]);
      cv.text("mean = α/(α+β)", mean - 0.02, 2.9, "#e8c96a", 12);
      ro.set("\\(\\alpha = \\) <b>" + MVU.fmt(al, 1) + "</b>\\(, \\; \\beta = \\) <b>" + MVU.fmt(be, 1) + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[X] = \\alpha/(\\alpha+\\beta) = \\) <b>" + MVU.fmt(mean, 3) + "</b> &nbsp;·&nbsp; concentration \\(\\alpha+\\beta = \\) <b>" + MVU.fmt(al + be, 1) + "</b>" +
        "<br>\\(\\text{Var} = \\frac{\\alpha\\beta}{(\\alpha+\\beta)^2(\\alpha+\\beta+1)} = \\) <b>" + MVU.fmt(al * be / (Math.pow(al + be, 2) * (al + be + 1)), 4) + "</b> &nbsp;·&nbsp; update after \\(h\\) wins, \\(t\\) losses: \\(\\alpha+h, \\; \\beta+t\\)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("al", 2); ctl.set("be", 2); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the dials tell a counting story. Both > 1: a bell — middling rates believed most. Both < 1 (press the U-shape button): extremes favored. \\(\\alpha > \\beta\\): the hump leans toward 1. Raise concentration \\(\\alpha + \\beta\\) with the same ratio: the mean is unchanged but the curve narrows — belief getting firmer. The green region is half the belief mass: left of the mean.");
  });

  /* ============ sampling distributions: chi-square / t / F gallery ============ */
  MathVerseViz.register("mv-sampling-dist-gallery", function (host) {
    head(host, "chart", "Chi-square, t, and F: the statisticians' gallery", "Built from squared normals and their ratios — slide the degrees of freedom and watch each shape tame itself.");
    var cv = MV2D(host, { view: { x0: -0.4, x1: 12, y0: -0.28, y1: 0.75 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "fam", type: "select", label: "family", options: [["chi", "Chi-square (df ν)"], ["t", "Student's t (df ν) vs normal"], ["f", "F(d1, d2)"]], value: "chi" },
      { id: "nu", type: "slider", label: "df ν (or d1)", min: 1, max: 20, step: 1, value: 4 },
      { id: "d2", type: "slider", label: "d2 (F only)", min: 2, max: 30, step: 1, value: 10 }
    ]);
    var ro = MVUI.readout(host);
    function chi2pdf(x, nu) {
      if (x <= 0) return 0;
      return Math.exp((nu / 2 - 1) * Math.log(x) - x / 2 - gammaLn(nu / 2) - nu / 2 * Math.LN2);
    }
    function tpdf(x, nu) {
      return Math.exp(gammaLn((nu + 1) / 2) - gammaLn(nu / 2)) / Math.sqrt(nu * Math.PI) * Math.pow(1 + x * x / nu, -(nu + 1) / 2);
    }
    function fpdf(x, d1, d2) {
      if (x <= 0) return 0;
      var lg = (d1 / 2) * Math.log(d1 / d2) + (d1 / 2 - 1) * Math.log(x) - ((d1 + d2) / 2) * Math.log(1 + d1 * x / d2) - (gammaLn(d1 / 2) + gammaLn(d2 / 2) - gammaLn((d1 + d2) / 2));
      return Math.exp(lg);
    }
    function draw() {
      if (ctl.get("fam") === "t") { cv.view.x0 = -5; cv.view.x1 = 8; } else { cv.view.x0 = -0.4; cv.view.x1 = 12; }
      cv.clear(); cv.axes(2, 0.2);
      var fam = ctl.get("fam"), nu = Math.round(ctl.get("nu")), d2 = Math.round(ctl.get("d2"));
      var d1 = nu;
      if (fam === "chi") {
        var f = function (x) { return chi2pdf(x, nu); };
        cv.plot(f, "#58b98c", 2.6);
        // lighter ghost at larger df
        cv.plot(function (x) { return chi2pdf(x, nu + 6); }, MVU.rgba("#d4af37", 0.5), 1.8, [6, 4]);
        cv.text("ν + 6 ghost", 9.5, chi2pdf(9.5, nu + 6) + 0.03, MVU.rgba("#d4af37", 0.8), 11);
        ro.set("\\(\\chi^2_{" + nu + "}\\): mean \\(\\nu = \\) <b>" + nu + "</b>, variance \\(2\\nu = \\) <b>" + 2 * nu + "</b> &nbsp;·&nbsp; \\(\\chi^2_\\nu = Z_1^2 + ... + Z_\\nu^2\\)" +
          "<br>dashed ghost = \\(\\chi^2_{" + (nu + 6) + "}\\): more df, the hump slides right and the skew softens &nbsp;·&nbsp; also Gamma\\((\\nu/2, 2)\\)");
      } else if (fam === "t") {
        cv.plot(function (x) { return tpdf(x, nu); }, "#58b98c", 2.6, [], -4, 8);
        cv.plot(function (x) { return normPdf(x, 0, 1); }, MVU.rgba("#e8c96a", 0.9), 2, [6, 4], -4, 8);
        cv.text("standard normal", 1.6, normPdf(1.6, 0, 1) + 0.05, "#e8c96a", 11);
        cv.text("t_" + nu + " (heavier tails)", 2.3, tpdf(2.3, nu) - 0.05, "#58b98c", 11);
        ro.set("\\(t_{" + nu + "}\\): symmetric, mean 0" + (nu > 2 ? ", variance \\(\\nu/(\\nu-2) = \\) <b>" + MVU.fmt(nu / (nu - 2), 3) + "</b>" : ", variance undefined (ν ≤ 2)") +
          "<br>dashed gold = N(0, 1): the t's tails sit ABOVE it — the price of estimating \\(\\sigma\\) from few data &nbsp;·&nbsp; \\(t_\\nu \\to N(0,1)\\) as \\(\\nu \\to \\infty\\)");
      } else {
        var ff = function (x) { return fpdf(x, d1, d2); };
        cv.plot(ff, "#58b98c", 2.6);
        if (d2 > 2) {
          cv.line(d2 / (d2 - 2), 0, d2 / (d2 - 2), ff(d2 / (d2 - 2)), MVU.rgba("#e8c96a", 0.9), 1.8, [5, 4]);
          cv.text("mean = d2/(d2−2)", d2 / (d2 - 2) + 0.1, ff(d2 / (d2 - 2)) + 0.03, "#e8c96a", 11);
        }
        ro.set("\\(F(" + d1 + ", " + d2 + ")\\): ratio of scaled \\(\\chi^2\\)-s &nbsp;·&nbsp; mean \\(d_2/(d_2-2) = \\) <b>" + (d2 > 2 ? MVU.fmt(d2 / (d2 - 2), 3) : "undefined (d2 = 2)") + "</b> (only depends on d2!)" +
          "<br>\\(1/F(d_1,d_2) \\sim F(d_2,d_1)\\) &nbsp;·&nbsp; \\(t^2_\\nu = F(1, \\nu)\\): the t-test is two-group ANOVA in disguise");
      }
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("fam", "chi"); ctl.set("nu", 4); ctl.set("d2", 10); draw(); });
    draw();
    note(host, "<b>What to notice:</b> all three are built from ONE idea — squared standard normals. \\(\\chi^2\\): their sum (skew softens as df grows). \\(t\\): a normal divided by a noisy scale estimate (heavier tails than the dashed normal — compare the extremes). \\(F\\): two such sums ratioed (mean \\(d_2/(d_2-2)\\), hovering just above 1). Slide df: every curve converges toward normality — the CLT draining away the small-sample surprises.");
  });
  /* ============ skewed families: log-normal and Weibull ============ */
  MathVerseViz.register("mv-skewed-families", function (host) {
    head(host, "wave", "Log-normal & Weibull: the skewed toolbox", "Log-normal: exp of a normal (multiplicative growth). Weibull: one shape dial tells the whole aging story.");
    var cv = MV2D(host, { view: { x0: -0.3, x1: 10, y0: -0.1, y1: 1.4 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "fam", type: "select", label: "family", options: [["ln", "Log-normal(μ, σ)"], ["wb", "Weibull(k, λ) + hazard"]], value: "ln" },
      { id: "p1", type: "slider", label: "μ or shape k", min: 0, max: 4, step: 0.1, value: 0 },
      { id: "p2", type: "slider", label: "σ or scale λ", min: 0.3, max: 2.5, step: 0.1, value: 0.7 },
      { id: "showH", type: "checkbox", label: "show hazard h(x)", value: false }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(2, 0.25);
      var fam = ctl.get("fam"), p1 = ctl.get("p1"), p2 = ctl.get("p2");
      if (fam === "ln") {
        var f = function (x) {
          if (x <= 0) return 0;
          return Math.exp(-Math.pow(Math.log(x) - p1, 2) / (2 * p2 * p2)) / (x * p2 * Math.sqrt(2 * Math.PI));
        };
        shade(cv, f, 0.001, Math.exp(p1), MVU.rgba("#58b98c", 0.3));
        cv.plot(f, "#d4af37", 2.6);
        cv.text("median e^μ = " + MVU.fmt(Math.exp(p1), 2), Math.exp(p1), 1.22, "#e8c96a", 12);
        ro.set("\\(\\ln X \\sim N(" + MVU.fmt(p1, 1) + ", " + MVU.fmt(p2 * p2, 2) + ")\\) &nbsp;·&nbsp; median \\(e^{\\mu} = \\) <b>" + MVU.fmt(Math.exp(p1), 3) + "</b> &nbsp;·&nbsp; mean \\(e^{\\mu + \\sigma^2/2} = \\) <b>" + MVU.fmt(Math.exp(p1 + p2 * p2 / 2), 3) + "</b>" +
          "<br>mode \\(e^{\\mu - \\sigma^2} = \\) <b>" + MVU.fmt(Math.exp(p1 - p2 * p2), 3) + "</b> &nbsp;·&nbsp; ladder mode < median < mean: the right-skew fingerprint (green = mass left of the median)");
      } else {
        var k = Math.max(p1, 0.2), lam = p2;
        var fw = function (x) {
          if (x <= 0) return 0;
          return (k / lam) * Math.pow(x / lam, k - 1) * Math.exp(-Math.pow(x / lam, k));
        };
        cv.plot(fw, "#d4af37", 2.6);
        if (ctl.get("showH")) cv.plot(function (x) { return (k / lam) * Math.pow(x / lam, k - 1) / 2.5; }, "#e8c96a", 2, [6, 4]);
        cv.line(lam, 0, lam, fw(lam), MVU.rgba("#e8c96a", 0.9), 2, [5, 4]);
        cv.text("λ: 63.2% fail by here", lam + 0.1, Math.min(fw(lam) + 0.08, 1.2), "#e8c96a", 12);
        var hazard = k < 1 ? "FALLING (burn-in: k < 1)" : (k === 1 ? "CONSTANT (random: k = 1)" : "RISING (wear-out: k > 1)");
        ro.set("\\(k = \\) <b>" + MVU.fmt(k, 1) + "</b>\\(, \\; \\lambda = \\) <b>" + MVU.fmt(lam, 2) + "</b> &nbsp;·&nbsp; hazard: <b>" + hazard + "</b>" +
          "<br>\\(F(\\lambda) = 1 - e^{-1} = 0.632\\) for every \\(k\\) &nbsp;·&nbsp; mean \\(\\lambda\\Gamma(1+1/k) = \\) <b>" + MVU.fmt(lam * gammaFn(1 + 1 / k), 3) + "</b>" + (ctl.get("showH") ? " &nbsp;·&nbsp; dashed gold = h(x)/2.5" : ""));
      }
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("fam", "ln"); ctl.set("p1", 0); ctl.set("p2", 0.7); ctl.set("showH", false); draw(); });
    draw();
    note(host, "<b>What to notice:</b> Log-normal: raise \\(\\sigma\\) — the peak slides LEFT (mode \\(e^{\\mu-\\sigma^2}\\)) while the mean \\(e^{\\mu+\\sigma^2/2}\\) climbs: the tail, not the bulk, carries the average. Weibull: \\(k < 1\\) spikes at 0 (defects die young), \\(k = 1\\) is the exponential, \\(k > 1\\) grows a hump as wear-out sets in — flip on the hazard and watch dashed risk FALL, hold steady, or CLIMB with age.");
  });

  /* ============ bivariate normal cloud with tilted ellipses ============ */
  MathVerseViz.register("mv-mvn-cloud", function (host) {
    head(host, "graph", "Multivariate normal: a bell over the plane", "ρ tilts the cloud; the ellipse is one density contour; the conditional-mean line is regression for free.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -5, y1: 5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "rho", type: "slider", label: "correlation ρ", min: -0.95, max: 0.95, step: 0.05, value: 0.7 },
      { id: "sgx", type: "slider", label: "σx", min: 0.8, max: 2.5, step: 0.1, value: 1.6 },
      { id: "sgy", type: "slider", label: "σy", min: 0.8, max: 2.5, step: 0.1, value: 1.2 },
      { id: "n", type: "slider", label: "points", min: 50, max: 600, step: 50, value: 300 },
      { id: "btns", type: "buttons", buttons: [{ label: "Regenerate", onClick: regenerate }] }
    ]);
    var ro = MVUI.readout(host);
    function gaussPair(r) {
      var u = Math.max(r(), 1e-9), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    var pts = [];
    function regenerate() {
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var rho = ctl.get("rho"), sx = ctl.get("sgx"), sy = ctl.get("sgy");
      pts = [];
      for (var i = 0; i < Math.round(ctl.get("n")); i++) {
        var z1 = gaussPair(r), z2 = gaussPair(r);
        pts.push([sx * z1, sy * (rho * z1 + Math.sqrt(1 - rho * rho) * z2)]);
      }
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var rho = ctl.get("rho"), sx = ctl.get("sgx"), sy = ctl.get("sgy");
      pts.forEach(function (p) { cv.point(p[0], p[1], MVU.rgba("#e2c25c", 0.55), 3.2); });
      // one density contour: ellipse where the quadratic form = 2 (a constant-density ring)
      cv.ctx.strokeStyle = MVU.rgba("#a8a49b", 0.95); cv.ctx.lineWidth = 2.2;
      cv.ctx.beginPath();
      for (var a = 0; a <= 360; a += 3) {
        var th = a * Math.PI / 180;
        // Mahalanobis ellipse: x = r*(cosθ scaled), y = r*(...); parametric via Cholesky
        var c1 = Math.cos(th) * 2, c2 = Math.sin(th) * 2;
        var x = sx * c1;
        var y = sy * (rho * c1 + Math.sqrt(1 - rho * rho) * c2);
        if (a === 0) cv.ctx.moveTo(cv.X(x), cv.Y(y)); else cv.ctx.lineTo(cv.X(x), cv.Y(y));
      }
      cv.ctx.stroke();
      // conditional mean line E[Y|X=x]
      var slope = rho * sy / sx;
      cv.line(-5, slope * -5, 5, slope * 5, MVU.rgba("#e8c96a", 0.95), 2.4, [7, 4]);
      cv.text("E[Y|X=x] (conditional mean)", 1.1, slope * 1.1 + 0.35, "#e8c96a", 12);
      ro.set("\\(\\Sigma = \\begin{bmatrix} " + MVU.fmt(sx * sx, 2) + " & " + MVU.fmt(rho * sx * sy, 2) + " \\ " + MVU.fmt(rho * sx * sy, 2) + " & " + MVU.fmt(sy * sy, 2) + " \\end{bmatrix}\\) &nbsp;·&nbsp; \\(\\rho = \\) <b>" + MVU.fmt(rho, 2) + "</b>" +
        "<br>\\(\\mathbb{E}[Y \\mid X = x] = " + MVU.fmt(slope, 3) + "\\,x\\) &nbsp;·&nbsp; \\(\\text{Var}(Y \\mid X) = (1-\\rho^2)\\sigma_Y^2 = \\) <b>" + MVU.fmt((1 - rho * rho) * sy * sy, 3) + "</b> &nbsp;·&nbsp; cyan ring = one density contour (an ellipse)");
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { regenerate(); });
    ctl.setReset(function () { ctl.set("rho", 0.7); ctl.set("sgx", 1.6); ctl.set("sgy", 1.2); ctl.set("n", 300); regenerate(); });
    regenerate();
    note(host, "<b>What to notice:</b> \\(\\rho = 0\\) with equal \\(\\sigma\\) gives a round cloud (independence — a Gaussian privilege); positive \\(\\rho\\) tilts everything along the up-right diagonal, negative along the down-right. The cyan ellipse is a contour of equal density — its axes follow the covariance matrix. The gold dashed line is the conditional mean \\(\\mathbb{E}[Y \\mid X]\\): knowing \\(X\\) moves your best guess along it, and cuts \\(Y\\)'s variance by \\(1-\\rho^2\\).");
  });
})();
