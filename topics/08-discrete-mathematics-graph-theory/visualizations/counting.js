/* MathVerse — T08 visualizations: counting.js
   Modules: mv-t08-cartesian-grid, mv-t08-function-machine, mv-t08-proofs,
            mv-t08-counting-rules, mv-t08-perm-comb, mv-t08-pigeonhole,
            mv-t08-recurrence                                              */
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
  function fact(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  function perm(n, r) { return fact(n) / fact(n - r); }
  function comb(n, r) { if (r < 0 || r > n) return 0; return fact(n) / (fact(r) * fact(n - r)); }
  function fibList(n) { var f = [0, 1]; for (var i = 2; i <= n; i++) f.push(f[i - 1] + f[i - 2]); return f; }

  /* ===== 09/10 cartesian grid + relations ===== */
  MathVerseViz.register("mv-t08-cartesian-grid", function (host) {
    head(host, "graph", "Cartesian product grid — and relations as selected cells", "Choose |A| and |B|; pick a relation and see exactly which pairs it selects.");
    var ctl = MVUI.controls(host, [
      { id: "na", type: "slider", label: "|A| (A = 1..n)", min: 1, max: 6, step: 1, value: 3 },
      { id: "nb", type: "slider", label: "|B| (B = 1..n)", min: 1, max: 6, step: 1, value: 4 },
      { id: "rel", type: "select", label: "relation R (on A x A when square)", options: [
        ["none", "full product \\( A \\times B \\)"],
        ["lt", "\\( a < b \\)"],
        ["le", "\\( a \\le b \\)"],
        ["eq", "\\( a = b \\)"],
        ["par", "same parity"],
        ["ne", "\\( a \\ne b \\)"]
      ], value: "none" }
    ]);
    var ro = MVUI.readout(host);
    var holder = document.createElement("div");
    host.appendChild(holder);
    function R(kind, a, b) {
      switch (kind) {
        case "none": return true;
        case "lt": return a < b;
        case "le": return a <= b;
        case "eq": return a === b;
        case "par": return (a % 2) === (b % 2);
        case "ne": return a !== b;
      }
    }
    function draw() {
      var na = Math.round(ctl.get("na")), nb = Math.round(ctl.get("nb")), kind = ctl.get("rel");
      var square = na === nb && kind !== "none";
      var cnt = 0;
      var h = "<div style='display:inline-block;padding:6px 16px'><table style='border-collapse:collapse'>";
      h += "<tr><td style='padding:4px 10px;color:var(--tx-3)'>A \\ B</td>";
      for (var b = 1; b <= nb; b++) h += "<td style='padding:4px 10px;color:#e2c25c;font-weight:700'>" + b + "</td>";
      h += "</tr>";
      for (var a = 1; a <= na; a++) {
        h += "<tr><td style='padding:4px 10px;color:#d4af37;font-weight:700'>" + a + "</td>";
        for (var b2 = 1; b2 <= nb; b2++) {
          var on = R(kind, a, b2);
          if (on) cnt++;
          h += "<td style='padding:6px 10px;border:1px solid var(--line);text-align:center;font-family:var(--font-mono);font-size:0.8rem;" +
            (on ? "background:rgba(194, 190, 180,0.22);color:#c2beb4;font-weight:700" : "color:var(--tx-3);opacity:0.55") + "'>(" + a + "," + b2 + ")</td>";
        }
        h += "</tr>";
      }
      h += "</table></div>";
      holder.innerHTML = h;
      var msg = "\\( |A \\times B| = " + na + " \\cdot " + nb + " = " + na * nb + " \\)";
      if (kind !== "none") msg += " &nbsp;·&nbsp; selected pairs: <b>" + cnt + "</b>";
      if (square) {
        var reflexive = true, symmetric = true, transitive = true;
        for (var i = 1; i <= na; i++) { if (!R(kind, i, i)) reflexive = false; for (var j = 1; j <= na; j++) { if (R(kind, i, j) !== R(kind, j, i)) symmetric = false; for (var k = 1; k <= na; k++) { if (R(kind, i, j) && R(kind, j, k) && !R(kind, i, k)) transitive = false; } } }
        msg += "<br>on A x A: reflexive <b>" + (reflexive ? "yes" : "no") + "</b> · symmetric <b>" + (symmetric ? "yes" : "no") + "</b> · transitive <b>" + (transitive ? "yes" : "no") + "</b>" +
          (reflexive && symmetric && transitive ? " — <b style='color:#58b98c'>equivalence relation: classes partition A</b>" : " — not an equivalence relation");
      } else if (kind !== "none") {
        msg += "<br>make |A| = |B| to test the relation's properties on A x A";
      }
      ro.set(msg);
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("na", 3); ctl.set("nb", 4); ctl.set("rel", "none"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the grid IS \\( A \\times B \\) — every pair exactly once, \\( |A| \\cdot |B| \\) cells (defaults give \\( 3 \\times 4 = 12 \\)). A relation is any SUBSET of cells: \\( a < b \\) keeps the upper triangle; \\( a = b \\) keeps only the diagonal. Switch to a square grid (|A| = |B|) and the three property tests run live: \\( a \\le b \\) is reflexive + transitive (an order), same-parity is the equivalence one with clean classes, \\( a \\ne b \\) fails reflexivity.");
  });

  /* ===== 11/12 function machine ===== */
  MathVerseViz.register("mv-t08-function-machine", function (host) {
    head(host, "orbit", "Function machine: arrows, collisions and coverage", "Pick a mapping \\( f: \\{1,2,3\\} \\to \\{x,y,z\\} \\) — injective / surjective / bijective are computed live.");
    var cv = MV2D(host, { view: { x0: 0, x1: 10, y0: 0, y1: 6.4 }, height: 300 });
    var dom = [[1.5, 5.2], [1.5, 3.4], [1.5, 1.6]];
    var cod = [[8.5, 5.2], [8.5, 3.4], [8.5, 1.6]];
    var maps = [
      { id: "f1", label: "1→x, 2→y, 3→z", arr: [0, 1, 2] },
      { id: "f2", label: "1→x, 2→x, 3→y", arr: [0, 0, 1] },
      { id: "f3", label: "1→x, 2→y, 3→y", arr: [0, 1, 1] },
      { id: "f4", label: "1→y, 2→z, 3→x", arr: [1, 2, 0] }
    ];
    var ctl = MVUI.controls(host, [
      { id: "m", type: "select", label: "mapping", options: maps.map(function (m) { return [m.id, m.label]; }), value: "f1" }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear();
      var m = maps.filter(function (mm) { return mm.id === ctl.get("m"); })[0];
      var hit = [false, false, false];
      m.arr.forEach(function (t) { hit[t] = true; });
      cv.text("domain {1, 2, 3}", 0.4, 6.0, "#d4af37", 13);
      cv.text("codomain {x, y, z}", 7.0, 6.0, "#e2c25c", 13);
      dom.forEach(function (p, i) { cv.point(p[0], p[1], "#d4af37", 9); cv.text(String(i + 1), p[0] - 0.45, p[1] + 0.08, "#d4af37", 13); });
      var labels = ["x", "y", "z"];
      cod.forEach(function (p, i) {
        cv.point(p[0], p[1], hit[i] ? "#58b98c" : "#6a675f", hit[i] ? 9 : 6);
        cv.text(labels[i], p[0] + 0.3, p[1] + 0.08, hit[i] ? "#58b98c" : "#6a675f", 13);
      });
      m.arr.forEach(function (t, i) {
        var a = dom[i], b = cod[t];
        var off = (i === t) ? 0.16 : 0;
        cv.arrow(a[0] + 0.28, a[1] + off, b[0] - 0.3, b[1] + off - (t - i) * 0.04, "#c2beb4", 2.2);
      });
      var seen = {}, collision = false;
      m.arr.forEach(function (t) { if (seen[t]) collision = true; seen[t] = true; });
      var missed = hit.filter(function (h) { return !h; }).length;
      var inj = !collision, sur = missed === 0, bij = inj && sur;
      ro.set("injective (no collisions): " + (inj ? "<b style='color:#58b98c'>yes</b>" : "<b style='color:#e0635e'>no</b>") +
        " &nbsp;·&nbsp; surjective (range = codomain): " + (sur ? "<b style='color:#58b98c'>yes</b>" : "<b style='color:#e0635e'>no — " + missed + " value(s) missed</b>") +
        " &nbsp;·&nbsp; bijective: " + (bij ? "<b style='color:#58b98c'>yes — inverse exists</b>" : "<b style='color:#e0635e'>no</b>"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("m", "f1"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> every mapping shown is a legal FUNCTION (each input fires exactly one arrow) — the quality labels grade HOW it maps. f1 is bijective: no two arrows share a target AND no target is missed, so it runs backwards. f2 collides (1 and 2 both hit x — not injective) and leaves z empty (not surjective). f3 covers every value but still collides. With \\( |A| = |B| = 3 \\), injective forces surjective — the pigeonhole size argument in action.");
  });

  /* ===== 13/14 proofs: counterexample + induction ===== */
  MathVerseViz.register("mv-t08-proofs", function (host) {
    head(host, "target", "Proof lab: counterexample hunter and induction dominoes", "Test Euler's polynomial for a counterexample, or watch \\( 1 + 2 + ... + n = n(n+1)/2 \\) hold at every n.");
    var cv = MV2D(host, { view: { x0: -1, x1: 45, y0: -4, y1: 20 }, height: 260 });
    var ctl = MVUI.controls(host, [
      { id: "mode", type: "select", label: "tool", options: [
        ["cx", "counterexample: \\( n^2 + n + 41 \\) prime?"],
        ["ind", "induction: \\( \\sum_{i=1}^{n} i = \\frac{n(n+1)}{2} \\)"]
      ], value: "cx" },
      { id: "n", type: "slider", label: "n", min: 0, max: 44, step: 1, value: 3 }
    ]);
    var ro = MVUI.readout(host);
    function isPrime(x) {
      if (x < 2) return false;
      for (var d = 2; d * d <= x; d++) if (x % d === 0) return false;
      return true;
    }
    function factor(x) {
      for (var d = 2; d < x; d++) if (x % d === 0) return d + " × " + (x / d);
      return "prime";
    }
    function draw() {
      cv.clear(); cv.axes(5, 5);
      var n = Math.round(ctl.get("n")), mode = ctl.get("mode");
      if (mode === "cx") {
        var v = n * n + n + 41, pr = isPrime(v);
        cv.plot(function (x) { return (x * x + x + 41) / 10; }, MVU.rgba("#e2c25c", 0.7), 2, [5, 4]);
        for (var k = 0; k <= 44; k++) {
          var vk = k * k + k + 41;
          cv.point(k, Math.min(vk, 19) / 10, isPrime(vk) ? "#58b98c" : "#e0635e", k === n ? 8 : 5);
        }
        var chk = n === 41 ? " 1763 = 41 × 43 — the polynomial is divisible by 41!" : "";
        ro.set("\\( n = " + n + "\\): \\( n^2 + n + 41 = " + v + " \\) — <b style='color:" + (pr ? "#58b98c" : "#e0635e") + "'>" + (pr ? "prime" : "COMPOSITE (" + factor(v) + ")") + "</b>" + chk +
          "<br>40 straight primes (n = 0..39) prove NOTHING — one red dot kills the \\( \\forall \\) claim");
      } else {
        var lhs = 0; for (var i = 1; i <= n; i++) lhs += i;
        var rhs = n * (n + 1) / 2;
        for (var k2 = 1; k2 <= 44; k2++) {
          var s = 0; for (var i2 = 1; i2 <= k2; i2++) s += i2;
          cv.point(k2, Math.min(s, 19) / 2.2, "#a8a49b", k2 === n ? 8 : 4);
        }
        cv.plot(function (x) { return (x * (x + 1) / 2) / 2.2; }, MVU.rgba("#58b98c", 0.8), 2);
        ro.set("base \\( n = 1 \\): 1 = \\frac{1 \\cdot 2}{2} ✓ &nbsp;·&nbsp; at \\( n = " + n + "\\): LHS = <b>" + lhs + "</b>, \\( \\frac{n(n+1)}{2} = \\) <b>" + rhs + "</b> — " + (lhs === rhs ? "<b style='color:#58b98c'>equal ✓</b>" : "MISMATCH?") +
          "<br>step: \\( \\frac{k(k+1)}{2} + (k+1) = \\frac{(k+1)(k+2)}{2} \\) — each domino topples the next");
      }
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("mode", "cx"); ctl.set("n", 3); draw(); });
    draw();
    note(host, "<b>What to notice:</b> LEFT mode: the violet curve hugs 41 for ages — 40 confirming examples — then explodes at \\( n = 41 \\) where every term is divisible by 41 (slide there: 1763 = 41 × 43). RIGHT mode: the cyan dots sit exactly on the green formula for every n you check, and the algebra step shows WHY the next one always falls: assume k, derive k+1. Base case plus step = every domino down; without the base, the chain hangs in the air.");
  });

  /* ===== 15 counting rules ===== */
  MathVerseViz.register("mv-t08-counting-rules", function (host) {
    head(host, "dice", "Sum rule vs product rule: OR adds, AND multiplies", "Slide the two option counts — the dot grid shows the product; the readout compares both rules.");
    var cv = MV2D(host, { view: { x0: 0, x1: 9, y0: 0, y1: 9 }, height: 300 });
    var ctl = MVUI.controls(host, [
      { id: "m", type: "slider", label: "starters m", min: 1, max: 8, step: 1, value: 4 },
      { id: "k", type: "slider", label: "desserts k", min: 1, max: 8, step: 1, value: 3 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var m = Math.round(ctl.get("m")), k = Math.round(ctl.get("k"));
      for (var i = 1; i <= m; i++) for (var j = 1; j <= k; j++) cv.point(i, j, MVU.rgba("#c2beb4", 0.85), 5);
      cv.line(0.5, 0.3, m + 0.6, 0.3, MVU.rgba("#d4af37", 0.6), 2, [4, 4]);
      cv.text("m = " + m + " rows", 0.2, 8.6, "#d4af37", 12);
      cv.text("k = " + k + " columns", m + 1.2, k, "#e2c25c", 12);
      ro.set("choose one of each (AND): \\( m \\cdot k = " + m + " \\times " + k + " = \\) <b>" + m * k + "</b> outcomes (every dot)" +
        "<br>choose exactly one (OR, disjoint): \\( m + k = \\) <b>" + (m + k) + "</b> outcomes &nbsp;·&nbsp; with an overlap of 3: \\( m + k - 3 = \\) <b>" + (m + k - 3) + "</b> (inclusion-exclusion)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("m", 4); ctl.set("k", 3); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the grid grows FAST — each extra starter adds a whole row (multiplicative, exponential-flavored); OR-counts crawl linearly. The classic error is visible here: saying \\( m + k \\) for meals double-counts nothing but MISSES combinations — a meal needs starter AND dessert. When the OR-piles overlap (3 shared items), plain addition double-counts them and inclusion-exclusion subtracts the overlap once.");
  });

  /* ===== 16 permutations vs combinations ===== */
  MathVerseViz.register("mv-t08-perm-comb", function (host) {
    head(host, "calc", "Permutations vs combinations: the \\( r! \\) divider", "Set n and r — bars compare \\( P(n,r) \\) (ordered) with \\( C(n,r) = P(n,r)/r! \\) (unordered).");
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "n", min: 1, max: 10, step: 1, value: 10 },
      { id: "r", type: "slider", label: "r", min: 0, max: 10, step: 1, value: 3 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var n = Math.round(ctl.get("n")), r = Math.min(Math.round(ctl.get("r")), n);
      ctl.set("r", r);
      var labels = [], P = [], C = [];
      for (var k = 0; k <= n; k++) { labels.push("r=" + k); P.push(perm(n, k)); C.push(comb(n, k)); }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280, labels: labels,
        datasets: [
          { label: "P(n, r) — order matters", data: P, color: "#c2beb4" },
          { label: "C(n, r) — order ignored", data: C, color: "#58b98c" }
        ],
        yTitle: "count", xTitle: "r", beginZero: true
      });
      var pnr = perm(n, r), cnr = comb(n, r);
      ro.set("\\( P(" + n + ", " + r + ") = \\frac{" + n + "!}{" + (n - r) + "!} = \\) <b>" + pnr + "</b> &nbsp;·&nbsp; \\( C(" + n + ", " + r + ") = \\frac{P}{r!} = " + pnr + "/" + fact(r) + " = \\) <b>" + cnr + "</b> &nbsp;·&nbsp; symmetry: \\( C(n, n-r) = \\) <b>" + comb(n, n - r) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("n", 10); ctl.set("r", 3); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the violet P-bar towers over the green C-bar by exactly \\( r! \\) — each unordered set owns \\( r! \\) orderings, and dividing strips them. At \\( r = 0 \\) and \\( r = 1 \\) the bars meet (orderings of 0 or 1 items: just 1). The bars peak at \\( r = n/2 \\) — that is the \\( C(n, n-r) \\) symmetry. Podiums (gold-silver-bronze) read the violet bar; committees read the green one.");
  });

  /* ===== 17 pigeonhole + birthday ===== */
  MathVerseViz.register("mv-t08-pigeonhole", function (host) {
    head(host, "bell", "Pigeonhole principle and the birthday curve", "Force collisions by counting, or watch the birthday probability cross 50 percent at 23 people.");
    var ctl = MVUI.controls(host, [
      { id: "mode", type: "select", label: "demo", options: [["ph", "pigeons into holes"], ["bd", "birthday problem (365 days)"]], value: "bd" },
      { id: "m", type: "slider", label: "pigeons / people", min: 1, max: 60, step: 1, value: 23 },
      { id: "k", type: "slider", label: "holes (pigeon mode)", min: 1, max: 12, step: 1, value: 9 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var mode = ctl.get("mode"), m = Math.round(ctl.get("m")), k = Math.round(ctl.get("k"));
      if (mode === "ph") {
        var labels = [], loads = [];
        for (var h = 0; h < k; h++) { labels.push("hole " + (h + 1)); loads.push(Math.floor(m / k) + (h < m % k ? 1 : 0)); }
        if (chart) chart.destroy();
        chart = MVChart.create(host, {
          type: "bar", height: 260, labels: labels,
          datasets: [{ label: "best-case load per hole", data: loads, color: "#c2beb4" }],
          yTitle: "pigeons", xTitle: "holes", beginZero: true
        });
        var ceil = Math.ceil(m / k);
        ro.set("\\( " + m + " \\text{ pigeons, } " + k + " \\text{ holes} \\): some hole holds at least \\( \\lceil " + m + "/" + k + " \\rceil \\approx \\) <b>" + ceil + "</b> — shown is the BEST (most even) split; every other split is worse somewhere" +
          (m > k ? "<br>" + m + " > " + k + " ⇒ at least one hole has 2+ — guaranteed, location unknown" : ""));
      } else {
        var labels2 = [], pv = [], m2 = Math.min(m, 60);
        for (var n = 1; n <= 60; n++) {
          var pn = 1;
          for (var i = 0; i < n; i++) pn *= (365 - i) / 365;
          labels2.push(n);
          pv.push(+(1 - pn).toFixed(4));
        }
        if (chart) chart.destroy();
        chart = MVChart.create(host, {
          type: "line", height: 260, labels: labels2,
          datasets: [{ label: "P(at least one shared birthday)", data: pv, color: "#a8a49b", points: false, fill: false }],
          yTitle: "probability", xTitle: "people", beginZero: true
        });
        var pHere = pv[Math.max(m2 - 1, 0)];
        ro.set("\\( P\\text{(match among } " + m2 + " \\text{ people)} = 1 - \\prod_{i=0}^{" + (m2 - 1) + "} \\frac{365-i}{365} = \\) <b>" + pHere.toFixed(4) + "</b>" +
          (m2 === 23 ? " — <b style='color:#58b98c'>past 50% at just 23 people!</b>" : m2 < 23 ? " — below 50%: keep adding people" : " — far past 50%: collisions are near-certain"));
      }
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("mode", "bd"); ctl.set("m", 23); ctl.set("k", 9); draw(); });
    draw();
    note(host, "<b>What to notice:</b> pigeon mode: with 10 pigeons and 9 holes the fairest split still leaves one hole holding 2 — and the principle speaks only of SOME hole, never which. Birthday mode: the curve doubles up fast because \\( n \\) people create \\( \\binom{n}{2} \\) potential pairs; it crosses 0.5 at \\( n = 23 \\) (slide there) and hits ~0.99 by 60. Intuition says 183; the math says 23 — the single most famous surprise in discrete probability.");
  });

  /* ===== 18/19 recurrences and series ===== */
  MathVerseViz.register("mv-t08-recurrence", function (host) {
    head(host, "chart", "Sequence growth: linear, geometric, Fibonacci, Hanoi", "Pick the recurrence and the term count — bars show the shape, the readout shows the last term and the series sum.");
    var ctl = MVUI.controls(host, [
      { id: "kind", type: "select", label: "recurrence", options: [
        ["lin", "arithmetic: \\( a_n = a_{n-1} + d \\), \\( a_1 = 2 \\)"],
        ["geo", "geometric: \\( a_n = 2 a_{n-1} \\), \\( a_1 = 1 \\)"],
        ["fib", "Fibonacci: \\( F(n) = F(n-1) + F(n-2) \\)"],
        ["han", "Hanoi: \\( h_n = 2 h_{n-1} + 1 \\)"]
      ], value: "geo" },
      { id: "n", type: "slider", label: "terms", min: 3, max: 15, step: 1, value: 10 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function seq(kind, n) {
      var out = [];
      if (kind === "lin") { for (var i = 0; i < n; i++) out.push(2 + i); }
      else if (kind === "geo") { for (var i2 = 0; i2 < n; i2++) out.push(Math.pow(2, i2)); }
      else if (kind === "fib") { var f = fibList(n); out = f.slice(0, n); }
      else { for (var i3 = 1; i3 <= n; i3++) out.push(Math.pow(2, i3) - 1); }
      return out;
    }
    function draw() {
      var kind = ctl.get("kind"), n = Math.round(ctl.get("n"));
      var s = seq(kind, n);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 270, labels: s.map(function (_, i) { return i + 1; }),
        datasets: [{ label: "term a(n)", data: s, color: "#c2beb4" }],
        yTitle: "term", xTitle: "n", beginZero: true
      });
      var sum = s.reduce(function (a, b) { return a + b; }, 0);
      var closed = { lin: "\\( a_n = 2 + (n-1) \\) — linear", geo: "\\( a_n = 2^{n-1} \\) — exponential", fib: "\\( F(n) \\approx \\varphi^n / \\sqrt{5} \\) — golden-ratio exponential", han: "\\( h_n = 2^n - 1 \\) — exponential" }[kind];
      ro.set("last term (\\( n = " + n + " \\)): <b>" + s[n - 1] + "</b> &nbsp;·&nbsp; series sum \\( S_{" + n + "} = \\) <b>" + sum + "</b> &nbsp;·&nbsp; shape: " + closed +
        (kind === "geo" && n >= 10 ? " &nbsp;·&nbsp; \\( 1 + 2 + ... + 2^{9} = 2^{10} - 1 = \\) " + (Math.pow(2, n) - 1) + " — one less than the next term" : "") +
        (kind === "fib" && n >= 10 ? " &nbsp;·&nbsp; \\( F(10) = \\) <b>" + s[9] + "</b>" : "") +
        (kind === "han" && n >= 5 ? " &nbsp;·&nbsp; \\( h_5 = \\) <b>" + s[4] + "</b> moves for 5 disks" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("kind", "geo"); ctl.set("n", 10); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the bar shapes ARE the growth classes: arithmetic climbs a straight staircase (add a constant), geometric doubles each bar (multiply), Fibonacci bends upward between them, Hanoi tracks \\( 2^n - 1 \\). Same rule + different seeds gives different sequences — initial conditions are half the definition. Switch to Fibonacci with 10 terms: \\( F(10) = 55 \\). The geometric sum always lands one below the next power of 2 — \\( 2^{10} - 1 = 1023 \\).");
  });
})();
