/* MathVerse — T01 visualizations: vectors.js
   Modules: mv-vectors-3d, mv-vector-ops-2d, mv-norm-explorer,
            mv-dot-cross-3d, mv-projection-2d                        */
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

  /* ============ 3D vector components ============ */
  MathVerseViz.register("mv-vectors-3d", function (host, params) {
    head(host, "cube", "Build a vector in 3D space", "Each slider sets one component — watch the arrow and its length react in real time.");
    var scene = MV3D(host, { camPos: [6, 5, 8] });
    scene.grid(8, 16);
    scene.axesLines(3.4);

    var ctl = MVUI.controls(host, [
      { id: "x", type: "slider", label: "x component", min: -5, max: 5, step: 0.1, value: 3 },
      { id: "y", type: "slider", label: "y component", min: -5, max: 5, step: 0.1, value: 2 },
      { id: "z", type: "slider", label: "z component", min: -5, max: 5, step: 0.1, value: 4 },
      { id: "btns", type: "buttons", buttons: [{ label: "Random vector", onClick: randomize }] }
    ]);
    var ro = MVUI.readout(host);
    var arrow = null, ball = null, lab = null;

    function draw() {
      if (arrow) scene.scene.remove(arrow); if (ball) scene.scene.remove(ball); if (lab) scene.scene.remove(lab);
      var v = [ctl.get("x"), ctl.get("y"), ctl.get("z")];
      var len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      arrow = scene.arrow(v, [0, 0, 0], Math.max(len, 0.0001), 0xd4af37, 0.3);
      ball = scene.ball(v, 0xa8a49b, 0.1);
      lab = scene.label("v = (" + MVU.fmt(v[0], 1) + ", " + MVU.fmt(v[1], 1) + ", " + MVU.fmt(v[2], 1) + ")", [v[0] + 0.2, v[1] + 0.35, v[2] + 0.2], "#eceae4", 0.009);
      var unit = len > 1e-9 ? "(" + MVU.fmt(v[0] / len, 2) + ", " + MVU.fmt(v[1] / len, 2) + ", " + MVU.fmt(v[2] / len, 2) + ")" : "—";
      ro.set("v = <b>(" + MVU.fmt(v[0], 1) + ", " + MVU.fmt(v[1], 1) + ", " + MVU.fmt(v[2], 1) + ")</b> &nbsp;·&nbsp; magnitude \\(||v||_2\\) = <b>" + MVU.fmt(len, 3) +
        "</b> &nbsp;·&nbsp; unit vector \\(\\hat{v}\\) = <b>" + unit + "</b>");
      MVU.renderMath(host);
    }
    function randomize() {
      var r = MVU.mulberry32(Date.now() % 100000);
      ctl.set("x", Math.round((r() * 10 - 5) * 10) / 10);
      ctl.set("y", Math.round((r() * 10 - 5) * 10) / 10);
      ctl.set("z", Math.round((r() * 10 - 5) * 10) / 10);
      draw();
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("x", 3); ctl.set("y", 2); ctl.set("z", 4); scene.resetView(); draw(); });
    draw();
    note(host, "<b>What to notice:</b> dragging a slider moves the arrow along exactly one axis — a vector is its components. The magnitude \\(||v|| = \\sqrt{x^2+y^2+z^2}\\) is the straight-line distance from the origin; dividing by it points the arrow the same way with length 1.");
  });

  /* ============ 2D operations: add / subtract / scale ============ */
  MathVerseViz.register("mv-vector-ops-2d", function (host) {
    head(host, "graph", "Vector addition, subtraction & scaling", "Toggle the operations — the parallelogram and tip-to-tail constructions appear live.");
    var cv = MV2D(host, { view: { x0: -8, x1: 8, y0: -5, y1: 5 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "u1", type: "slider", label: "u₁ (x)", min: -6, max: 6, step: 0.5, value: 3 },
      { id: "u2", type: "slider", label: "u₂ (y)", min: -6, max: 6, step: 0.5, value: 1 },
      { id: "v1", type: "slider", label: "v₁ (x)", min: -6, max: 6, step: 0.5, value: -1 },
      { id: "v2", type: "slider", label: "v₂ (y)", min: -6, max: 6, step: 0.5, value: 3 },
      { id: "s", type: "slider", label: "scale scalar c", min: -3, max: 3, step: 0.1, value: 1.5 },
      { id: "sum", type: "checkbox", label: "show u + v", value: true },
      { id: "diff", type: "checkbox", label: "show u − v", value: false },
      { id: "sca", type: "checkbox", label: "show c·u", value: false }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear();
      cv.axes(1, 1);
      var u = [ctl.get("u1"), ctl.get("u2")], v = [ctl.get("v1"), ctl.get("v2")], c = ctl.get("s");
      cv.arrow(0, 0, u[0], u[1], "#d4af37", 3);
      cv.text("u", u[0] * 0.55 + 0.15, u[1] * 0.55 + 0.35, "#d4af37", 14);
      cv.arrow(0, 0, v[0], v[1], "#e2c25c", 3);
      cv.text("v", v[0] * 0.55 + 0.15, v[1] * 0.55 + 0.35, "#e2c25c", 14);
      if (ctl.get("sum")) {
        cv.line(u[0], u[1], u[0] + v[0], u[1] + v[1], MVU.rgba("#e2c25c", 0.5), 1.6, [5, 4]);
        cv.arrow(0, 0, u[0] + v[0], u[1] + v[1], "#a8a49b", 3);
        cv.text("u+v", (u[0] + v[0]) * 0.6, (u[1] + v[1]) * 0.6 + 0.3, "#a8a49b", 14);
      }
      if (ctl.get("diff")) {
        cv.arrow(0, 0, u[0] - v[0], u[1] - v[1], "#e0635e", 3);
        cv.line(v[0], v[1], u[0], u[1], MVU.rgba("#e0635e", 0.7), 1.6, [5, 4]);
        cv.text("u−v", (u[0] - v[0]) * 0.6, (u[1] - v[1]) * 0.6 + 0.3, "#e0635e", 14);
      }
      if (ctl.get("sca")) {
        cv.arrow(0, 0, c * u[0], c * u[1], "#e8c96a", 3);
        cv.text("c·u (" + MVU.fmt(c, 1) + ")", c * u[0] * 0.6, c * u[1] * 0.6 + 0.3, "#e8c96a", 14);
        cv.line(0, 0, u[0], u[1], MVU.rgba("#e8c96a", 0.4), 1.4, [3, 3]);
        cv.line(0, 0, c * u[0], c * u[1], MVU.rgba("#e8c96a", 0.25), 1.2, [3, 3]);
      }
      ro.set("u = <b>(" + MVU.fmt(u[0], 1) + ", " + MVU.fmt(u[1], 1) + ")</b>, v = <b>(" + MVU.fmt(v[0], 1) + ", " + MVU.fmt(v[1], 1) + ")</b><br>" +
        "u+v = <b>(" + MVU.fmt(u[0] + v[0], 1) + ", " + MVU.fmt(u[1] + v[1], 1) + ")</b> · u−v = <b>(" + MVU.fmt(u[0] - v[0], 1) + ", " + MVU.fmt(u[1] - v[1], 1) + ")</b> · c·u = <b>(" + MVU.fmt(c * u[0], 1) + ", " + MVU.fmt(c * u[1], 1) + ")</b>");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      [["u1", 3], ["u2", 1], ["v1", -1], ["v2", 3], ["s", 1.5]].forEach(function (p) { ctl.set(p[0], p[1]); });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> u+v completes the parallelogram (dashed side = v walked from u's tip). u−v is the vector FROM v's tip TO u's tip. Slide c through 1 → 0 → negative and watch c·u shrink, collapse at the origin, then flip direction.");
  });

  /* ============ norms and unit balls ============ */
  MathVerseViz.register("mv-norm-explorer", function (host) {
    head(host, "target", "Vector norms: L1, L2, L∞", "Different norms measure “length” differently — see each yardstick drawn around the same vector.");
    var cv = MV2D(host, { view: { x0: -5, x1: 5, y0: -3.5, y1: 3.5 }, height: 360 });
    var ctl = MVUI.controls(host, [
      { id: "x", type: "slider", label: "x", min: -4, max: 4, step: 0.1, value: 2 },
      { id: "y", type: "slider", label: "y", min: -4, max: 4, step: 0.1, value: -1.5 },
      { id: "p", type: "select", label: "norm", options: [["1", "L1 — Manhattan"], ["2", "L2 — Euclidean"], ["inf", "L∞ — Max"], ["3", "L3"]], value: "2" }
    ]);
    var ro = MVUI.readout(host);
    function normVal(v, p) {
      if (p === "inf") return Math.max(Math.abs(v[0]), Math.abs(v[1]));
      var s = 0;
      v.forEach(function (c) { s += Math.pow(Math.abs(c), +p); });
      return Math.pow(s, 1 / +p);
    }
    function drawBall(p, color) {
      cv.ctx.save();
      cv.ctx.strokeStyle = color; cv.ctx.lineWidth = 2; cv.ctx.setLineDash([6, 4]);
      cv.ctx.beginPath();
      for (var t = 0; t <= 361; t += 2) {
        var th = t * Math.PI / 180;
        var c = Math.cos(th), s = Math.sin(th);
        var r;
        if (p === "inf") r = 1 / Math.max(Math.abs(c), Math.abs(s));
        else r = 1 / Math.pow(Math.pow(Math.abs(c), +p) + Math.pow(Math.abs(s), +p), 1 / +p);
        var x = 2.2 * r * c, y = 2.2 * r * s;
        if (t === 0) cv.ctx.moveTo(cv.X(x), cv.Y(y)); else cv.ctx.lineTo(cv.X(x), cv.Y(y));
      }
      cv.ctx.stroke();
      cv.ctx.restore();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var v = [ctl.get("x"), ctl.get("y")], p = ctl.get("p");
      var col = { "1": "#d4af37", "2": "#a8a49b", "3": "#e2c25c", "inf": "#e8c96a" }[p];
      drawBall(p, MVU.rgba(col, 0.8));
      cv.arrow(0, 0, v[0], v[1], "#eceae4", 3);
      var nv = normVal(v, p);
      cv.point(v[0], v[1], col, 6);
      // component path for L1
      if (p === "1") {
        cv.line(v[0], 0, v[0], v[1], MVU.rgba("#d4af37", 0.9), 2, [4, 3]);
        cv.line(0, 0, v[0], 0, MVU.rgba("#d4af37", 0.9), 2, [4, 3]);
      }
      var names = { "1": "L1 (Manhattan)", "2": "L2 (Euclidean)", "3": "L3", "inf": "L∞ (Max)" };
      ro.set(names[p] + " of v = <b>" + MVU.fmt(nv, 3) + "</b> &nbsp;·&nbsp; L2 always = <b>" + MVU.fmt(normVal(v, "2"), 3) + "</b> &nbsp;·&nbsp; L1 always = <b>" + MVU.fmt(normVal(v, "1"), 3) + "</b>");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("x", 2); ctl.set("y", -1.5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the dashed curve is the unit set of the chosen norm (all vectors of length 1) scaled up. L1's diamond touches axes — grid-walking distance; L2's circle — straight-line; L∞'s square — worst coordinate. Same vector, three honest sizes: L1 ≥ L2 ≥ L∞.");
  });

  /* ============ dot & cross products in 3D ============ */
  MathVerseViz.register("mv-dot-cross-3d", function (host) {
    head(host, "orbit", "Dot product & cross product in 3D", "Two vectors, their angle, alignment score — and the perpendicular cross-product arrow.");
    var scene = MV3D(host, { camPos: [6.5, 5, 8] });
    scene.grid(6, 12);
    var ctl = MVUI.controls(host, [
      { id: "u1", type: "slider", label: "u·x", min: -4, max: 4, step: 0.1, value: 3 },
      { id: "u2", type: "slider", label: "u·y", min: -4, max: 4, step: 0.1, value: 1 },
      { id: "u3", type: "slider", label: "u·z", min: -4, max: 4, step: 0.1, value: 0.5 },
      { id: "v1", type: "slider", label: "v·x", min: -4, max: 4, step: 0.1, value: 1 },
      { id: "v2", type: "slider", label: "v·y", min: -4, max: 4, step: 0.1, value: 2.5 },
      { id: "v3", type: "slider", label: "v·z", min: -4, max: 4, step: 0.1, value: 1 },
      { id: "cross", type: "checkbox", label: "show u×v", value: true }
    ]);
    var ro = MVUI.readout(host);
    var objs = [];
    function draw() {
      objs.forEach(function (o) { scene.scene.remove(o); });
      objs = [];
      var u = [ctl.get("u1"), ctl.get("u2"), ctl.get("u3")];
      var v = [ctl.get("v1"), ctl.get("v2"), ctl.get("v3")];
      var lu = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
      var lv = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      var dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      var cos = (lu * lv) > 1e-9 ? MVU.clamp(dot / (lu * lv), -1, 1) : 0;
      var ang = Math.acos(cos) * 180 / Math.PI;
      objs.push(scene.arrow(u, [0, 0, 0], Math.max(lu, 0.01), 0xd4af37, 0.28));
      objs.push(scene.arrow(v, [0, 0, 0], Math.max(lv, 0.01), 0xe8c96a, 0.28));
      objs.push(scene.label("u", [u[0] * 1.08, u[1] * 1.08 + 0.25, u[2] * 1.08], "#d4af37", 0.012));
      objs.push(scene.label("v", [v[0] * 1.08, v[1] * 1.08 + 0.25, v[2] * 1.08], "#e2c25c", 0.012));
      if (ctl.get("cross")) {
        var cvec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        var lc = Math.sqrt(cvec[0] * cvec[0] + cvec[1] * cvec[1] + cvec[2] * cvec[2]);
        if (lc > 1e-6) {
          objs.push(scene.arrow(cvec, [0, 0, 0], Math.min(lc, 3.2), 0xa8a49b, 0.24));
          objs.push(scene.label("u×v", [cvec[0] * 0.6, cvec[1] * 0.6 + 0.2, cvec[2] * 0.6], "#a8a49b", 0.011));
        }
      }
      var sim = cos;
      ro.set("u·v = <b>" + MVU.fmt(dot, 3) + "</b> &nbsp;·&nbsp; cos θ = <b>" + MVU.fmt(sim, 3) + "</b> &nbsp;·&nbsp; θ = <b>" + MVU.fmt(ang, 1) + "°</b>" +
        " &nbsp;·&nbsp; |u×v| (parallelogram area) = <b>" + MVU.fmt(lu * lv * Math.sin(Math.acos(cos)), 3) + "</b>" +
        "<br>" + (Math.abs(dot) < 1e-6 ? "Dot = 0 ⇒ <b>perpendicular!</b>" : dot > 0 ? "Positive dot ⇒ same general direction" : "Negative dot ⇒ opposing directions"));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      [["u1", 3], ["u2", 1], ["u3", 0.5], ["v1", 1], ["v2", 2.5], ["v3", 1]].forEach(function (p) { ctl.set(p[0], p[1]); });
      scene.resetView(); draw();
    });
    draw();
    note(host, "<b>What to notice:</b> the dot product is one number — alignment (its sign follows the angle). The cyan arrow u×v stands perpendicular to BOTH vectors (right-hand rule) and its length equals the parallelogram area \\(|u||v|\\sinθ\\). Slide v onto u: cross shrinks to zero (parallel); slide v perpendicular: dot hits zero.");
  });

  /* ============ projection & rejection ============ */
  MathVerseViz.register("mv-projection-2d", function (host) {
    head(host, "wave", "Projection: the shadow of v on u", "See the parallel part (projection) and the perpendicular remainder (rejection) split apart.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -4.5, y1: 4.5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "ua", type: "slider", label: "u angle", min: -180, max: 180, step: 1, value: 0 },
      { id: "ul", type: "slider", label: "u length", min: 0.5, max: 4, step: 0.1, value: 3 },
      { id: "v1", type: "slider", label: "v₁", min: -4, max: 4, step: 0.1, value: 1 },
      { id: "v2", type: "slider", label: "v₂", min: -4, max: 4, step: 0.1, value: 3 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var a = ctl.get("ua") * Math.PI / 180, L = ctl.get("ul");
      var u = [L * Math.cos(a), L * Math.sin(a)];
      var v = [ctl.get("v1"), ctl.get("v2")];
      var uu = u[0] * u[0] + u[1] * u[1];
      var coef = uu > 1e-9 ? (u[0] * v[0] + u[1] * v[1]) / uu : 0;
      var proj = [coef * u[0], coef * u[1]];
      var rej = [v[0] - proj[0], v[1] - proj[1]];
      cv.line(0, 0, u[0] * 2.2, u[1] * 2.2, MVU.rgba("#d4af37", 0.25), 1.5, [2, 5]);
      cv.arrow(0, 0, u[0], u[1], "#d4af37", 3.2);
      cv.text("u", u[0] + 0.18, u[1] + 0.25, "#d4af37", 14);
      cv.arrow(0, 0, v[0], v[1], "#eceae4", 3.2);
      cv.text("v", v[0] + 0.18, v[1] + 0.25, "#eceae4", 14);
      // shadow construction: perpendicular dashed line from v tip to projection
      cv.line(v[0], v[1], proj[0], proj[1], MVU.rgba("#e8c96a", 0.9), 1.8, [4, 4]);
      cv.arrow(0, 0, proj[0], proj[1], "#a8a49b", 3.4);
      cv.text("projᵤ(v)", proj[0] * 0.5 - 0.1, proj[1] * 0.5 + 0.35, "#a8a49b", 13);
      if (Math.sqrt(rej[0] * rej[0] + rej[1] * rej[1]) > 1e-6) {
        cv.arrow(proj[0], proj[1], v[0], v[1], "#e0635e", 2.6);
        cv.text("rejection ⊥ u", (proj[0] + v[0]) / 2 + 0.2, (proj[1] + v[1]) / 2, "#e0635e", 12);
      }
      var dot = u[0] * v[0] + u[1] * v[1];
      ro.set("u·v = <b>" + MVU.fmt(dot, 3) + "</b> &nbsp;·&nbsp; scalar proj = <b>" + MVU.fmt(uu > 1e-9 ? dot / Math.sqrt(uu) : 0, 3) + "</b> &nbsp;·&nbsp; projᵤ(v) = <b>(" + MVU.fmt(proj[0], 2) + ", " + MVU.fmt(proj[1], 2) + ")</b> &nbsp;·&nbsp; rejection = <b>(" + MVU.fmt(rej[0], 2) + ", " + MVU.fmt(rej[1], 2) + ")</b>");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("ua", 0); ctl.set("ul", 3); ctl.set("v1", 1); ctl.set("v2", 3); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the cyan arrow is v's shadow along u — the part of v that \"points u's way\" (formula \\(\\frac{u·v}{||u||^2}u\\)). The red rejection is what's left and is ALWAYS perpendicular to u. proj + rejection rebuilds v exactly. Make u ⟂ v: the shadow vanishes.");
  });
})();
