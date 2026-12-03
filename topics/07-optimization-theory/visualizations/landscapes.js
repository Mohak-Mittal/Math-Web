/* MathVerse — T07 visualizations: landscapes.js
   Modules: mv-opt-landscape-gallery, mv-optima-local-global,
            mv-convexity-morph, mv-feasible-region
   Concepts served: 01-05, 06, 07, 03/04/08. */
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

  /* ============ loss-landscape gallery: click to drop balls, descend ============ */
  MathVerseViz.register("mv-opt-landscape-gallery", function (host) {
    head(host, "target", "Loss landscape gallery — drop balls and descend", "Pick a landscape, click anywhere to drop a ball: it walks downhill (gradient descent) and settles in a basin.");
    var cv = MV2D(host, { view: { x0: -4.2, x1: 4.2, y0: -5.5, y1: 6.5 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "land", type: "select", label: "landscape", options: [["bowl", "smooth bowl (convex)"], ["well", "double well"], ["rip", "ripples (many minima)"], ["cub", "cubic (saddle flavor)"]], value: "rip" },
      { id: "n", type: "slider", label: "scatter balls", min: 2, max: 16, step: 1, value: 8 },
      { id: "eta", type: "slider", label: "step η", min: 0.02, max: 0.4, step: 0.02, value: 0.1 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Scatter and descend", onClick: scatter },
        { label: "Clear", onClick: function () { balls = []; draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var LAND = {
      bowl: { f: function (x) { return x * x * 0.5; }, g: function (x) { return x; }, glMin: 0 },
      well: { f: function (x) { return x * x * x * x - 4 * x * x; }, g: function (x) { return 4 * x * x * x - 8 * x; }, glMin: -4 },
      rip: { f: function (x) { return 0.12 * x * x + Math.sin(2 * x); }, g: function (x) { return 0.24 * x + 2 * Math.cos(2 * x); }, glMin: null },
      cub: { f: function (x) { return 0.25 * x * x * x - x; }, g: function (x) { return 0.75 * x * x - 1; }, glMin: null }
    };
    var balls = [];
    function descend(x0) {
      var L = LAND[ctl.get("land")], eta = ctl.get("eta");
      var path = [[x0, L.f(x0)]], x = x0, k;
      for (k = 0; k < 80; k++) {
        x = x - eta * L.g(x);
        path.push([x, L.f(x)]);
        if (Math.abs(L.g(x)) < 1e-3) break;
      }
      return path;
    }
    function scatter() {
      var r = MVU.mulberry32(20260107 + Math.floor(Math.random() * 1e6));
      balls = [];
      var n = Math.round(ctl.get("n"));
      for (var i = 0; i < n; i++) balls.push(descend(-3.8 + r() * 7.6));
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var L = LAND[ctl.get("land")];
      cv.plot(L.f, "#c9a53a", 2.6);
      balls.forEach(function (p, i) {
        for (var k = 0; k < p.length - 1; k++) cv.line(p[k][0], p[k][1] + 0.12, p[k + 1][0], p[k + 1][1] + 0.12, MVU.rgba("#d4af37", 0.55), 1.4);
        cv.point(p[0][0], p[0][1] + 0.12, "#e2c25c", 4);
        cv.point(p[p.length - 1][0], p[p.length - 1][1] + 0.12, "#a8a49b", 5.5);
        cv.text("b" + (i + 1), p[p.length - 1][0], p[p.length - 1][1] + 0.55, "#a19d94", 10);
      });
      var ends = {};
      balls.forEach(function (p) { ends[MVU.fmt(p[p.length - 1][0], 1)] = true; });
      var msg = balls.length ? Object.keys(ends).length + " distinct basin(s) reached by " + balls.length + " balls" : "Click the canvas to drop a ball, or scatter a few.";
      ro.set(msg + " &nbsp;·&nbsp; \\(\\eta = \\) " + MVU.fmt(ctl.get("eta"), 2) + " &nbsp;·&nbsp; violet = start, cyan = where the ball settled (a local minimum)");
      MVU.renderMath(host);
    }
    cv.canvas.addEventListener("click", function (e) {
      var x = cv.invX(e.offsetX);
      balls.push(descend(MVU.clamp(x, -4, 4)));
      draw();
    });
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("land", "rip"); ctl.set("eta", 0.1); balls = []; scatter(); });
    scatter();
    note(host, "<b>What to notice:</b> on the smooth bowl every ball reaches the same bottom (one basin — convex world). Switch to <i>double well</i> or <i>ripples</i>: balls split into separate basins, each settling at a LOCAL minimum — where you start decides where you end. This is the whole risk of non-convex training, and the reason practitioners use several random seeds.");
  });

  /* ============ local vs global: classify a clicked point ============ */
  MathVerseViz.register("mv-optima-local-global", function (host) {
    head(host, "orbit", "Local vs global optima — click a point to classify it", "The cyan window is the ε-neighborhood: best inside it is a LOCAL extreme; best on the whole curve is GLOBAL.");
    var cv = MV2D(host, { view: { x0: -2.6, x1: 2.6, y0: -6, y1: 6 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "fn", type: "select", label: "function", options: [["w", "\\(x^4 - 4x^2\\)"], ["c", "\\(x^3 - 3x\\)"], ["r", "\\(0.2x^2 + \\sin 2x\\)"]], value: "w" },
      { id: "eps", type: "slider", label: "neighborhood ε", min: 0.1, max: 1.5, step: 0.05, value: 0.4 },
      { id: "btns", type: "buttons", buttons: [{ label: "Mark all critical points", onClick: markAll }] }
    ]);
    var ro = MVUI.readout(host);
    var FNS = {
      w: { f: function (x) { return x * x * x * x - 4 * x * x; }, crit: [0, Math.sqrt(2), -Math.sqrt(2)] },
      c: { f: function (x) { return x * x * x - 3 * x; }, crit: [1, -1] },
      r: { f: function (x) { return 0.2 * x * x + Math.sin(2 * x); }, crit: null }
    };
    var clicked = null, marks = [];
    function numCrit(F) {
      if (F.crit) return F.crit;
      var out = [], h = 0.001, px = F.f(-2.5), prev = (F.f(-2.5 + h) - px) / h;
      for (var x = -2.5 + h; x <= 2.5; x += 0.01) {
        var d = (F.f(x + h) - F.f(x)) / h;
        if (prev === 0 || (prev > 0) !== (d > 0)) out.push(x);
        prev = d;
      }
      return out;
    }
    function classify(x) {
      var F = FNS[ctl.get("fn")], e = ctl.get("eps"), fx = F.f(x);
      var l = F.f(x - e), r = F.f(x + e);
      var kind = (fx <= l && fx <= r) ? "local minimum" : (fx >= l && fx >= r) ? "local maximum" : "neither (inside the window it is not an extreme)";
      var gmin = Infinity, gx = 0;
      for (var t = -2.5; t <= 2.5; t += 0.005) { var v = F.f(t); if (v < gmin) { gmin = v; gx = t; } }
      var isGlobal = Math.abs(fx - gmin) < 0.05;
      return { fx: fx, kind: kind, gmin: gmin, gx: gx, isGlobal: isGlobal };
    }
    function markAll() {
      marks = numCrit(FNS[ctl.get("fn")]).slice();
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var F = FNS[ctl.get("fn")];
      cv.plot(F.f, "#c9a53a", 2.6);
      marks.forEach(function (x, i) { cv.point(x, F.f(x), "#e8c96a", 5); cv.text("c" + (i + 1), x, F.f(x) + 0.5, "#e8c96a", 10); });
      if (clicked !== null) {
        var e = ctl.get("eps");
        cv.line(clicked - e, F.f(clicked - e) - 0.3, clicked - e, F.f(clicked - e) + 0.9, MVU.rgba("#a8a49b", 0.7), 1.6, [4, 3]);
        cv.line(clicked + e, F.f(clicked + e) - 0.3, clicked + e, F.f(clicked + e) + 0.9, MVU.rgba("#a8a49b", 0.7), 1.6, [4, 3]);
        cv.point(clicked, F.f(clicked), "#d4af37", 6.5);
        var C = classify(clicked);
        cv.text(C.kind, clicked + 0.15, F.f(clicked) - 0.9, "#eceae4", 11);
      }
      var msg = clicked === null ? "Click anywhere on the curve." : (function () {
        var C = classify(clicked);
        return "clicked \\(x = \\) " + MVU.fmt(clicked, 2) + ", \\(f = \\) <b>" + MVU.fmt(C.fx, 2) + "</b> ⇒ " + C.kind +
          (C.isGlobal ? " — and it IS the global minimum (best on the whole view, \\(f_{\\min} = \\) " + MVU.fmt(C.gmin, 2) + ")" : " — NOT global: the curve reaches \\(f_{\\min} = \\) " + MVU.fmt(C.gmin, 2) + " near \\(x = \\) " + MVU.fmt(C.gx, 2));
      })();
      ro.set(msg);
      MVU.renderMath(host);
    }
    cv.canvas.addEventListener("click", function (e) { clicked = cv.invX(e.offsetX); draw(); });
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("fn", "w"); ctl.set("eps", 0.4); clicked = null; marks = []; draw(); });
    draw();
    note(host, "<b>What to notice:</b> shrink ε and almost any dip qualifies as a local minimum — locality is a matter of window size. Click the middle bump of \\(x^4-4x^2\\): local MAXIMUM at \\(x=0\\), while the two valleys reach \\(f = -4\\) (global). On \\(x^3-3x\\) the local minimum at \\(x=1\\) is never global — the curve dives to \\(-\\infty\\) on the left. Yellow marks show all critical points: optima hide only among them (plus the view's edges).");
  });

  /* ============ convexity morph: chord test + second derivative ============ */
  MathVerseViz.register("mv-convexity-morph", function (host) {
    head(host, "wave", "Convexity morph — bend the bowl until it breaks", "Slide the mix: the curve morphs from a convex bowl to a W. The chord test and curvature \\(f''\\) tell you exactly when convexity dies.");
    var cv = MV2D(host, { view: { x0: -2.8, x1: 2.8, y0: -5.5, y1: 6 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "s", type: "slider", label: "non-convex mix s", min: 0, max: 1, step: 0.01, value: 0 },
      { id: "a", type: "slider", label: "chord left a", min: -2.5, max: 2.5, step: 0.05, value: -1.5 },
      { id: "b", type: "slider", label: "chord right b", min: -2.5, max: 2.5, step: 0.05, value: 1.5 },
      { id: "show2", type: "checkbox", label: "show \\(f''\\)", value: false }
    ]);
    var ro = MVUI.readout(host);
    function f(x, s) { return (1 - s) * x * x + s * (x * x * x * x - 4 * x * x); }
    function f2(x, s) { return 2 * (1 - s) + s * (12 * x * x - 8); }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var s = ctl.get("s");
      cv.plot(function (x) { return f(x, s); }, "#c9a53a", 2.8);
      if (ctl.get("show2")) cv.plot(function (x) { return f2(x, s); }, "#e2c25c", 1.8, [5, 4]);
      var a = Math.min(ctl.get("a"), ctl.get("b")), b = Math.max(ctl.get("a"), ctl.get("b"));
      cv.point(a, f(a, s), "#d4af37", 5); cv.point(b, f(b, s), "#d4af37", 5);
      cv.line(a, f(a, s), b, f(b, s), "#a8a49b", 2.2, [6, 4]); // the chord
      var m = (a + b) / 2;
      cv.point(m, f(m, s), "#eceae4", 5.5);
      var min2 = Infinity;
      for (var x = -2.5; x <= 2.5; x += 0.01) min2 = Math.min(min2, f2(x, s));
      var chordVal = (f(a, s) + f(b, s)) / 2, midVal = f(m, s);
      var pairOK = midVal <= chordVal + 1e-9;
      ro.set("chord test: \\(f(\\text{mid}) = \\) <b>" + MVU.fmt(midVal, 2) + "</b> vs chord average \\(= \\) <b>" + MVU.fmt(chordVal, 2) + "</b> ⇒ this chord " + (pairOK ? "obeys" : "VIOLATES") + " convexity" +
        "<br>curvature \\(\\min f'' = \\) " + MVU.fmt(min2, 2) + " over the view ⇒ curve is " + (min2 >= -1e-9 ? "CONVEX (\\(f'' \\ge 0\\) everywhere)" : "NOT convex (some \\(f'' < 0\\) — dents exist)"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("s", 0); ctl.set("a", -1.5); ctl.set("b", 1.5); ctl.set("show2", false); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at \\(s = 0\\) the chord always sits on or above the curve — convex. Push \\(s\\) past <b>0.25</b> and the dashed \\(f''\\) dips below zero: a dent is born, the W appears, and some chord (pick \\(a, b\\) across the middle bump) now cuts BELOW the graph. Convexity is not a vibe — it is the exact moment \\(\\min f''\\) crosses zero. Bonus: \\(f'' = 2 - 8s + 12s\\,x^{2}\\), so the break happens exactly at \\(s = 0.25\\).");
  });

  /* ============ feasible region: constraints, vertices, LP objective ============ */
  MathVerseViz.register("mv-feasible-region", function (host) {
    head(host, "layers", "Feasible region — constraints carve, corners win", "Each inequality slices a half-plane; the surviving polygon is feasible. A linear objective peaks at a vertex — click inside/outside to test points.");
    var cv = MV2D(host, { view: { x0: -0.8, x1: 6.8, y0: -0.8, y1: 6.8 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "a", type: "slider", label: "c1: x + a·y ≤ b1 — slope a", min: 0.2, max: 4, step: 0.1, value: 2 },
      { id: "b1", type: "slider", label: "c1 budget b1", min: 2, max: 10, step: 0.5, value: 8 },
      { id: "b2", type: "slider", label: "c2: 2x + y ≤ b2", min: 2, max: 14, step: 0.5, value: 12 },
      { id: "cx", type: "slider", label: "objective coeff x", min: 0, max: 6, step: 0.5, value: 3 },
      { id: "cy", type: "slider", label: "objective coeff y", min: 0, max: 6, step: 0.5, value: 5 }
    ]);
    var ro = MVUI.readout(host);
    var CONS = { a: 2, b1: 8, b2: 12 };
    function clip(poly, A, B, C) { // keep points with A x + B y <= C
      var out = [];
      for (var i = 0; i < poly.length; i++) {
        var p = poly[i], q = poly[(i + 1) % poly.length];
        var pin = A * p[0] + B * p[1] <= C, qin = A * q[0] + B * q[1] <= C;
        if (pin) out.push(p);
        if (pin !== qin) {
          var t = (C - (A * p[0] + B * p[1])) / ((A * (q[0] - p[0])) + (B * (q[1] - p[1])));
          out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
        }
      }
      return out;
    }
    function region() {
      var a = ctl.get("a"), b1 = ctl.get("b1"), b2 = ctl.get("b2");
      var poly = [[0, 0], [7, 0], [7, 7], [0, 7]];
      poly = clip(poly, 1, 0, 7 + 1e-9); poly = clip(poly, -1, 0, 0 + 1e-9); // x <= 7, x >= 0
      poly = clip(poly, 0, 1, 7 + 1e-9); poly = clip(poly, 0, -1, 0 + 1e-9); // y <= 7, y >= 0
      poly = clip(poly, 1, a, b1 + 1e-9); poly = clip(poly, 2, 1, b2 + 1e-9);
      return poly;
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var a = ctl.get("a"), b1 = ctl.get("b1"), b2 = ctl.get("b2");
      var poly = region();
      // shade feasible polygon
      cv.ctx.beginPath();
      poly.forEach(function (p, i) { if (i === 0) cv.ctx.moveTo(cv.X(p[0]), cv.Y(p[1])); else cv.ctx.lineTo(cv.X(p[0]), cv.Y(p[1])); });
      cv.ctx.closePath();
      cv.ctx.fillStyle = MVU.rgba("#c9a53a", 0.22); cv.ctx.fill();
      // constraint lines
      cv.line(-1, b1, 7.5, b1 - a * 7.5, "#d4af37", 2.2);
      cv.text("x + " + MVU.fmt(a, 1) + "y = " + MVU.fmt(b1, 1), 0.1, b1 + 0.3, "#d4af37", 11);
      cv.line(-1, b2 + 2, 7.5, b2 - 15, "#e2c25c", 2.2);
      cv.text("2x + y = " + MVU.fmt(b2, 1), 4.2, b2 - 2 * 4.2 + 0.35, "#e2c25c", 11);
      // objective iso-line through best vertex
      var cx = ctl.get("cx"), cy = ctl.get("cy");
      var best = null, bv = -Infinity;
      poly.forEach(function (p) { var v = cx * p[0] + cy * p[1]; if (v > bv) { bv = v; best = p; } });
      if (best && (cx > 0 || cy > 0)) {
        var g = Math.hypot(cx, cy) || 1, s = 3;
        cv.line(best[0] - cy / g * s, best[1] + cx / g * s, best[0] + cy / g * s, best[1] - cx / g * s, "#a8a49b", 1.8, [5, 4]);
        cv.point(best[0], best[1], "#e8c96a", 7);
        cv.arrow(best[0], best[1], best[0] + cx / g * 1.4, best[1] + cy / g * 1.4, "#a8a49b", 2.2);
        cv.text("best", best[0] + 0.15, best[1] + 0.35, "#e8c96a", 11);
      }
      var rows = poly.map(function (p) {
        return "(" + MVU.fmt(p[0], 2) + ", " + MVU.fmt(p[1], 2) + ") → " + MVU.fmt(cx * p[0] + cy * p[1], 2);
      }).join(" &nbsp;·&nbsp; ");
      ro.set("vertices (objective value): " + rows + "<br>optimum at <b>(" + (best ? MVU.fmt(best[0], 2) : "-") + ", " + (best ? MVU.fmt(best[1], 2) : "-") + ")</b> with value <b>" + MVU.fmt(bv, 2) + "</b> — a corner, as the vertex theorem promises");
      MVU.renderMath(host);
    }
    cv.canvas.addEventListener("click", function (e) {
      var x = cv.invX(e.offsetX), y = cv.invY(e.offsetY);
      var a = ctl.get("a"), b1 = ctl.get("b1"), b2 = ctl.get("b2");
      var ok = x >= 0 && y >= 0 && x + a * y <= b1 + 1e-9 && 2 * x + y <= b2 + 1e-9;
      cv.point(x, y, ok ? "#58b98c" : "#e0635e", 6);
      ro.set("clicked (" + MVU.fmt(x, 2) + ", " + MVU.fmt(y, 2) + "): " + (ok ? "FEASIBLE (inside the shaded polygon)" : "INFEASIBLE (some constraint is violated)") + " &nbsp;·&nbsp; objective here = " + MVU.fmt(ctl.get("cx") * x + ctl.get("cy") * y, 2));
      MVU.renderMath(host);
    });
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("a", 2); ctl.set("b1", 8); ctl.set("b2", 12); ctl.set("cx", 3); ctl.set("cy", 5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> every constraint is a wall; the orange polygon is what survives all walls at once (an AND of half-planes — always convex). The dashed cyan iso-line of the objective can slide: it always stops against a CORNER. Turn the objective to \\(0x + 6y\\) and the best corner jumps to the y-axis: the objective, not taste, picks the vertex. Click outside the polygon — infeasibility, and the solver's answer is no.");
  });
})();
