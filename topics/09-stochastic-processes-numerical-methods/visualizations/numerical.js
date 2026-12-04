/* MathVerse — T09 visualizations: numerical.js
   Modules: mv-num-bisection, mv-num-errors, mv-num-float, mv-num-open,
            mv-num-fixedpoint, mv-num-gaussian, mv-num-iterative,
            mv-num-interpolation, mv-num-differentiation, mv-num-integration,
            mv-num-optimize                                                     */
(function () {
  "use strict";
  var GOLD = "#d4af37", LGOLD = "#e8c96a", DGOLD = "#c9a53a";
  var GREY = "#a8a49b", SILVER = "#c2beb4", WHITE = "#eceae4";
  var JADE = "#58b98c", CRIMSON = "#e0635e"; // jade = success only, crimson = failure only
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
  function mono(s) { return '<span style="font-family:var(--font-mono)">' + s + "</span>"; }

  /* ============ bisection on x^2 - 2 over [1, 2] ============ */
  MathVerseViz.register("mv-num-bisection", function (host) {
    head(host, "calc", "Bisection: halve the bracket, keep the sign change",
      "\\(f(x) = x^2 - 2\\) on \\([1, 2]\\) (root \\(\\sqrt{2}\\)). Each step takes the midpoint and keeps the half where \\(f\\) changes sign — the error bound is the bracket width itself.");
    var ctl = MVUI.controls(host, [
      { id: "tol", type: "select", label: "tolerance", options: [["0.05", "0.05"], ["0.01", "0.01"], ["0.001", "0.001"]], value: "0.01" },
      { id: "tbl", type: "checkbox", label: "show midpoint table", value: true },
      { id: "btns", type: "buttons", buttons: [
        { label: "Step", onClick: function () { step(1); } },
        { label: "Step ×5", onClick: function () { step(5); } },
        { label: "Auto", onClick: toggleAuto },
        { label: "Reset bracket", onClick: resetB }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0.7, x1: 2.4, y0: -1.6, y1: 3.4 }, height: 320 });
    var ro = MVUI.readout(host);
    var f = function (x) { return x * x - 2; };
    var a = 1, b = 2, k = 0, hist = [], auto = null;
    function resetB() {
      if (auto) { clearInterval(auto); auto = null; }
      a = 1; b = 2; k = 0; hist = []; draw();
    }
    function toggleAuto() {
      if (auto) { clearInterval(auto); auto = null; draw(); return; }
      auto = setInterval(function () {
        if (b - a < parseFloat(ctl.get("tol")) || k > 40) { clearInterval(auto); auto = null; draw(); return; }
        step(1);
      }, 750);
      draw();
    }
    function step(n) {
      for (var i = 0; i < n; i++) {
        if (b - a < parseFloat(ctl.get("tol"))) break;
        var m = (a + b) / 2, fm = f(m);
        hist.push({ m: m, f: fm, a: a, b: b, w: b - a });
        if (f(a) * fm < 0) b = m; else a = m;
        k++;
      }
      draw();
    }
    function draw() {
      var tol = parseFloat(ctl.get("tol"));
      cv.clear(); cv.axes(0.25, 0.5);
      // shade the current bracket region
      cv.ctx.beginPath();
      cv.ctx.moveTo(cv.X(a), cv.Y(0));
      for (var x = a; x <= b + 1e-9; x += 0.005) cv.ctx.lineTo(cv.X(x), cv.Y(f(x)));
      cv.ctx.lineTo(cv.X(b), cv.Y(0));
      cv.ctx.closePath();
      cv.ctx.fillStyle = MVU.rgba(GOLD, 0.20); cv.ctx.fill();
      cv.plot(f, GOLD, 2.8);
      cv.line(0.7, 0, 2.4, 0, MVU.rgba(GREY, 0.5), 1);
      var root = Math.SQRT2;
      cv.line(root, -1.4, root, 2.6, MVU.rgba(SILVER, 0.8), 1.6, [6, 4]);
      cv.text("\u221A2 = 1.4142136", root - 0.52, 2.72, SILVER, 11);
      var m = (a + b) / 2;
      cv.point(a, f(a), SILVER, 5); cv.point(b, f(b), SILVER, 5);
      cv.point(m, f(m), GOLD, 6);
      cv.line(m, -0.05, m, 0.05, WHITE, 1.6);
      cv.text("a = " + MVU.fmt(a, 6), a - 0.16, -0.62, SILVER, 10);
      cv.text("b = " + MVU.fmt(b, 6), b - 0.16, -0.62, SILVER, 10);
      cv.text("midpoint m = " + MVU.fmt(m, 6), m - 0.55, f(m) + 0.5, GOLD, 11);
      var need = Math.ceil(Math.log2(1 / tol));
      var done = b - a < tol;
      var tbl = "";
      if (ctl.get("tbl")) {
        var rows = hist.slice(-6);
        tbl += "<br>" + mono("step | midpoint | f(m) | bracket after");
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          tbl += "<br>" + mono((k - rows.length + i + 1) + "&nbsp;&nbsp;&nbsp;&nbsp;| " + r.m.toFixed(6) + " | " + (r.f >= 0 ? "+" : "") + r.f.toFixed(4) + " | [" + r.a.toFixed(6) + ", " + r.b.toFixed(6) + "] w=" + r.w.toFixed(5));
        }
      }
      ro.set("steps taken: <b>" + k + "</b> &nbsp;·&nbsp; bracket \\([a, b] = [" + MVU.fmt(a, 6) + ", " + MVU.fmt(b, 6) + "]\\), width \\(= 1/2^{" + k + "} = \\) <b>" + MVU.fmt(b - a, 6) + "</b>" +
        "<br>\\(m = \\) <b>" + MVU.fmt(m, 6) + "</b>, \\(f(m) = \\) <b>" + MVU.fmt(f(m), 5) + "</b> &nbsp;·&nbsp; tolerance " + tol + " needs \\(\\lceil \\log_2(1/\\text{tol}) \\rceil = \\) <b>" + need + "</b> steps" +
        (done ? " &nbsp;<span style='color:" + JADE + "'>tolerance reached: \\(\\sqrt{2} \\approx \\) " + MVU.fmt(m, 6) + " ± " + MVU.fmt((b - a) / 2, 6) + "</span>" : "") +
        tbl);
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("tol", "0.01"); ctl.set("tbl", true); resetB(); });
    draw();
    note(host, "<b>What to notice:</b> the content's trace, reproduced live: \\(m_1 = 1.5\\) (\\(f = 0.25 > 0\\), keep \\([1, 1.5]\\)), \\(m_2 = 1.25\\), \\(m_3 = 1.375\\), \\(m_4 = 1.4375\\), \\(m_5 = 1.40625\\) — the root never escapes. Width halves every step: \\(0.5, 0.25, 0.125, \\ldots\\); tolerance 0.01 is certified after exactly 7 steps (width \\(1/128 \\approx 0.0078\\)), 0.05 after 5, 0.001 after 10 — the price list \\(\\lceil \\log_2((b-a)/\\text{tol}) \\rceil\\) is known BEFORE running. The final answer ships with its warranty: midpoint ± half the width. Press Auto and watch the error ladder fall one binary digit at a time — guaranteed, monotone, derivative-free.");
  });

  /* ============ numerical errors: truncation + absolute vs relative ============ */
  MathVerseViz.register("mv-num-errors", function (host) {
    head(host, "warn", "Two error rulers: truncation, and absolute vs relative",
      "Left chart: truncating Taylor's series for \\(e^1\\) — the dropped terms are the error. Below: measure something, then judge it with BOTH rulers.");
    var ctl = MVUI.controls(host, [
      { id: "N", type: "slider", label: "Taylor terms N", min: 1, max: 8, step: 1, value: 3 },
      { id: "preset", type: "select", label: "preset", options: [
        ["c", "custom (sliders below)"],
        ["b", "bridge: true 50 m, measured 50.4 m"],
        ["p", "pencil: true 10 cm, measured 10.1 cm"]], value: "b" },
      { id: "xs", type: "slider", label: "true value x*", min: 0.5, max: 200, step: 0.5, value: 50 },
      { id: "xm", type: "slider", label: "measured value", min: 0.5, max: 200.5, step: 0.1, value: 50.4 }
    ]);
    var chartBox = document.createElement("div");
    host.appendChild(chartBox);
    var chart = null;
    var ro = MVUI.readout(host);
    function draw() {
      var N = Math.round(ctl.get("N"));
      // Taylor truncation errors for e^1 with N terms
      var labels = [], errs = [], bounds = [], S = 0;
      for (var k = 1; k <= 8; k++) {
        S += 1 / fact(k - 1);
        labels.push(String(k));
        errs.push(+Math.abs(Math.E - S).toPrecision(3));
        bounds.push(+(1 / fact(k)).toPrecision(3)); // next term bound (M=1, x=1)
      }
      if (chart) chart.destroy();
      chart = MVChart.create(chartBox, {
        type: "bar", height: 260, labels: labels, maxXTicks: 10,
        datasets: [
          { label: "truncation error |e \u2212 S_N|", data: errs, color: GOLD, fillA: 0.65 },
          { label: "next-term bound 1/(N)!", data: bounds, color: SILVER, fill: false, points: true, extra: { type: "line", borderDash: [6, 4] } }
        ],
        yTitle: "error", xTitle: "number of Taylor terms", beginZero: true
      });
      var SN = 0; for (var j = 0; j < N; j++) SN += 1 / fact(j);
      var errN = Math.abs(Math.E - SN);
      // absolute vs relative
      var xt = ctl.get("xs"), xm = Math.min(ctl.get("xm"), 200.5);
      var ae = Math.abs(xt - xm), re = ae / Math.abs(xt);
      ro.set("Taylor \\(e^1\\), " + N + " terms: \\(S_" + N + " = \\) <b>" + MVU.fmt(SN, 5) + "</b> &nbsp;·&nbsp; truncation error \\(= \\) <b>" + MVU.fmt(errN, 5) + "</b> &nbsp;·&nbsp; next term \\(1/" + N + "! = \\) <b>" + MVU.fmt(1 / fact(N), 5) + "</b> (the bound)" +
        "<br>measurement: abs err \\(|x^* - \\tilde{x}| = \\) <b>" + MVU.fmt(ae, 4) + "</b> (units) &nbsp;·&nbsp; rel err \\(= \\) <b>" + MVU.fmt(re, 5) + "</b> = <b>" + MVU.fmt(re * 100, 3) + "\\%</b> &nbsp;·&nbsp; conversion: abs = rel × |x*| = " + MVU.fmt(re, 5) + " × " + MVU.fmt(Math.abs(xt), 1) +
        (re < 0.005 && ae > 0 ? " &nbsp;<span style='color:" + JADE + "'>fine by both rulers</span>" : re > 0.05 ? " &nbsp;<span style='color:" + CRIMSON + "'>large relative error — the proportion is bad</span>" : ""));
      MVU.renderMath(host);
    }
    function fact(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
    ctl.on("__change", function () {
      var pr = ctl.get("preset");
      if (pr === "b") { ctl.set("xs", 50); ctl.set("xm", 50.4); }
      else if (pr === "p") { ctl.set("xs", 10); ctl.set("xm", 10.1); }
      draw();
    });
    ctl.setReset(function () { ctl.set("N", 3); ctl.set("preset", "b"); ctl.set("xs", 50); ctl.set("xm", 50.4); draw(); });
    draw();
    note(host, "<b>What to notice:</b> 3 terms of Taylor give \\(1 + 1 + 0.5 = 2.5\\) — error \\(0.21828\\), mostly the dropped \\(x^3/6 \\approx 0.167\\). Two more terms: \\(2.70833\\), error \\(0.00995\\) — a 22-fold gain from factorials. The silver bound (next term) tracks the gold bars: the remainder is capped by what you almost kept. Below, the two rulers can DISAGREE: the pencil's absolute miss (0.1 cm) is 4× smaller than the bridge's (0.4 m), yet its relative error (1\\%) is worse than the bridge's (0.8\\%) — absolute answers 'how many units off?', relative answers 'how bad proportionally?'. Near zero, only the absolute ruler stays honest.");
  });

  /* ============ floating point: rounding fingerprints ============ */
  MathVerseViz.register("mv-num-float", function (host) {
    head(host, "zap", "Floating point: 53 honest bits, predictable quirks",
      "Live arithmetic in YOUR browser's doubles: the 0.1 + 0.2 fingerprint, absorption of small into huge, and how many \\(2^{-b}\\) survive addition to 1.");
    var ctl = MVUI.controls(host, [
      { id: "k", type: "slider", label: "magnitude 10^k", min: 10, max: 17, step: 1, value: 16 },
      { id: "b", type: "slider", label: "perturbation 2^(-b)", min: 45, max: 60, step: 1, value: 52 },
      { id: "sch", type: "checkbox", label: "show ulp schematic", value: true }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 230 });
    var ro = MVUI.readout(host);
    function draw() {
      var k = Math.round(ctl.get("k")), b = Math.round(ctl.get("b"));
      cv.clear();
      if (ctl.get("sch")) {
        var W = cv.wp, H = cv.hp;
        // schematic: neighbor spacing (ulp) doubles with each power of two
        var mags = [1, 2, 4, 8], y0 = H * 0.30, gap = W * 0.115;
        cv.text("neighbor spacing (ulp) doubles each power of two \u2014 relative precision stays \u2248 16 digits", 10, H * 0.14, GREY, 11, true);
        for (var i = 0; i < mags.length; i++) {
          var x0 = W * 0.06 + i * gap * 2.35, wpx = 34 + i * 22;
          cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 2;
          for (var j = 0; j < 3; j++) {
            var xx = x0 + j * wpx;
            cv.ctx.beginPath(); cv.ctx.moveTo(xx, y0 - 8); cv.ctx.lineTo(xx, y0 + 8); cv.ctx.stroke();
            if (j < 2) {
              cv.ctx.beginPath(); cv.ctx.moveTo(xx, y0); cv.ctx.lineTo(xx + wpx, y0); cv.ctx.stroke();
              cv.ctx.beginPath(); cv.ctx.arc(xx + wpx / 2, y0, 2, 0, 6.2832); cv.ctx.fillStyle = LGOLD; cv.ctx.fill();
            }
          }
          cv.text(String(mags[i]), x0 - 4, y0 + 24, WHITE, 12, true);
          cv.text("ulp \u2248 2^" + (Math.log2(mags[i]) - 52), x0 - 14, y0 - 16, LGOLD, 10, true);
        }
      }
      var s1 = 0.1 + 0.2, d1 = s1 - 0.3;
      var big = Math.pow(10, k);
      var absorbed = big + 1 - big;
      var pert = 1 + Math.pow(2, -b);
      var survived = pert - 1;
      ro.set(mono("0.1 + 0.2 = ") + "<b>" + mono(s1.toFixed(17)) + "</b> &nbsp;\u2260 0.3 &nbsp;·&nbsp; " + mono("|0.1 + 0.2 \u2212 0.3| = ") + "<b>" + mono(d1.toExponential(2)) + "</b>" +
        "<br>" + mono("10^" + k + " + 1 \u2212 10^" + k + " = ") + "<b>" + mono(String(absorbed)) + "</b>" + (absorbed === 0 ? " &nbsp;<span style='color:" + CRIMSON + "'>absorption: the +1 fell past the 53rd bit</span>" : " &nbsp;<span style='color:" + JADE + "'>survives: ulp at this magnitude still exceeds 1</span>") +
        " &nbsp;·&nbsp; " + mono("ulp(10^" + k + ") \u2248 10^" + k + " \u00D7 2^-52 = ") + "<b>" + mono((big * Math.pow(2, -52)).toExponential(2)) + "</b>" +
        "<br>" + mono("1 + 2^-" + b + " \u2212 1 = ") + "<b>" + mono(survived === 0 ? "0" : survived.toExponential(2)) + "</b>" + (survived === 0 ? " &nbsp;<span style='color:" + CRIMSON + "'>rounded away (b \u2265 53)</span>" : " &nbsp;<span style='color:" + JADE + "'>survives (b \u2264 52 stored mantissa bits)</span>") +
        "<br>unit round-off \\(u = 2^{-52} \\approx\\) <b>2.22e-16</b> &nbsp;·&nbsp; 53 mantissa bits \\(\\approx 53 \\log_{10} 2 \\approx\\) <b>15.95</b> decimal digits &nbsp;·&nbsp; compare floats with \\(|a-b| < \\epsilon\\), never \\(==\\)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("k", 16); ctl.set("b", 52); ctl.set("sch", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> 0.1 and 0.2 are stored slightly wrong (binary \\(0.000110011\\ldots\\) never ends), so their sum shows the famous trailing <b>...004</b> — an error of \\(5.55 \\times 10^{-17}\\), honest rounding, not a bug. Slide the magnitude to \\(10^{16}\\): the ulp there exceeds 2, so \\(+1\\) rounds back to nothing — absorption silently swallows small effects (the content's \\(10^{16} + 1\\)). Now \\(b = 53\\): \\(2^{-53}\\) is half an ulp at 1, and it rounds away; at \\(b = 52\\) it survives. Every operation errs by at most \\(u\\) RELATIVELY — the mantissa fixes significant digits, while absolute gaps (ulp) grow with magnitude.");
  });

  /* ============ open methods: Newton vs secant vs regula falsi ============ */
  MathVerseViz.register("mv-num-open", function (host) {
    head(host, "target", "Open methods: tangent staircase vs secant vs false position",
      "Newton follows the tangent, secant slides a two-point chord, regula falsi keeps a bracket. Same root, three speeds — and very different guarantees.");
    var FNS = {
      q: { f: function (x) { return x * x - 2; }, fp: function (x) { return 2 * x; }, root: Math.SQRT2, label: "x\u00B2 \u2212 2", name: "x\u00B2 \u2212 2 (root \u221A2)" },
      c: { f: function (x) { return x * x * x - x - 2; }, fp: function (x) { return 3 * x * x - 1; }, root: 1.5213797068045676, label: "x\u00B3 \u2212 x \u2212 2", name: "x\u00B3 \u2212 x \u2212 2 (root 1.52138)" }
    };
    var ctl = MVUI.controls(host, [
      { id: "fn", type: "select", label: "function", options: [["q", "x\u00B2 \u2212 2"], ["c", "x\u00B3 \u2212 x \u2212 2"]], value: "q" },
      { id: "met", type: "select", label: "method", options: [["n", "Newton (tangent)"], ["s", "Secant"], ["r", "Regula falsi"]], value: "n" },
      { id: "x0", type: "slider", label: "start x\u2080", min: 0.8, max: 2.4, step: 0.1, value: 1 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Step", onClick: function () { step(1); } },
        { label: "Step ×5", onClick: function () { step(5); } },
        { label: "Reset", onClick: resetIt }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0.5, x1: 2.75, y0: -2.6, y1: 5.2 }, height: 330 });
    var ro = MVUI.readout(host);
    var st = null;
    function resetIt() {
      var x0 = ctl.get("x0"), met = ctl.get("met"), F = FNS[ctl.get("fn")];
      if (met === "n") st = { kind: "n", xs: [x0] };
      else if (met === "s") st = { kind: "s", xs: [x0, x0 + 0.4] };
      else st = { kind: "r", a: x0, b: x0 + 1, cs: [] };
      draw();
    }
    function step(n) {
      var F = FNS[ctl.get("fn")];
      for (var i = 0; i < n; i++) {
        if (st.kind === "n") {
          var x = st.xs[st.xs.length - 1], d = F.fp(x);
          if (Math.abs(d) < 1e-13) break;
          st.xs.push(x - F.f(x) / d);
        } else if (st.kind === "s") {
          var x1 = st.xs[st.xs.length - 1], x0b = st.xs[st.xs.length - 2];
          var den = F.f(x1) - F.f(x0b);
          if (Math.abs(den) < 1e-14) break;
          st.xs.push(x1 - F.f(x1) * (x1 - x0b) / den);
        } else {
          var fa = F.f(st.a), fb = F.f(st.b);
          var c = st.b - fb * (st.b - st.a) / (fb - fa);
          st.cs.push(c);
          if (fa * F.f(c) < 0) st.b = c; else st.a = c;
        }
      }
      draw();
    }
    function draw() {
      var F = FNS[ctl.get("fn")], met = ctl.get("met");
      cv.clear(); cv.axes(0.5, 1);
      cv.plot(F.f, GOLD, 2.8);
      cv.line(0.5, 0, 2.75, 0, MVU.rgba(GREY, 0.5), 1);
      cv.line(F.root, -2.2, F.root, 4.6, MVU.rgba(SILVER, 0.75), 1.5, [6, 4]);
      cv.text("root " + MVU.fmt(F.root, 6), F.root - 0.62, -2.35, SILVER, 10);
      var cur, err, nIt;
      if (st.kind === "n") {
        var x = st.xs[st.xs.length - 1], fx = F.f(x), d = F.fp(x);
        // tangent line from (x, fx) to its zero
        var z = x - fx / d;
        cv.line(x, fx, z, 0, LGOLD, 2);
        cv.line(z, 0, z, F.f(z), MVU.rgba(LGOLD, 0.6), 1.4, [4, 4]);
        cv.point(x, fx, GOLD, 6);
        cv.point(z, 0, WHITE, 4.5);
        cv.text("tangent slope f'(x)", x + 0.12, fx + 0.35, LGOLD, 11);
        cur = x; err = Math.abs(x - F.root); nIt = st.xs.length - 1;
      } else if (st.kind === "s") {
        var x1 = st.xs[st.xs.length - 1], x0c = st.xs[st.xs.length - 2];
        var den = F.f(x1) - F.f(x0c);
        var z2 = Math.abs(den) > 1e-14 ? x1 - F.f(x1) * (x1 - x0c) / den : x1;
        cv.line(x0c, F.f(x0c), z2, 0, LGOLD, 2);
        cv.point(x0c, F.f(x0c), SILVER, 5); cv.point(x1, F.f(x1), GOLD, 6);
        cv.text("secant through last 2 points", (x0c + x1) / 2 - 0.35, F.f(x1) - 0.55, LGOLD, 11);
        cur = x1; err = Math.abs(x1 - F.root); nIt = st.xs.length - 2;
      } else {
        var fa = F.f(st.a), fb = F.f(st.b);
        var c = st.b - fb * (st.b - st.a) / (fb - fa);
        cv.line(st.a, fa, st.b, fb, LGOLD, 2);
        cv.point(st.a, fa, SILVER, 5); cv.point(st.b, fb, SILVER, 5);
        cv.point(c, 0, GOLD, 5.5);
        cv.text("chord's zero (false position)", c - 0.5, 0.55, GOLD, 11);
        cv.text("bracket [" + MVU.fmt(st.a, 3) + ", " + MVU.fmt(st.b, 3) + "]", st.a - 0.05, fa - 0.75, SILVER, 10);
        cur = c; err = Math.abs(c - F.root); nIt = st.cs.length;
      }
      var tbl = "", hist = st.kind === "r" ? st.cs : st.xs.slice(st.kind === "s" ? 2 : 1);
      var start = Math.max(0, hist.length - 5);
      for (var i = start; i < hist.length; i++) {
        var e = Math.abs(hist[i] - F.root);
        tbl += "<br>" + mono("x" + (i + 1) + " = " + hist[i].toFixed(7) + "   |err| = " + e.toExponential(2));
      }
      ro.set("iterations: <b>" + nIt + "</b> &nbsp;·&nbsp; current \\(x = \\) <b>" + MVU.fmt(cur, 7) + "</b> &nbsp;·&nbsp; \\(f(x) = \\) " + MVU.fmt(F.f(cur), 6) + " &nbsp;·&nbsp; error \\(|x - x^*| = \\) <b>" + err.toExponential(2) + "</b>" +
        "<br>convergence: Newton is quadratic (digits ~double per step), secant superlinear (order \\(\\varphi \\approx 1.618\\)), regula falsi bracketed but can stall with a frozen endpoint" +
        (tbl ? "<br>" + tbl : "<br>press <b>Step</b> to iterate"));
      MVU.renderMath(host);
    }
    ctl.on("__change", resetIt);
    ctl.setReset(function () { ctl.set("fn", "q"); ctl.set("met", "n"); ctl.set("x0", 1); resetIt(); });
    resetIt();
    note(host, "<b>What to notice:</b> Newton on \\(x^2 - 2\\) from \\(x_0 = 1\\): the tangent fires to \\(x_1 = 1.5\\), then \\(1.4166667 \\to 1.4142157 \\to 1.4142136\\) — errors \\(0.086 \\to 0.0025 \\to 2\\times10^{-6}\\): SQUARES each step. Switch to secant (starts \\(1, 1.4\\)): \\(1.41667 \\to 1.41420\\) — nearly as fast, no derivative needed, but no bracket either. Regula falsi on \\([1, 2]\\): \\(c_1 = 1.3333\\), \\(c_2 = 1.4\\), \\(c_3 = 1.41176\\) — the right endpoint never moves (\\(f(2)\\) is pinned) and the chord barely tilts: the classic stall. On \\(x^3 - x - 2\\) Newton's first step is wild (\\(1 \\to 2\\)) before it locks on — open methods are fast but fragile; bracketing is slow but certain.");
  });

  /* ============ fixed-point iteration: cobweb diagram ============ */
  MathVerseViz.register("mv-num-fixedpoint", function (host) {
    head(host, "orbit", "Fixed-point iteration: the cobweb decides",
      "Rewrite \\(f(x)=0\\) as \\(x = g(x)\\) and iterate. The cobweb bounces between \\(y=g(x)\\) and \\(y=x\\) — slope \\(|g'(x^*)| < 1\\) contracts, beyond 1 repels.");
    var GS = {
      cos: { g: function (x) { return Math.cos(x); }, xs: 0.7390851332151607, name: "g(x) = cos(x)", rate: Math.abs(-Math.sin(0.7390851332151607)), kind: "linear" },
      heron: { g: function (x) { return (x + 2 / x) / 2; }, xs: Math.SQRT2, name: "g(x) = (x + 2/x)/2  (\u221A2)", rate: 0, kind: "quadratic" },
      cycle: { g: function (x) { return 1 - x; }, xs: 0.5, name: "g(x) = 1 \u2212 x  (slope \u22121: cycles)", rate: 1, kind: "boundary" }
    };
    var ctl = MVUI.controls(host, [
      { id: "g", type: "select", label: "iteration g", options: [["cos", "g(x) = cos(x)  \u2192 0.739085"], ["heron", "g(x) = (x + 2/x)/2  \u2192 \u221A2"], ["cycle", "g(x) = 1 \u2212 x  (boundary)"]], value: "cos" },
      { id: "x0", type: "slider", label: "start x\u2080", min: 0.5, max: 1.9, step: 0.05, value: 1 },
      { id: "n", type: "slider", label: "iterations", min: 1, max: 12, step: 1, value: 6 }
    ]);
    var cv = MV2D(host, { view: { x0: -0.5, x1: 2, y0: -0.5, y1: 2 }, height: 340 });
    var ro = MVUI.readout(host);
    function draw() {
      var G = GS[ctl.get("g")], x0 = ctl.get("x0"), n = Math.round(ctl.get("n"));
      cv.clear(); cv.axes(0.5, 0.5);
      cv.plot(G.g, GOLD, 2.8);
      cv.line(-0.5, -0.5, 2, 2, MVU.rgba(SILVER, 0.85), 1.8, [7, 5]);
      cv.text("y = x", 1.62, 1.86, SILVER, 12);
      cv.text(G.name, -0.42, 1.86, GOLD, 12);
      // cobweb
      var x = x0, pts = [[x, 0]];
      var seq = [x];
      for (var i = 0; i < n; i++) {
        var y = G.g(x);
        if (!isFinite(y)) break;
        pts.push([x, y]);   // vertical
        pts.push([y, y]);   // horizontal to y = x
        x = y;
        seq.push(x);
      }
      cv.ctx.strokeStyle = MVU.rgba(LGOLD, 0.95); cv.ctx.lineWidth = 1.7;
      cv.ctx.beginPath();
      for (var j = 0; j < pts.length; j++) {
        var px = cv.X(MVU.clamp(pts[j][0], -0.5, 2)), py = cv.Y(MVU.clamp(pts[j][1], -0.5, 2));
        if (j === 0) cv.ctx.moveTo(px, py); else cv.ctx.lineTo(px, py);
      }
      cv.ctx.stroke();
      cv.point(x0, 0, WHITE, 4.5);
      cv.point(seq[seq.length - 1], seq[seq.length - 1], GOLD, 6);
      var rate = Math.abs((G.g(G.xs + 1e-6) - G.g(G.xs - 1e-6)) / 2e-6);
      var verdict = rate < 0.999
        ? "<span style='color:" + JADE + "'>\\(|g'(x^*)| = " + MVU.fmt(rate, 3) + " < 1\\): converges" + (G.kind === "quadratic" ? " — g'(x*) = 0, so QUADRATIC (this rearrangement IS Newton)</span>" : " at linear rate " + MVU.fmt(rate, 3) + "</span>")
        : "<span style='color:" + CRIMSON + "'>\\(|g'| = 1\\) at the boundary: error never shrinks — \\(x\\) cycles forever</span>";
      var seqTxt = seq.slice(0, 7).map(function (v) { return MVU.fmt(v, 4); }).join(", ") + (seq.length > 7 ? ", …" : "");
      ro.set(G.name + " &nbsp;·&nbsp; fixed point \\(x^* = \\) <b>" + MVU.fmt(G.xs, 6) + "</b>" +
        "<br>sequence: <b>" + seqTxt + "</b> (content trace for cos from \\(x_0 = 1\\): 0.5403, 0.8576, 0.6543, 0.7935, \\(\\ldots\\) zig-zagging because \\(g' < 0\\))" +
        "<br>" + verdict);
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("g", "cos"); ctl.set("x0", 1); ctl.set("n", 6); draw(); });
    draw();
    note(host, "<b>What to notice:</b> cos from \\(x_0 = 1\\): the cobweb zig-zags (negative slope flips sides) and closes on \\(0.739085\\) — slowly, because \\(|g'(x^*)| = \\sin(0.7391) \\approx 0.674\\): a third of the error dies per step (about 9 iterations to reach 0.01). Heron's rearrangement \\((x + 2/x)/2\\) hits \\(\\sqrt{2}\\) with \\(g'(x^*) = 0\\) — quadratic, secretly Newton: same problem, better \\(g\\). And \\(1 - x\\) sits exactly on the knife edge \\(|g'| = 1\\): the cobweb becomes a closed rectangle and cycles forever. The derivative of your rearrangement — not your optimism — decides convergence.");
  });

  /* ============ Gaussian / Gauss-Jordan elimination walkthrough ============ */
  MathVerseViz.register("mv-num-gaussian", function (host) {
    head(host, "layers", "Gaussian elimination: sweep down, then climb back",
      "Step through forward elimination to upper-triangular, then the Jordan sweep to RREF. Pivots glow; the augmented column ends as the solution.");
    var SYS = {
      s3: { A: [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], b: [8, -11, -3], sol: [2, 3, -1], name: "3\u00D73: 2x+y\u2212z=8, \u22123x\u2212y+2z=\u221211, \u22122x+y+2z=\u22123" },
      s2: { A: [[1, 2], [3, -1]], b: [5, 1], sol: [1, 2], name: "2\u00D72: x+2y=5, 3x\u2212y=1" }
    };
    var ctl = MVUI.controls(host, [
      { id: "sys", type: "select", label: "system", options: [["s3", "3\u00D73 (content example)"], ["s2", "2\u00D72 (content example)"]], value: "s3" },
      { id: "btns", type: "buttons", buttons: [
        { label: "Step", onClick: function () { move(1); } },
        { label: "Run all", onClick: function () { move(99); } },
        { label: "Reset", onClick: resetG }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 250 });
    var ro = MVUI.readout(host);
    var steps = [], cur = 0, n = 3;
    function copy(m) { return m.map(function (r) { return r.slice(); }); }
    function build(S) {
      n = S.A.length;
      var M = S.A.map(function (row, i) { return row.concat([S.b[i]]); });
      var out = [{ m: copy(M), piv: null, row: -1, label: "augmented system [A | b]" }];
      var c, r, j, f;
      for (c = 0; c < n; c++) {
        for (r = c + 1; r < n; r++) {
          f = M[r][c] / M[c][c];
          if (Math.abs(f) < 1e-12) continue;
          for (j = c; j <= n; j++) M[r][j] -= f * M[c][j];
          M[r][c] = 0;
          out.push({ m: copy(M), piv: [c, c], row: r, label: "R" + (r + 1) + " \u2190 R" + (r + 1) + (f < 0 ? " + " : " \u2212 ") + MVU.fmt(Math.abs(f), 2) + "\u00B7R" + (c + 1) + "  (clear column " + (c + 1) + " below the pivot)" });
        }
      }
      for (c = n - 1; c >= 0; c--) {
        var pv = M[c][c];
        if (Math.abs(pv - 1) > 1e-12) {
          for (j = c; j <= n; j++) M[c][j] /= pv;
          out.push({ m: copy(M), piv: [c, c], row: c, label: "R" + (c + 1) + " \u2190 R" + (c + 1) + " / " + MVU.fmt(pv, 2) + "  (scale pivot to 1)" });
        }
        for (r = c - 1; r >= 0; r--) {
          f = M[r][c];
          if (Math.abs(f) < 1e-12) continue;
          for (j = c; j <= n; j++) M[r][j] -= f * M[c][j];
          M[r][c] = 0;
          out.push({ m: copy(M), piv: [c, c], row: r, label: "R" + (r + 1) + " \u2190 R" + (r + 1) + (f < 0 ? " + " : " \u2212 ") + MVU.fmt(Math.abs(f), 2) + "\u00B7R" + (c + 1) + "  (clear above — Jordan)" });
        }
      }
      out.push({ m: copy(M), piv: null, row: -1, label: "RREF reached — the last column IS the solution" });
      return out;
    }
    function resetG() { steps = build(SYS[ctl.get("sys")]); cur = 0; draw(); }
    function move(k) { cur = Math.min(steps.length - 1, cur + k); draw(); }
    function draw() {
      var S = SYS[ctl.get("sys")], st = steps[cur], W = cv.wp, H = cv.hp;
      cv.clear();
      var rows = n, cols = n + 1, cs = Math.min(W / (cols + 2.2), H / (rows + 1.6)), ox = (W - cols * cs) / 2, oy = (H - rows * cs) / 2 + cs * 0.2;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var v = st.m[r][c], x = ox + c * cs, y = oy + r * cs;
          var col = Math.abs(v) < 1e-9 ? MVU.rgba(DGOLD, 0.75) : (r === c ? MVU.rgba(GOLD, 0.9) : MVU.rgba(SILVER, 0.14));
          cv.ctx.fillStyle = col;
          cv.ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4);
          cv.text(MVU.fmt(v, 2), x + cs / 2 - 13, y + cs / 2 + 4, Math.abs(v) < 1e-9 ? DGOLD : WHITE, 12, true);
        }
      }
      if (st.piv) {
        cv.ctx.strokeStyle = WHITE; cv.ctx.lineWidth = 2;
        cv.ctx.strokeRect(ox + st.piv[1] * cs + 1, oy + st.piv[0] * cs + 1, cs - 2, cs - 2);
        if (st.row >= 0) {
          cv.ctx.strokeStyle = MVU.rgba(LGOLD, 0.8); cv.ctx.lineWidth = 1.4;
          cv.ctx.strokeRect(ox + 1, oy + st.row * cs + 1, cols * cs - 2, cs - 2);
        }
      }
      var solHtml = "";
      if (cur === steps.length - 1) {
        var sol = [];
        for (var i = 0; i < n; i++) sol.push(st.m[i][n]);
        solHtml = "<br><span style='color:" + JADE + "'>solution: (" + sol.map(function (v) { return MVU.fmt(v, 4); }).join(", ") + ")</span> — check \\(A\\tilde{x} = b\\) \u2713";
      }
      var lu = cur === steps.length - 1
        ? "<br>LU bonus: the elimination multipliers (with signs) are exactly the sub-diagonal of \\(L\\) in \\(A = LU\\) — factor once \\((\\tfrac{2}{3}n^3)\\), then each new right-hand side costs only \\(2n^2\\)"
        : "";
      ro.set("<b>step " + cur + " / " + (steps.length - 1) + ":</b> " + st.label + solHtml + lu);
      MVU.renderMath(host);
    }
    ctl.on("__change", resetG);
    ctl.setReset(function () { ctl.set("sys", "s3"); resetG(); });
    resetG();
    note(host, "<b>What to notice:</b> on the 3×3 the sweep is exactly the content's arithmetic: pivot 2 clears below with multipliers \\(R_2 + 1.5R_1\\) and \\(R_3 + 1\\cdot R_1\\), then pivot 0.5 finishes with \\(R_3 - 4R_2\\) — upper triangular: \\(z = -1\\), \\(y = 3\\), \\(x = 2\\). Keep stepping through the Jordan phase (scale each pivot to 1, clear above) and the matrix becomes the identity with the solution sitting in the last column — no back substitution, ~\\(n^3\\) versus Gaussian+back-substitution's \\(\\tfrac{2}{3}n^3\\) (about 50 percent more multiplications). Dark-gold cells are zeros the sweep created; the white box tracks the pivot doing the clearing. Every row operation rides the augmented column — forgetting \\(b\\) is the classic silent bug.");
  });

  /* ============ Jacobi vs Gauss-Seidel residual decay ============ */
  MathVerseViz.register("mv-num-iterative", function (host) {
    head(host, "chart", "Jacobi vs Gauss-Seidel: same system, greedier sweep",
      "Fixed diagonally-dominant system \\(4x + y = 9,\\ x + 3y = 7\\) (true solution \\(20/11, 19/11\\)). Residual \\(\\|b - Ax\\|_\\infty\\) decays geometrically — GS uses fresh values and halves the exponent.");
    var ctl = MVUI.controls(host, [
      { id: "k", type: "slider", label: "sweeps", min: 1, max: 10, step: 1, value: 4 },
      { id: "shJ", type: "checkbox", label: "show Jacobi", value: true },
      { id: "shG", type: "checkbox", label: "show Gauss-Seidel", value: true }
    ]);
    var chartBox = document.createElement("div");
    host.appendChild(chartBox);
    var chart = null;
    var ro = MVUI.readout(host);
    function seqs() {
      var J = [[0, 0]], G = [[0, 0]];
      for (var i = 1; i <= 10; i++) {
        var pj = J[i - 1], pg = G[i - 1];
        J.push([(9 - pj[1]) / 4, (7 - pj[0]) / 3]);                 // both from OLD values
        var xn = (9 - pg[1]) / 4;
        G.push([xn, (7 - xn) / 3]);                                  // fresh x flows into y
      }
      return { J: J, G: G };
    }
    function res(v) { return Math.max(Math.abs(9 - 4 * v[0] - v[1]), Math.abs(7 - v[0] - 3 * v[1])); }
    function draw() {
      var k = Math.round(ctl.get("k")), s = seqs();
      var labels = [], dj = [], dg = [];
      for (var i = 0; i <= k; i++) {
        labels.push(String(i));
        dj.push(+Math.log10(Math.max(res(s.J[i]), 1e-12)).toFixed(3));
        dg.push(+Math.log10(Math.max(res(s.G[i]), 1e-12)).toFixed(3));
      }
      if (chart) chart.destroy();
      chart = MVChart.create(chartBox, {
        type: "line", height: 280, labels: labels,
        datasets: [
          { label: "Jacobi log\u2081\u2080 residual", data: dj, color: SILVER, fill: false, points: true, extra: { hidden: !ctl.get("shJ") } },
          { label: "Gauss-Seidel log\u2081\u2080 residual", data: dg, color: GOLD, fill: false, points: true, extra: { hidden: !ctl.get("shG") } }
        ],
        yTitle: "log\u2081\u2080 residual", xTitle: "sweep", beginZero: false
      });
      var dom = ctl.get("shJ") && ctl.get("shG");
      ro.set("diagonal dominance: \\(|4| > 1\\) \u2713, \\(|3| > 1\\) \u2713 \u2192 both methods converge" +
        "<br>theoretical decay rates: \\(\\rho_J = \\sqrt{1/12} \\approx\\) <b>0.2887</b> (~3.5\u00D7 per sweep), \\(\\rho_{GS} = \\rho_J^2 = 1/12 \\approx\\) <b>0.0833</b> (~12\u00D7 per sweep)" +
        "<br>sweep " + k + ": Jacobi \\(x = (\\)" + MVU.fmt(s.J[k][0], 4) + ", " + MVU.fmt(s.J[k][1], 4) + "\\()\\), residual <b>" + MVU.fmt(res(s.J[k]), 4) + "</b>" +
        " &nbsp;·&nbsp; Gauss-Seidel \\(x = (\\)" + MVU.fmt(s.G[k][0], 4) + ", " + MVU.fmt(s.G[k][1], 4) + "\\()\\), residual <b>" + MVU.fmt(res(s.G[k]), 4) + "</b>" +
        "<br>true solution \\((20/11, 19/11) \\approx (1.8182, 1.7273)\\) — first sweeps: J \\((2.25, 2.3333)\\), GS \\((2.25, 1.5833)\\); GS residuals run \\(1.58 \\to 0.13 \\to 0.011\\) while Jacobi sits at \\(0.75\\) after two");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("k", 4); ctl.set("shJ", true); ctl.set("shG", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> both curves fall in straight lines on the log axis — that IS geometric decay. The Gauss-Seidel line is roughly TWICE as steep: \\(\\rho_{GS} = \\rho_J^2\\), the doubling theorem for consistently ordered matrices. The mechanism is visible in the first sweep: Jacobi computes \\(y = (7 - 0)/3 = 2.3333\\) from the OLD \\(x = 0\\); Gauss-Seidel uses the fresh \\(x = 2.25\\) and lands \\(y = 1.5833\\), already much nearer \\(19/11 \\approx 1.727\\). Jacobi's consolation: every component updates independently — embarrassingly parallel, which is why red-black Jacobi still runs on giant grids.");
  });

  /* ============ interpolation: Lagrange curve, bases, evaluation slider ============ */
  MathVerseViz.register("mv-num-interpolation", function (host) {
    head(host, "graph", "Interpolation: the unique polynomial through the knots",
      "Knots (gold), the Lagrange interpolant, and the cardinal bases \\(L_i\\) (dashed). Slide the evaluation point: the weights are the drama, the \\(y_i\\) are just heights.");
    var SETS = {
      d1: { knots: [[0, 1], [1, 3], [2, 2]], view: { x0: -0.6, x1: 2.6, y0: -0.7, y1: 3.7 }, name: "(0,1), (1,3), (2,2)" },
      d2: { knots: [[1, 1], [2, 4], [3, 9]], view: { x0: 0.4, x1: 3.6, y0: -0.8, y1: 10 }, name: "(1,1), (2,4), (3,9)  = x\u00B2" }
    };
    var holder = document.createElement("div");
    host.appendChild(holder);
    var ctl = MVUI.controls(host, [
      { id: "set", type: "select", label: "knots", options: [["d1", "(0,1), (1,3), (2,2)"], ["d2", "(1,1), (2,4), (3,9)  (x\u00B2 data)"]], value: "d1" },
      { id: "xe", type: "slider", label: "evaluate at x\u2091", min: -0.5, max: 3.5, step: 0.05, value: 0.5 },
      { id: "bases", type: "checkbox", label: "show basis L_i", value: false }
    ]);
    var ro = MVUI.readout(host);
    var cv = null;
    function rebuild() {
      if (cv && cv.canvas && cv.canvas.parentNode) cv.canvas.parentNode.parentNode.removeChild(cv.canvas.parentNode);
      cv = MV2D(holder, { view: SETS[ctl.get("set")].view, height: 330 });
      draw();
    }
    function Li(i, xe, xs) {
      var p = 1;
      for (var j = 0; j < xs.length; j++) if (j !== i) p *= (xe - xs[j]) / (xs[i] - xs[j]);
      return p;
    }
    function draw() {
      var S = SETS[ctl.get("set")], knots = S.knots;
      var xs = knots.map(function (k) { return k[0]; }), ys = knots.map(function (k) { return k[1]; });
      var p = function (x) {
        var s = 0;
        for (var i = 0; i < knots.length; i++) s += ys[i] * Li(i, x, xs);
        return s;
      };
      cv.clear(); cv.axes(0.5, 1);
      if (ctl.get("bases")) {
        var cols = [SILVER, GREY, LGOLD];
        for (var b = 0; b < knots.length; b++) {
          (function (bi) {
            cv.plot(function (x) { return Li(bi, x, xs); }, MVU.rgba(cols[bi], 0.85), 1.5, [6, 4]);
          })(b);
        }
        cv.text("dashed curves: bases L\u1D62 (1 at own knot, 0 at others)", 0.02, 0.98 * S.view.y1 - 0.35, GREY, 10);
      }
      cv.plot(p, GOLD, 2.8);
      for (var k = 0; k < knots.length; k++) cv.point(knots[k][0], knots[k][1], GOLD, 6.5);
      var xe = ctl.get("xe");
      cv.line(xe, S.view.y0, xe, S.view.y1, MVU.rgba(WHITE, 0.5), 1.4, [4, 4]);
      cv.point(xe, p(xe), WHITE, 5);
      var ws = [], tot = 0;
      for (var i2 = 0; i2 < knots.length; i2++) { var w = Li(i2, xe, xs); ws.push(w); tot += w; }
      var wtxt = ws.map(function (w, i) { return "L_" + i + " = <b>" + MVU.fmt(w, 4) + "</b>" + (w < 0 ? " (negative!)" : "") + " \u00D7 " + ys[i]; }).join(" &nbsp;·&nbsp; ");
      var newton = ctl.get("set") === "d2"
        ? "<br>Newton form (divided differences \\(c = (1, 3, 1)\\)): \\(p(x) = 1 + 3(x-1) + (x-1)(x-2)\\) — nested evaluation at 2.5 gives \\(6.25 = 2.5^2\\) exactly"
        : "";
      ro.set("knots " + S.name + " &nbsp;·&nbsp; \\(p(" + MVU.fmt(xe, 2) + ") = \\) <b>" + MVU.fmt(p(xe), 4) + "</b>" +
        "<br>weights: " + wtxt + " &nbsp;·&nbsp; partition of unity \\(\\sum L_i = \\) <b>" + MVU.fmt(tot, 4) + "</b>" + (Math.abs(tot - 1) < 1e-9 ? " \u2713" : "") +
        newton);
      MVU.renderMath(host);
    }
    ctl.on("__change", function () {
      var S = SETS[ctl.get("set")];
      var xe = ctl.get("xe");
      if (xe < S.view.x0 || xe > S.view.x1) ctl.set("xe", ctl.get("set") === "d1" ? 0.5 : 2.5);
      rebuild();
    });
    ctl.setReset(function () { ctl.set("set", "d1"); ctl.set("xe", 0.5); ctl.set("bases", false); rebuild(); });
    rebuild();
    note(host, "<b>What to notice:</b> at \\(x_e = 0.5\\) on the default knots the weights are \\((0.375, 0.75, -0.125)\\) and \\(p(0.5) = 2.375\\) — the NEGATIVE weight shows the curve dipping below the data span: interpolation is a signed combination, not an average. Check \\(\\sum L_i = 1\\) at every slider position — the partition of unity is a free correctness audit. Switch to the \\(x^2\\) data: the unique quadratic through \\((1,1),(2,4),(3,9)\\) IS the parabola, exact at every \\(x_e\\) — and Newton's divided differences \\((1, 3, 1)\\) recover it in nested form. Push \\(x_e\\) outside the knots: the polynomial whips — extrapolation is the same machinery with no safety net.");
  });

  /* ============ numerical differentiation: forward vs central ============ */
  MathVerseViz.register("mv-num-differentiation", function (host) {
    head(host, "zap", "Finite differences: central's symmetry cancels the O(h) error",
      "\\(f = \\sin\\) at \\(x = 1\\) (true \\(f' = \\cos 1 = 0.5403\\)). Slide \\(h\\) across 12 decades: truncation falls, rounding rises — the U-curve has an optimum near \\(u^{1/3}\\).");
    var ctl = MVUI.controls(host, [
      { id: "fn", type: "select", label: "function", options: [["sin", "sin(x) at x = 1"], ["sq", "x\u00B2 at x = 1"]], value: "sin" },
      { id: "e", type: "slider", label: "h = 10^e", min: -12, max: 0, step: 0.25, value: -1 },
      { id: "floor", type: "checkbox", label: "show rounding floor u\u00B7|f|/h", value: true }
    ]);
    var chartBox = document.createElement("div");
    host.appendChild(chartBox);
    var chart = null;
    var ro = MVUI.readout(host);
    var U = Math.pow(2, -52);
    function est(fn, e) {
      var h = Math.pow(10, e);
      if (fn === "sin") {
        var fw = (Math.sin(1 + h) - Math.sin(1)) / h;
        var ce = (Math.sin(1 + h) - Math.sin(1 - h)) / (2 * h);
        return { fw: fw, ce: ce, true_: Math.cos(1), mfloor: U * Math.sin(1) };
      }
      return { fw: ((1 + h) * (1 + h) - 1) / h, ce: ((1 + h) * (1 + h) - (1 - h) * (1 - h)) / (2 * h), true_: 2, mfloor: U };
    }
    function draw() {
      var fn = ctl.get("fn"), ev = est(fn, ctl.get("e"));
      var grid = [], eGrid = [];
      for (var e = 0; e >= -12; e -= 0.5) { eGrid.push(e); grid.push(Math.pow(10, e)); }
      var df = [], dc = [], fl = [];
      for (var i = 0; i < grid.length; i++) {
        var g = est(fn, eGrid[i]);
        df.push(+Math.log10(Math.max(Math.abs(g.fw - g.true_), 1e-17)).toFixed(2));
        dc.push(+Math.log10(Math.max(Math.abs(g.ce - g.true_), 1e-17)).toFixed(2));
        fl.push(+Math.log10(g.mfloor / grid[i]).toFixed(2));
      }
      // markers at the slider's h
      var idx = Math.round(-ctl.get("e") / 0.5);
      var mf = df.map(function (v, j) { return j === idx ? v : null; });
      var mc = dc.map(function (v, j) { return j === idx ? v : null; });
      if (chart) chart.destroy();
      chart = MVChart.create(chartBox, {
        type: "line", height: 290, labels: grid.map(function (h) { return h.toExponential(0); }), maxXTicks: 12,
        datasets: [
          { label: "forward |error| (O(h))", data: df, color: SILVER, fill: false, points: false },
          { label: "central |error| (O(h\u00B2))", data: dc, color: GOLD, fill: false, points: false },
          { label: "rounding floor u|f|/h", data: fl, color: GREY, fill: false, points: false, extra: { borderDash: [6, 4], hidden: !ctl.get("floor") } },
          { label: "your h (forward)", data: mf, color: WHITE, fill: false, points: true, extra: { pointRadius: 5 } },
          { label: "your h (central)", data: mc, color: LGOLD, fill: false, points: true, extra: { pointRadius: 5 } }
        ],
        yTitle: "log\u2081\u2080 |error|", xTitle: "h", beginZero: false
      });
      var h = Math.pow(10, ctl.get("e"));
      var lead = fn === "sin"
        ? "leading terms: forward \\(\\approx \\tfrac{h}{2}\\sin 1 = \\) " + MVU.fmt(h / 2 * Math.sin(1), 5) + ", central \\(\\approx \\tfrac{h^2}{6}\\cos 1 = \\) " + MVU.fmt(h * h / 6 * Math.cos(1), 6)
        : "central is EXACT on quadratics (the \\(\\pm h^2\\) curvature errors cancel); forward carries the \\(\\tfrac{h}{2}f''\\) skew";
      ro.set("\\(h = 10^{" + MVU.fmt(ctl.get("e"), 2) + "} = " + h.toExponential(1) + "\\)" +
        "<br>forward: <b>" + MVU.fmt(ev.fw, 8) + "</b> (error " + (ev.fw - ev.true_ >= 0 ? "+" : "") + MVU.fmt(ev.fw - ev.true_, 6) + ") &nbsp;·&nbsp; central: <b>" + MVU.fmt(ev.ce, 8) + "</b> (error " + (ev.ce - ev.true_ >= 0 ? "+" : "") + MVU.fmt(ev.ce - ev.true_, 6) + ") &nbsp;·&nbsp; true \\(f' = \\) <b>" + MVU.fmt(ev.true_, 6) + "</b>" +
        "<br>" + lead + " &nbsp;·&nbsp; optimal \\(h\\): \\(\\sqrt{u} \\approx 1.5\\times10^{-8}\\) (forward), \\(u^{1/3} \\approx 6\\times10^{-6}\\) (central)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("fn", "sin"); ctl.set("e", -1); ctl.set("floor", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(h = 0.1\\): central gives \\(0.5394\\) versus true \\(\\cos 1 = 0.5403\\) — error \\(-0.0009\\), exactly the promised \\(\\tfrac{h^2}{6}\\cos 1\\); the forward difference is 40\u00D7 worse for the same two evaluations. Slide \\(h\\) down: both errors fall along their promised slopes (\\(-1\\) and \\(-2\\) per decade) until they hit the dashed rounding floor \\(u|f|/h\\) and RISE again — below \\(h \\approx 10^{-8}\\) you subtract nearly equal floats and divide noise by tiny \\(h\\). The optimum sits where the arms cross (\\(u^{1/3}\\) for central), never at the smallest representable step. Switch to \\(x^2\\): central is exactly 2 — its symmetry kills the quadratic's entire truncation error.");
  });

  /* ============ numerical integration: rectangle -> trapezoid -> Simpson ============ */
  MathVerseViz.register("mv-num-integration", function (host) {
    head(host, "chart", "Quadrature ladder: rectangles, trapezoids, parabolas",
      "\\(\\int_0^1 x^2 dx = 1/3\\). Slide the panel count \\(n\\) and pick the rule: watch the error fall by 2, 4 or 16 per halving — Simpson is exact on quadratics.");
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "panels n (even)", min: 2, max: 32, step: 2, value: 4 },
      { id: "met", type: "select", label: "draw rule", options: [
        ["l", "left rectangles"], ["m", "midpoint rectangles"], ["t", "trapezoids"], ["s", "Simpson parabolas"]], value: "l" },
      { id: "exact", type: "checkbox", label: "shade true area", value: true }
    ]);
    var cv = MV2D(host, { view: { x0: -0.06, x1: 1.12, y0: -0.1, y1: 1.2 }, height: 300 });
    var chartBox = document.createElement("div");
    host.appendChild(chartBox);
    var chart = null;
    var ro = MVUI.readout(host);
    var f = function (x) { return x * x; };
    function left(n) { var h = 1 / n, s = 0; for (var i = 0; i < n; i++) s += f(i * h); return h * s; }
    function mid(n) { var h = 1 / n, s = 0; for (var i = 0; i < n; i++) s += f((i + 0.5) * h); return h * s; }
    function trap(n) { var h = 1 / n, s = (f(0) + f(1)) / 2; for (var i = 1; i < n; i++) s += f(i * h); return h * s; }
    function simp(n) {
      var h = 1 / n, s = f(0) + f(1);
      for (var i = 1; i < n; i++) s += f(i * h) * (i % 2 ? 4 : 2);
      return h / 3 * s;
    }
    function draw() {
      var n = Math.round(ctl.get("n")), met = ctl.get("met"), h = 1 / n;
      cv.clear(); cv.axes(0.25, 0.25);
      if (ctl.get("exact")) {
        cv.ctx.beginPath();
        cv.ctx.moveTo(cv.X(0), cv.Y(0));
        for (var x = 0; x <= 1.0001; x += 0.005) cv.ctx.lineTo(cv.X(x), cv.Y(f(x)));
        cv.ctx.lineTo(cv.X(1), cv.Y(0));
        cv.ctx.closePath();
        cv.ctx.fillStyle = MVU.rgba(SILVER, 0.16); cv.ctx.fill();
      }
      cv.plot(f, GOLD, 2.8);
      var i, x0, x1, y0, y1, ym;
      if (met === "l" || met === "m") {
        for (i = 0; i < n; i++) {
          x0 = i * h; x1 = (i + 1) * h;
          y0 = met === "l" ? f(x0) : f((x0 + x1) / 2);
          cv.ctx.strokeStyle = MVU.rgba(LGOLD, 0.9); cv.ctx.lineWidth = 1.2;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.22);
          cv.ctx.beginPath();
          cv.ctx.moveTo(cv.X(x0), cv.Y(0)); cv.ctx.lineTo(cv.X(x0), cv.Y(y0));
          cv.ctx.lineTo(cv.X(x1), cv.Y(y0)); cv.ctx.lineTo(cv.X(x1), cv.Y(0));
          cv.ctx.closePath(); cv.ctx.fill(); cv.ctx.stroke();
        }
      } else if (met === "t") {
        for (i = 0; i < n; i++) {
          x0 = i * h; x1 = (i + 1) * h; y0 = f(x0); y1 = f(x1);
          cv.ctx.strokeStyle = MVU.rgba(LGOLD, 0.9); cv.ctx.lineWidth = 1.2;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.18);
          cv.ctx.beginPath();
          cv.ctx.moveTo(cv.X(x0), cv.Y(0)); cv.ctx.lineTo(cv.X(x0), cv.Y(y0));
          cv.ctx.lineTo(cv.X(x1), cv.Y(y1)); cv.ctx.lineTo(cv.X(x1), cv.Y(0));
          cv.ctx.closePath(); cv.ctx.fill(); cv.ctx.stroke();
        }
      } else {
        for (i = 0; i < n; i += 2) {
          x0 = i * h; x1 = (i + 2) * h; xm = (x0 + x1) / 2;
          y0 = f(x0); y1 = f(x1); ym = f(xm);
          // quadratic through the triple (Lagrange coefficients)
          var den0 = (x0 - xm) * (x0 - x1), denm = (xm - x0) * (xm - x1), den1 = (x1 - x0) * (x1 - xm);
          var A2 = y0 / den0 + ym / denm + y1 / den1;
          var B2 = -(y0 * (xm + x1) / den0 + ym * (x0 + x1) / denm + y1 * (x0 + xm) / den1);
          var C2 = ym - A2 * xm * xm - B2 * xm;
          cv.ctx.strokeStyle = MVU.rgba(LGOLD, 0.95); cv.ctx.lineWidth = 1.6;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.14);
          cv.ctx.beginPath();
          cv.ctx.moveTo(cv.X(x0), cv.Y(0));
          for (var x3 = x0; x3 <= x1 + 1e-9; x3 += (x1 - x0) / 24) cv.ctx.lineTo(cv.X(x3), cv.Y(A2 * x3 * x3 + B2 * x3 + C2));
          cv.ctx.lineTo(cv.X(x1), cv.Y(0));
          cv.ctx.closePath(); cv.ctx.fill();
          cv.ctx.beginPath();
          for (var x4 = x0; x4 <= x1 + 1e-9; x4 += (x1 - x0) / 24) {
            var px2 = cv.X(x4), py2 = cv.Y(A2 * x4 * x4 + B2 * x4 + C2);
            if (x4 <= x0 + 1e-9) cv.ctx.moveTo(px2, py2); else cv.ctx.lineTo(px2, py2);
          }
          cv.ctx.stroke();
          cv.line(x0, y0, x0, 0, MVU.rgba(LGOLD, 0.5), 1);
          cv.line(xm, ym, xm, 0, MVU.rgba(LGOLD, 0.5), 1);
          cv.line(x1, y1, x1, 0, MVU.rgba(LGOLD, 0.5), 1);
        }
      }
      var L = left(n), M2 = mid(n), T = trap(n), Sp = simp(n), EX = 1 / 3;
      if (chart) chart.destroy();
      chart = MVChart.create(chartBox, {
        type: "bar", height: 250, labels: ["left", "midpoint", "trapezoid", "Simpson"], maxXTicks: 6,
        datasets: [
          { label: "estimate at n = " + n, data: [+L.toFixed(6), +M2.toFixed(6), +T.toFixed(6), +Sp.toFixed(6)], color: GOLD, fillA: 0.6 },
          { label: "exact 1/3", data: [EX, EX, EX, EX], color: SILVER, fill: false, points: false, extra: { type: "line", borderDash: [6, 4] } }
        ],
        yTitle: "estimate", xTitle: "rule", beginZero: true
      });
      ro.set("\\(n = \\) <b>" + n + "</b>, \\(h = \\) " + MVU.fmt(h, 4) + " &nbsp;·&nbsp; left <b>" + MVU.fmt(L, 6) + "</b> (err " + MVU.fmt(Math.abs(L - EX), 5) + ") &nbsp;·&nbsp; midpoint <b>" + MVU.fmt(M2, 6) + "</b> (err " + MVU.fmt(Math.abs(M2 - EX), 5) + ")" +
        "<br>trapezoid <b>" + MVU.fmt(T, 6) + "</b> (err " + MVU.fmt(Math.abs(T - EX), 5) + " = \\(h^2/6\\)) &nbsp;·&nbsp; Simpson <b>" + MVU.fmt(Sp, 6) + "</b> (err " + MVU.fmt(Math.abs(Sp - EX), 6) + ") &nbsp;·&nbsp; exact \\(1/3 = \\) <b>0.333333</b>" +
        "<br>halving \\(h\\) divides error by 2 (left), 4 (midpoint/trapezoid \\(\\text{O}(h^2)\\)), or 16 (Simpson \\(\\text{O}(h^4)\\) — exact on quadratics, any \\(n\\))");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("n", 4); ctl.set("met", "l"); ctl.set("exact", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(n = 4\\) the content's numbers appear exactly: left \\(0.21875\\), midpoint \\(0.328125\\), trapezoid \\(0.34375\\) (error \\(0.01042 = h^2/6\\)), Simpson \\(0.333333\\) — EXACT, because a parabola through three points of a quadratic IS the quadratic. Double to \\(n = 8\\): trapezoid \\(0.34375 \\to 0.33594\\) (error \\(0.01042 \\to 0.00260\\), ÷4 — the \\(\\text{O}(h^2)\\) promise) while left only halves \\(0.21875 \\to 0.27344\\). Midpoint and trapezoid straddle the truth from opposite sides — their average (\\(0.33594\\)) is better than either. Simpson even integrates cubics exactly (the symmetric 4-weights cancel the cubic term): order \\(h^4\\) from samples you already had.");
  });

  /* ============ gradient descent: learning-rate window ============ */
  MathVerseViz.register("mv-num-optimize", function (host) {
    head(host, "target", "Gradient descent: the learning-rate window",
      "\\(f(x) = x^2 - 3x + 2\\) (minimum at 1.5, curvature \\(\\lambda = 2\\)). Each step multiplies the error by \\(|1 - \\eta\\lambda|\\): too small crawls, just right glides, too big oscillates out of the valley.");
    var ctl = MVUI.controls(host, [
      { id: "eta", type: "slider", label: "learning rate η", min: 0.01, max: 1.5, step: 0.01, value: 0.4 },
      { id: "x0", type: "slider", label: "start x\u2080", min: -0.5, max: 3.5, step: 0.1, value: 0 },
      { id: "k", type: "slider", label: "steps shown", min: 0, max: 12, step: 1, value: 6 }
    ]);
    var cv = MV2D(host, { view: { x0: -0.8, x1: 4.1, y0: -0.7, y1: 7.6 }, height: 330 });
    var ro = MVUI.readout(host);
    var f = function (x) { return x * x - 3 * x + 2; }, fp = function (x) { return 2 * x - 3; };
    function trace(eta, x0, steps) {
      var xs = [x0];
      for (var i = 0; i < steps; i++) xs.push(xs[i] - eta * fp(xs[i]));
      return xs;
    }
    function drawPath(xs, col, lw, dash) {
      cv.ctx.save();
      cv.ctx.strokeStyle = col; cv.ctx.lineWidth = lw || 1.8; cv.ctx.setLineDash(dash || []);
      cv.ctx.beginPath();
      for (var i = 0; i < xs.length; i++) {
        var px = cv.X(xs[i]), py = cv.Y(f(xs[i]));
        if (i === 0) cv.ctx.moveTo(px, py); else cv.ctx.lineTo(px, py);
      }
      cv.ctx.stroke();
      cv.ctx.restore();
      for (var j = 0; j < xs.length; j++) {
        if (isFinite(xs[j]) && xs[j] > -0.8 && xs[j] < 4.1) cv.point(xs[j], f(xs[j]), col, j === xs.length - 1 ? 5.5 : 3.2);
      }
    }
    function draw() {
      var eta = ctl.get("eta"), x0 = ctl.get("x0"), k = Math.round(ctl.get("k"));
      cv.clear(); cv.axes(1, 1);
      cv.plot(f, GOLD, 2.8);
      cv.line(-0.8, 0, 4.1, 0, MVU.rgba(GREY, 0.5), 1);
      var xstar = 1.5;
      cv.line(xstar, -0.5, xstar, 6.8, MVU.rgba(SILVER, 0.7), 1.5, [6, 4]);
      cv.text("minimum x* = 1.5", xstar + 0.06, 6.45, SILVER, 11);
      // ghost comparison traces
      drawPath(trace(0.01, 0, 12), MVU.rgba(SILVER, 0.6), 1.2, [3, 4]);
      drawPath(trace(1.1, 0, 12).map(function (v) { return MVU.clamp(v, -0.8, 4.1); }), MVU.rgba(CRIMSON, 0.55), 1.2, [3, 4]);
      drawPath(trace(0.5, 0, 2), MVU.rgba(JADE, 0.7), 1.4, [3, 4]);
      // main trace
      var xs = trace(eta, x0, k);
      drawPath(xs, LGOLD, 2.2);
      cv.point(x0, f(x0), WHITE, 5);
      cv.text("ghosts: \u03B7=0.01 crawls, \u03B7=1.1 diverges, \u03B7=0.5 lands in one step", 0.1, 7.1, GREY, 10);
      var factor = Math.abs(1 - eta * 2);
      var verdict = factor < 0.999
        ? "<span style='color:" + JADE + "'>converges (factor " + MVU.fmt(factor, 3) + ")" + (factor === 0 ? " — lands on x* in ONE step" : "") + "</span>"
        : Math.abs(factor - 1) < 0.001
          ? "<span style='color:" + LGOLD + "'>boundary: |1\u2212\u03B7\u03BB| = 1 — error flips sign forever, never shrinks</span>"
          : "<span style='color:" + CRIMSON + "'>diverges by oscillation (factor " + MVU.fmt(factor, 3) + " > 1)</span>";
      var seqTxt = xs.slice(0, 7).map(function (v) { return MVU.fmt(v, 4); }).join(" \u2192 ") + (xs.length > 7 ? " \u2192 …" : "");
      ro.set("\\(\\eta = \\) <b>" + MVU.fmt(eta, 2) + "</b>, \\(\\lambda = 2\\) &nbsp;·&nbsp; contraction \\(|1 - \\eta\\lambda| = \\) <b>" + MVU.fmt(factor, 3) + "</b> — stability window \\(0 < \\eta < 2/\\lambda = 1\\)" +
        "<br>iterates from \\(x_0 = " + MVU.fmt(x0, 1) + "\\): <b>" + seqTxt + "</b>" +
        "<br>" + verdict + " &nbsp;·&nbsp; content run \\(\\eta = 0.4\\): 0 \u2192 1.2 \u2192 1.44 \u2192 1.488 \u2192 1.4976 (error ÷5 per step)" +
        "<br><span style='color:" + LGOLD + "'>AI readout:</span> training a network is this loop with \\(\\lambda\\) = the top Hessian eigenvalue — \\(\\eta > 2/\\lambda\\) is the exploding-loss regime; schedules decay \\(\\eta\\) as curvature effects accumulate");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("eta", 0.4); ctl.set("x0", 0); ctl.set("k", 6); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(\\eta = 0.4\\) the gold points march \\(0 \\to 1.2 \\to 1.44 \\to 1.488 \\to 1.4976\\) — each step cuts the distance to 1.5 by factor \\(1 - 0.8 = 0.2\\), calm and monotone. \\(\\eta = 0.5\\) is the bullseye: factor 0, one step lands on the minimum. Push past the window (\\(\\eta = 1.1\\), crimson ghost): every step OVERSHOOTS the valley and lands higher on the far slope — divergence by oscillation, the \\(\\eta > 2/\\lambda\\) regime made visible. And \\(\\eta = 0.01\\) (silver ghost) crawls for hundreds of steps. The same inequality governs neural training at million-parameter scale — momentum and schedules (Topic 07) are all ways of respecting this window.");
  });
})();
