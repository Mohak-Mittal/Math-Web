/* MathVerse — T02 visualizations: multivar.js
   Modules: mv-partial-surface, mv-gradient-surface, mv-jacobian-grid,
            mv-hessian-curvature, mv-integral-area, mv-multiple-integral,
            mv-vector-field, mv-matrix-calc-quad, mv-backprop-net    */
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

  /* ============ 3D surface with partial slopes ============ */
  MathVerseViz.register("mv-partial-surface", function (host) {
    head(host, "cube", "Multivariable surface & partial derivatives", "A 3D surface z = f(x, y) with tangent lines showing ∂f/∂x and ∂f/∂y at a moving point.");
    var scene = MV3D(host, { camPos: [7, 7, 8] });
    var ctl = MVUI.controls(host, [
      { id: "f", type: "select", label: "surface", options: [["bowl", "bowl: x² + y²"], ["sad", "saddle: x² − y²"], ["ripple", "ripple: sin(x)·cos(y)"]], value: "bowl" },
      { id: "px", type: "slider", label: "point x", min: -2.5, max: 2.5, step: 0.1, value: 1.2 },
      { id: "py", type: "slider", label: "point y", min: -2.5, max: 2.5, step: 0.1, value: 0.8 },
      { id: "cross", type: "checkbox", label: "show slicing curves", value: true }
    ]);
    var ro = MVUI.readout(host);
    var objs = [];
    var F = {
      bowl: { f: function (x, y) { return (x * x + y * y) / 3; }, fx: function (x) { return 2 * x / 3; }, fy: function (y) { return 2 * y / 3; }, dom: [-2.5, 2.5] },
      sad: { f: function (x, y) { return (x * x - y * y) / 3; }, fx: function (x) { return 2 * x / 3; }, fy: function (y) { return -2 * y / 3; }, dom: [-2.5, 2.5] },
      ripple: { f: function (x, y) { return Math.sin(x) * Math.cos(y); }, fx: function (x, y) { return Math.cos(x) * Math.cos(y); }, fy: function (x, y) { return -Math.sin(x) * Math.sin(y); }, dom: [-3, 3] }
    };
    function rebuild() {
      objs.forEach(function (o) { scene.scene.remove(o); });
      objs = [];
      var S = F[ctl.get("f")], d = S.dom;
      var mesh = scene.surface(function (u, v) { return [u, S.f(u, v), v]; }, d, d, 44, 44, 0xd4af37, 0.55);
      objs.push(mesh);
      drawPoint();
    }
    function drawPoint() {
      // remove previous markers (keep mesh at index 0)
      while (objs.length > 1) { scene.scene.remove(objs.pop()); }
      var S = F[ctl.get("f")];
      var x = ctl.get("px"), y = ctl.get("py"), z = S.f(x, y);
      objs.push(scene.ball([x, z, y], 0xa8a49b, 0.11));
      var fx = S.fx(x, y), fy = S.fy(x, y);
      var Lx = 1.1;
      // ∂f/∂x tangent line along x-direction: [x±L, z±fx*L, y]
      objs.push(scene.polyline([[x - Lx, z - fx * Lx, y], [x + Lx, z + fx * Lx, y]], 0xe8c96a, 1));
      objs.push(scene.label("∂f/∂x = " + MVU.fmt(fx, 2), [x + Lx * 0.7, z + fx * Lx * 0.7 + 0.3, y], "#e8c96a", 0.010));
      var Ly = 1.1;
      objs.push(scene.polyline([[x, z, y - Ly], [x, z, y + Ly]], 0xa8a49b, 1));
      objs.push(scene.label("∂f/∂y = " + MVU.fmt(fy, 2), [x, z + 0.35, y + Ly * 0.7], "#a8a49b", 0.010));
      if (ctl.get("cross")) {
        var ptsX = [], ptsY = [];
        for (var t = -2.6; t <= 2.6; t += 0.15) {
          ptsX.push([t, S.f(t, y), y]);
          ptsY.push([x, S.f(x, t), t]);
        }
        objs.push(scene.polyline(ptsX, 0xe8c96a, 0.9));
        objs.push(scene.polyline(ptsY, 0xa8a49b, 0.9));
      }
      ro.set("f(" + MVU.fmt(x, 1) + ", " + MVU.fmt(y, 1) + ") = <b>" + MVU.fmt(z, 3) + "</b> &nbsp;·&nbsp; ∂f/∂x = <b>" + MVU.fmt(fx, 3) + "</b> (yellow slope) &nbsp;·&nbsp; ∂f/∂y = <b>" + MVU.fmt(fy, 3) + "</b> (cyan slope)");
    }
    ctl.on("__change", function () {
      if (!objs.length || ["bowl", "sad", "ripple"].indexOf(ctl.get("f")) >= 0) rebuild();
    });
    ctl.setReset(function () { ctl.set("f", "bowl"); ctl.set("px", 1.2); ctl.set("py", 0.8); scene.resetView(); rebuild(); });
    rebuild();
    note(host, "<b>What to notice:</b> each colored tangent line is an ordinary 1D derivative of a SLICE: fix \\(y\\), vary \\(x\\) (yellow curve) — its slope is \\(\\partial f/\\partial x\\). The two partials are independent axis-slopes of the same point; together they build the gradient (next module). Rotate the scene freely.");
  });

  /* ============ gradient arrows + directional slope on bowl ============ */
  MathVerseViz.register("mv-gradient-surface", function (host) {
    head(host, "target", "The gradient: steepest-ascent compass", "The arrow on the surface points uphill; move the point and watch it swing toward the peak slope.");
    var scene = MV3D(host, { camPos: [6.5, 6.5, 8] });
    var ctl = MVUI.controls(host, [
      { id: "px", type: "slider", label: "point x", min: -2.5, max: 2.5, step: 0.1, value: 1.5 },
      { id: "py", type: "slider", label: "point y", min: -2.5, max: 2.5, step: 0.1, value: -1 },
      { id: "ang", type: "slider", label: "walk direction θ", min: -180, max: 180, step: 1, value: 20 },
      { id: "btns", type: "buttons", buttons: [{ label: "Step downhill (GD)", onClick: stepDown }] }
    ]);
    var ro = MVUI.readout(host);
    var objs = [];
    var f = function (x, y) { return (x * x + y * y) / 3; };
    var fx = function (x) { return 2 * x / 3; };
    var fy = function (y) { return 2 * y / 3; };
    var mesh = null;
    function rebuild() {
      if (mesh) scene.scene.remove(mesh);
      mesh = scene.surface(function (u, v) { return [u, f(u, v), v]; }, [-2.5, 2.5], [-2.5, 2.5], 40, 40, 0xd4af37, 0.55);
      drawPoint();
    }
    function drawPoint() {
      while (objs.length) scene.scene.remove(objs.pop());
      var x = ctl.get("px"), y = ctl.get("py"), z = f(x, y);
      objs.push(scene.ball([x, z, y], 0xa8a49b, 0.12));
      var gx = fx(x), gy = fy(y);
      var gn = Math.sqrt(gx * gx + gy * gy) || 1e-9;
      // gradient arrow on surface (uphill)
      objs.push(scene.arrow([gx / gn, 2 * gn / gn * 0 + Math.sqrt(gx * gx + gy * gy) / 3, gy / gn], [x, z, y], 1.4, 0xe8c96a, 0.16));
      objs.push(scene.label("∇f", [x + gx / gn * 1.2, z + 0.5, y + gy / gn * 1.2], "#e8c96a", 0.012));
      // walking direction tangent slope (directional derivative)
      var a = ctl.get("ang") * Math.PI / 180;
      var ux = Math.cos(a), uy = Math.sin(a);
      var dd = gx * ux + gy * uy;
      var L = 1.3;
      objs.push(scene.polyline([[x, z + dd * 0, y], [x + ux * L, z + dd * 0, y + uy * L]], 0xa8a49b, 1));
      objs.push(scene.polyline([[x, z, y], [x + ux * L, z + dd, y + uy * L]], 0xa8a49b, 1));
      objs.push(scene.label("Dᵤf = " + MVU.fmt(dd, 2), [x + ux * L, z + dd + 0.25, y + uy * L], "#a8a49b", 0.010));
      ro.set("∇f = <b>(" + MVU.fmt(gx, 2) + ", " + MVU.fmt(gy, 2) + ")</b>, ‖∇f‖ = <b>" + MVU.fmt(gn, 3) + "</b> &nbsp;·&nbsp; slope along θ=" + ctl.get("ang") + "°: <b>" + MVU.fmt(dd, 3) + "</b> &nbsp;·&nbsp; best θ (uphill) = <b>" + MVU.fmt(Math.atan2(gy, gx) * 180 / Math.PI, 1) + "°</b>");
    }
    function stepDown() {
      var x = ctl.get("px"), y = ctl.get("py");
      var eta = 0.5;
      ctl.set("px", MVU.clamp(x - eta * fx(x), -2.5, 2.5));
      ctl.set("py", MVU.clamp(y - eta * fy(y), -2.5, 2.5));
      drawPoint();
    }
    ctl.on("__change", function () { if (!mesh) rebuild(); else drawPoint(); });
    ctl.setReset(function () { ctl.set("px", 1.5); ctl.set("py", -1); ctl.set("ang", 20); scene.resetView(); rebuild(); });
    rebuild();
    note(host, "<b>What to notice:</b> the yellow arrow is \\(\\nabla f = (2x/3,\\ 2y/3)\\) drawn ON the surface — always pointing uphill. The cyan path is your chosen walk direction; its slope \\(D_uf = \\nabla f\\cdot\\vec{u}\\) peaks exactly when θ matches the gradient's angle (check the readout). Press <i>Step downhill</i> to take a real gradient-descent step toward the bowl's center.");
  });

  /* ============ Jacobian: grid transformation ============ */
  MathVerseViz.register("mv-jacobian-grid", function (host) {
    head(host, "layers", "Jacobian: how a map warps a grid", "The map (x,y) → (u,v) pulls every grid point; the Jacobian matrix predicts each local stretch.");
    var cv = MV2D(host, { view: { x0: -3, x1: 6, y0: -3, y1: 6 }, height: 380 });
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var presetSel = document.createElement("div");
    presetSel.className = "viz-ctrl";
    presetSel.innerHTML = "<label><span>map</span></label><select id='jg-map'>" +
      "<option value='lin'>linear: (2x+0.3y, 0.3y)</option><option value='rot'>rotation+scale</option><option value='nl'>nonlinear: (x, y+0.4x²)</option></select>";
    wrap.appendChild(presetSel);
    var ro = MVUI.readout(host);
    var M = [[2, 0.3], [0, 0.3]];
    function mapP(p) {
      var m = document.getElementById("jg-map").value;
      if (m === "lin") return [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
      if (m === "rot") { var a = 0.5; return [Math.cos(a) * p[0] * 1.4 - Math.sin(a) * p[1] * 1.4 + 1, Math.sin(a) * p[0] * 1.4 + Math.cos(a) * p[1] * 1.4 + 1]; }
      return [p[0] + 2.5, p[1] + 0.4 * p[0] * p[0]];
    }
    function jacAt(p) {
      var m = document.getElementById("jg-map").value;
      if (m === "lin") return [[M[0][0], M[0][1]], [M[1][0], M[1][1]]];
      if (m === "rot") { var a = 0.5, c = 1.4 * Math.cos(a), s = 1.4 * Math.sin(a); return [[c, -s], [s, c]]; }
      return [[1, 0], [0.8 * p[0], 1]];
    }
    function draw() {
      cv.clear();
      // light grid
      cv.ctx.strokeStyle = MVU.rgba("#d4af37", 0.35); cv.ctx.lineWidth = 1.2;
      for (var i = -2; i <= 2; i++) {
        cv.ctx.beginPath();
        for (var t = -2; t <= 2; t += 0.1) { var p = mapP([t, i]); if (t === -2) cv.ctx.moveTo(cv.X(p[0]), cv.Y(p[1])); else cv.ctx.lineTo(cv.X(p[0]), cv.Y(p[1])); }
        cv.ctx.stroke();
        cv.ctx.beginPath();
        for (var t2 = -2; t2 <= 2; t2 += 0.1) { var p2 = mapP([i, t2]); if (t2 === -2) cv.ctx.moveTo(cv.X(p2[0]), cv.Y(p2[1])); else cv.ctx.lineTo(cv.X(p2[0]), cv.Y(p2[1])); }
        cv.ctx.stroke();
      }
      var J = jacAt([1, 1]);
      var det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
      var name = { lin: "linear", rot: "rotation+scale", nl: "nonlinear" }[document.getElementById("jg-map").value];
      ro.set("map: <b>" + name + "</b> &nbsp;·&nbsp; J at (1,1) = <b>[[" + MVU.fmt(J[0][0], 2) + ", " + MVU.fmt(J[0][1], 2) + "], [" + MVU.fmt(J[1][0], 2) + ", " + MVU.fmt(J[1][1], 2) + "]]</b> &nbsp;·&nbsp; det J (local area ×) = <b>" + MVU.fmt(det, 3) + "</b>");
    }
    document.getElementById("jg-map").addEventListener("change", function () {
      M = [[2, 0.3], [0, 0.3]];
      draw();
    });
    ctl_setReset(host, function () { draw(); });
    draw();
    note(host, "<b>What to notice:</b> the blue grid shows where the map pulls every point. The <b>Jacobian</b> is the local matrix version of this warping: near any point, the complicated map behaves like \\(J\\). For the nonlinear map, \\(J\\) depends on location (\\(\\partial v/\\partial x = 0.8x\\)) — local linearization in action; \\(\\det J\\) predicts local area stretching (change-of-variables in flows).");
    function ctl_setReset(h, fn) { /* small local reset hook */ h.__reset = fn; }
  });

  /* ============ Hessian: curvature contours ============ */
  MathVerseViz.register("mv-hessian-curvature", function (host) {
    head(host, "orbit", "Hessian: the valley's curvature report", "A quadratic surface's contours; the Hessian's eigenvalues give the curvatures along the principal axes.");
    var cv = MV2D(host, { view: { x0: -4, x1: 4, y0: -3.2, y1: 3.2 }, height: 380 });
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A = [[2, 0.6], [0.6, 0.7]];
    MVUI.matrix(wrap, A, draw, "Symmetric Hessian A = [[a, b], [b, c]]");
    var ro = MVUI.readout(host);
    function eig(M) {
      var tr = M[0][0] + M[1][1], dt = M[0][0] * M[1][1] - M[0][1] * M[1][0];
      var disc = Math.max(tr * tr / 4 - dt, 0);
      return [tr / 2 + Math.sqrt(disc), tr / 2 - Math.sqrt(disc)];
    }
    function qform(x, y) { return x * (A[0][0] * x + A[0][1] * y) + y * (A[1][0] * x + A[1][1] * y); }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      // contours of x^T A x
      var levels = [0.5, 1.5, 3, 5, 7.5, 10.5];
      var N = 140;
      levels.forEach(function (lv, li) {
        cv.ctx.beginPath();
        var started = false;
        for (var i = 0; i <= N; i++) {
          // parametrize by angle, solve radius for level
          var th = i / N * 2 * Math.PI;
          var c = Math.cos(th), s = Math.sin(th);
          var rq = A[0][0] * c * c + (A[0][1] + A[1][0]) * c * s + A[1][1] * s * s;
          if (rq <= 1e-9) { started = false; continue; }
          var r = Math.sqrt(lv / rq);
          var x = r * c, y = r * s;
          if (!started) { cv.ctx.moveTo(cv.X(x), cv.Y(y)); started = true; } else cv.ctx.lineTo(cv.X(x), cv.Y(y));
        }
        cv.ctx.strokeStyle = MVU.rgba("#d4af37", 0.8 - li * 0.06); cv.ctx.lineWidth = 1.6; cv.ctx.stroke();
      });
      var e = eig(A);
      var cols = ["#a8a49b", "#e8c96a"];
      [[e[0], cols[0]], [e[1], cols[1]]].forEach(function (pair) {
        // eigenvector direction
        var l = pair[0];
        var dx, dy;
        if (Math.abs(A[0][1]) > 1e-9) { dx = A[0][1]; dy = l - A[0][0]; }
        else if (A[0][0] >= A[1][1]) { dx = 1; dy = 0; } else { dx = 0; dy = 1; }
        var n = Math.sqrt(dx * dx + dy * dy) || 1;
        var s = MVU.clamp(Math.abs(l) * 0.9, 0.3, 3.4);
        cv.arrow(0, 0, dx / n * s, dy / n * s, pair[1], 3);
        cv.text("λ=" + MVU.fmt(l, 2), dx / n * s * 1.12 - 0.25, dy / n * s * 1.12 + 0.2, pair[1], 12);
      });
      var pd = e[0] > 0 && e[1] > 0;
      ro.set("eigenvalues (curvatures): <b>λ₁ = " + MVU.fmt(e[0], 3) + ", λ₂ = " + MVU.fmt(e[1], 3) + "</b> &nbsp;·&nbsp; " +
        (pd ? "<b>positive definite — convex bowl, safe for descent</b>" : e[0] > 0 && e[1] < 0 ? "indefinite — SADDLE: one direction rises, other falls" : "<b>singular direction</b>"));
    }
    draw();
    note(host, "<b>What to notice:</b> contours of the quadratic form \\(\\vec{x}^TA\\vec{x}\\) are ellipses (PD) or hyperbolas (saddle). The colored arrows mark the Hessian's eigenvectors — the principal axes — with curvatures \\(\\lambda_1, \\lambda_2\\). Elongated contours = big curvature ratio = the narrow-valley problem that torments gradient descent; Newton's method divides by exactly these \\(\\lambda\\)s.");
  });

  /* ============ Riemann sums / definite integral / FTC ============ */
  MathVerseViz.register("mv-integral-area", function (host) {
    head(host, "chart", "Riemann sums, definite integrals & the FTC", "Build the area from rectangles, then verify F(b) − F(a) matches.");
    var cv = MV2D(host, { view: { x0: -0.5, x1: 5.5, y0: -0.5, y1: 6 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "f", type: "select", label: "f(x)", options: [["2x", "2x"], ["x2", "x²"], ["sin", "sin(x)+2"], ["1/x", "1/x (x>0)"]], value: "x2" },
      { id: "a", type: "slider", label: "a", min: 0, max: 4, step: 0.1, value: 0 },
      { id: "b", type: "slider", label: "b", min: 0.5, max: 5, step: 0.1, value: 3 },
      { id: "n", type: "slider", label: "rectangles n", min: 1, max: 80, step: 1, value: 8 },
      { id: "mode", type: "select", label: "sample", options: [["left", "left"], ["mid", "midpoint"], ["right", "right"]], value: "mid" }
    ]);
    var ro = MVUI.readout(host);
    var FS = {
      "2x": { f: function (x) { return 2 * x; }, F: function (x) { return x * x; }, Fl: "x²" },
      "x2": { f: function (x) { return x * x; }, F: function (x) { return x * x * x / 3; }, Fl: "x³/3" },
      "sin": { f: function (x) { return Math.sin(x) + 2; }, F: function (x) { return -Math.cos(x) + 2 * x; }, Fl: "−cos x + 2x" },
      "1/x": { f: function (x) { return 1 / x; }, F: function (x) { return Math.log(x); }, Fl: "ln x" }
    };
    function draw() {
      cv.clear(); cv.axes(0.5, 1);
      var S = FS[ctl.get("f")], a = ctl.get("a"), b = Math.max(ctl.get("b"), a + 0.2), n = Math.round(ctl.get("n"));
      cv.plot(S.f, "#d4af37", 2.6, [], 0.05, 5.4);
      var sum = 0, dx = (b - a) / n;
      for (var i = 0; i < n; i++) {
        var x0 = a + i * dx;
        var xs = ctl.get("mode") === "left" ? x0 : ctl.get("mode") === "right" ? x0 + dx : x0 + dx / 2;
        var h = S.f(xs);
        if (!isFinite(h) || h < 0) h = 0;
        sum += h * dx;
        cv.ctx.fillStyle = MVU.rgba("#a8a49b", 0.35);
        cv.ctx.strokeStyle = MVU.rgba("#a8a49b", 0.8);
        cv.ctx.beginPath();
        cv.ctx.rect(cv.X(x0), cv.Y(h), cv.X(x0 + dx) - cv.X(x0), cv.Y(0) - cv.Y(h));
        cv.ctx.fill(); cv.ctx.stroke();
      }
      var exact = S.F(b) - S.F(a);
      ro.set("Riemann sum (n=" + n + ") = <b>" + MVU.fmt(sum, 5) + "</b> &nbsp;·&nbsp; exact ∫ = F(b)−F(a) = <b>" + MVU.fmt(exact, 5) + "</b> &nbsp;·&nbsp; F(x) = " + S.Fl + " &nbsp;·&nbsp; error = <b>" + MVU.fmt(Math.abs(sum - exact), 5) + "</b>");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("f", "x2"); ctl.set("a", 0); ctl.set("b", 3); ctl.set("n", 8); draw(); });
    draw();
    note(host, "<b>What to notice:</b> push \\(n\\) up — the staircase melts into the exact area, and the Riemann sum converges to \\(F(b)-F(a)\\): the FTC made visible. Midpoint sampling converges fastest; \\(1/x\\) demonstrates \\(F = \\ln x\\) — the log emerges from integration, not memorization.");
  });

  /* ============ volume under a surface (double integral) ============ */
  MathVerseViz.register("mv-multiple-integral", function (host) {
    head(host, "cube", "Double integrals: volume under a surface", "A grid of columns approximates the volume under z = f(x, y) over a square region.");
    var scene = MV3D(host, { camPos: [7, 6.5, 8] });
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "grid n × n", min: 2, max: 20, step: 1, value: 6 },
      { id: "f", type: "select", label: "f(x,y)", options: [["xy", "f = x·y"], ["bowl", "f = (x²+y²)/3"], ["sin", "f = 1 + sin(x)cos(y)/2"]], value: "xy" }
    ]);
    var ro = MVUI.readout(host);
    var objs = [];
    var FS = {
      xy: function (x, y) { return Math.max(0, x * y) + 0.05; },
      bowl: function (x, y) { return (x * x + y * y) / 3 + 0.05; },
      sin: function (x, y) { return 1 + Math.sin(x) * Math.cos(y) / 2; }
    };
    var EX = { xy: 1, bowl: 8 / 3, sin: 1 };
    function rebuild() {
      objs.forEach(function (o) { scene.scene.remove(o); });
      objs = [];
      var F = FS[ctl.get("f")], n = Math.round(ctl.get("n")), R = 2;
      var dx = 2 * R / n, vol = 0;
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < n; j++) {
          var x = -R + (i + 0.5) * dx, y = -R + (j + 0.5) * dx;
          var h = F(x, y);
          vol += h * dx * dx;
          var g = new THREE.BoxGeometry(dx * 0.92, h, dx * 0.92);
          var mesh = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0xa8a49b, transparent: true, opacity: 0.55 }));
          mesh.position.set(x, h / 2, y);
          scene.scene.add(mesh);
          objs.push(mesh);
        }
      }
      // translucent surface roof
      var surf = scene.surface(function (u, v) { return [u, FS[ctl.get("f")](u, v), v]; }, [-R, R], [-R, R], 30, 30, 0xe8c96a, 0.35);
      objs.push(surf);
      ro.set("Riemann volume (n=" + n + ") = <b>" + MVU.fmt(vol, 4) + "</b> &nbsp;·&nbsp; exact \\(\\iint\\) = <b>" + MVU.fmt(EX[ctl.get("f")], 4) + "</b> &nbsp;·&nbsp; each column = f(x,y)·dx·dy");
      MVU.renderMath(host);
    }
    ctl.on("__change", rebuild);
    ctl.setReset(function () { ctl.set("n", 6); ctl.set("f", "xy"); scene.resetView(); rebuild(); });
    rebuild();
    note(host, "<b>What to notice:</b> the double integral slices the region into \\(n^2\\) columns; each column's volume is height × \\(dx\\,dy\\). Push \\(n\\) to 20 — the columns fuse into the true volume under the violet roof. This is exactly how joint probabilities accumulate over 2D regions.");
  });

  /* ============ vector field with div & curl ============ */
  MathVerseViz.register("mv-vector-field", function (host) {
    head(host, "wave", "Vector fields: sources, sinks & vortices", "Arrows at every point; probe the divergence (outflow) and curl (spin) at the cursor.");
    var cv = MV2D(host, { view: { x0: -4, x1: 4, y0: -3, y1: 3 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "f", type: "select", label: "field", options: [["src", "source: (x, y)"], ["vortex", "vortex: (−y, x)"], ["sad", "saddle: (x, −y)"], ["shear", "shear: (y, 0)"]], value: "vortex" },
      { id: "px", type: "slider", label: "probe x", min: -3, max: 3, step: 0.1, value: 1 },
      { id: "py", type: "slider", label: "probe y", min: -2.5, max: 2.5, step: 0.1, value: 1 }
    ]);
    var ro = MVUI.readout(host);
    var FS = {
      src: { F: function (x, y) { return [x, y]; }, div: function () { return 2; }, curl: function () { return 0; } },
      vortex: { F: function (x, y) { return [-y, x]; }, div: function () { return 0; }, curl: function () { return 2; } },
      sad: { F: function (x, y) { return [x, -y]; }, div: function () { return 0; }, curl: function () { return 0; } },
      shear: { F: function (x, y) { return [y, 0]; }, div: function () { return 0; }, curl: function () { return -1; } }
    };
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var S = FS[ctl.get("f")];
      for (var x = -3.5; x <= 3.6; x += 0.7) {
        for (var y = -2.5; y <= 2.6; y += 0.7) {
          var v = S.F(x, y);
          var n = Math.sqrt(v[0] * v[0] + v[1] * v[1]);
          if (n < 1e-6) continue;
          var s = 0.3 * Math.min(n, 2.4);
          cv.arrow(x, y, x + v[0] / n * s, y + v[1] / n * s, MVU.rgba(n > 2 ? "#e0635e" : "#a8a49b", 0.85), 2);
        }
      }
      var px = ctl.get("px"), py = ctl.get("py");
      var v0 = S.F(px, py);
      cv.circle ? null : null;
      cv.point(px, py, "#e8c96a", 6);
      cv.arrow(px, py, px + v0[0] * 0.3, py + v0[1] * 0.3, "#e8c96a", 3);
      ro.set("field at probe: <b>(" + MVU.fmt(v0[0], 2) + ", " + MVU.fmt(v0[1], 2) + ")</b> &nbsp;·&nbsp; divergence ∇·F = <b>" + MVU.fmt(S.div(), 2) + "</b> (outflow) &nbsp;·&nbsp; curl = <b>" + MVU.fmt(S.curl(), 2) + "</b> (spin)");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("f", "vortex"); ctl.set("px", 1); ctl.set("py", 1); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the <i>source</i> has divergence 2 (arrows flee every point); the <i>vortex</i> has curl 2 but zero divergence (pure spin); the <i>saddle</i> has neither (arrows compress along y, expand along x). These two scalar probes — div and curl — classify the local personality of any field, the mathematics inside diffusion-model flows.");
  });

  /* ============ quadratic form + gradient descent steps ============ */
  MathVerseViz.register("mv-matrix-calc-quad", function (host) {
    head(host, "target", "Matrix gradients: quadratic form descent", "Loss = wᵀAw. The gradient is 2Aw — watch descent steps respond to the matrix's shape.");
    var cv = MV2D(host, { view: { x0: -4, x1: 4, y0: -3, y1: 3 }, height: 380 });
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A = [[1.2, 0.4], [0.4, 0.5]];
    MVUI.matrix(wrap, A, function () { draw(); }, "Symmetric A");
    var ctl2 = MVUI.controls(wrap, [
      { id: "w0x", type: "slider", label: "start w·x", min: -3, max: 3, step: 0.1, value: 2.5 },
      { id: "w0y", type: "slider", label: "start w·y", min: -3, max: 3, step: 0.1, value: 2 },
      { id: "eta", type: "slider", label: "learning rate η", min: 0.05, max: 1.6, step: 0.05, value: 0.6 },
      { id: "btns", type: "buttons", buttons: [{ label: "Run 12 steps", onClick: run }, { label: "Clear trail", onClick: function () { trail = []; draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    var trail = [];
    function grad(w) { return [2 * (A[0][0] * w[0] + A[0][1] * w[1]), 2 * (A[1][0] * w[0] + A[1][1] * w[1])]; }
    function loss(w) { return w[0] * (A[0][0] * w[0] + A[0][1] * w[1]) + w[1] * (A[1][0] * w[0] + A[1][1] * w[1]); }
    function run() {
      var w = [ctl2.get("w0x"), ctl2.get("w0y")], eta = ctl2.get("eta");
      trail = [w.slice()];
      for (var i = 0; i < 12; i++) {
        var g = grad(w);
        w = [w[0] - eta * g[0], w[1] - eta * g[1]];
        trail.push(w.slice());
      }
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      // contours of w^T A w
      [0.4, 1.2, 2.4, 4, 6.5, 9.5].forEach(function (lv, li) {
        cv.ctx.beginPath();
        var started = false;
        for (var i = 0; i <= 120; i++) {
          var th = i / 120 * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th);
          var rq = A[0][0] * c * c + 2 * A[0][1] * c * s + A[1][1] * s * s;
          if (rq < 1e-9) { started = false; continue; }
          var r = Math.sqrt(lv / rq);
          var x = r * c, y = r * s;
          if (!started) { cv.ctx.moveTo(cv.X(x), cv.Y(y)); started = true; } else cv.ctx.lineTo(cv.X(x), cv.Y(y));
        }
        cv.ctx.strokeStyle = MVU.rgba("#d4af37", 0.75 - li * 0.06); cv.ctx.lineWidth = 1.5; cv.ctx.stroke();
      });
      // trail
      trail.forEach(function (w, i) {
        cv.point(w[0], w[1], i === trail.length - 1 ? "#a8a49b" : MVU.rgba("#a8a49b", 0.4 + 0.6 * i / trail.length), i === trail.length - 1 ? 7 : 4);
        if (i > 0) cv.line(trail[i - 1][0], trail[i - 1][1], w[0], w[1], MVU.rgba("#a8a49b", 0.75), 1.8);
      });
      var w = trail.length ? trail[trail.length - 1] : [ctl2.get("w0x"), ctl2.get("w0y")];
      ro.set("w = <b>(" + MVU.fmt(w[0], 3) + ", " + MVU.fmt(w[1], 3) + ")</b> &nbsp;·&nbsp; loss wᵀAw = <b>" + MVU.fmt(loss(w), 4) + "</b> &nbsp;·&nbsp; ∇ = 2Aw = <b>(" + MVU.fmt(grad(w)[0], 3) + ", " + MVU.fmt(grad(w)[1], 3) + ")</b> &nbsp;·&nbsp; steps: " + trail.length);
    }
    ctl2.on("__change", function () { trail = []; draw(); });
    ctl2.setReset(function () { ctl2.set("w0x", 2.5); ctl2.set("w0y", 2); ctl2.set("eta", 0.6); trail = []; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the analytic gradient \\(\\nabla L = 2A\\vec{w}\\) drives every step — one matrix product replaces thousands of partials. Make \\(A\\) anisotropic (diag(1.5, 0.2)): descent zigzags in the narrow valley. Raise \\(\\eta\\) too far: divergence. This is matrix calculus, optimization and conditioning meeting in one picture.");
  });

  /* ============ backprop tiny network ============ */
  MathVerseViz.register("mv-backprop-net", function (host) {
    head(host, "zap", "Backpropagation on a tiny network", "One input → one ReLU neuron → output, MSE loss. Every forward/backward number updates live.");
    var wrap = document.createElement("div");
    wrap.style.cssText = "padding:14px 18px;font-family:var(--font-mono);font-size:0.92rem;color:var(--tx-2);line-height:2";
    host.appendChild(wrap);
    var ctl = MVUI.controls(host, [
      { id: "x", type: "slider", label: "input x", min: -2, max: 2, step: 0.1, value: 1 },
      { id: "y", type: "slider", label: "target y", min: -2, max: 2, step: 0.1, value: 1.5 },
      { id: "w1", type: "slider", label: "weight W₁", min: -3, max: 3, step: 0.1, value: 0.5 },
      { id: "w2", type: "slider", label: "weight W₂", min: -3, max: 3, step: 0.1, value: 1 },
      { id: "eta", type: "slider", label: "learning rate η", min: 0.01, max: 0.5, step: 0.01, value: 0.1 },
      { id: "btns", type: "buttons", buttons: [{ label: "Train 1 step", onClick: step }, { label: "Train 25 steps", onClick: function () { for (var i = 0; i < 25; i++) step(true); render(); } }] }
    ]);
    var ro = MVUI.readout(host);
    function fwd() {
      var x = ctl.get("x"), w1 = ctl.get("w1"), w2 = ctl.get("w2");
      var z = w1 * x, h = Math.max(0, z), yh = w2 * h, L = Math.pow(yh - ctl.get("y"), 2);
      return { x: x, z: z, h: h, yh: yh, L: L };
    }
    function step(silent) {
      var s = fwd(), y = ctl.get("y"), eta = ctl.get("eta");
      var d2 = 2 * (s.yh - y);                    // δ at output
      var gw2 = d2 * s.h;                          // ∇W2 = δ·h
      var d1 = (s.z > 0 ? 1 : 0) * (ctl.get("w2") * d2);  // ReLU' gate × W2ᵀδ
      var gw1 = d1 * s.x;                          // ∇W1 = δ₁·x
      ctl.set("w2", +(ctl.get("w2") - eta * gw2).toFixed(3));
      ctl.set("w1", +(ctl.get("w1") - eta * gw1).toFixed(3));
      if (!silent) render();
    }
    function render() {
      var s = fwd(), y = ctl.get("y");
      var d2 = 2 * (s.yh - y);
      var gw2 = d2 * s.h;
      var d1 = (s.z > 0 ? 1 : 0) * (ctl.get("w2") * d2);
      var gw1 = d1 * s.x;
      wrap.innerHTML =
        "<b style='color:var(--acc-blue)'>forward</b>: &nbsp; z = W₁·x = " + MVU.fmt(s.z, 3) + " &nbsp;→&nbsp; h = ReLU(z) = " + MVU.fmt(s.h, 3) +
        " &nbsp;→&nbsp; ŷ = W₂·h = <b>" + MVU.fmt(s.yh, 3) + "</b> &nbsp;·&nbsp; L = (ŷ−y)² = <b>" + MVU.fmt(s.L, 4) + "</b><br>" +
        "<b style='color:var(--acc-violet)'>backward</b>: &nbsp; δ₂ = 2(ŷ−y) = " + MVU.fmt(d2, 3) + " &nbsp;·&nbsp; ∇W₂ = δ₂·h = <b>" + MVU.fmt(gw2, 3) + "</b>" +
        " &nbsp;·&nbsp; δ₁ = ReLU′(z)·W₂δ₂ = <b>" + MVU.fmt(d1, 3) + "</b> &nbsp;·&nbsp; ∇W₁ = δ₁·x = <b>" + MVU.fmt(gw1, 3) + "</b>";
      ro.set("current: W₁ = <b>" + MVU.fmt(ctl.get("w1"), 3) + "</b>, W₂ = <b>" + MVU.fmt(ctl.get("w2"), 3) + "</b> &nbsp;·&nbsp; loss " + MVU.fmt(s.L, 4) + " — watch it fall as you train (η = " + MVU.fmt(ctl.get("eta"), 2) + ")");
    }
    ctl.on("__change", render);
    ctl.setReset(function () { ctl.set("x", 1); ctl.set("y", 1.5); ctl.set("w1", 0.5); ctl.set("w2", 1); ctl.set("eta", 0.1); render(); });
    render();
    note(host, "<b>What to notice:</b> every backprop ingredient is visible: the forward chain (z → ReLU → ŷ), the seed \\(\\delta_2 = 2(\\hat y - y)\\), the ReLU gate \\(\\text{ReLU}'(z)\\), the transpose-through-weight step \\(W_2\\delta_2\\), and the outer-product-shaped weight gradients. Press <i>Train 25 steps</i> and watch the loss descend — the whole of deep learning in one neuron.");
  });
})();
