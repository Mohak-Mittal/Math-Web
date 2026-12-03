/* MathVerse — T09 visualizations: stochastic.js
   Modules: mv-stoch-intro, mv-stoch-taxonomy, mv-stoch-markov,
            mv-stoch-weather, mv-stoch-absorbing, mv-stoch-random-walk,
            mv-stoch-hmm, mv-stoch-poisson, mv-stoch-ml-apps          */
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
  /* Thomas algorithm for tridiagonal systems (used by gambler's ruin) */
  function thomas(a, b, c, d) {
    var n = b.length, cp = [], dp = [], i, m;
    cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0];
    for (i = 1; i < n; i++) {
      m = b[i] - a[i] * cp[i - 1];
      cp[i] = (i < n - 1) ? c[i] / m : 0;
      dp[i] = (d[i] - a[i] * dp[i - 1]) / m;
    }
    var x = new Array(n);
    x[n - 1] = dp[n - 1];
    for (i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1];
    return x;
  }

  /* ============ deterministic vs stochastic: same rule, two futures ============ */
  MathVerseViz.register("mv-stoch-intro", function (host) {
    head(host, "wave", "Deterministic vs stochastic: one rule, two futures",
      "Left: \\(x_{t+1}=0.5x_t+2\\) alone. Right: the same rule plus noise \\(\\epsilon_t\\) — slide σ and watch the ensemble breathe around the deterministic path.");
    var A = 0.5, B = 2, X0 = 0, T = 20;
    var ctl = MVUI.controls(host, [
      { id: "sig", type: "slider", label: "noise σ", min: 0, max: 1.5, step: 0.05, value: 0.5 },
      { id: "tr", type: "slider", label: "ensemble paths", min: 1, max: 30, step: 1, value: 12 },
      { id: "btns", type: "buttons", buttons: [{ label: "Resample noise", onClick: resample }] }
    ]);
    var cv = MV2D(host, { view: { x0: -1, x1: T + 1, y0: -0.8, y1: 6.8 }, height: 340 });
    var ro = MVUI.readout(host);
    var seed = 20260901, z = null;
    function gauss(r) {
      var u = Math.max(r(), 1e-12), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function resample() { seed = Math.floor(Math.random() * 1e9); buildZ(); draw(); }
    function buildZ() {
      var r = MVU.mulberry32(seed);
      z = [];
      for (var k = 0; k < 30; k++) { var row = []; for (var t = 0; t < T; t++) row.push(gauss(r)); z.push(row); }
    }
    function det() { var xs = [X0]; for (var t = 0; t < T; t++) xs.push(A * xs[t] + B); return xs; }
    function draw() {
      var sig = ctl.get("sig"), ntr = Math.round(ctl.get("tr"));
      cv.clear(); cv.axes(2, 1);
      var dx = det();
      // stochastic traces (thin silver) built from the SAME standard draws, scaled by σ
      var sum = 0, n = 0;
      var acc = [];
      for (var t0 = 0; t0 <= T; t0++) acc.push(0);
      for (var k = 0; k < ntr; k++) {
        var xs = [X0], x = X0;
        for (var t = 0; t < T; t++) { x = A * x + B + sig * z[k][t]; xs.push(x); acc[t + 1] += x; }
        sum += xs[T]; n++;
        cv.plot(function (t) { return xs[Math.max(0, Math.min(T, Math.round(t)))]; }, MVU.rgba(SILVER, 0.75), 1.4, [], 0, T);
        cv.point(T, xs[T], SILVER, 3);
      }
      // empirical ensemble mean (dashed light gold) rides the deterministic rule
      if (n > 1) {
        var mean = acc.map(function (v) { return v / n; });
        cv.plot(function (t) { return mean[Math.max(0, Math.min(T, Math.round(t)))]; }, LGOLD, 2.2, [7, 5], 0, T);
        cv.text("ensemble mean (dashed) \u2248 deterministic rule", 8.2, 2.4, LGOLD, 11);
      }
      // deterministic path (thick gold)
      cv.plot(function (t) { return dx[Math.max(0, Math.min(T, Math.round(t)))]; }, GOLD, 3.2, [], 0, T);
      cv.point(T, dx[T], GOLD, 6);
      cv.text("deterministic: x\u209C\u208A\u2081 = 0.5x\u209C + 2", 0.2, 5.9, GOLD, 12);
      cv.text("stochastic: + \u03B5\u209C (same draws, scaled by \u03C3)", 9.5, 5.9, SILVER, 12);
      cv.text("fixed point x = 4", 15.5, 4.35, "#b5b1a8", 11);
      var lrVar = sig * sig / (1 - A * A);
      ro.set("\\(\\sigma = \\) <b>" + MVU.fmt(sig, 2) + "</b> &nbsp;·&nbsp; deterministic reaches \\(x_{20} = \\) <b>" + MVU.fmt(dx[T], 3) + "</b> (fixed point 4)" +
        "<br>empirical ensemble mean at \\(t=20\\): <b>" + MVU.fmt(n ? sum / n : 0, 3) + "</b> — the MEAN follows the deterministic rule; noise only moves the spread" +
        "<br>theory: \\(\\text{Var}(X_t) \\to \\sigma^2/(1-a^2) = \\sigma^2/0.75 = \\) <b>" + MVU.fmt(lrVar, 3) + "</b> (finite, because \\(|a| = 0.5 < 1\\))");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("sig", 0.5); ctl.set("tr", 12); seed = 20260901; buildZ(); draw(); });
    buildZ(); draw();
    note(host, "<b>What to notice:</b> slide \\(\\sigma \\to 0\\): every silver path collapses onto the gold deterministic line. Raise it: paths scatter, yet the dashed ensemble mean still rides the deterministic rule — zero-mean noise shifts the SPREAD, never the center. With gain \\(|a| = 0.5 < 1\\) each shock dies by half per step, so variance settles at \\(\\sigma^2/(1-a^2)\\) instead of exploding. Set \\(\\sigma = 0\\) and resample: the deterministic future is one line; the stochastic future is a distribution over lines.");
  });

  /* ============ taxonomy: the 2x2 grid of time x state ============ */
  MathVerseViz.register("mv-stoch-taxonomy", function (host) {
    head(host, "layers", "The process zoo: 2×2 = time axis × state axis",
      "Four mini-traces, one per quadrant: does time tick or flow (rows), and does the state jump or glide (columns)? Pick a quadrant to enlarge it.");
    var ctl = MVUI.controls(host, [
      { id: "q", type: "select", label: "panel", options: [
        ["all", "All four (2×2 grid)"],
        ["q1", "Discrete time × discrete state"],
        ["q2", "Discrete time × continuous state"],
        ["q3", "Continuous time × discrete state"],
        ["q4", "Continuous time × continuous state"]], value: "all" },
      { id: "len", type: "slider", label: "trace length", min: 20, max: 200, step: 10, value: 60 },
      { id: "btns", type: "buttons", buttons: [{ label: "Resimulate", onClick: resample }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 420 });
    var ro = MVUI.readout(host);
    var seed = 90101;
    function resample() { seed = Math.floor(Math.random() * 1e9); draw(); }
    function traces() {
      var K = Math.round(ctl.get("len")), r = MVU.mulberry32(seed), out = {};
      var i, t;
      // q1: discrete time, discrete state — fair ±1 walk at integer steps
      var w = [0]; for (i = 0; i < K; i++) w.push(w[i] + (r() < 0.5 ? 1 : -1)); out.q1 = { v: w, tmax: K };
      // q2: discrete time, continuous state — AR(1), gain 0.9
      var a = [0]; for (i = 0; i < K; i++) { var u1 = Math.max(r(), 1e-12), u2 = r(); a.push(0.9 * a[i] + 0.25 * Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.2832 * u2)); } out.q2 = { v: a, tmax: K };
      // q3: continuous time, discrete state — queue with births rate 2, deaths rate 1.5
      var times = [0], vals = [0], n = 0, tt = 0;
      for (i = 0; i < 400 && tt < 12; i++) {
        var rate = 2 + (n > 0 ? 1.5 : 0);
        tt += -Math.log(Math.max(r(), 1e-12)) / rate;
        if (r() < 2 / rate) n++; else if (n > 0) n--;
        times.push(Math.min(tt, 12)); vals.push(n);
      }
      out.q3 = { v: vals, t: times, tmax: 12 };
      // q4: continuous time, continuous state — dX/dt = 3 - 0.5X + noise, Euler-Maruyama
      var sde = [0], x = 0, dt = 0.02, steps = Math.round(12 / dt);
      for (i = 0; i < steps; i++) { var g1 = Math.max(r(), 1e-12), g2 = r(); x += dt * (3 - 0.5 * x) + 0.18 * Math.sqrt(dt) * Math.sqrt(-2 * Math.log(g1)) * Math.cos(6.2832 * g2); sde.push(x); }
      out.q4 = { v: sde, tmax: 12 };
      return out;
    }
    function drawPanel(tr, px, py, pw, ph, title, sub) {
      var ctx = cv.ctx, i;
      ctx.strokeStyle = MVU.rgba(SILVER, 0.5); ctx.lineWidth = 1;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = GREY; ctx.font = "11px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText(title, px + 8, py + 16);
      ctx.fillStyle = MVU.rgba(GREY, 0.85);
      ctx.font = "10px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText(sub, px + 8, py + 30);
      var vmax = 1e-9;
      for (i = 0; i < tr.v.length; i++) vmax = Math.max(vmax, Math.abs(tr.v[i]));
      vmax = Math.max(vmax, 1);
      var xs = tr.t || null;
      function TX(i) { var tt = xs ? xs[Math.min(i, xs.length - 1)] : i / (tr.v.length - 1) * tr.tmax; return px + 6 + (tt / tr.tmax) * (pw - 12); }
      function TY(v) { return py + ph - 6 - (v / (vmax * 1.15)) * (ph - 40) - (ph - 40) * 0.42; }
      // zero level
      ctx.strokeStyle = MVU.rgba(GREY, 0.35);
      ctx.beginPath(); ctx.moveTo(px + 6, TY(0)); ctx.lineTo(px + pw - 6, TY(0)); ctx.stroke();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.beginPath();
      for (i = 0; i < tr.v.length; i++) {
        var X = TX(i), Y = TY(tr.v[i]);
        if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.stroke();
      if (tr.t) { // piecewise-constant (queue) or fine steps: draw horizontal shelves
        ctx.strokeStyle = MVU.rgba(GOLD, 0.9);
        for (i = 1; i < Math.min(tr.v.length, tr.t ? tr.t.length : 0); i++) {
          ctx.beginPath(); ctx.moveTo(TX(i - 1), TY(tr.v[i - 1])); ctx.lineTo(TX(i), TY(tr.v[i - 1])); ctx.stroke();
        }
      }
    }
    function draw() {
      cv.clear();
      var tr = traces(), q = ctl.get("q"), W = cv.wp, H = cv.hp, m = 14;
      if (q === "all") {
        var pw = (W - 3 * m) / 2, ph = (H - 3 * m) / 2;
        drawPanel(tr.q1, m, m, pw, ph, "discrete time × discrete state", "±1 walk at integer steps (jumps)");
        drawPanel(tr.q2, W - m - pw, m, pw, ph, "discrete time × continuous state", "AR(1): x\u209C\u208A\u2081 = 0.9x\u209C + \u03B5 (glides, sampled)");
        drawPanel(tr.q3, m, H - m - ph, pw, ph, "continuous time × discrete state", "queue: jumps at exponential times (flat between)");
        drawPanel(tr.q4, W - m - pw, H - m - ph, pw, ph, "continuous time × continuous state", "dX/dt = 3 − 0.5X + noise \u2192 settles at 6");
      } else {
        var one = { q1: ["discrete × discrete", "fair ±1 walk — state hops between integers"], q2: ["discrete × continuous", "AR(1) with gain 0.9 — continuous values at integer times"], q3: ["continuous × discrete", "M/M/1-style queue — piecewise-constant, jumps at arrival/service times"], q4: ["continuous × continuous", "dX/dt = 3 − 0.5X + noise — mean-reverting to 6"] }[q];
        drawPanel(tr[q], m, m, W - 2 * m, H - 2 * m, one[0], one[1]);
      }
      ro.set("The two axes are INDEPENDENT choices: <b>when you look</b> (rows of the grid) and <b>what you see</b> (columns)." +
        "<br>Top row ticks \\(n = 0, 1, 2, \\ldots\\) — sums and recurrences; bottom row flows \\(t \\ge 0\\) — rates and integrals." +
        "<br>Left column jumps between listed states (matrix-sized algebra); right column takes real values (densities and integrals).");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("q", "all"); ctl.set("len", 60); seed = 90101; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the queue (bottom-left) has CONTINUOUS time but an INTEGER state — flat shelves and sudden jumps; the AR(1) (top-right) has DISCRETE time but a continuous state. Euler discretization is the bridge between rows: \\(X_{n+1} \\approx X_n + \\Delta t\\,g(X_n)\\) turns the smooth bottom-right law into a discrete recursion — smaller \\(\\Delta t\\), closer to continuous, more steps. Every simulation is discrete time; every physical arrival is continuous — choose the grammar that matches how the system is observed.");
  });

  /* ============ markov property: memoryless vs full-history prediction ============ */
  MathVerseViz.register("mv-stoch-markov", function (host) {
    head(host, "tree", "The Markov property: today beats the whole history",
      "A toy weather sequence is generated from a 2-state chain. Compare the Markov prediction (row of the matrix, today only) with a full-history matcher that scans the sample for your exact context.");
    var P = [[0.7, 0.3], [0.4, 0.6]]; // rows: from Sunny / from Rain ; cols: to Sunny / to Rain
    var S = 0, R = 1;
    var ctl = MVUI.controls(host, [
      { id: "ctx", type: "select", label: "context (history → today)", options: [
        ["RR", "… Rain, Rain → today Rain"],
        ["SR", "… Sunny, Rain → today Rain"],
        ["RS", "… Rain, Sunny → today Sunny"],
        ["SS", "… Sunny, Sunny → today Sunny"]], value: "RS" },
      { id: "len", type: "slider", label: "sample length", min: 100, max: 3000, step: 100, value: 600 },
      { id: "strip", type: "checkbox", label: "show sample strip", value: true },
      { id: "btns", type: "buttons", buttons: [{ label: "Regenerate sequence", onClick: resample }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 170 });
    var ro = MVUI.readout(host);
    var seed = 424242, seq = [];
    function resample() { seed = Math.floor(Math.random() * 1e9); gen(); draw(); }
    function gen() {
      var r = MVU.mulberry32(seed), L = Math.round(ctl.get("len"));
      seq = [R];
      for (var i = 0; i < L; i++) seq.push(r() < P[seq[i]][1] ? R : S);
    }
    function draw() {
      var code = ctl.get("ctx");
      var a = code.charAt(0) === "R" ? R : S, b = code.charAt(1) === "R" ? R : S;
      var today = b, markov = P[today][R];
      // empirical full-history matcher: scan the sample for the exact context
      var tot = 0, nxtR = 0, i;
      for (i = 0; i + 2 < seq.length; i++) {
        if (seq[i] === a && seq[i + 1] === b) { tot++; if (seq[i + 2] === R) nxtR++; }
      }
      var emp = tot > 0 ? nxtR / tot : null;
      cv.clear();
      if (ctl.get("strip")) {
        var W = cv.wp, H = cv.hp, n = Math.min(seq.length, 90), sz = W / n, y0 = H * 0.3, s2 = Math.min(sz, H * 0.42);
        for (var k = 0; k < n; k++) {
          var st = seq[seq.length - n + k];
          cv.ctx.fillStyle = st === S ? MVU.rgba(GOLD, 0.85) : MVU.rgba(GREY, 0.85);
          cv.ctx.fillRect(k * sz + 1, y0, s2 - 2, s2);
          if (k >= 2 && seq[seq.length - n + k - 2] === a && seq[seq.length - n + k - 1] === b) {
            cv.ctx.strokeStyle = WHITE; cv.ctx.lineWidth = 1.6;
            cv.ctx.strokeRect(k * sz - s2 + 1, y0, 2 * s2 - 2, s2);
          }
        }
        cv.text("last " + n + " days of the sampled sequence (gold = Sunny, grey = Rain; boxed = your context)", 8, H * 0.2, GREY, 11, true);
      }
      var fmt = function (v) { return v === null ? "—" : MVU.fmt(v, 3); };
      var agree = emp !== null ? Math.abs(emp - markov) < 0.12 : false;
      ro.set("<b>Markov (memoryless):</b> \\(P(\\text{Rain tomorrow} \\mid \\text{today}) = \\) <b>" + MVU.fmt(markov, 2) + "</b> — read from TODAY's row of \\(P\\); the R,R / S,S prefix is invisible to it" +
        "<br><b>Full-history matcher:</b> " + tot + " occurrence(s) of this exact context in the sample → \\(\\hat{P}(\\text{Rain}) = \\) <b>" + fmt(emp) + "</b>" +
        (emp === null ? " &nbsp;(context too rare — history-based models starve without data)" :
          " &nbsp;<span style='color:" + (agree ? JADE : LGOLD) + "'>" + (agree ? "close to the Markov answer — history added nothing" : "sampling noise only — with more data it melts toward the Markov row") + "</span>"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("ctx", "RS"); ctl.set("len", 600); ctl.set("strip", true); seed = 424242; gen(); draw(); });
    gen(); draw();
    note(host, "<b>What to notice:</b> switch between contexts that END in the same today (…R,S and …S,S): the Markov number does not move — history adds nothing once today is known, \\(P(X_{n+1} \\mid X_n, \\ldots, X_0) = P(X_{n+1} \\mid X_n)\\). The full-history matcher must find your exact prefix in finite data: rare contexts starve (few or zero occurrences), common ones wobble around the truth. That data hunger is WHY the Markov property is the great simplifier — \\(|S|\\) rows of conditionals instead of \\(|S|^n\\) histories.");
  });

  /* ============ weather chain: matrix sliders, stepping, stationary convergence ============ */
  MathVerseViz.register("mv-stoch-weather", function (host) {
    head(host, "sun", "The weather chain: edit the matrix, march to equilibrium",
      "Two states, one 2×2 matrix (rows = FROM, and each row sums to 1). Step the distribution \\(\\pi_{n+1} = \\pi_n P\\) and watch the bars settle on the stationary vector.");
    var ctl = MVUI.controls(host, [
      { id: "pSS", type: "slider", label: "P(Sunny→Sunny)", min: 0.05, max: 0.95, step: 0.01, value: 0.7 },
      { id: "pRR", type: "slider", label: "P(Rain→Rain)", min: 0.05, max: 0.95, step: 0.01, value: 0.6 },
      { id: "start", type: "select", label: "start π₀", options: [["S", "Sunny (1, 0)"], ["R", "Rain (0, 1)"], ["M", "50 / 50"]], value: "S" },
      { id: "btns", type: "buttons", buttons: [
        { label: "Next step", onClick: function () { stepN(1); } },
        { label: "Step ×20", onClick: function () { stepN(20); } },
        { label: "Reset chain", onClick: resetChain }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 400 });
    var ro = MVUI.readout(host);
    var pi = [1, 0], n = 0;
    function mat() {
      var pSS = ctl.get("pSS"), pRR = ctl.get("pRR");
      return [[pSS, 1 - pSS], [1 - pRR, pRR]];
    }
    function startVec() { var s = ctl.get("start"); return s === "S" ? [1, 0] : s === "R" ? [0, 1] : [0.5, 0.5]; }
    function resetChain() { pi = startVec(); n = 0; draw(); }
    function stepN(k) { var P = mat(); for (var i = 0; i < k; i++) pi = [pi[0] * P[0][0] + pi[1] * P[1][0], pi[0] * P[0][1] + pi[1] * P[1][1]]; n += k; draw(); }
    function draw() {
      var P = mat(), W = cv.wp, H = cv.hp;
      cv.clear();
      /* ---- top: state transition diagram ---- */
      var cy = H * 0.26, cx1 = W * 0.24, cx2 = W * 0.76, r = Math.min(W, H) * 0.085;
      function node(cx, label) {
        cv.ctx.beginPath(); cv.ctx.arc(cx, cy, r, 0, 6.2832);
        cv.ctx.fillStyle = MVU.rgba(GOLD, 0.16); cv.ctx.fill();
        cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 2; cv.ctx.stroke();
        cv.text(label, cx - 20, cy + 4, WHITE, 13, true);
        cv.text(label === "Sunny" ? "state 1" : "state 2", cx - 16, cy + 20, GREY, 9, true);
      }
      node(cx1, "Sunny"); node(cx2, "Rain");
      // self loops (curved arcs above each node)
      function selfLoop(cx, from, p, col) {
        cv.ctx.strokeStyle = col; cv.ctx.lineWidth = 2.2;
        cv.ctx.beginPath(); cv.ctx.arc(cx, cy - r * 0.72, r * 0.72, Math.PI * 0.9, Math.PI * 2.1, false); cv.ctx.stroke();
        var hx = cx + r * 0.42, hy = cy - r * 1.32;
        cv.ctx.beginPath();
        cv.ctx.moveTo(hx + 5, hy + 4); cv.ctx.lineTo(hx, hy); cv.ctx.lineTo(hx - 6, hy + 5);
        cv.ctx.strokeStyle = col; cv.ctx.stroke();
        cv.text("stay " + MVU.fmt(p, 2), cx - 26, cy - r * 2.05, col, 12, true);
      }
      selfLoop(cx1, 0, P[0][0], GOLD);
      selfLoop(cx2, 1, P[1][1], GREY);
      // cross arrows S→R (upper) and R→S (lower)
      var ay1 = cy - r * 0.55, ay2 = cy + r * 0.55;
      cv.arrow(cx1 + r * 0.9, ay1, cx2 - r * 1.25, ay1 - 6, LGOLD, 2.2);
      cv.text("\u2192 Rain " + MVU.fmt(P[0][1], 2), (cx1 + cx2) / 2 - 34, ay1 - 12, LGOLD, 12, true);
      cv.arrow(cx2 - r * 0.9, ay2, cx1 + r * 1.25, ay2 + 6, SILVER, 2.2);
      cv.text("\u2190 Sunny " + MVU.fmt(P[1][0], 2), (cx1 + cx2) / 2 - 34, ay2 + 20, SILVER, 12, true);
      cv.text("outgoing labels of each circle sum to 1 (row-stochastic)", 8, H * 0.47, GREY, 11, true);
      /* ---- bottom: distribution bars vs stationary ---- */
      var piS = P[1][0] / (P[0][1] + P[1][0]), piR = 1 - piS;
      var bx = W * 0.30, bw = Math.min(110, W * 0.14), base = H * 0.95, hmax = H * 0.36, gap = W * 0.22;
      function bar(x, v, col, lab) {
        var hpx = v * hmax;
        cv.ctx.fillStyle = MVU.rgba(col, 0.75);
        cv.ctx.fillRect(x, base - hpx, bw, hpx);
        cv.text(lab, x - 2, base + 16, WHITE, 11, true);
        cv.text(MVU.fmt(v, 3), x + bw / 2 - 16, base - hpx - 7, col, 12, true);
      }
      bar(bx, pi[0], GOLD, "Sunny π\u2099(" + n + ")");
      bar(bx + bw + gap, pi[1], GREY, "Rain π\u2099(" + n + ")");
      // stationary markers
      cv.ctx.strokeStyle = SILVER; cv.ctx.setLineDash([6, 4]); cv.ctx.lineWidth = 1.6;
      cv.ctx.beginPath(); cv.ctx.moveTo(bx - 12, base - piS * hmax); cv.ctx.lineTo(bx + bw + 12, base - piS * hmax); cv.ctx.stroke();
      cv.ctx.beginPath(); cv.ctx.moveTo(bx + bw + gap - 12, base - piR * hmax); cv.ctx.lineTo(bx + 2 * bw + gap + 12, base - piR * hmax); cv.ctx.stroke();
      cv.ctx.setLineDash([]);
      cv.text("stationary π* (dashed)", W * 0.60, base - piS * hmax - 6, SILVER, 11, true);
      var p11 = P[0][0] * P[0][0] + P[0][1] * P[1][0], p22 = P[1][1] * P[1][1] + P[1][0] * P[0][1];
      ro.set("step \\(n = \\) <b>" + n + "</b> &nbsp;·&nbsp; \\(\\pi_n = \\) <b>(" + MVU.fmt(pi[0], 4) + ", " + MVU.fmt(pi[1], 4) + ")</b>" +
        "<br>stationary: \\(\\pi_1 = P_{21}/(P_{12}+P_{21}) = \\) <b>" + MVU.fmt(piS, 4) + "</b>, \\(\\pi_2 = \\) <b>" + MVU.fmt(piR, 4) + "</b> &nbsp;·&nbsp; gap \\(|\\pi_n - \\pi^*| = \\) <b>" + MVU.fmt(Math.max(Math.abs(pi[0] - piS), Math.abs(pi[1] - piR)), 4) + "</b>" +
        "<br>two-step entries: \\((P^2)_{11} = \\) <b>" + MVU.fmt(p11, 3) + "</b> (Sunny→Sunny), \\((P^2)_{22} = \\) <b>" + MVU.fmt(p22, 3) + "</b> (Rain→Rain)");
      MVU.renderMath(host);
    }
    ctl.on("__change", resetChain);
    ctl.setReset(function () { ctl.set("pSS", 0.7); ctl.set("pRR", 0.6); ctl.set("start", "S"); resetChain(); });
    resetChain();
    note(host, "<b>What to notice:</b> press <b>Step ×20</b>: the bars lock onto the dashed stationary line and forget the start — the chain's 'room temperature'. With the default matrix \\(P_{12} = 0.3\\), \\(P_{21} = 0.4\\): \\(\\pi^* = (4/7, 3/7) \\approx (0.571, 0.429)\\) — the state that leaks MORE probability away (Rain loses 0.4 per step) ends up rarer. Make a diagonal large (say \\(P_{22} = 0.9\\)): that state turns sluggish and hoards mass. Two-step entries are route sums: \\((P^2)_{11} = 0.7 \\times 0.7 + 0.3 \\times 0.4 = 0.61\\) — matrix multiplication IS total probability, batched.");
  });

  /* ============ absorbing chains: gambler's ruin ============ */
  MathVerseViz.register("mv-stoch-absorbing", function (host) {
    head(host, "dice", "Gambler's ruin: two traps, two questions",
      "Start with \\(i\\) dollars, win \\$1 with probability \\(p\\), lose \\$1 otherwise; stop at \\$0 (ruin) or \\$10 (target). Both ends are absorbing — the paths have nowhere else to go.");
    var N = 10;
    var ctl = MVUI.controls(host, [
      { id: "i", type: "slider", label: "start $i", min: 1, max: 9, step: 1, value: 4 },
      { id: "p", type: "slider", label: "win prob p", min: 0.3, max: 0.7, step: 0.05, value: 0.5 },
      { id: "btns", type: "buttons", buttons: [{ label: "Simulate 200 runs", onClick: simulate }] }
    ]);
    var cv = MV2D(host, { view: { x0: -1, x1: 55, y0: -1.2, y1: 11.4 }, height: 320 });
    var ro = MVUI.readout(host);
    var paths = [], seed = 777001, emp = null;
    function exact() {
      var p = ctl.get("p"), q = 1 - p, n = N - 1, i, k;
      var sub = [], dia = [], sup = [], rhs = [];
      for (i = 1; i <= n; i++) {
        sub.push(i - 1 >= 1 ? -q : 0);
        dia.push(1);
        sup.push(i + 1 <= n ? -p : 0);
        rhs.push(i + 1 === N ? p : 0); // h_N = 1
      }
      var h = [0].concat(thomas(sub, dia, sup, rhs), [1]);
      sub = []; dia = []; sup = []; rhs = [];
      for (i = 1; i <= n; i++) {
        sub.push(i - 1 >= 1 ? -q : 0);
        dia.push(1);
        sup.push(i + 1 <= n ? -p : 0);
        rhs.push(1);
      }
      var t = [0].concat(thomas(sub, dia, sup, rhs), [0]);
      return { h: h, t: t };
    }
    function runPath(r) {
      var pos = Math.round(ctl.get("i")), steps = 0, trace = [pos];
      while (pos > 0 && pos < N && steps < 20000) {
        pos += r() < ctl.get("p") ? 1 : -1;
        steps++; trace.push(pos);
      }
      return { trace: trace, win: pos === N, steps: steps };
    }
    function simulate() {
      seed = Math.floor(Math.random() * 1e9);
      simulateSeeded();
    }
    function simulateSeeded() {
      var r = MVU.mulberry32(seed), wins = 0, dur = 0, k;
      paths = [];
      for (k = 0; k < 200; k++) {
        var pr = runPath(r);
        if (pr.win) wins++;
        dur += pr.steps;
        if (k < 14) paths.push(pr);
      }
      emp = { win: wins / 200, dur: dur / 200 };
      draw();
    }
    function draw() {
      var i = Math.round(ctl.get("i")), ex = exact();
      cv.clear(); cv.axes(10, 2);
      cv.line(-1, 0, 55, 0, MVU.rgba(CRIMSON, 0.85), 2.4, [8, 5]);
      cv.line(-1, N, 55, N, MVU.rgba(JADE, 0.85), 2.4, [8, 5]);
      cv.text("ruin  $0 (absorbing)", 1.5, 0.45, CRIMSON, 11);
      cv.text("target  $10 (absorbing)", 1.5, N + 0.45, JADE, 11);
      for (var k = 0; k < paths.length; k++) {
        var tr = paths[k].trace, m = Math.min(tr.length, 56);
        (function (idx) {
          cv.plot(function (t) { return tr[Math.max(0, Math.min(m, Math.round(t)))]; }, MVU.rgba(SILVER, 0.65), 1.3, [], 0, m);
        })(k);
        cv.point(Math.min(tr.length - 1, 55), tr[Math.min(tr.length - 1, 55)], paths[k].win ? JADE : CRIMSON, 4);
      }
      cv.point(0, i, GOLD, 6);
      cv.text("start $i", 0.6, i + 0.7, GOLD, 11);
      var r = (1 - ctl.get("p")) / ctl.get("p"), i0 = i;
      var hForm = Math.abs(r - 1) < 1e-9 ? "\\(h_i = i/N = " + i0 + "/10\\)" : "\\(h_i = (r^i-1)/(r^N-1),\\ r = q/p \\approx " + MVU.fmt(r, 3) + "\\)";
      var hTxt = MVU.fmt(ex.h[i], 4), ruin = MVU.fmt(1 - ex.h[i], 4);
      ro.set("exact: reach \\$10 first \\(h_i = \\) <b>" + hTxt + "</b> " + hForm + " &nbsp;·&nbsp; ruin probability \\(= \\) <b>" + ruin + "</b>" +
        "<br>exact expected duration \\(t_i = \\) <b>" + MVU.fmt(ex.t[i], 2) + "</b> steps" + (Math.abs(ctl.get("p") - 0.5) < 1e-9 ? " &nbsp;(fair: \\(t_i = i(N-i)\\))" : "") +
        (emp ? "<br><span style='color:" + JADE + "'>simulated 200 runs:</span> reached \\$10 in <b>" + MVU.fmt(emp.win, 3) + "</b>, mean duration <b>" + MVU.fmt(emp.dur, 1) + "</b> steps" : "<br>press <b>Simulate 200 runs</b> for the empirical check (grey paths above)"));
      MVU.renderMath(host);
    }
    ctl.on("__change", function () { emp = null; paths = []; seed = 777001; simulateSeeded(); });
    ctl.setReset(function () { ctl.set("i", 4); ctl.set("p", 0.5); emp = null; seed = 777001; simulateSeeded(); });
    simulateSeeded();
    note(host, "<b>What to notice:</b> fair coin from \\$4: \\(h_4 = 4/10 = 0.4\\) — your share of the money — and \\(t_4 = 4 \\times 6 = 24\\) flips on average (from \\$5 it peaks at 25: the middle has the most room to wander). Now set \\(p = 0.45\\): the luck ratio \\(r = 0.55/0.45 \\approx 1.22\\) bends the line into an exponential — \\(h_4 \\approx 0.191\\), nearly halved by a 5 percent edge. Simulate: the grey paths wander, then EVERY one ends on a trap — absorption happens with probability 1, only the timing and the winner are random.");
  });

  /* ============ random walks: sqrt(n) spread, drift vs scatter ============ */
  MathVerseViz.register("mv-stoch-random-walk", function (host) {
    head(host, "dice", "Random walks: noise accumulates as √n, not n",
      "\\(S_n\\) = running sum of ±1 steps (prob \\(p\\) of +1). Slide \\(p\\) and the step count: the envelope \\(\\pm\\sigma\\sqrt{n}\\) around the drift line \\(n(2p-1)\\) is where paths live.");
    var ctl = MVUI.controls(host, [
      { id: "p", type: "slider", label: "step prob p (+1)", min: 0.3, max: 0.7, step: 0.05, value: 0.5 },
      { id: "n", type: "slider", label: "steps n", min: 50, max: 400, step: 25, value: 100 },
      { id: "m", type: "slider", label: "traces", min: 1, max: 24, step: 1, value: 12 },
      { id: "btns", type: "buttons", buttons: [{ label: "Resample steps", onClick: resample }] }
    ]);
    var holder = document.createElement("div");
    host.appendChild(holder);
    var ro = MVUI.readout(host);
    var seed = 5150, cv = null;
    function resample() { seed = Math.floor(Math.random() * 1e9); rebuild(); }
    function rebuild() {
      if (cv && cv.canvas && cv.canvas.parentNode) cv.canvas.parentNode.parentNode.removeChild(cv.canvas.parentNode);
      var n = Math.round(ctl.get("n")), p = ctl.get("p");
      var drift = n * (2 * p - 1), sig = 2 * Math.sqrt(Math.max(p * (1 - p), 1e-9)) * Math.sqrt(n);
      var Y = Math.max(10, Math.abs(drift) + 3.2 * sig);
      cv = MV2D(holder, { view: { x0: -n * 0.03, x1: n * 1.05, y0: -Y, y1: Y }, height: 340 });
      draw();
    }
    function draw() {
      var n = Math.round(ctl.get("n")), p = ctl.get("p"), M = Math.round(ctl.get("m"));
      var r = MVU.mulberry32(seed);
      var sig = 2 * Math.sqrt(Math.max(p * (1 - p), 1e-9));
      cv.clear(); cv.axes(n / 5, 5);
      // envelope: mean ± σ√n and ± 2σ√n
      var dr = function (t) { return t * (2 * p - 1); };
      cv.plot(dr, GOLD, 2.6, [], 0, n);
      cv.plot(function (t) { return dr(t) + sig * Math.sqrt(t); }, LGOLD, 1.6, [6, 5], 0, n);
      cv.plot(function (t) { return dr(t) - sig * Math.sqrt(t); }, LGOLD, 1.6, [6, 5], 0, n);
      cv.plot(function (t) { return dr(t) + 2 * sig * Math.sqrt(t); }, MVU.rgba(SILVER, 0.6), 1.2, [2, 5], 0, n);
      cv.plot(function (t) { return dr(t) - 2 * sig * Math.sqrt(t); }, MVU.rgba(SILVER, 0.6), 1.2, [2, 5], 0, n);
      cv.text("drift n(2p\u22121)", n * 0.78, dr(n * 0.78) + sig * 0.9, GOLD, 12);
      cv.text("\u00B1\u03C3\u221An (typical spread)", n * 0.72, dr(n * 0.72) + sig * Math.sqrt(n * 0.72) + sig * 1.4, LGOLD, 11);
      cv.text("\u00B12\u03C3\u221An", n * 0.55, dr(n * 0.55) + 2 * sig * Math.sqrt(n * 0.55) + sig * 2.2, MVU.rgba(SILVER, 0.9), 11);
      for (var k = 0; k < M; k++) {
        var s = 0, pts = [0];
        for (var i = 0; i < n; i++) { s += r() < p ? 1 : -1; pts.push(s); }
        (function (arr, idx) {
          cv.plot(function (t) { return arr[Math.max(0, Math.min(n, Math.round(t)))]; },
            idx === 0 ? MVU.rgba(WHITE, 0.95) : MVU.rgba(SILVER, 0.62), idx === 0 ? 2 : 1.2, [], 0, n);
        })(pts, k);
      }
      var mean = n * (2 * p - 1), varn = 4 * p * (1 - p) * n;
      ro.set("\\(n = \\) <b>" + n + "</b>, \\(p = \\) <b>" + MVU.fmt(p, 2) + "</b> &nbsp;·&nbsp; \\(\\mathbb{E}[S_n] = n(2p-1) = \\) <b>" + MVU.fmt(mean, 1) + "</b>" +
        "<br>\\(\\text{Var}(S_n) = 4p(1-p)\\,n = \\) <b>" + MVU.fmt(varn, 1) + "</b> &nbsp;·&nbsp; typical spread \\(\\sigma_\\epsilon\\sqrt{n} = \\) <b>" + MVU.fmt(sig * Math.sqrt(n), 2) + "</b>" +
        (Math.abs(p - 0.5) < 1e-9 ? " &nbsp;<span style='color:" + JADE + "'>fair walk: mean 0, spread \\(\\sqrt{n}\\)</span>" : " &nbsp;<span style='color:" + LGOLD + "'>biased: drift vs spread decides the long run</span>"));
      MVU.renderMath(host);
    }
    ctl.on("__change", rebuild);
    ctl.setReset(function () { ctl.set("p", 0.5); ctl.set("n", 100); ctl.set("m", 12); seed = 5150; rebuild(); });
    rebuild();
    note(host, "<b>What to notice:</b> quadruple the steps (100 → 400) and the envelope only DOUBLES — the \\(\\sqrt{n}\\) law. At \\(p = 0.5\\): mean 0 but the spread grows without bound (\\(\\pm 10\\) at \\(n = 100\\) is ordinary). Set \\(p = 0.6\\): drift 20 versus spread 9.8 at \\(n = 100\\) — the bias needs roughly \\(n \\gg \\sigma^2/\\mu^2\\) steps to become visually certain, which is why random walks look fair for a long time before a trend shows.");
  });

  /* ============ hidden Markov models: umbrella inference ============ */
  MathVerseViz.register("mv-stoch-hmm", function (host) {
    head(host, "bell", "Hidden Markov model: umbrellas as evidence",
      "Hidden weather evolves Markov-ian; you only see umbrellas. Each press runs one forward step: PREDICT with \\(P\\), CORRECT with the emission, NORMALIZE.");
    var P = [[0.7, 0.3], [0.4, 0.6]]; // rows: from Rain / from Sunny
    var ctl = MVUI.controls(host, [
      { id: "eR", type: "slider", label: "P(umbrella | Rain)", min: 0.5, max: 1, step: 0.05, value: 0.9 },
      { id: "eS", type: "slider", label: "P(umbrella | Sunny)", min: 0, max: 0.5, step: 0.05, value: 0.2 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Day +1: umbrella", onClick: function () { advance(true); } },
        { label: "Day +1: no umbrella", onClick: function () { advance(false); } },
        { label: "Sample a week", onClick: sampleWeek },
        { label: "Reset belief", onClick: resetB }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 300 });
    var ro = MVUI.readout(host);
    var pi = [0.5, 0.5], obs = [], last = null, truth = [];
    function resetB() { pi = [0.5, 0.5]; obs = []; truth = []; last = null; draw(); }
    function advance(umb) {
      var eR = ctl.get("eR"), eS = ctl.get("eS");
      var pred = [pi[0] * P[0][0] + pi[1] * P[1][0], pi[0] * P[0][1] + pi[1] * P[1][1]];
      var lik = umb ? [eR, eS] : [1 - eR, 1 - eS];
      var w = [pred[0] * lik[0], pred[1] * lik[1]];
      var z = w[0] + w[1];
      last = { pred: pred, lik: lik, w: w, z: z, umb: umb };
      pi = [w[0] / z, w[1] / z];
      obs.push(umb);
      draw();
    }
    function sampleWeek() {
      resetB();
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var st = r() < 0.5 ? 0 : 1; // hidden truth: 0 Rain, 1 Sunny
      truth.push(st);
      for (var d = 0; d < 7; d++) {
        st = r() < (st === 0 ? P[0][1] : P[1][0]) ? 1 - st : st;
        truth.push(st);
        advance(r() < (st === 0 ? ctl.get("eR") : ctl.get("eS")));
      }
      draw();
    }
    function draw() {
      var W = cv.wp, H = cv.hp, eR = ctl.get("eR"), eS = ctl.get("eS");
      cv.clear();
      // belief bars
      var base = H * 0.86, hmax = H * 0.52, bw = Math.min(120, W * 0.15), gap = W * 0.14, x0 = W * 0.18;
      var cols = [GREY, GOLD], labs = ["Rain", "Sunny"];
      for (var k = 0; k < 2; k++) {
        var x = x0 + k * (bw + gap), hpx = pi[k] * hmax;
        cv.ctx.fillStyle = MVU.rgba(cols[k], 0.8);
        cv.ctx.fillRect(x, base - hpx, bw, hpx);
        cv.text(labs[k] + "  " + MVU.fmt(pi[k], 3), x - 6, base + 16, WHITE, 12, true);
      }
      cv.text("belief P(Z\u209C | O\u2081..O\u209C) \u2014 day " + obs.length, x0 - 4, H * 0.10, LGOLD, 13, true);
      // observation strip
      var n = obs.length, sz = Math.min(26, W / Math.max(10, n + 1));
      for (var i = 0; i < n; i++) {
        var px = x0 + i * (sz + 7);
        cv.ctx.beginPath(); cv.ctx.arc(px + sz / 2, H * 0.20, sz / 2, 0, 6.2832);
        if (obs[i]) { cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.95); cv.ctx.fill(); }
        cv.ctx.strokeStyle = obs[i] ? LGOLD : MVU.rgba(GREY, 0.8); cv.ctx.lineWidth = 1.6; cv.ctx.stroke();
        if (truth.length > i) {
          cv.ctx.fillStyle = truth[i] === 0 ? MVU.rgba(GREY, 0.9) : MVU.rgba(GOLD, 0.9);
          cv.ctx.fillRect(px + 2, H * 0.20 + sz / 2 + 5, sz - 4, 5);
        }
      }
      cv.text("observations: filled = umbrella, hollow = none" + (truth.length ? " (tiny bar = hidden truth, revealed)" : ""), x0 - 4, H * 0.20 - sz, GREY, 11, true);
      var l = last;
      ro.set("emissions: \\(b_R(\\text{umb}) = \\) <b>" + MVU.fmt(eR, 2) + "</b>, \\(b_S(\\text{umb}) = \\) <b>" + MVU.fmt(eS, 2) + "</b> &nbsp;·&nbsp; belief now = <b>(" + MVU.fmt(pi[0], 3) + ", " + MVU.fmt(pi[1], 3) + ")</b> (Rain, Sunny)" +
        (l ? "<br>last step: predict \\((\\)" + MVU.fmt(l.pred[0], 3) + ", " + MVU.fmt(l.pred[1], 3) + "\\()\\) × emissions \\((\\)" + MVU.fmt(l.lik[0], 2) + ", " + MVU.fmt(l.lik[1], 2) + "\\()\\) = \\((\\)" + MVU.fmt(l.w[0], 3) + ", " + MVU.fmt(l.w[1], 3) + "\\()\\), normalize by \\(P(O_t \\mid \\text{past}) = \\) <b>" + MVU.fmt(l.z, 3) + "</b>" : "") +
        "<br>forward recursion: \\(\\pi_t(j) \\propto b_j(O_t)\\sum_i \\pi_{t-1}(i) P_{ij}\\) — Bayes' theorem run once per day");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("eR", 0.9); ctl.set("eS", 0.2); resetB(); });
    draw();
    note(host, "<b>What to notice:</b> with the default emissions (0.9 and 0.2) one umbrella moves the belief from 50/50 to <b>0.818 Rain</b> — weighted \\((0.45, 0.10)\\), normalized by 0.55. Press umbrella again: predict \\((0.645, 0.355)\\), correct to \\((0.581, 0.071)\\), normalize to <b>0.891</b> — clues compound. Switch to a NOISY world (\\(b_R = 0.6\\), \\(b_S = 0.3\\)): beliefs creep instead of lurch. Sample a week: hidden truth (the tiny bars) stays invisible except through its umbrella stains — filtering sharpens belief, but never reveals the state.");
  });

  /* ============ Poisson arrivals + birth-death population ============ */
  MathVerseViz.register("mv-stoch-poisson", function (host) {
    head(host, "wave", "Poisson arrivals and the birth-death counter",
      "Top: events landing at rate \\(\\lambda\\) with Exponential gaps. Bars: the count's Poisson law. Bottom: a birth-death population with its geometric steady state.");
    var ctl = MVUI.controls(host, [
      { id: "lam", type: "slider", label: "rate λ (per hour)", min: 0.5, max: 8, step: 0.5, value: 3 },
      { id: "T", type: "slider", label: "window T (hours)", min: 0.5, max: 4, step: 0.5, value: 1 },
      { id: "lb", type: "slider", label: "birth rate λb", min: 0.5, max: 5, step: 0.5, value: 2 },
      { id: "mu", type: "slider", label: "death rate μ", min: 0.5, max: 5, step: 0.5, value: 3 },
      { id: "btns", type: "buttons", buttons: [{ label: "Resimulate", onClick: resample }] }
    ]);
    var cv = MV2D(host, { view: { x0: -0.06, x1: 1.06, y0: -0.15, y1: 1.25 }, height: 200 });
    var chartBox = document.createElement("div");
    host.appendChild(chartBox);
    var chart = null;
    var ro = MVUI.readout(host);
    var seed = 31337, arrivals = [], simCounts = null;
    var cv2 = MV2D(host, { view: { x0: 0, x1: 12, y0: -0.9, y1: 9 }, height: 200 });
    function resample() { seed = Math.floor(Math.random() * 1e9); simulate(); }
    function simulate() {
      var r = MVU.mulberry32(seed), L = ctl.get("lam"), T = ctl.get("T");
      arrivals = [];
      var t = 0;
      while (true) {
        t += -Math.log(Math.max(r(), 1e-12)) / L;
        if (t > T) break;
        arrivals.push(t);
      }
      // histogram of 500 simulated window counts
      var counts = {};
      for (var w = 0; w < 500; w++) {
        var tt = 0, c = 0;
        while (true) { tt += -Math.log(Math.max(r(), 1e-12)) / L; if (tt > T) break; c++; }
        counts[c] = (counts[c] || 0) + 1;
      }
      simCounts = counts;
      drawTop(); drawChart(); drawBD();
    }
    function pois(k, m) { var f = 1; for (var i = 2; i <= k; i++) f *= i; return Math.exp(-m) * Math.pow(m, k) / f; }
    function drawTop() {
      var T = ctl.get("T"), L = ctl.get("lam");
      cv.clear();
      cv.line(0, 0, 1, 0, MVU.rgba(GREY, 0.7), 2);
      var surv = function (u) { return Math.exp(-L * u * T); };
      cv.plot(surv, MVU.rgba(SILVER, 0.9), 1.8, [6, 4], 0, 1);
      cv.text("P(no event yet) = e\u207B\u03BB\u1D57", 0.03, 1.06, SILVER, 11);
      for (var i = 0; i < arrivals.length; i++) {
        var px = cv.X(arrivals[i] / T);
        cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 2.4;
        cv.ctx.beginPath(); cv.ctx.moveTo(px, cv.Y(0)); cv.ctx.lineTo(px, cv.Y(0) - 16); cv.ctx.stroke();
      }
      if (arrivals.length && arrivals[0] <= T) cv.text("gap\u2081 = " + MVU.fmt(arrivals[0], 2) + " h (mean 1/\u03BB = " + MVU.fmt(1 / L, 2) + " h)", cv.X(arrivals[0] / T) + 4, cv.Y(0) - 22, LGOLD, 11, true);
      cv.text("N(" + MVU.fmt(T, 1) + ") = " + arrivals.length + " events", 0.72, 0.55, GOLD, 13);
      cv.text("time \u2192  (window [0, " + MVU.fmt(T, 1) + "] h)", 0.02, -0.1, GREY, 10);
    }
    function drawChart() {
      var L = ctl.get("lam"), T = ctl.get("T"), m = L * T;
      var kmax = Math.ceil(m + 4 * Math.sqrt(m)) + 2;
      var labels = [], theo = [], sim = [];
      for (var k = 0; k <= kmax; k++) {
        labels.push(String(k));
        theo.push(+pois(k, m).toFixed(4));
        sim.push(simCounts && simCounts[k] ? +(simCounts[k] / 500).toFixed(4) : 0);
      }
      if (chart) chart.destroy();
      chart = MVChart.create(chartBox, {
        type: "bar", height: 240, labels: labels, maxXTicks: 16,
        datasets: [
          { label: "Poisson(\u03BBT) PMF", data: theo, color: GOLD, fillA: 0.65 },
          { label: "simulated 500 windows", data: sim, color: GREY, fillA: 0.4 }
        ],
        yTitle: "probability", xTitle: "count k in the window", beginZero: true
      });
    }
    function drawBD() {
      var lb = ctl.get("lb"), mu = ctl.get("mu"), rho = lb / mu;
      var r = MVU.mulberry32(seed + 91);
      var t = 0, n = 2, pts = [[0, n]];
      while (t < 12) {
        var rate = lb + (n > 0 ? mu : 0);
        t += -Math.log(Math.max(r(), 1e-12)) / rate;
        if (t > 12) break;
        if (r() < lb / rate) n++; else if (n > 0) n--;
        pts.push([t, n]);
      }
      cv2.clear(); cv2.axes(2, 1);
      if (rho < 1) {
        var mn = rho / (1 - rho);
        cv2.line(0, mn, 12, mn, MVU.rgba(SILVER, 0.85), 1.8, [6, 4]);
        cv2.text("mean \u03C1/(1\u2212\u03C1) = " + MVU.fmt(mn, 2), 8.4, mn + 0.5, SILVER, 11);
      } else {
        cv2.text("\u03C1 \u2265 1: no steady state — mass escapes!", 3.2, 8.2, CRIMSON, 13);
      }
      var last = pts[0][1];
      for (var i = 1; i < pts.length; i++) {
        var v1 = Math.min(last, 8.6), v2 = Math.min(pts[i][1], 8.6);
        cv2.line(pts[i - 1][0], v1, pts[i][0], v1, GOLD, 2);
        cv2.line(pts[i][0], v1, pts[i][0], v2, MVU.rgba(LGOLD, 0.9), 1.6);
        last = pts[i][1];
      }
      cv2.text("population X(t)  (births \u2191, deaths \u2193)  — now: " + pts[pts.length - 1][1], 0.2, 8.4, GOLD, 12);
      var ro2text = "\\(\\rho = \\lambda_b/\\mu = \\) <b>" + MVU.fmt(rho, 3) + "</b>" +
        (rho < 1
          ? " &nbsp;<span style='color:" + JADE + "'>stable</span> — idle fraction \\(\\pi_0 = 1-\\rho = \\) <b>" + MVU.fmt(1 - rho, 3) + "</b>, mean \\(\\rho/(1-\\rho) = \\) <b>" + MVU.fmt(rho / (1 - rho), 2) + "</b>"
          : " &nbsp;<span style='color:" + CRIMSON + "'>\\(\\rho \\ge 1\\): no normalizable steady state — the count random-walks upward</span>");
      ro.set("<b>Poisson count:</b> \\(\\lambda T = \\) <b>" + MVU.fmt(ctl.get("lam") * ctl.get("T"), 2) + "</b> &nbsp;·&nbsp; \\(P(N=0) = e^{-\\lambda T} = \\) <b>" + MVU.fmt(Math.exp(-ctl.get("lam") * ctl.get("T")), 4) + "</b> &nbsp;·&nbsp; mean gap \\(1/\\lambda = \\) <b>" + MVU.fmt(1 / ctl.get("lam"), 2) + "</b> h (" + MVU.fmt(60 / ctl.get("lam"), 0) + " min)" +
            "<br><b>Birth-death:</b> " + ro2text);
      MVU.renderMath(host);
    }
    ctl.on("__change", simulate);
    ctl.setReset(function () { ctl.set("lam", 3); ctl.set("T", 1); ctl.set("lb", 2); ctl.set("mu", 3); seed = 31337; simulate(); });
    simulate();
    note(host, "<b>What to notice:</b> at \\(\\lambda = 3\\)/h the count in a 1-hour window is Poisson(3): \\(P(0) = e^{-3} \\approx 0.0498\\), \\(P(2) \\approx 0.224\\) — and the grey simulated bars wobble around the gold theory. Double the window: the mean DOUBLES (\\(\\lambda T\\)) but the relative spread shrinks like \\(1/\\sqrt{\\lambda T}\\). The gaps never age: waiting 20 minutes does not make the next arrival due (the silver \\(e^{-\\lambda t}\\) survival curve forgets elapsed time). Below, births \\(\\lambda_b\\) versus deaths \\(\\mu\\) set \\(\\rho\\): at 2 vs 3 the population idles a third of the time and averages 2; push \\(\\rho \\to 1\\) and the mean \\(\\rho/(1-\\rho)\\) explodes — the queueing knife-edge.");
  });

  /* ============ ML applications: bigram chain, ML estimation, generation ============ */
  MathVerseViz.register("mv-stoch-ml-apps", function (host) {
    head(host, "brain", "Markov chains in ML: count, normalize, generate",
      "A bigram chain over {Sunny, Rain}: click transitions to accumulate counts, row-normalize into \\(\\hat{P}\\) (the maximum-likelihood chain), then sample text from it.");
    var S = 0, R = 1, names = ["Sunny", "Rain"];
    var ctl = MVUI.controls(host, [
      { id: "alpha", type: "slider", label: "Laplace smoothing α", min: 0, max: 2, step: 0.1, value: 0 },
      { id: "btns", type: "buttons", buttons: [
        { label: "+ S→S", onClick: function () { bump(0, 0); } },
        { label: "+ S→R", onClick: function () { bump(0, 1); } },
        { label: "+ R→S", onClick: function () { bump(1, 0); } },
        { label: "+ R→R", onClick: function () { bump(1, 1); } },
        { label: "Load example (S,S,R,R,S,S)", onClick: loadExample },
        { label: "Generate 24 tokens", onClick: generate },
        { label: "Reset counts", onClick: function () { C = [[0, 0], [0, 0]]; gen = ""; draw(); } }] }
    ]);
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, height: 320 });
    var ro = MVUI.readout(host);
    var C = [[0, 0], [0, 0]], gen = "";
    function bump(i, j) { C[i][j]++; draw(); }
    function loadExample() {
      C = [[0, 0], [0, 0]];
      var s = [S, S, R, R, S, S];
      for (var i = 0; i + 1 < s.length; i++) C[s[i]][s[i + 1]]++;
      draw();
    }
    function phat(i, j) {
      var a = ctl.get("alpha"), tot = C[i][0] + C[i][1];
      if (tot === 0 && a === 0) return 0.5; // empty row, no smoothing: fall back to uniform
      return (C[i][j] + a) / (tot + 2 * a);
    }
    function generate() {
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      var st = r() < 0.5 ? S : R, out = [names[st].charAt(0)];
      for (var k = 0; k < 23; k++) {
        st = r() < phat(st, 1) ? R : S;
        out.push(names[st].charAt(0));
      }
      gen = out.join(" ");
      draw();
    }
    function draw() {
      var W = cv.wp, H = cv.hp, r = Math.min(W, H) * 0.10;
      cv.clear();
      var cy = H * 0.30, cx1 = W * 0.24, cx2 = W * 0.76;
      function node(cx, lab) {
        cv.ctx.beginPath(); cv.ctx.arc(cx, cy, r, 0, 6.2832);
        cv.ctx.fillStyle = MVU.rgba(GOLD, 0.16); cv.ctx.fill();
        cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 2; cv.ctx.stroke();
        cv.text(lab, cx - lab.length * 4.2, cy + 4, WHITE, 13, true);
      }
      node(cx1, "S"); node(cx2, "R");
      var ay1 = cy - r * 0.55, ay2 = cy + r * 0.55;
      function edge(x1, y1, x2, y2, p, col, labY) {
        cv.ctx.strokeStyle = p > 0.02 ? MVU.rgba(col, 0.35 + 0.65 * p) : MVU.rgba(col, 0.12);
        cv.ctx.lineWidth = 1 + 4 * p;
        cv.ctx.beginPath(); cv.ctx.moveTo(x1, y1); cv.ctx.lineTo(x2, y2); cv.ctx.stroke();
        cv.text("P\u0302 = " + MVU.fmt(p, 3), (x1 + x2) / 2 - 30, labY, col, 11, true);
      }
      edge(cx1 + r * 0.95, ay1, cx2 - r * 1.3, ay1 - 6, phat(S, R), LGOLD, ay1 - 14);
      edge(cx2 - r * 0.95, ay2, cx1 + r * 1.3, ay2 + 6, phat(R, S), SILVER, ay2 + 20);
      // self loops
      function selfL(cx, p, col) {
        cv.ctx.strokeStyle = p > 0.02 ? MVU.rgba(col, 0.35 + 0.65 * p) : MVU.rgba(col, 0.12);
        cv.ctx.lineWidth = 1 + 4 * p;
        cv.ctx.beginPath(); cv.ctx.arc(cx, cy - r * 0.75, r * 0.75, Math.PI * 0.85, Math.PI * 2.15, false); cv.ctx.stroke();
        cv.text("P\u0302 = " + MVU.fmt(p, 3), cx - 30, cy - r * 2.15, col, 11, true);
      }
      selfL(cx1, phat(S, S), GOLD);
      selfL(cx2, phat(R, R), GREY);
      cv.text("arrow thickness = \\u0050\u0302 (row-normalized counts + \u03B1)", 8, H * 0.565, GREY, 11, true);
      var lk = 1, seq = [S, S, R, R, S, S];
      for (var i = 0; i + 1 < seq.length; i++) lk *= phat(seq[i], seq[i + 1]);
      ro.set("counts \\(C\\): from S → (S:" + C[0][0] + ", R:" + C[0][1] + "), from R → (S:" + C[1][0] + ", R:" + C[1][1] + ")" +
        "<br>\\(\\hat{P}(R \\mid S) = (C_{SR} + \\alpha)/(\\text{row} + 2\\alpha) = \\) <b>" + MVU.fmt(phat(0, 1), 4) + "</b> &nbsp;·&nbsp; \\(\\hat{P}(S \\mid R) = \\) <b>" + MVU.fmt(phat(1, 0), 4) + "</b> &nbsp;·&nbsp; \\(\\alpha = \\) <b>" + MVU.fmt(ctl.get("alpha"), 1) + "</b>" +
        "<br>likelihood of the example fragment under current \\(\\hat{P}\\): \\(\\prod \\hat{P}_{\\text{obs}} = \\) <b>" + (lk > 0 ? lk.toExponential(2) : "0") + "</b> — chain products shrink fast (work in log space)" +
        (gen ? "<br>generated: <b>" + gen + "</b>" : "<br>press <b>Generate</b> to sample a token sequence from \\(\\hat{P}\\)"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("alpha", 0); C = [[0, 0], [0, 0]]; gen = ""; draw(); });
    draw();
    note(host, "<b>What to notice:</b> load the example \\(S,S,R,R,S,S\\): from S there are 3 departures (2 → S, 1 → R), so \\(\\hat{P}(R \\mid S) = 1/3 \\approx 0.333\\) — row-normalized counts ARE the maximum-likelihood chain. Now raise \\(\\alpha\\) (Laplace smoothing): every unseen transition gets a small floor of mass — vital because ONE zero multiplies a whole sequence likelihood to 0. Generate: each new token is drawn from the current state's row, exactly how early language models (and PageRank's surfer) walk a graph. Stationary mass of this \\(\\hat{P}\\) would rank the states by long-run visit share.");
  });
})();
