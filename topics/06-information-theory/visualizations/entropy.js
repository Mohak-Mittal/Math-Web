/* MathVerse — T06 visualizations: entropy.js
   Modules: mv-it-intro, mv-it-uncertainty, mv-it-surprise, mv-entropy-coin,
            mv-joint-grid, mv-cross-entropy, mv-kl-jsd, mv-mi-channel, mv-cmi-xor */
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
  function log2(x) { return Math.log(x) / Math.LN2; }
  function ent(p) { return p <= 0 ? 0 : -p * log2(p); }
  function H2(p) { return ent(p) + ent(1 - p); }
  function H(probs) { var s = 0; for (var i = 0; i < probs.length; i++) s += ent(probs[i]); return s; }
  function XENT(truth, model) {
    var s = 0;
    for (var i = 0; i < truth.length; i++) if (truth[i] > 0) s += truth[i] * (model[i] > 0 ? -log2(model[i]) : Infinity);
    return s;
  }
  function KL(p, q) {
    var s = 0;
    for (var i = 0; i < p.length; i++) {
      if (p[i] > 0) { if (q[i] <= 0) return Infinity; s += p[i] * log2(p[i] / q[i]); }
    }
    return s;
  }
  function JSD(p, q) {
    var m = p.map(function (v, i) { return (v + q[i]) / 2; });
    return 0.5 * KL(p, m) + 0.5 * KL(q, m);
  }
  function fmtBits(v, dec) {
    if (!isFinite(v)) return "\u221e";
    return MVU.fmt(v, dec === undefined ? 3 : dec);
  }

  /* ============ 4-symbol source: surprise per symbol ============ */
  MathVerseViz.register("mv-it-intro", function (host) {
    head(host, "spark", "Information as surprise: a 4-symbol source", "Set the four outcome weights — each symbol gets a price tag of \\( -\\log_2 p \\) bits, and the average is entropy.");
    var ctl = MVUI.controls(host, [
      { id: "w1", type: "slider", label: "weight A", min: 0, max: 10, step: 1, value: 4 },
      { id: "w2", type: "slider", label: "weight B", min: 0, max: 10, step: 1, value: 3 },
      { id: "w3", type: "slider", label: "weight C", min: 0, max: 10, step: 1, value: 2 },
      { id: "w4", type: "slider", label: "weight D", min: 0, max: 10, step: 1, value: 1 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var w = [1, 2, 3, 4].map(function (k) { return ctl.get("w" + k); });
      var S = w.reduce(function (a, b) { return a + b; }, 0);
      var p = w.map(function (v) { return S > 0 ? v / S : 0.25; });
      var sur = p.map(function (v) { return v > 0 ? Math.min(-log2(v), 8) : 8; });
      var Hv = H(p);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300,
        labels: ["A", "B", "C", "D"],
        datasets: [
          { label: "probability p", data: p.map(function (v) { return +v.toFixed(3); }), color: "#d4af37", fillA: 0.6 },
          { label: "surprise \\( -\\log_2 p \\) (bits)", data: sur.map(function (v) { return +v.toFixed(3); }), color: "#e0635e", fillA: 0.6 }
        ],
        yTitle: "probability / bits", beginZero: true, xTitle: "symbol"
      });
      ro.set(
        "\\(H = \\sum p \\cdot (-\\log_2 p) = \\) <b>" + fmtBits(Hv) + "</b> bits &nbsp;·&nbsp; " +
        "A: p = " + MVU.fmt(p[0], 2) + ", " + fmtBits(p[0] > 0 ? -log2(p[0]) : Infinity) + " bits &nbsp;|&nbsp; " +
        "B: p = " + MVU.fmt(p[1], 2) + ", " + fmtBits(p[1] > 0 ? -log2(p[1]) : Infinity) + " bits &nbsp;|&nbsp; " +
        "C: p = " + MVU.fmt(p[2], 2) + ", " + fmtBits(p[2] > 0 ? -log2(p[2]) : Infinity) + " bits &nbsp;|&nbsp; " +
        "D: p = " + MVU.fmt(p[3], 2) + ", " + fmtBits(p[3] > 0 ? -log2(p[3]) : Infinity) + " bits"
      );
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { [1, 2, 3, 4].forEach(function (k) { ctl.set("w" + k, [4, 3, 2, 1][k - 1]); }); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the common symbol is cheap (small surprise) and the rare one expensive — but rare symbols rarely happen, so the average \\( H \\) stays modest. Flatten all weights: every price is 2 bits and \\( H = \\log_2 4 = 2 \\), the uniform ceiling. Push one weight to 0: its price soars (clipped at 8 on the chart) but it contributes nothing to the average — you are never surprised by something that never happens.");
  });

  /* ============ log2 N uncertainty explorer ============ */
  MathVerseViz.register("mv-it-uncertainty", function (host) {
    head(host, "target", "Counting uncertainty: \\( \\log_2 N \\) and twenty questions", "Pick how many equally likely outcomes there are — the curve reads off the bits and the yes/no questions needed.");
    var cv = MV2D(host, { view: { x0: 0, x1: 64, y0: -0.6, y1: 6.6 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "outcomes N", min: 1, max: 64, step: 1, value: 6 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Coin (2)", onClick: function () { ctl.set("n", 2); draw(); } },
        { label: "Die (6)", onClick: function () { ctl.set("n", 6); draw(); } },
        { label: "Cards (52)", onClick: function () { ctl.set("n", 52); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      var n = Math.round(ctl.get("n"));
      cv.clear(); cv.axes(8, 1);
      cv.plot(function (x) { return x >= 1 ? log2(x) : NaN; }, "#e0635e", 2.6, [], 1, 64);
      var u = log2(n);
      cv.line(n, 0, n, u, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.line(0, u, n, u, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.point(n, u, "#d4af37", 6);
      cv.text("2^k doubling line: log2(N)", 33, 5.6, "#8a867d", 12);
      var q = Math.ceil(u);
      ro.set("\\(\\log_2 " + n + " = \\) <b>" + MVU.fmt(u, 3) + "</b> bits &nbsp;·&nbsp; balanced yes/no questions needed: <b>" + q + "</b> &nbsp;·&nbsp; \\(2^{" + q + "} = " + Math.pow(2, q) + "\\) distinguishes enough cases" + (u !== Math.floor(u) ? " (fractional: an average, not a per-message count)" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("n", 6); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the curve is a staircase of halvings — every doubling of N adds exactly 1 bit (coin 1, four outcomes 2, eight outcomes 3). Fractional readings like \\( \\log_2 6 \\approx 2.585 \\) are honest averages: over many die rolls the surprise per roll is 2.585 bits, and real coders realize the fraction over blocks. Twenty balanced questions reach \\( 2^{20} \\approx 1{,}048{,}576 \\) options.");
  });

  /* ============ self-information curve ============ */
  MathVerseViz.register("mv-it-surprise", function (host) {
    head(host, "zap", "The self-information curve \\( I(p) = -\\log_2 p \\)", "Slide the event probability — the curve prices it in bits; presets show a coin, a die face and a rare event.");
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 4.4 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "p", type: "slider", label: "probability p", min: 0.01, max: 1, step: 0.005, value: 0.5 },
      { id: "btns", type: "buttons", buttons: [
        { label: "coin 0.5", onClick: function () { ctl.set("p", 0.5); draw(); } },
        { label: "die face 1/6", onClick: function () { ctl.set("p", 1 / 6); draw(); } },
        { label: "rare 0.01", onClick: function () { ctl.set("p", 0.01); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      var p = ctl.get("p");
      cv.clear(); cv.axes(0.2, 1);
      cv.plot(function (x) { return x > 0 ? Math.min(-log2(x), 4.4) : NaN; }, "#e0635e", 2.6, [], 0.004, 1);
      var I = -log2(p);
      cv.line(p, 0, p, I, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.line(0, I, p, I, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.point(p, I, "#d4af37", 6);
      cv.text("p = 1: 0 bits (no news)", 0.3, 0.18, "#8a867d", 12);
      ro.set("\\(I = -\\log_2 " + MVU.fmt(p, 3) + " = \\) <b>" + MVU.fmt(I, 3) + "</b> bits &nbsp;·&nbsp; in nats: \\( -\\ln p \\) = " + MVU.fmt(-Math.log(p), 3) + " &nbsp;·&nbsp; " +
        (p === 1 ? "certainty teaches nothing" : "halve p and this rises by exactly 1 bit"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("p", 0.5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the curve dives to exactly 0 at \\( p = 1 \\) and explodes near \\( p = 0 \\) — likely events are not news, impossible-to-likely surprises are priceless. Every step down by half in probability (1/2 → 1/4 → 1/8) climbs exactly one bit: the logarithm is the measure of halvings, which is why independent surprises simply add.");
  });

  /* ============ entropy of a coin: the hump ============ */
  MathVerseViz.register("mv-entropy-coin", function (host) {
    head(host, "chart", "Coin entropy \\( H(p) \\): the concave one-bit hump", "Slide the heads probability — watch each \\( -p\\log_2 p \\) term and the total update live.");
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1.15 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "p", type: "slider", label: "P(heads)", min: 0, max: 1, step: 0.01, value: 0.8 },
      { id: "btns", type: "buttons", buttons: [
        { label: "fair 0.5", onClick: function () { ctl.set("p", 0.5); draw(); } },
        { label: "biased 0.8", onClick: function () { ctl.set("p", 0.8); draw(); } },
        { label: "almost sure 0.99", onClick: function () { ctl.set("p", 0.99); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      var p = ctl.get("p");
      cv.clear(); cv.axes(0.2, 0.25);
      cv.line(0, 1, 1, 1, MVU.rgba("#a8a49b", 0.5), 1.4, [4, 4]);
      cv.text("uniform ceiling: 1 bit", 0.04, 1.06, "#a8a49b", 12);
      cv.plot(function (x) { return H2(x); }, "#e0635e", 2.6, [], 0, 1);
      var a = ent(p), b = ent(1 - p);
      cv.line(p, 0, p, a + b, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.point(p, a + b, "#d4af37", 6);
      ro.set("\\(H(p) = -p\\log_2 p - (1-p)\\log_2(1-p)\\)<br>" +
        "term 1: \\( -" + MVU.fmt(p, 2) + " \\cdot \\log_2 " + MVU.fmt(p, 2) + " = " + MVU.fmt(a, 4) + "\\) &nbsp;·&nbsp; " +
        "term 2: \\( -" + MVU.fmt(1 - p, 2) + " \\cdot \\log_2 " + MVU.fmt(1 - p, 2) + " = " + MVU.fmt(b, 4) + "\\)<br>" +
        "<b>\\( H = " + MVU.fmt(a + b, 4) + "\\)</b> bits &nbsp;·&nbsp; gap below the 1-bit ceiling: <b>" + MVU.fmt(1 - a - b, 3) + "</b>" +
        (Math.abs(p - 0.5) < 1e-9 ? " — at the peak: fair coin, maximal uncertainty" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("p", 0.8); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the hump peaks at \\( p = 0.5 \\) with exactly 1 bit and falls to 0 at both certainties. At \\( p = 0.8 \\) the rare tail pays \\( 0.2 \\times 2.322 = 0.464 \\) — more than the common head (0.258) — yet the total, 0.722 bits, still loses to the fair coin: skew always costs entropy. The curve is concave: mixing two distributions moves you up-slope.");
  });

  /* ============ joint table: H(X), H(Y), H(X,Y), H(X|Y), I ============ */
  MathVerseViz.register("mv-joint-grid", function (host) {
    head(host, "layers", "Joint table: \\( H(X), H(Y), H(X,Y), H(X\\mid Y), I(X;Y) \\)", "Edit the four joint cells — every quantity updates live; independence shows itself as I = 0.");
    var stage = document.createElement("div");
    stage.style.cssText = "padding:16px;overflow-x:auto";
    host.appendChild(stage);
    var P = [[0.4, 0.1], [0.1, 0.4]]; // P(X=x, Y=y)
    var ro = MVUI.readout(host);
    function entOf(probs) { return H(probs); }
    function render() {
      var px = [P[0][0] + P[0][1], P[1][0] + P[1][1]];
      var py = [P[0][0] + P[1][0], P[0][1] + P[1][1]];
      var tot = px[0] + px[1];
      var flat = [P[0][0], P[0][1], P[1][0], P[1][1]];
      var hXY = entOf(flat), hX = entOf(px), hY = entOf(py);
      var hXgY = hXY - hY, hYgX = hXY - hX;
      var mi = hX + hY - hXY;
      var ok = Math.abs(tot - 1) < 0.001;
      var h = "<table style='border-collapse:collapse;font-family:var(--font-mono);font-size:0.92rem'><tr>" +
        "<td style='padding:6px 12px;color:var(--tx-3)'>P(X, Y)</td><td style='padding:6px 12px;color:#e2c25c;font-weight:700'>Y = 1</td><td style='padding:6px 12px;color:#e2c25c;font-weight:700'>Y = 2</td><td style='padding:6px 12px;color:#e8c96a;font-weight:700'>\\u03a3 \\u2192 P(X)</td></tr>";
      for (var x = 0; x < 2; x++) {
        h += "<tr><td style='padding:6px 12px;color:#d4af37;font-weight:700'>X = " + (x + 1) + "</td>";
        for (var y = 0; y < 2; y++) {
          h += "<td style='padding:4px'><input type='text' value='" + P[x][y] + "' data-x='" + x + "' data-y='" + y + "' style='width:72px;background:var(--bg-input);border:1px solid var(--line);color:var(--tx-1);font-family:var(--font-mono);text-align:center;padding:6px;border-radius:6px'></td>";
        }
        h += "<td style='padding:6px 12px;color:#e8c96a'>" + MVU.fmt(px[x], 3) + "</td></tr>";
      }
      h += "<tr><td style='padding:6px 12px;color:#e8c96a;font-weight:700'>\\u03a3 \\u2192 P(Y)</td><td style='padding:6px 12px;color:#e8c96a'>" + MVU.fmt(py[0], 3) + "</td><td style='padding:6px 12px;color:#e8c96a'>" + MVU.fmt(py[1], 3) + "</td><td style='padding:6px 12px;color:#a8a49b;font-weight:700'>" + MVU.fmt(tot, 3) + (ok ? " \\u2713" : " \\u26a0 \\u2260 1") + "</td></tr></table>";
      stage.innerHTML = h;
      stage.querySelectorAll("input").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var v = MVU.num(inp.value);
          if (!isNaN(v) && v >= 0) P[+inp.dataset.x][+inp.dataset.y] = v;
          render();
        });
      });
      ro.set("\\(H(X) = \\) <b>" + MVU.fmt(hX, 3) + "</b> &nbsp;·&nbsp; \\(H(Y) = \\) <b>" + MVU.fmt(hY, 3) + "</b> &nbsp;·&nbsp; \\(H(X,Y) = \\) <b>" + MVU.fmt(hXY, 3) + "</b> &nbsp;·&nbsp; \\(H(X\\mid Y) = H(X,Y)-H(Y) = \\) <b>" + MVU.fmt(hXgY, 3) + "</b> &nbsp;·&nbsp; \\(H(Y\\mid X) = \\) <b>" + MVU.fmt(hYgX, 3) + "</b><br>" +
        "\\(I(X;Y) = H(X)+H(Y)-H(X,Y) = \\) <b style='color:#a8a49b'>" + MVU.fmt(mi, 3) + "</b> &nbsp;·&nbsp; independence check cell (1,1): product of margins = <b>" + MVU.fmt(px[0] * py[0], 3) + "</b> vs joint <b>" + MVU.fmt(P[0][0], 3) + "</b>" +
        (Math.abs(mi) < 0.005 ? " — independent: joint entropy equals the sum" : " — dependent: the pair saves " + MVU.fmt(mi, 3) + " bits"));
      MVU.renderMath(host);
    }
    var rst = document.createElement("div");
    rst.style.cssText = "padding:0 16px 12px";
    rst.innerHTML = "<button class='btn btn-ghost btn-sm'>" + MVU.icon("refresh", 13) + " Reset</button>";
    host.appendChild(rst);
    rst.querySelector("button").addEventListener("click", function () { P = [[0.4, 0.1], [0.1, 0.4]]; render(); });
    render();
    note(host, "<b>What to notice:</b> the default table (0.4, 0.1; 0.1, 0.4) has fair marginals (\\( H(X) = H(Y) = 1 \\)) but joint entropy only 1.722: the overlap \\( I(X;Y) = 0.278 \\) bits is visible coupling. Set all four cells to 0.25: \\( I = 0 \\) and \\( H(X,Y) = 2 \\) exactly. Make \\( Y = X \\) (diagonal 0.5, 0.5): \\( I = 1 \\) and \\( H(X \\mid Y) = 0 \\) — the pair is one variable in disguise.");
  });

  /* ============ cross-entropy of a 3-class prediction ============ */
  MathVerseViz.register("mv-cross-entropy", function (host) {
    head(host, "target", "Cross-entropy of a classifier prediction", "One-hot truth, editable model probabilities — the loss is \\( -\\log_2 q \\) of the true class, shown next to the entropy floor.");
    var ctl = MVUI.controls(host, [
      { id: "q1", type: "slider", label: "q class 1", min: 0, max: 1, step: 0.01, value: 0.7 },
      { id: "q2", type: "slider", label: "q class 2", min: 0, max: 1, step: 0.01, value: 0.2 },
      { id: "q3", type: "slider", label: "q class 3", min: 0, max: 1, step: 0.01, value: 0.1 },
      { id: "cls", type: "select", label: "true class", options: [["1", "class 1"], ["2", "class 2"], ["3", "class 3"]], value: "1" },
      { id: "btns", type: "buttons", buttons: [{ label: "Confident right", onClick: function () { [1, 2, 3].forEach(function (k, i) { ctl.set("q" + k, [0.9, 0.05, 0.05][i]); }); draw(); } }, { label: "Confident wrong", onClick: function () { [1, 2, 3].forEach(function (k, i) { ctl.set("q" + k, [0.05, 0.9, 0.05][i]); }); draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var q = [ctl.get("q1"), ctl.get("q2"), ctl.get("q3")];
      var S = q.reduce(function (a, b) { return a + b; }, 0);
      var qn = q.map(function (v) { return S > 0 ? v / S : 1 / 3; });
      var c = parseInt(ctl.get("cls"), 10) - 1;
      var p = [0, 0, 0]; p[c] = 1;
      var loss = XENT(p, qn);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: ["class 1", "class 2", "class 3"],
        datasets: [
          { label: "model q(x)", data: qn.map(function (v) { return +v.toFixed(3); }), color: "#d4af37", fillA: 0.6 },
          { label: "truth p(x)", data: p, color: "#e8c96a", fillA: 0.85 }
        ],
        yTitle: "probability", beginZero: true, xTitle: "class"
      });
      ro.set("normalized q = (" + qn.map(function (v) { return MVU.fmt(v, 2); }).join(", ") + ") &nbsp;·&nbsp; \\(H(p, q) = -\\log_2 q(\\text{class " + (c + 1) + "}) = \\) <b>" + fmtBits(loss) + "</b> bits &nbsp;·&nbsp; \\(H(p) = 0\\) (one-hot), so the loss is pure \\(\\operatorname{KL}(p \\| q)\\)" +
        (S > 0 && Math.abs(S - 1) > 0.01 ? " &nbsp;·&nbsp; note: raw sliders summed to " + MVU.fmt(S, 2) + " — auto-normalized" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("q1", 0.7); ctl.set("q2", 0.2); ctl.set("q3", 0.1); ctl.set("cls", "1"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> with a one-hot truth the loss collapses to \\( -\\log_2 q \\) of the true class — the model pays for its surprise about reality. Slide q(true class) down to 0.01 and watch the loss explode past 6 bits: confident errors are punished brutally, which is exactly the training signal classifiers need. Pick Confident right (0.9): the loss drops to \\( -\\log_2 0.9 \\approx 0.152 \\) bits.");
  });

  /* ============ KL and JSD between two distributions ============ */
  MathVerseViz.register("mv-kl-jsd", function (host) {
    head(host, "chart", "KL and JSD between two distributions", "Set p with the sliders, choose a base for q, then morph q toward p — watch both divergences collapse to 0.");
    var ctl = MVUI.controls(host, [
      { id: "p1", type: "slider", label: "p1", min: 0, max: 10, step: 1, value: 5 },
      { id: "p2", type: "slider", label: "p2", min: 0, max: 10, step: 1, value: 3 },
      { id: "p3", type: "slider", label: "p3", min: 0, max: 10, step: 1, value: 1 },
      { id: "p4", type: "slider", label: "p4", min: 0, max: 10, step: 1, value: 1 },
      { id: "base", type: "select", label: "q base", options: [
        ["u", "uniform (0.25 each)"], ["sk", "spike [0.7, 0.1, 0.1, 0.1]"], ["rv", "shifted [0.1, 0.4, 0.4, 0.1]"]], value: "u" },
      { id: "t", type: "slider", label: "morph q \\u2192 p", min: 0, max: 1, step: 0.05, value: 0 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    var BASES = {
      u: [0.25, 0.25, 0.25, 0.25],
      sk: [0.7, 0.1, 0.1, 0.1],
      rv: [0.1, 0.4, 0.4, 0.1]
    };
    function draw() {
      var w = [1, 2, 3, 4].map(function (k) { return ctl.get("p" + k); });
      var S = w.reduce(function (a, b) { return a + b; }, 0) || 1;
      var p = w.map(function (v) { return v / S; });
      var q0 = BASES[ctl.get("base")];
      var t = ctl.get("t");
      var q = q0.map(function (v, i) { return (1 - t) * v + t * p[i]; });
      var m = p.map(function (v, i) { return (v + q[i]) / 2; });
      var klPQ = KL(p, q), klQP = KL(q, p), jsd = JSD(p, q);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: ["1", "2", "3", "4"],
        datasets: [
          { label: "p", data: p.map(function (v) { return +v.toFixed(3); }), color: "#d4af37", fillA: 0.6 },
          { label: "q", data: q.map(function (v) { return +v.toFixed(3); }), color: "#e0635e", fillA: 0.6 },
          { label: "midpoint m", data: m.map(function (v) { return +v.toFixed(3); }), color: "#e2c25c", fillA: 0.35 }
        ],
        yTitle: "probability", beginZero: true, xTitle: "outcome"
      });
      ro.set("\\(H(p) = \\) <b>" + MVU.fmt(H(p), 3) + "</b> &nbsp;·&nbsp; \\(H(q) = \\) <b>" + MVU.fmt(H(q), 3) + "</b> &nbsp;·&nbsp; \\(\\operatorname{KL}(p\\|q) = \\) <b>" + fmtBits(klPQ) + "</b> &nbsp;·&nbsp; \\(\\operatorname{KL}(q\\|p) = \\) <b>" + fmtBits(klQP) + "</b> &nbsp;·&nbsp; <b style='color:#a8a49b'>JSD = " + MVU.fmt(jsd, 3) + "</b> bits" +
        (klPQ === Infinity ? " &nbsp;·&nbsp; \\u26a0 KL(p||q) = \\u221e: q is 0 where p is not" : "") +
        (t >= 0.999 ? " &nbsp;·&nbsp; q = p: both divergences are 0" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { [1, 2, 3, 4].forEach(function (k) { ctl.set("p" + k, [5, 3, 1, 1][k - 1]); }); ctl.set("base", "u"); ctl.set("t", 0); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at morph 0 the two KLs are usually DIFFERENT numbers — the asymmetry of \\( \\operatorname{KL} \\), visible in one view. The JSD is symmetric and capped: even disjoint-like extremes cannot pass 1 bit. Slide morph to 1 and both KLs and the JSD hit exactly 0 — \\( q = p \\) is the only zero point, the Gibbs inequality in action.");
  });

  /* ============ noisy channel: I = 1 - H(eta) ============ */
  MathVerseViz.register("mv-mi-channel", function (host) {
    head(host, "wave", "A noisy channel: \\( I(X;Y) = 1 - H(\\eta) \\)", "Set the bit-flip probability — the curve shows how much of each transmitted bit survives the noise.");
    var cv = MV2D(host, { view: { x0: 0, x1: 0.5, y0: 0, y1: 1.1 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "eta", type: "slider", label: "flip probability \\u03b7", min: 0, max: 0.5, step: 0.01, value: 0.1 },
      { id: "btns", type: "buttons", buttons: [
        { label: "clean 0", onClick: function () { ctl.set("eta", 0); draw(); } },
        { label: "noisy 0.1", onClick: function () { ctl.set("eta", 0.1); draw(); } },
        { label: "useless 0.5", onClick: function () { ctl.set("eta", 0.5); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      var e = ctl.get("eta");
      cv.clear(); cv.axes(0.1, 0.25);
      cv.plot(function (x) { return 1 - H2(x); }, "#e0635e", 2.6, [], 0, 0.5);
      var I = 1 - H2(e);
      cv.line(e, 0, e, I, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.point(e, I, "#d4af37", 6);
      cv.text("capacity of the binary symmetric channel", 0.015, 1.05, "#8a867d", 12);
      ro.set("\\(H(\\eta) = -\\eta\\log_2\\eta - (1-\\eta)\\log_2(1-\\eta) = \\) <b>" + MVU.fmt(H2(e), 4) + "</b> bits<br>\\(I(X;Y) = 1 - H(\\eta) = \\) <b>" + MVU.fmt(I, 4) + "</b> bits per use" +
        (e >= 0.5 - 1e-9 ? " — \\u03b7 = 0.5: output independent of input, zero information" : e === 0 ? " — perfect wire: every bit survives" : " — about " + MVU.fmt(I * 100, 0) + "% of each bit gets through"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("eta", 0.1); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\( \\eta = 0 \\) the channel carries a full bit; at \\( \\eta = 0.1 \\) noise eats \\( H(0.1) \\approx 0.469 \\) bits, leaving \\( 0.531 \\); at \\( \\eta = 0.5 \\) the output is a pure coin flip unrelated to the input — zero information. The channel's \\( I \\) is the mutual information between input and output, and maximizing it over inputs gives the capacity \\( 1 - H(\\eta) \\).");
  });

  /* ============ conditioning creates/destroys information: XOR ============ */
  MathVerseViz.register("mv-cmi-xor", function (host) {
    head(host, "graph", "Conditioning changes information: the XOR trick", "Switch between an XOR collider and a common cause — \\( I(X;Y) \\) and \\( I(X;Y \\mid Z) \\) swap roles.");
    var ctl = MVUI.controls(host, [
      { id: "mode", type: "select", label: "structure", options: [
        ["xor", "XOR collider: Z = X xor Y (X, Y independent)"],
        ["cc", "common cause: X = Y = Z (one shared bit)"]], value: "xor" }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function miXY(triples) {
      var hx = 0, hy = 0, hxy = 0;
      hx = entMarginal(triples, 0); hy = entMarginal(triples, 1); hxy = entJoint(triples, [0, 1]);
      return hx + hy - hxy;
    }
    function cmi(triples) {
      // I(X;Y|Z) = H(X,Z) + H(Y,Z) - H(Z) - H(X,Y,Z)
      var hxz = entJoint(triples, [0, 2]), hyz = entJoint(triples, [1, 2]);
      var hz = entMarginal(triples, 2), hxyz = entJoint(triples, [0, 1, 2]);
      return hxz + hyz - hz - hxyz;
    }
    function entMarginal(triples, idx) {
      var d = {};
      triples.forEach(function (t) { d[t[idx]] = (d[t[idx]] || 0) + t[3]; });
      return H(Object.keys(d).map(function (k) { return d[k]; }));
    }
    function entJoint(triples, idxs) {
      var d = {};
      triples.forEach(function (t) {
        var k = idxs.map(function (i) { return t[i]; }).join(",");
        d[k] = (d[k] || 0) + t[3];
      });
      return H(Object.keys(d).map(function (k) { return d[k]; }));
    }
    function draw() {
      var triples;
      if (ctl.get("mode") === "xor") {
        triples = [];
        [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { triples.push([x, y, x ^ y, 0.25]); }); });
      } else {
        triples = [[0, 0, 0, 0.5], [1, 1, 1, 0.5]];
      }
      var iXY = miXY(triples), iC = cmi(triples);
      var iXZ = entMarginal(triples, 0) + entMarginal(triples, 2) - entJoint(triples, [0, 2]);
      var iYZ = entMarginal(triples, 1) + entMarginal(triples, 2) - entJoint(triples, [1, 2]);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: ["I(X;Y)", "I(X;Y|Z)", "I(X;Z)", "I(Y;Z)"],
        datasets: [{ label: "bits", data: [iXY, iC, iXZ, iYZ].map(function (v) { return +MVU.fmt(v, 3); }), color: "#e0635e", fillA: 0.7 }],
        yTitle: "bits", beginZero: true
      });
      ro.set(ctl.get("mode") === "xor"
        ? "X, Y independent fair bits, Z = XOR: \\( I(X;Y) = 0 \\) but \\( I(X;Y \\mid Z) = 1 \\) — conditioning CREATED a bit of connection"
        : "X = Y = Z: \\( I(X;Y) = 1 \\) but \\( I(X;Y \\mid Z) = 0 \\) — conditioning explained it all away");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("mode", "xor"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> in the XOR mode \\( I(X;Y) = 0 \\) — two independent coins share nothing — yet \\( I(X;Y \\mid Z) = 1 \\): learning the XOR key makes each coin perfectly readable from the other, and conditioning CREATED information. Switch to the common cause: the pair is perfectly correlated, but once \\( Z \\) is known the connection vanishes — conditioning DESTROYED information. No fixed ordering exists between \\( I(X;Y) \\) and \\( I(X;Y \\mid Z) \\); this is the explaining-away and collider structure behind graphical models.");
  });

})();
