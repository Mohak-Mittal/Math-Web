/* MathVerse — T05 visualizations: tests.js
   Modules: mv-error-power, mv-t-tests, mv-chi-square-table, mv-anova-groups,
            mv-regression-fit, mv-rank-tests, mv-ab-simulator, mv-datascience-flow */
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

  /* ---- special functions: log-gamma, incomplete gamma & beta, and the test CDFs ---- */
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
  function gser(a, x) { // lower regularized gamma P(a, x), series
    var ap = a, sum = 1 / a, del = sum, n;
    for (n = 1; n <= 400; n++) {
      ap++; del *= x / ap; sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-14) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - gammln(a));
  }
  function gcf(a, x) { // upper regularized gamma Q(a, x), continued fraction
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
  function gammq(a, x) { return (x < a + 1) ? 1 - gser(a, x) : gcf(a, x); }
  function betacf(a, b, x) {
    var FPMIN = 1e-300, MAXIT = 300, EPS = 3e-12, c = 1, d, h, aa, m2, del, m;
    d = 1 - (a + b) * x / (a + 1);
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d; h = d;
    for (m = 1; m <= MAXIT; m++) {
      m2 = 2 * m;
      aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function betai(a, b, x) { // regularized incomplete beta I_x(a, b)
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(gammln(a + b) - gammln(a) - gammln(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
  function erf(x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function normSf(x) { return 0.5 * (1 - erf(x / Math.SQRT2)); }
  function tTwoSidedP(t, df) { return betai(df / 2, 0.5, df / (df + t * t)); }
  function tCritTwoSided(a, df) { // bisection on the two-sided p
    var lo = 0.5, hi = 40, mid, i;
    for (i = 0; i < 60; i++) { mid = (lo + hi) / 2; if (tTwoSidedP(mid, df) > a) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  function chi2Sf(x, df) { return x <= 0 ? 1 : gammq(df / 2, x / 2); }
  function fSf(f, d1, d2) { return f <= 0 ? 1 : betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * f)); }
  function tPdf(x, df) {
    var c = Math.exp(gammln((df + 1) / 2) - gammln(df / 2)) / Math.sqrt(df * Math.PI);
    return c * Math.pow(1 + x * x / df, -(df + 1) / 2);
  }
  function shadeRegion(cv, f, xa, xb, color, x0, x1) {
    xa = Math.max(xa, x0); xb = Math.min(xb, x1);
    if (xb <= xa) return;
    cv.ctx.fillStyle = color;
    cv.ctx.beginPath(); cv.ctx.moveTo(cv.X(xa), cv.Y(0));
    for (var x = xa; x <= xb; x += (xb - xa) / 100) cv.ctx.lineTo(cv.X(x), cv.Y(Math.min(f(x), 0.45)));
    cv.ctx.lineTo(cv.X(xb), cv.Y(0)); cv.ctx.closePath(); cv.ctx.fill();
  }

  /* ============ error matrix + power: the alpha/beta see-saw ============ */
  MathVerseViz.register("mv-error-power", function (host) {
    head(host, "bell", "Type I / Type II errors and power", "Two worlds, one threshold: slide the true effect and watch alpha, beta and power trade places.");
    var ctl = MVUI.controls(host, [
      { id: "d", type: "slider", label: "true effect Δ (in SEs)", min: 0, max: 4, step: 0.05, value: 1.5 },
      { id: "a", type: "select", label: "alpha", options: [["0.01", "α = 0.01"], ["0.05", "α = 0.05"], ["0.10", "α = 0.10"]], value: "0.05" },
      { id: "side", type: "select", label: "test side", options: [["two", "two-sided"], ["right", "one-sided (>)"]], value: "two" }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -4.2, x1: 6.2, y0: -0.35, y1: 0.48 }, height: 330 });
    var matBox = MVU.el("div", "", "");
    matBox.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px;max-width:520px;";
    host.appendChild(matBox);
    function cell(title, sub, color) {
      return '<div style="border:1px solid rgba(190,175,135,0.3);border-radius:10px;padding:8px 12px;background:var(--bg-input)">' +
        '<div style="font-size:0.72rem;letter-spacing:0.05em;color:' + GREY + ';text-transform:uppercase">' + title + '</div>' +
        '<div style="font-weight:700;color:' + color + '">' + sub + '</div></div>';
    }
    function draw() {
      var d = ctl.get("d"), a = +ctl.get("a"), side = ctl.get("side");
      var zst = side === "two" ? normTwoSided(a) : normOneSided(a);
      function normTwoSided(al) { var lo = 0.5, hi = 8, mid, i; for (i = 0; i < 60; i++) { mid = (lo + hi) / 2; if (normSf(mid) > al / 2) lo = mid; else hi = mid; } return (lo + hi) / 2; }
      function normOneSided(al) { var lo = 0.5, hi = 8, mid, i; for (i = 0; i < 60; i++) { mid = (lo + hi) / 2; if (normSf(mid) > al) lo = mid; else hi = mid; } return (lo + hi) / 2; }
      var zc = normSf(zst); // sanity
      var beta = side === "two" ? normCdf(zst - d) - normCdf(-zst - d) : normCdf(zst - d);
      var power = 1 - beta;
      cv.clear();
      // null world (gold) with alpha rejection zone
      shadeRegion(cv, normPdf, zst, 6, MVU.rgba(CRIMSON, 0.30), -4.2, 6);
      if (side === "two") shadeRegion(cv, normPdf, -4.2, -zst, MVU.rgba(CRIMSON, 0.30), -4.2, 6);
      cv.plot(normPdf, GOLD, 2.4, [], -4.2, 6);
      cv.text("H₀ world", -3.9, 0.40, GOLD, 12);
      // alternative world (silver) with beta miss zone and power zone
      var alt = function (x) { return normPdf(x - d); };
      shadeRegion(cv, alt, -4.2, zst, MVU.rgba(GREY, 0.35), -4.2, 6);
      shadeRegion(cv, alt, zst, 6, MVU.rgba(JADE, 0.35), -4.2, 6);
      cv.plot(alt, SILVER, 2.4, [6, 4], -4.2, 6);
      cv.text("real-effect world (Δ = " + MVU.fmt(d, 2) + " SEs)", d + 0.1, 0.44, SILVER, 12);
      cv.line(zst, 0, zst, 0.42, CRIMSON, 2);
      cv.text("z* = " + MVU.fmt(zst, 3), zst, 0.30, CRIMSON, 11);
      matBox.innerHTML =
        cell("H₀ true · not reject", "correct \\(1 - \\alpha\\) = " + MVU.fmt(1 - a, 2), JADE) +
        cell("H₀ true · reject", "Type I \\(\\alpha\\) = " + MVU.fmt(a, 2), CRIMSON) +
        cell("H₀ false · not reject", "Type II \\(\\beta\\) = " + MVU.fmt(beta, 3), CRIMSON) +
        cell("H₀ false · reject", "power \\(1 - \\beta\\) = " + MVU.fmt(power, 3), JADE);
      ro.set("\\(z^* = \\) <b>" + MVU.fmt(zst, 3) + "</b> &nbsp;·&nbsp; \\(\\alpha = \\) <b>" + MVU.fmt(a, 2) + "</b> &nbsp;·&nbsp; \\(\\beta = \\) <b>" + MVU.fmt(beta, 3) + "</b> &nbsp;·&nbsp; power \\(= 1 - \\beta = \\) <b>" + MVU.fmt(power, 3) + "</b>" +
        "<br>" + (power >= 0.8 ? "<span style='color:" + JADE + "'>well-powered: a real effect of this size is caught " + MVU.fmt(power * 100, 0) + "% of the time</span>" : "<span style='color:" + LGOLD + "'>underpowered: " + MVU.fmt(beta * 100, 0) + "% of real effects slip past — grow n or the effect must be bigger</span>"));
      MVU.renderMath(host);
    }
    function normCdf(x) { return 1 - normSf(x); }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("d", 1.5); ctl.set("a", "0.05"); ctl.set("side", "two"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the gold curve is the null world; its crimson tails are \\(\\alpha\\) — the false-alarm budget you set. The dashed silver curve is the real-effect world shifted Δ SEs; the grey area trapped left of \\(z^*\\) is \\(\\beta\\) (the miss), the jade area is power. Slide Δ up: power climbs as the curves separate. Tighten \\(\\alpha\\): \\(z^*\\) moves right, \\(\\beta\\) grows — the see-saw has no free side. The 2×2 matrix below is the entire decision theory in four cells.");
  });

  /* ============ t-tests: paired vs independent on the verified datasets ============ */
  MathVerseViz.register("mv-t-tests", function (host) {
    head(host, "calc", "Paired vs independent t-tests, live", "The same 2-point gap, two designs: paired diffs [2,3,1,4,0] reject at df 4 — separate groups (means 7 vs 5) miss at df 8.");
    var DIFFS = [2, 3, 1, 4, 0];
    var G1 = [5, 7, 7, 7, 9];
    var ctl = MVUI.controls(host, [
      { id: "test", type: "select", label: "design", options: [
        ["paired", "Paired: diffs [2, 3, 1, 4, 0]"],
        ["indep", "Independent: means 7 vs 5"]], value: "paired" },
      { id: "off", type: "slider", label: "arm-2 offset (independent)", min: -1.5, max: 1.5, step: 0.25, value: 0 },
      { id: "a", type: "select", label: "alpha", options: [["0.05", "α = 0.05"], ["0.01", "α = 0.01"]], value: "0.05" }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -4.5, x1: 4.5, y0: -0.35, y1: 0.45 }, height: 320 });
    function statsOf() {
      var test = ctl.get("test"), off = ctl.get("off");
      if (test === "paired") {
        var n = DIFFS.length, md = 0, i;
        for (i = 0; i < n; i++) md += DIFFS[i]; md /= n;
        var ss = 0;
        for (i = 0; i < n; i++) ss += (DIFFS[i] - md) * (DIFFS[i] - md);
        var sd = Math.sqrt(ss / (n - 1)), se = sd / Math.sqrt(n);
        return { t: md / se, df: n - 1, se: se, m: md };
      }
      var m1 = 7, m2 = 5 + off;
      return { t: (m1 - m2) / Math.sqrt(2 * (1 / 5 + 1 / 5)), df: 8, se: Math.sqrt(2 * 0.4), m: m1 - m2 };
    }
    function draw() {
      var st = statsOf(), a = +ctl.get("a");
      var tst = tCritTwoSided(a, st.df);
      cv.clear();
      shadeRegion(cv, function (x) { return tPdf(x, st.df); }, tst, 4.5, MVU.rgba(CRIMSON, 0.32), -4.5, 4.5);
      shadeRegion(cv, function (x) { return tPdf(x, st.df); }, -4.5, -tst, MVU.rgba(CRIMSON, 0.32), -4.5, 4.5);
      cv.plot(function (x) { return tPdf(x, st.df); }, GOLD, 2.6);
      cv.line(-tst, 0, -tst, 0.40, CRIMSON, 1.8, [4, 3]);
      cv.line(tst, 0, tst, 0.40, CRIMSON, 1.8, [4, 3]);
      cv.text("±t* = " + MVU.fmt(tst, 3), tst + 0.1, 0.42, CRIMSON, 11);
      var zz = Math.max(-4.4, Math.min(4.4, st.t));
      cv.line(zz, 0, zz, tPdf(zz, st.df) + 0.04, WHITE, 2.6);
      cv.point(zz, tPdf(zz, st.df), WHITE, 5);
      cv.text("t = " + MVU.fmt(st.t, 3), zz, tPdf(zz, st.df) + 0.05, WHITE, 12);
      if (ctl.get("test") === "paired") {
        DIFFS.forEach(function (dv, i) { cv.point(dv, 0.10 + (i % 3) * 0.045, GOLD, 4.5); });
        cv.text("the five paired diffs", -4.3, 0.26, GOLD, 11);
      } else {
        cv.point(7, 0.14, GOLD, 6);
        cv.point(5 + ctl.get("off"), 0.14, SILVER, 6);
        cv.text("arm 1 (mean 7)", cv.X(7) - 30, cv.Y(0.24), GOLD, 11, true);
        cv.text("arm 2 (mean " + MVU.fmt(5 + ctl.get("off"), 2) + ")", cv.X(5 + ctl.get("off")) - 30, cv.Y(0.04), SILVER, 11, true);
      }
      var p = tTwoSidedP(st.t, st.df);
      var rej = Math.abs(st.t) >= tst;
      ro.set("\\(t = \\) <b>" + MVU.fmt(st.t, 3) + "</b> &nbsp;·&nbsp; df <b>" + st.df + "</b> &nbsp;·&nbsp; \\(t^* = \\) <b>" + MVU.fmt(tst, 3) + "</b> &nbsp;·&nbsp; \\(\\text{SE} = \\) <b>" + MVU.fmt(st.se, 3) + "</b> &nbsp;·&nbsp; p <b>" + MVU.fmt(p, 4) + "</b>" +
        "<br>verdict at \\(\\alpha = " + a + "\\): " + (rej ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT — the gap is real</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT — not significant</span>") +
        (ctl.get("test") === "paired" ? " &nbsp;·&nbsp; pairing removed the subject noise: SE 0.707" : " &nbsp;·&nbsp; separate groups carry subject noise: SE 0.894"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("test", "paired"); ctl.set("off", 0); ctl.set("a", "0.05"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> paired (df 4, SE 0.707, \\(t = 2.828\\), p ≈ 0.047) rejects; independent (df 8, SE 0.894, \\(t = 2.236\\), p ≈ 0.056) misses — SAME 2-point signal, different noise floors. The paired t-curve is also visibly wider/heavier-tailed (df 4) so its crimson conviction zones sit farther out: small samples pay twice. Slide the arm-2 offset: every 0.25 of mean change moves t by 0.28 SEs, and the verdict flips when t crosses the dashed \\(t^*\\) — the whole test is one ratio against one threshold.");
  });

  /* ============ chi-square: 2x2 contingency with expected + contributions ============ */
  MathVerseViz.register("mv-chi-square-table", function (host) {
    head(host, "layers", "Chi-square on a 2×2 table", "Observed vs expected counts, cell by cell. Edit the table, scale the counts, watch the surprise score rebuild.");
    var DEF = [[40, 60], [70, 30]];
    var obs = [[40, 60], [70, 30]];
    var mat = MVUI.matrix(host, [obs[0].slice(), obs[1].slice()], function () { draw(); },
      "Observed counts — edit any cell. Rows are the two groups, columns the two outcomes.");
    var ctl = MVUI.controls(host, [
      { id: "k", type: "slider", label: "scale all counts ×k", min: 1, max: 3, step: 0.5, value: 1 },
      { id: "heat", type: "checkbox", label: "heat cells by contribution", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: 0, x1: 10, y0: -1.8, y1: 5.6 }, height: 340 });
    function draw() {
      var i, j, k = ctl.get("k");
      var O = [[0, 0], [0, 0]];
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) O[i][j] = Math.round(mat.values[i][j] * k);
      var rt = [O[0][0] + O[0][1], O[1][0] + O[1][1]];
      var ct = [O[0][0] + O[1][0], O[0][1] + O[1][1]];
      var N = rt[0] + rt[1];
      var E = [[rt[0] * ct[0] / N, rt[0] * ct[1] / N], [rt[1] * ct[0] / N, rt[1] * ct[1] / N]];
      var contrib = [[0, 0], [0, 0]], i2, j2;
      for (i2 = 0; i2 < 2; i2++) for (j2 = 0; j2 < 2; j2++) {
        var dff = O[i2][j2] - E[i2][j2];
        contrib[i2][j2] = dff * dff / E[i2][j2];
      }
      cv.clear();
      var mx = Math.max(rt[0], rt[1]) * 1.05;
      var cw = 3.4, ch = 1.9, x0 = 1.2, y0 = 3.3;
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
        var px = x0 + j * cw, py = y0 - i * ch;
        var heat = Math.min(1, contrib[i][j] / 5);
        cv.ctx.fillStyle = ctl.get("heat") ? MVU.rgba(GOLD, 0.15 + 0.55 * heat) : MVU.rgba(GOLD, 0.22);
        cv.ctx.fillRect(cv.X(px), cv.Y(py), cv.X(px + cw - 0.35) - cv.X(px), cv.Y(py - ch + 0.5) - cv.Y(py));
        cv.ctx.strokeStyle = DGOLD; cv.ctx.lineWidth = 1.4;
        cv.ctx.strokeRect(cv.X(px), cv.Y(py), cv.X(px + cw - 0.35) - cv.X(px), cv.Y(py - ch + 0.5) - cv.Y(py));
        cv.text("O = " + O[i][j], px + 0.15, py - 0.45, WHITE, 13);
        cv.text("E = " + MVU.fmt(E[i][j], 1), px + 0.15, py - 1.0, GREY, 12);
        cv.text("+" + MVU.fmt(contrib[i][j], 2), px + 2.0, py - 0.45, heat > 0.5 ? CRIMSON : LGOLD, 12);
      }
      cv.text("col totals: " + ct[0] + " / " + ct[1], x0, y0 - 2 * ch - 0.35, SILVER, 12);
      cv.text("row totals: " + rt[0] + " / " + rt[1], x0, 0.6, SILVER, 12);
      cv.text("N = " + N, x0, 0.1, SILVER, 12);
      var chi2 = 0;
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) chi2 += contrib[i][j];
      var p = chi2Sf(chi2, 1), rej = chi2 >= 3.841 && Math.min(E[0][0], E[0][1], E[1][0], E[1][1]) >= 5;
      ro.set("\\(\\chi^2 = \\) <b>" + MVU.fmt(chi2, 2) + "</b> &nbsp;·&nbsp; df <b>1</b> &nbsp;·&nbsp; critical 3.841 &nbsp;·&nbsp; p <b>" + (p < 0.0001 ? p.toExponential(1) : MVU.fmt(p, 4)) + "</b>" +
        "<br>verdict at \\(\\alpha = 0.05\\): " + (rej ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT independence — the variables are associated</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT — consistent with independence</span>") +
        (k > 1 ? " &nbsp;·&nbsp; same proportions, ×" + MVU.fmt(k, 1) + " the counts: \\(\\chi^2\\) scaled with the data" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("k", 1); ctl.set("heat", true);
      for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) mat.values[i][j] = DEF[i][j];
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, idx) { ip.value = DEF[Math.floor(idx / 2)][idx % 2]; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> each cell shows the observed count, the count independence predicts (\\(E\\) = row × column totals / N), and that cell's contribution \\((O - E)^2/E\\). The default table gives 4.09 + 5.00 + 4.09 + 5.00 = 18.18 on df 1 — nearly five times the 3.84 cutoff (p ≈ 0.00002). Slide the ×k slider: identical proportions, more data — and \\(\\chi^2\\) doubles at k = 2. Chi-square counts sample size as evidence. Make a cell tiny (set one count to 2): expected counts drop below 5 and the test's fine print fails — merge or go exact.");
  });

  /* ============ ANOVA: 3 groups, variance decomposition, F ============ */
  MathVerseViz.register("mv-anova-groups", function (host) {
    head(host, "graph", "One-way ANOVA: between vs within variance", "Three editable groups. The F ratio asks one question: do the group means spread more than ordinary within-group noise?");
    var DEF = [[1, 3, 5, 3, 3], [3, 5, 7, 5, 5], [5, 7, 9, 7, 7]];
    var mat = MVUI.matrix(host, [DEF[0].slice(), DEF[1].slice(), DEF[2].slice()], function () { draw(); },
      "Group data — 3 rows × 5 observations. Edit any cell.");
    var ctl = MVUI.controls(host, [
      { id: "w", type: "slider", label: "within-spread multiplier", min: 0.5, max: 2, step: 0.1, value: 1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Shuffle all 15 values between groups", onClick: shuffle }] }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -0.5, x1: 10.5, y0: -0.4, y1: 10.4 }, height: 340 });
    function shuffle() {
      var pool = [], i, j;
      for (i = 0; i < 3; i++) for (j = 0; j < 5; j++) pool.push(mat.values[i][j]);
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var inp = mat.el.querySelectorAll("input");
      for (i = 0; i < 3; i++) for (j = 0; j < 5; j++) {
        var pick = Math.floor(r() * pool.length) % pool.length;
        mat.values[i][j] = pool.splice(pick, 1)[0];
        if (inp[i * 5 + j]) inp[i * 5 + j].value = mat.values[i][j];
      }
      draw();
    }
    function draw() {
      var G = [[], [], []], i, j, w = ctl.get("w");
      var gmean = 0, cnt = 0;
      for (i = 0; i < 3; i++) {
        var gm = 0;
        for (j = 0; j < 5; j++) { gm += mat.values[i][j]; cnt++; }
        gm /= 5;
        for (j = 0; j < 5; j++) G[i].push(gm + (mat.values[i][j] - gm) * w);
        gmean += gm;
      }
      gmean /= 3;
      cv.clear(); cv.axes(2, 2);
      var means = [], ssb = 0, ssw = 0;
      for (i = 0; i < 3; i++) {
        var m = mean(G[i]); means.push(m);
        ssb += 5 * (m - gmean) * (m - gmean);
        G[i].forEach(function (v) { ssw += (v - m) * (v - m); });
        G[i].forEach(function (v, k2) {
          cv.point(v + i * 0.12 - 0.12, 8.2 - i * 2.6 + ((k2 * 0.41) % 1) * 0.5 - 0.25, WHITE, 5.5);
        });
        cv.line(m - 0.25, 8.45 - i * 2.6, m + 0.25, 8.45 - i * 2.6, GOLD, 3);
        cv.text("group " + (i + 1) + ": mean " + MVU.fmt(m, 2), 0.1, 9.5 - i * 2.6, GOLD, 12);
      }
      cv.line(gmean, 0, gmean, 9.2, SILVER, 1.6, [5, 4]);
      cv.text("grand mean " + MVU.fmt(gmean, 2), gmean, 9.55, SILVER, 12);
      var dfb = 2, dfw = 12, msb = ssb / dfb, msw = ssw / dfw;
      var F = msb / msw, p = fSf(F, dfb, dfw);
      var crit = 3.885;
      // between vs within bars
      var scale = Math.max(msb, msw, 1);
      cv.ctx.fillStyle = MVU.rgba(GOLD, 0.7);
      cv.ctx.fillRect(cv.X(0.3), cv.Y(1.5), cv.X(msb / scale * 6) - cv.X(0), cv.Y(0.8) - cv.Y(1.5));
      cv.ctx.fillStyle = MVU.rgba(GREY, 0.6);
      cv.ctx.fillRect(cv.X(0.3), cv.Y(0.6), cv.X(msw / scale * 6) - cv.X(0), cv.Y(0) - cv.Y(0.6));
      cv.text("MS between = " + MVU.fmt(msb, 2), 0.4, 1.62, GOLD, 12);
      cv.text("MS within = " + MVU.fmt(msw, 2), 0.4, 0.72, GREY, 12);
      var rej = F >= crit;
      ro.set("\\(\\text{SS}_b = \\) <b>" + MVU.fmt(ssb, 2) + "</b> &nbsp;·&nbsp; \\(\\text{SS}_w = \\) <b>" + MVU.fmt(ssw, 2) + "</b> &nbsp;·&nbsp; \\(\\text{MS}_b = \\) <b>" + MVU.fmt(msb, 2) + "</b>, \\(\\text{MS}_w = \\) <b>" + MVU.fmt(msw, 2) + "</b>" +
        "<br>\\(F(2, 12) = \\) <b>" + MVU.fmt(F, 3) + "</b> vs critical 3.885 &nbsp;·&nbsp; p <b>" + (p < 0.0001 ? p.toExponential(1) : MVU.fmt(p, 4)) + "</b> &nbsp;·&nbsp; verdict: " +
        (rej ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT — at least one mean differs</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT — group labels explain nothing</span>"));
      MVU.renderMath(host);
    }
    function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("w", 1);
      for (var i = 0; i < 3; i++) for (var j = 0; j < 5; j++) mat.values[i][j] = DEF[i][j];
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, idx) { ip.value = DEF[Math.floor(idx / 5)][idx % 5]; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> the default data (group means 3, 5, 7, each group's SS = 8) gives \\(\\text{SS}_b = 40\\), \\(\\text{SS}_w = 24\\), \\(\\text{MS}_b = 20\\), \\(\\text{MS}_w = 2\\), \\(F = 10\\) on (2, 12) — p ≈ 0.0028, a real between-group story. Now press <b>Shuffle</b>: same 15 values, labels randomized — the means collapse together, \\(\\text{MS}_b\\) falls to noise level and F sinks toward 1. Raise the within-spread multiplier: the noise bars grow while the signal stays put, and F sinks below 3.885. F is a ratio — drown the signal or break the label link, and the verdict follows.");
  });

  /* ============ regression fit: scatter + least squares line + residuals ============ */
  MathVerseViz.register("mv-regression-fit", function (host) {
    head(host, "graph", "Correlation and regression: fit the line, read the residuals", "Five editable (x, y) points. The gold line is least squares — slope, r and r² update with every edit.");
    var DEF = [[1, 52], [2, 58], [3, 65], [4, 68], [5, 75]];
    var mat = MVUI.matrix(host, [DEF.map(function (p) { return p[0]; }), DEF.map(function (p) { return p[1]; })], function () { draw(); },
      "x row (study hours) and y row (scores) — edit any cell.");
    var ctl = MVUI.controls(host, [
      { id: "res", type: "checkbox", label: "show residuals", value: true },
      { id: "px", type: "slider", label: "predict at x", min: 0, max: 8, step: 0.1, value: 6 }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -0.4, x1: 8.4, y0: 40, y1: 92 }, height: 340 });
    function fit() {
      var xs = mat.values[0], ys = mat.values[1], n = xs.length;
      var mx = 0, my = 0, i;
      for (i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
      mx /= n; my /= n;
      var sxy = 0, sxx = 0, syy = 0;
      for (i = 0; i < n; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) * (xs[i] - mx);
        syy += (ys[i] - my) * (ys[i] - my);
      }
      var b = sxy / sxx, a = my - b * mx;
      var r = syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
      return { b: b, a: a, r: r, r2: r * r, mx: mx, my: my };
    }
    function draw() {
      var f = fit(), xs = mat.values[0], ys = mat.values[1];
      cv.clear(); cv.axes(1, 10);
      var X0 = 0, X1 = 8;
      cv.line(X0, f.a + f.b * X0, X1, f.a + f.b * X1, GOLD, 2.6);
      cv.text("ŷ = " + MVU.fmt(f.a, 2) + " + " + MVU.fmt(f.b, 2) + "·x", 4.6, f.a + f.b * 4.6 - 2.5, GOLD, 12);
      for (var i = 0; i < xs.length; i++) {
        var yh = f.a + f.b * xs[i];
        if (ctl.get("res")) cv.line(xs[i], ys[i], xs[i], yh, CRIMSON, 1.6, [3, 3]);
        cv.point(xs[i], ys[i], WHITE, 6);
      }
      var pv = ctl.get("px"), py = f.a + f.b * pv;
      cv.point(pv, py, GOLD, 7);
      cv.line(pv, 40, pv, py, SILVER, 1.4, [4, 4]);
      cv.line(-0.4, py, pv, py, SILVER, 1.4, [4, 4]);
      cv.text("predict: " + MVU.fmt(py, 1), Math.min(pv + 0.2, 6.2), py + 1.5, GOLD, 12);
      ro.set("slope \\(b = S_{xy}/S_{xx} = \\) <b>" + MVU.fmt(f.b, 3) + "</b> &nbsp;·&nbsp; intercept \\(a = \\) <b>" + MVU.fmt(f.a, 2) + "</b>" +
        "<br>\\(r = \\) <b>" + MVU.fmt(f.r, 4) + "</b> &nbsp;·&nbsp; \\(r^2 = \\) <b>" + MVU.fmt(f.r2, 4) + "</b> (share of y's variance explained) &nbsp;·&nbsp; prediction at \\(x = \\) " + MVU.fmt(pv, 1) + ": <b>" + MVU.fmt(py, 2) + "</b>" +
        (pv > 5 ? " &nbsp;·&nbsp; <span style='color:" + LGOLD + "'>beyond the data (x ≤ 5): extrapolation — treat with suspicion</span>" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("res", true); ctl.set("px", 6);
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, idx) { ip.value = DEF[Math.floor(idx / 5)][idx % 5]; });
      mat.values[0] = DEF.map(function (p) { return p[0]; });
      mat.values[1] = DEF.map(function (p) { return p[1]; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> the default data fits \\(\\hat{y} = 46.8 + 5.6x\\) with \\(r = 0.994\\): the line explains 98.8% of the score variance, and the crimson residual stubs are tiny. Break the pattern — set one y to 30 — and the slope bends toward the outlier while \\(r^2\\) collapses: least squares pays squared prices, so far points dominate. Push the prediction slider past x = 5: the readout switches on its extrapolation warning, because the line only knows the world it was fitted in.");
  });

  /* ============ rank tests: sign / Wilcoxon on paired diffs ============ */
  MathVerseViz.register("mv-rank-tests", function (host) {
    head(host, "tree", "Non-parametric tests: signs and ranks", "The paired diffs [2, 3, 1, 4, 0] under a magnifying glass — the sign test keeps only directions and counts.");
    var DEF = [2, 3, 1, 4, 0];
    var mat = MVUI.matrix(host, [DEF.slice()], function () { draw(); }, "The five paired differences — edit any cell.");
    var ctl = MVUI.controls(host, [
      { id: "zero", type: "select", label: "zero diffs", options: [
        ["keep", "count as success (favor the method)"],
        ["drop", "drop ties (strict sign test)"]], value: "keep" },
      { id: "ranks", type: "checkbox", label: "show |d| ranks (Wilcoxon view)", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -1.5, x1: 6.5, y0: -1.4, y1: 2.8 }, height: 320 });
    function draw() {
      var d = mat.values[0].filter(function (v) { return isFinite(v); });
      cv.clear(); cv.axes(1, 1);
      d.forEach(function (v, i) {
        var col = v > 0 ? GOLD : v < 0 ? GREY : SILVER;
        cv.point(v, 0.9 + ((i * 0.53) % 1) * 0.5 - 0.25, col, 7);
      });
      cv.text("diffs (gold = positive, grey = negative, silver = zero)", -1.4, 2.5, GREY, 11);
      var k = d.filter(function (v) { return v > 0 || (ctl.get("zero") === "keep" && v === 0); }).length;
      var n = d.filter(function (v) { return v !== 0 || ctl.get("zero") === "keep"; }).length;
      // exact binomial two-sided p: P(K >= k) doubled
      function comb(a, b) { if (b < 0 || b > a) return 0; var r = 1; for (var i = 0; i < b; i++) r = r * (a - i) / (i + 1); return r; }
      var tail = 0, i;
      for (i = k; i <= n; i++) tail += comb(n, i);
      var p = Math.min(1, 2 * tail / Math.pow(2, n));
      if (ctl.get("ranks")) {
        var withIdx = d.map(function (v, idx) { return { v: v, a: Math.abs(v) }; })
          .filter(function (o) { return o.a > 0; })
          .sort(function (x, y) { return x.a - y.a; });
        withIdx.forEach(function (o, rk) {
          var x = -1.1 + rk * 1.15;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.5);
          var bw = Math.min(0.9, 0.22 + o.a * 0.14);
          cv.ctx.fillRect(cv.X(x - bw / 2), cv.Y(-0.25), cv.X(x + bw / 2) - cv.X(x - bw / 2), cv.Y(-1.0) - cv.Y(-0.25));
          cv.text("rank " + (rk + 1) + ": |" + o.v + "| = " + MVU.fmt(o.a, 1), x, -1.15, LGOLD, 10);
        });
        cv.text("Wilcoxon signed-rank would weigh these |d| ranks", -1.4, -0.4, LGOLD, 11);
      }
      var nn = d.length, md = mean(d), ss = 0;
      d.forEach(function (v) { ss += (v - md) * (v - md); });
      var sd = Math.sqrt(ss / (nn - 1));
      var t = sd > 0 ? md / (sd / Math.sqrt(nn)) : 0;
      var pt = tTwoSidedP(t, nn - 1);
      var rej = p <= 0.05;
      ro.set("sign test: <b>" + k + " of " + n + "</b> diffs favor the method &nbsp;·&nbsp; exact two-sided \\(p = 2 \\times \\) tail \\(= \\) <b>" + MVU.fmt(p, 4) + "</b>" +
        "<br>verdict at \\(\\alpha = 0.05\\): " + (rej ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT — even signs alone convict</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT — signs alone just miss</span>") +
        " &nbsp;·&nbsp; the t-test on the same diffs: \\(t = \\) " + MVU.fmt(t, 3) + ", \\(p = \\) <b>" + MVU.fmt(pt, 4) + "</b> (magnitudes buy power)");
      MVU.renderMath(host);
    }
    function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("zero", "keep"); ctl.set("ranks", true);
      mat.values[0] = DEF.slice();
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, i) { ip.value = DEF[i]; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> the sign test throws away the magnitudes and keeps only directions: all 5 diffs point the same way, so \\(p = 2 \\times (1/2)^5 = 0.0625\\) — one hair from significance, with NO distributional assumptions at all. Switch the zero handling to <b>drop ties</b>: n falls to 4 and the exact p doubles to 0.125 — ties cost real evidence. The t-test on the identical diffs gets \\(p \\approx 0.047\\) because it also uses HOW MUCH each patient improved. That gap (0.0625 vs 0.047) is the entire parametric/non-parametric trade: power now, robustness later.");
  });

  /* ============ A/B simulator: two-proportion z with verdict banner ============ */
  MathVerseViz.register("mv-ab-simulator", function (host) {
    head(host, "zap", "A/B test simulator: two-proportion z", "Two arms, real conversions. The pooled z-test prices the conversion gap — ship or kill, with a named error rate.");
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "visitors per arm", min: 200, max: 5000, step: 100, value: 2000 },
      { id: "x1", type: "slider", label: "conversions A", min: 5, max: 400, step: 1, value: 120 },
      { id: "x2", type: "slider", label: "conversions B", min: 5, max: 400, step: 1, value: 156 },
      { id: "btns", type: "buttons", buttons: [{ label: "Reset to the classic 120 vs 156", onClick: function () { ctl.set("n", 2000); ctl.set("x1", 120); ctl.set("x2", 156); draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -4.2, x1: 4.2, y0: -0.35, y1: 0.48 }, height: 320 });
    function draw() {
      var n = Math.round(ctl.get("n"));
      var x1 = Math.min(Math.round(ctl.get("x1")), n), x2 = Math.min(Math.round(ctl.get("x2")), n);
      var p1 = x1 / n, p2 = x2 / n;
      var pp = (x1 + x2) / (2 * n);
      var se = Math.sqrt(pp * (1 - pp) * (2 / n));
      var z = se > 0 ? (p2 - p1) / se : 0;
      var p = 2 * normSf(Math.abs(z));
      cv.clear(); cv.axes(1, 0.1);
      shadeRegion(cv, normPdf, 1.96, 4.2, MVU.rgba(CRIMSON, 0.30), -4.2, 4.2);
      shadeRegion(cv, normPdf, -4.2, -1.96, MVU.rgba(CRIMSON, 0.30), -4.2, 4.2);
      cv.plot(normPdf, GOLD, 2.6);
      cv.text("H₀ world: gap = 0", -4.0, 0.40, GOLD, 12);
      var zz = Math.max(-4.1, Math.min(4.1, z));
      cv.line(zz, 0, zz, normPdf(zz) + 0.05, WHITE, 2.6);
      cv.point(zz, normPdf(zz), WHITE, 5);
      cv.text("z = " + MVU.fmt(z, 2), zz, normPdf(zz) + 0.055, WHITE, 12);
      cv.text("±1.96", 2.0, 0.30, CRIMSON, 11);
      // proportion bars
      var bh = Math.max(p1, p2) * 0.9 + 0.02;
      cv.ctx.fillStyle = MVU.rgba(SILVER, 0.8);
      cv.ctx.fillRect(cv.X(-3.4), cv.Y(p1 / Math.max(bh, 0.12) * 0.35), cv.X(-2.4) - cv.X(-3.4), cv.Y(0) - cv.Y(p1 / Math.max(bh, 0.12) * 0.35));
      cv.ctx.fillStyle = MVU.rgba(GOLD, 0.8);
      cv.ctx.fillRect(cv.X(-2.2), cv.Y(p2 / Math.max(bh, 0.12) * 0.35), cv.X(-1.2) - cv.X(-2.2), cv.Y(0) - cv.Y(p2 / Math.max(bh, 0.12) * 0.35));
      cv.text("A " + MVU.fmt(p1 * 100, 1) + "%", -3.4, p1 / Math.max(bh, 0.12) * 0.35 + 0.03, SILVER, 11);
      cv.text("B " + MVU.fmt(p2 * 100, 1) + "%", -2.2, p2 / Math.max(bh, 0.12) * 0.35 + 0.03, GOLD, 11);
      var lift = p1 > 0 ? (p2 - p1) / p1 : 0;
      var ship = Math.abs(z) >= 1.96;
      ro.set("\\(\\hat{p}_1 = \\) <b>" + MVU.fmt(p1, 4) + "</b> &nbsp;·&nbsp; \\(\\hat{p}_2 = \\) <b>" + MVU.fmt(p2, 4) + "</b> &nbsp;·&nbsp; pooled \\(\\hat{p} = \\) <b>" + MVU.fmt(pp, 4) + "</b> &nbsp;·&nbsp; \\(\\text{SE} = \\) <b>" + MVU.fmt(se, 4) + "</b>" +
        "<br>\\(z = \\) <b>" + MVU.fmt(z, 3) + "</b> &nbsp;·&nbsp; two-sided p <b>" + (p < 0.0001 ? p.toExponential(1) : MVU.fmt(p, 4)) + "</b> &nbsp;·&nbsp; relative lift <b>" + MVU.fmt(lift * 100, 1) + "%</b>" +
        "<br>verdict at \\(\\alpha = 0.05\\): " + (ship ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT — statistically significant: ship variant B</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT — keep collecting or call it a tie</span>"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("n", 2000); ctl.set("x1", 120); ctl.set("x2", 156); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the classic run — 120/2000 vs 156/2000, rates 6.0% vs 7.8% — lands at \\(z = 2.25\\), p ≈ 0.025: significant, ship B. Slide visitors down to 400 (hold the counts near 24 vs 31): the SAME gap now sits well inside the acquittal zone, \\(z \\approx 0.98\\), p ≈ 0.33 — the noise floor grew as \\(1/\\sqrt{n}\\). The pooled \\(\\hat{p}\\) in the readout is the null world's shared rate that the SE is computed in. And the verdict banner prices only the NOISE: whether a 30% relative lift pays for the change is an economics question the z-test never answers.");
  });

  /* ============ data science flow: descriptive → inferential → decision pipeline ============ */
  MathVerseViz.register("mv-datascience-flow", function (host) {
    head(host, "brain", "The data-science pipeline: sample → describe → infer → decide", "Run the whole topic as one pipeline. Change the data quality and watch each stage's output — and the final verdict — change with it.");
    var MU0 = 50, SIG = 10;
    var ctl = MVUI.controls(host, [
      { id: "q", type: "select", label: "dataset quality", options: [
        ["clean", "Clean random sample (n = 100)"],
        ["small", "Tiny sample (n = 9)"],
        ["biased", "Biased sample (selection +3)"]], value: "clean" },
      { id: "m", type: "slider", label: "metrics tested", min: 1, max: 20, step: 1, value: 1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Run pipeline", onClick: run }] }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: 0, x1: 12.4, y0: -0.6, y1: 5.6 }, height: 330 });
    var res = null;
    function run() {
      var q = ctl.get("q");
      var n = q === "small" ? 9 : 100;
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var s = 0, ss = 0, i, v;
      for (i = 0; i < n; i++) {
        v = MU0 + SIG * invN(0.00005 + r() * 0.9999) + (q === "biased" ? 3 : 0);
        s += v; ss += v * v;
      }
      var xb = s / n, sd = Math.sqrt(ss / n - xb * xb);
      var se = SIG / Math.sqrt(n);
      var z = (xb - MU0) / se;
      var p = 2 * normSf(Math.abs(z));
      var lo = xb - 1.96 * se, hi = xb + 1.96 * se;
      var m = Math.round(ctl.get("m"));
      res = { q: q, n: n, xb: xb, sd: sd, se: se, z: z, p: p, lo: lo, hi: hi, m: m, mrate: 1 - Math.pow(0.95, m), bonf: 0.05 / m };
      draw();
    }
    function invN(p2) { // inverse normal via bisection on the erf-based CDF
      var lo = -8, hi = 8, mid, i;
      for (i = 0; i < 50; i++) { mid = (lo + hi) / 2; if (0.5 * (1 + erf(mid / Math.SQRT2)) < p2) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    }
    function draw() {
      cv.clear();
      var stages = ["1 · COLLECT", "2 · DESCRIBE", "3 · INFER", "4 · DECIDE"];
      var xs = [0.3, 3.5, 6.7, 9.9], bw = 2.5, by = 2.6, bh = 1.5;
      for (var i = 0; i < 4; i++) {
        cv.ctx.fillStyle = MVU.rgba(GOLD, 0.16);
        cv.ctx.fillRect(cv.X(xs[i]), cv.Y(by + bh), cv.X(xs[i] + bw) - cv.X(xs[i]), cv.Y(by) - cv.Y(by + bh));
        cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 1.6;
        cv.ctx.strokeRect(cv.X(xs[i]), cv.Y(by + bh), cv.X(xs[i] + bw) - cv.X(xs[i]), cv.Y(by) - cv.Y(by + bh));
        cv.text(stages[i], xs[i] + 0.15, by + bh - 0.25, GOLD, 12);
        if (i < 3) cv.arrow(xs[i] + bw + 0.05, by + bh / 2, xs[i] + bw + 0.62, by + bh / 2, DGOLD, 2.4);
      }
      if (res) {
        // sample dots above stage 1
        for (var j = 0; j < 24; j++) cv.point(0.5 + (j % 10) * 0.22, 4.4 + Math.floor(j / 10) * 0.22, GREY, 4);
        cv.text("sample n = " + res.n + (res.q === "biased" ? " — biased draw" : ""), 0.4, 5.3, res.q === "biased" ? CRIMSON : GREY, 11);
        cv.text("mean " + MVU.fmt(res.xb, 2) + ", s " + MVU.fmt(res.sd, 1), 3.6, 4.6, WHITE, 11);
        cv.text("\\(" + MVU.fmt(res.lo, 2) + ", " + MVU.fmt(res.hi, 2) + "\\) CI", 3.6, 4.2, SILVER, 11);
        cv.text("z = " + MVU.fmt(res.z, 2) + ", p = " + MVU.fmt(res.p, 3), 6.8, 4.6, WHITE, 11);
        var rej = res.p <= 0.05;
        cv.text(rej ? "signal ≠ noise" : "no signal found", 6.8, 4.2, rej ? CRIMSON : JADE, 11);
        cv.text(res.m > 1 ? "x" + res.m + " tests: false-win " + MVU.fmt(res.mrate * 100, 0) + "%" : "single test: α = 5%", 10.0, 4.6, res.m > 1 ? CRIMSON : WHITE, 11);
        cv.text(res.m > 1 ? "Bonferroni α = " + MVU.fmt(res.bonf, 4) : "verdict from p vs α", 10.0, 4.2, SILVER, 11);
        ro.set("pipeline: " + res.q + " dataset → \\(\\bar{x} = \\) <b>" + MVU.fmt(res.xb, 2) + "</b> (truth 50" + (res.q === "biased" ? ", biased draw" : "") + ") → 95% CI <b>(" + MVU.fmt(res.lo, 2) + ", " + MVU.fmt(res.hi, 2) + ")</b>" +
          "<br>z-test vs \\(\\mu_0 = 50\\): \\(z = \\) <b>" + MVU.fmt(res.z, 2) + "</b>, p <b>" + MVU.fmt(res.p, 4) + "</b> → " + (res.p <= 0.05 ? "<span style='color:" + CRIMSON + ";font-weight:700'>REJECT: the difference is real</span>" : "<span style='color:" + JADE + ";font-weight:700'>FAIL TO REJECT: no detectable difference</span>") +
          (res.m > 1 ? " &nbsp;·&nbsp; " + res.m + " simultaneous metrics: " + MVU.fmt(res.mrate * 100, 1) + "% chance of ≥1 false win — Bonferroni threshold " + MVU.fmt(res.bonf, 4) : ""));
      } else {
        cv.text("press RUN PIPELINE", 4.6, 4.6, LGOLD, 14);
        ro.set("press <b>Run pipeline</b> — each run draws a fresh sample, describes it, tests it, and decides.");
      }
      MVU.renderMath(host);
    }
    function erf(x) {
      var s = x < 0 ? -1 : 1; x = Math.abs(x);
      var t = 1 / (1 + 0.3275911 * x);
      var y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return s * y;
    }
    function normSf(x) { return 0.5 * (1 - erf(x / Math.SQRT2)); }
    ctl.on("__change", function () { res = null; draw(); });
    ctl.setReset(function () { ctl.set("q", "clean"); ctl.set("m", 1); res = null; draw(); });
    run();
    note(host, "<b>What to notice:</b> the pipeline is a chain of the whole topic. <b>Clean</b> runs land near the truth (μ = 50): the CI hugs 50, z stays small, the decision respects the noise. <b>Tiny</b> samples (n = 9, SE = 3.33) wobble wildly — the same world produces z anywhere in ±2: non-significance is usually a power story, not a truth story. <b>Biased</b> draws sit 3 units high: z ≈ 3, a confident, precise, WRONG discovery — sampling errors are invisible to tests, because the test only sees the sample it was handed. Push metrics to 20: the decide stage shows the false-win arithmetic (\\(1 - 0.95^{20} \\approx 64\\%\\)) and the Bonferroni repair. Every stage matters; the last one is only as honest as the first.");
  });
})();
