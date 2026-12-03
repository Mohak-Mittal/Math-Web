/* MathVerse — T01 visualizations: transformations.js
   Modules: mv-matrix-transform-3d, mv-linear-combo-3d, mv-eigen-3d,
            mv-svd-2d, mv-gram-schmidt                               */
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

  /* ============ 3D matrix transformation of space ============ */
  MathVerseViz.register("mv-matrix-transform-3d", function (host, params) {
    head(host, "cube", "A matrix transforms ALL of space", "Edit A or pick a preset — the cube, axes and basis arrows morph from I to A in real time.");
    var scene = MV3D(host, { camPos: [7, 6, 9] });
    scene.grid(6, 12);
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    var t = 0; // interpolation 0=I .. 1=A
    MVUI.matrix(wrap, A, function () { syncInputs(); drawAll(); }, "Matrix A (3×3). Presets: identity, rotation, scale, shear, collapse.");
    var sel = document.createElement("div");
    sel.className = "viz-ctrl";
    sel.innerHTML = "<label><span>preset</span></label><select id='mt-preset'>" +
      "<option value='id'>Identity (do nothing)</option><option value='rot'>Rotation about y</option><option value='scale'>Scale (2, 1.5, 0.5)</option>" +
      "<option value='shear'>Shear</option><option value='collapse'>Collapse to plane</option></select>";
    wrap.appendChild(sel);
    var sld = document.createElement("div");
    sld.className = "viz-ctrl";
    sld.innerHTML = "<label><span>apply amount t</span><span class='val' id='mt-tv'>1.0</span></label><input type='range' id='mt-t' min='0' max='1' step='0.02' value='1'>";
    wrap.appendChild(sld);
    var ro = MVUI.readout(host);
    var cur = null; // current interpolated objects group

    function det(M) {
      return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    }
    function lerpM(tt) {
      return A.map(function (r, i) { return r.map(function (v, j) { return (i === j ? 1 : 0) * (1 - tt) + v * tt; }); });
    }
    function mulM(M, p) {
      return [0, 1, 2].map(function (i) { return M[i][0] * p[0] + M[i][1] * p[1] + M[i][2] * p[2]; });
    }
    function drawAll() {
      if (cur) cur.forEach(function (o) { scene.scene.remove(o); });
      cur = [];
      var M = lerpM(t);
      var cols = [0xe0635e, 0x58b98c, 0xa8a49b];
      for (var k = 0; k < 3; k++) {
        var img = mulM(M, [k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0]);
        var len = Math.sqrt(img[0] * img[0] + img[1] * img[1] + img[2] * img[2]);
        if (len > 1e-6) cur.push(scene.arrow(img, [0, 0, 0], Math.min(len, 8), cols[k], 0.24));
      }
      // cube wireframe transformed
      var corners = [];
      for (var xi = -1; xi <= 1; xi += 2) for (var yi = -1; yi <= 1; yi += 2) for (var zi = -1; zi <= 1; zi += 2) corners.push(mulM(M, [xi, yi, zi]));
      var edges = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
      edges.forEach(function (e) {
        cur.push(scene.polyline([corners[e[0]], corners[e[1]]], 0xe8c96a, 0.85));
      });
      var d = det(M);
      ro.set("det(A at t=" + MVU.fmt(t, 2) + ") = <b>" + MVU.fmt(d, 3) + "</b> &nbsp;·&nbsp; " + (Math.abs(d) < 0.01 ? "<b>space collapsed</b> — volume flattened to zero" : "volumes scale ×" + MVU.fmt(Math.abs(d), 2) + (d < 0 ? " and orientation FLIPS" : "")));
    }
    function syncInputs() {
      var inputs = wrap.querySelectorAll(".viz-ctrl input, div[style] input");
      // matrix inputs are direct children grids; update by re-querying numbers
      var grids = wrap.querySelectorAll("div[style*='grid']");
      grids.forEach(function (g) {
        var inps = g.querySelectorAll("input");
        inps.forEach(function (inp, idx) {
          var i = Math.floor(idx / 3), j = idx % 3;
          inp.value = A[i][j];
        });
      });
    }
    function setPreset(name) {
      if (name === "id") A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      else if (name === "rot") { var c = Math.cos(0.8), s = Math.sin(0.8); A = [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
      else if (name === "scale") A = [[2, 0, 0], [0, 1.5, 0], [0, 0, 0.5]];
      else if (name === "shear") A = [[1, 0.8, 0], [0, 1, 0], [0, 0, 1]];
      else A = [[1, 0, 0], [0, 1, 0], [0, 0, 0]];
      syncInputs(); drawAll();
    }
    document.getElementById("mt-preset").addEventListener("change", function (e) { setPreset(e.target.value); });
    document.getElementById("mt-t").addEventListener("input", function (e) { t = +e.target.value; document.getElementById("mt-tv").textContent = MVU.fmt(t, 2); drawAll(); });
    scene.onReset(function () { t = 1; document.getElementById("mt-t").value = 1; document.getElementById("mt-tv").textContent = "1.0"; setPreset("id"); });
    drawAll();
    note(host, "<b>What to notice:</b> the colored arrows are the transformed basis vectors — columns of \\(A\\). Slide \\(t\\) from 0 to 1 to watch the matrix take over space continuously. A rotation keeps the cube rigid (det = 1); a collapse drives \\(\\det \\to 0\\) — no inverse can un-flatten space.");
  });

  /* ============ linear combinations, independence, span ============ */
  MathVerseViz.register("mv-linear-combo-3d", function (host) {
    head(host, "graph", "Linear combinations, span & dependence", "Mix u and v with weights a, b — or make them collinear and watch independence collapse.");
    var scene = MV3D(host, { camPos: [7, 6, 9] });
    scene.grid(6, 12);
    var ctl = MVUI.controls(host, [
      { id: "u1", type: "slider", label: "u·x", min: -3, max: 3, step: 0.1, value: 1.5 },
      { id: "u2", type: "slider", label: "u·y", min: -3, max: 3, step: 0.1, value: 0.5 },
      { id: "u3", type: "slider", label: "u·z", min: -3, max: 3, step: 0.1, value: 0.5 },
      { id: "v1", type: "slider", label: "v·x", min: -3, max: 3, step: 0.1, value: 0.5 },
      { id: "v2", type: "slider", label: "v·y", min: -3, max: 3, step: 0.1, value: 1.5 },
      { id: "v3", type: "slider", label: "v·z", min: -3, max: 3, step: 0.1, value: 0.8 },
      { id: "a", type: "slider", label: "coefficient a (of u)", min: -2, max: 2, step: 0.1, value: 1 },
      { id: "b", type: "slider", label: "coefficient b (of v)", min: -2, max: 2, step: 0.1, value: 1 },
      { id: "plane", type: "checkbox", label: "show span plane (if independent)", value: true }
    ]);
    var ro = MVUI.readout(host);
    var objs = [];
    function draw() {
      objs.forEach(function (o) { scene.scene.remove(o); });
      objs = [];
      var u = [ctl.get("u1"), ctl.get("u2"), ctl.get("u3")];
      var v = [ctl.get("v1"), ctl.get("v2"), ctl.get("v3")];
      var a = ctl.get("a"), b = ctl.get("b");
      var w = [a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2]];
      // dependence test: cross product zero?
      var cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
      var dep = Math.sqrt(cx * cx + cy * cy + cz * cz) < 0.02;
      objs.push(scene.arrow(u, [0, 0, 0], Math.max(Math.sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2]), 0.01), 0xd4af37, 0.22));
      objs.push(scene.arrow(v, [0, 0, 0], Math.max(Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]), 0.01), 0xe8c96a, 0.22));
      objs.push(scene.label("u", [u[0]*1.05, u[1]*1.05+0.2, u[2]*1.05], "#d4af37", 0.011));
      objs.push(scene.label("v", [v[0]*1.05, v[1]*1.05+0.2, v[2]*1.05], "#e2c25c", 0.011));
      var lw = Math.sqrt(w[0]*w[0]+w[1]*w[1]+w[2]*w[2]);
      if (lw > 1e-6) {
        objs.push(scene.arrow(w, [0, 0, 0], Math.min(lw, 8), 0xa8a49b, 0.26));
        objs.push(scene.label("a·u+b·v", [w[0]*1.05, w[1]*1.05+0.25, w[2]*1.05], "#a8a49b", 0.011));
      }
      if (ctl.get("plane") && !dep) {
        // parallelogram spanned by u,v
        var quad = [[0,0,0],[u[0],u[1],u[2]],[u[0]+v[0],u[1]+v[1],u[2]+v[2]],[v[0],v[1],v[2]]];
        var geo = new THREE.BufferGeometry().setFromPoints(quad.map(function(p){return new THREE.Vector3(p[0],p[1],p[2]);}));
        var mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8c96a, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
        scene.scene.add(mesh); objs.push(mesh);
      }
      ro.set("a·u + b·v = <b>(" + MVU.fmt(w[0], 2) + ", " + MVU.fmt(w[1], 2) + ", " + MVU.fmt(w[2], 2) + ")</b> &nbsp;·&nbsp; " +
        (dep ? "<b>DEPENDENT:</b> u and v are collinear — every combination stays on ONE line (span = 1D)" : "<b>INDEPENDENT:</b> combinations fill a 2D plane (span = 2D)"));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      [["u1", 1.5], ["u2", 0.5], ["u3", 0.5], ["v1", 0.5], ["v2", 1.5], ["v3", 0.8], ["a", 1], ["b", 1]].forEach(function (p) { ctl.set(p[0], p[1]); });
      scene.resetView(); draw();
    });
    draw();
    note(host, "<b>What to notice:</b> the cyan result is a RECIPE: \\(a\\) parts of \\(u\\) plus \\(b\\) parts of \\(v\\). All recipes together fill the shaded plane (the span). Set \\(v = 2u\\) (same direction): the plane collapses to a line — the set became <i>linearly dependent</i>: one vector is redundant.");
  });

  /* ============ eigen: unit circle → ellipse ============ */
  MathVerseViz.register("mv-eigen-3d", function (host) {
    head(host, "orbit", "Eigenvectors: the axes a matrix only stretches", "A symmetric matrix rotates the unit circle into an ellipse — its axes are the eigenvectors.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -4.5, y1: 4.5 }, height: 380 });
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A = [[2, 0.8], [0.8, 1.2]];
    MVUI.matrix(wrap, A, draw, "Symmetric 2×2 matrix A = [[a, b], [b, c]]");
    var ro = MVUI.readout(host);
    function eig2(M) {
      var tr = M[0][0] + M[1][1], dt = M[0][0] * M[1][1] - M[0][1] * M[1][0];
      var disc = Math.max(tr * tr / 4 - dt, 0);
      var l1 = tr / 2 + Math.sqrt(disc), l2 = tr / 2 - Math.sqrt(disc);
      function vec(l) {
        // (a-l)x + b y = 0 → direction (b, l-a) or (c-l, b)
        var dx, dy;
        if (Math.abs(M[0][1]) > 1e-9) { dx = M[0][1]; dy = l - M[0][0]; }
        else if (M[0][0] >= M[1][1]) { dx = 1; dy = 0; } else { dx = 0; dy = 1; }
        var n = Math.sqrt(dx * dx + dy * dy) || 1;
        return [dx / n, dy / n];
      }
      return { l1: l1, l2: l2, v1: vec(l1), v2: vec(l2) };
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var e = eig2(A);
      // unit circle transformed
      cv.ctx.beginPath();
      for (var t = 0; t <= 361; t += 2) {
        var th = t * Math.PI / 180;
        var p = [Math.cos(th), Math.sin(th)];
        var q = [A[0][0] * p[0] + A[0][1] * p[1], A[1][0] * p[0] + A[1][1] * p[1]];
        if (t === 0) cv.ctx.moveTo(cv.X(q[0]), cv.Y(q[1])); else cv.ctx.lineTo(cv.X(q[0]), cv.Y(q[1]));
      }
      cv.ctx.fillStyle = "rgba(212, 175, 55,0.16)"; cv.ctx.fill();
      cv.ctx.strokeStyle = "#d4af37"; cv.ctx.lineWidth = 2.2; cv.ctx.stroke();
      // eigenvector axes scaled by eigenvalue (min visual)
      [[e.v1, e.l1, "#a8a49b"], [e.v2, e.l2, "#e8c96a"]].forEach(function (pair) {
        var v = pair[0], l = pair[1];
        var s = MVU.clamp(Math.abs(l), 0.4, 4);
        cv.arrow(0, 0, v[0] * s, v[1] * s, pair[2], 3);
        cv.arrow(0, 0, -v[0] * s, -v[1] * s, MVU.rgba(pair[2], 0.55), 2);
        cv.text("λ=" + MVU.fmt(l, 2), v[0] * s * 1.12 - 0.3, v[1] * s * 1.12 + 0.25, pair[2], 13);
      });
      ro.set("eigenvalues: <b>λ₁ = " + MVU.fmt(e.l1, 3) + ", λ₂ = " + MVU.fmt(e.l2, 3) + "</b> &nbsp;·&nbsp; trace check: " + MVU.fmt(e.l1 + e.l2, 2) + " = " + MVU.fmt(A[0][0] + A[1][1], 2) + " &nbsp;·&nbsp; det check: " + MVU.fmt(e.l1 * e.l2, 2) + " = " + MVU.fmt(A[0][0] * A[1][1] - A[0][1] * A[1][0], 2) +
        "<br>" + (e.l1 > 0 && e.l2 > 0 ? "<b>Positive definite</b> — ellipse encloses the origin, bowl-shaped quadratic form" : e.l2 < 0 ? "Indefinite — saddle directions exist" : "Semi-definite — flattened direction"));
    }
    draw();
    note(host, "<b>What to notice:</b> the transformed circle is an ellipse whose major/minor axes point along the <b>eigenvectors</b> — the only directions the matrix doesn't rotate, just stretch by \\(\\lambda_1, \\lambda_2\\). Edit \\(b\\): axes rotate; make an eigenvalue 0: the ellipse flattens (singular). This picture IS diagonalization: stretch along the eigen-axes.");
  });

  /* ============ SVD: rotate → stretch → rotate ============ */
  MathVerseViz.register("mv-svd-2d", function (host) {
    head(host, "layers", "SVD step by step: Vᵀ → Σ → U", "Every matrix = rotate inputs, stretch along axes, rotate outputs. Toggle the stages.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -4.5, y1: 4.5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "thV", type: "slider", label: "input rotation θᵥ", min: -90, max: 90, step: 1, value: 30 },
      { id: "s1", type: "slider", label: "σ₁ (stretch 1)", min: 0.2, max: 3.5, step: 0.05, value: 2.5 },
      { id: "s2", type: "slider", label: "σ₂ (stretch 2)", min: 0.2, max: 3.5, step: 0.05, value: 1 },
      { id: "thU", type: "slider", label: "output rotation θᵤ", min: -90, max: 90, step: 1, value: -20 },
      { id: "stage", type: "select", label: "show", options: [["input", "input unit circle"], ["vt", "after Vᵀ (aligned)"], ["sigma", "after Σ (stretched)"], ["u", "after U — the full A"]], value: "u" }
    ]);
    var ro = MVUI.readout(host);
    function rot(th) { var c = Math.cos(th), s = Math.sin(th); return [[c, -s], [s, c]]; }
    function apply(M, p) { return [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]]; }
    function drawShape(pts, fill, stroke) {
      cv.ctx.beginPath();
      pts.forEach(function (p, i) { if (i === 0) cv.ctx.moveTo(cv.X(p[0]), cv.Y(p[1])); else cv.ctx.lineTo(cv.X(p[0]), cv.Y(p[1])); });
      cv.ctx.closePath();
      cv.ctx.fillStyle = fill; cv.ctx.fill();
      cv.ctx.strokeStyle = stroke; cv.ctx.lineWidth = 2.2; cv.ctx.stroke();
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var Vt = rot(-ctl.get("thV") * Math.PI / 180);
      var S = [[ctl.get("s1"), 0], [0, ctl.get("s2")]];
      var U = rot(ctl.get("thU") * Math.PI / 180);
      var stage = ctl.get("stage");
      var N = 72, circle = [], i;
      for (i = 0; i <= N; i++) { var th = i / N * 2 * Math.PI; circle.push([Math.cos(th), Math.sin(th)]); }
      var pts = circle;
      if (stage !== "input") pts = pts.map(function (p) { return apply(Vt, p); });
      if (stage === "sigma" || stage === "u") pts = pts.map(function (p) { return apply(S, p); });
      if (stage === "u") pts = pts.map(function (p) { return apply(U, p); });
      drawShape(pts, "rgba(212, 175, 55,0.15)", "#d4af37");
      // stage axes
      if (stage === "vt") {
        cv.arrow(0, 0, 1, 0, "#a8a49b", 2); cv.arrow(0, 0, 0, 1, "#a8a49b", 2);
      }
      if (stage === "sigma" || stage === "u") {
        var ax1 = stage === "u" ? apply(U, [ctl.get("s1"), 0]) : [ctl.get("s1"), 0];
        var ax2 = stage === "u" ? apply(U, [0, ctl.get("s2")]) : [0, ctl.get("s2")];
        cv.arrow(0, 0, ax1[0], ax1[1], "#e8c96a", 3);
        cv.arrow(0, 0, ax2[0], ax2[1], "#e0635e", 3);
        cv.text("σ₁", ax1[0] * 0.55 + 0.15, ax1[1] * 0.55 + 0.2, "#e8c96a", 13);
        cv.text("σ₂", ax2[0] * 0.55 + 0.15, ax2[1] * 0.55, "#e0635e", 13);
      }
      var names = { input: "the raw input: unit circle", vt: "Vᵀ rotated the circle — its axes are now aligned", sigma: "Σ stretched along the axes: radii = σ₁, σ₂", u: "U rotated the ellipse into place — the full transformation A = UΣVᵀ" };
      ro.set(names[stage] + " &nbsp;·&nbsp; σ₁ = <b>" + MVU.fmt(ctl.get("s1"), 2) + "</b>, σ₂ = <b>" + MVU.fmt(ctl.get("s2"), 2) + "</b> &nbsp;·&nbsp; ‖A‖ = σ₁");
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("thV", 30); ctl.set("s1", 2.5); ctl.set("s2", 1); ctl.set("thU", -20); draw(); });
    draw();
    note(host, "<b>What to notice:</b> SVD says ANY 2D transformation is just: rotate (\\(V^T\\)) → stretch per axis (\\(\\Sigma\\)) → rotate (\\(U\\)). The two stretch factors \\(\\sigma_1, \\sigma_2\\) are the matrix's true gains — compression keeps the big ones and discards the small ones (near-zero \\(\\sigma_2\\) = a flattened, negligible direction).");
  });

  /* ============ Gram-Schmidt ============ */
  MathVerseViz.register("mv-gram-schmidt", function (host) {
    head(host, "tree", "Gram-Schmidt: build clean perpendicular axes", "Step through the orthogonalization — shadows are subtracted, unit axes emerge.");
    var cv = MV2D(host, { view: { x0: -4, x1: 4, y0: -3, y1: 3 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "v1", type: "slider", label: "v₁ angle", min: -90, max: 90, step: 1, value: 30 },
      { id: "v2", type: "slider", label: "v₂ angle", min: -90, max: 90, step: 1, value: 70 },
      { id: "step", type: "slider", label: "stage", min: 0, max: 4, step: 1, value: 0 },
      { id: "btns", type: "buttons", buttons: [{ label: "Next stage ▶", onClick: function () { ctl.set("step", Math.min(4, ctl.get("step") + 1)); draw(); } }] }
    ]);
    var ro = MVUI.readout(host);
    var msgs = [
      "Stage 0 — raw inputs: two linearly independent vectors v₁, v₂ (not perpendicular).",
      "Stage 1 — normalize v₁: u₁ = v₁/‖v₁‖, the first clean unit axis.",
      "Stage 2 — subtract v₂'s shadow on u₁: w₂ = v₂ − (u₁·v₂)u₁. The remainder is ⟂ u₁.",
      "Stage 3 — normalize: u₂ = w₂/‖w₂‖.",
      "Stage 4 — DONE: orthonormal basis {u₁, u₂} spanning exactly the same plane."
    ];
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var a1 = ctl.get("v1") * Math.PI / 180, a2 = ctl.get("v2") * Math.PI / 180;
      var v1 = [Math.cos(a1), Math.sin(a1)], v2 = [Math.cos(a2) * 1.6, Math.sin(a2) * 1.6];
      var st = ctl.get("step");
      cv.arrow(0, 0, v1[0], v1[1], "#d4af37", 3); cv.text("v₁", v1[0] * 0.8 + 0.15, v1[1] * 0.8 + 0.2, "#d4af37", 14);
      cv.arrow(0, 0, v2[0], v2[1], "#e2c25c", 3); cv.text("v₂", v2[0] * 0.85 + 0.15, v2[1] * 0.85 + 0.2, "#e2c25c", 14);
      var u1 = v1.slice(); // already unit length 1
      var dotc = u1[0] * v2[0] + u1[1] * v2[1];
      var proj = [dotc * u1[0], dotc * u1[1]];
      var w2 = [v2[0] - proj[0], v2[1] - proj[1]];
      var n2 = Math.sqrt(w2[0] * w2[0] + w2[1] * w2[1]) || 1;
      var u2 = [w2[0] / n2, w2[1] / n2];
      if (st >= 1) {
        cv.arrow(0, 0, u1[0], u1[1], "#a8a49b", 3.2); cv.text("u₁", u1[0] + 0.15, u1[1] + 0.25, "#a8a49b", 14);
      }
      if (st >= 2) {
        cv.line(0, 0, proj[0], proj[1], MVU.rgba("#e8c96a", 0.9), 2, [4, 4]);
        cv.text("shadow", proj[0] * 0.5 + 0.1, proj[1] * 0.5 - 0.3, "#e8c96a", 12);
        cv.line(v2[0], v2[1], proj[0] + w2[0], proj[1] + w2[1], MVU.rgba("#e0635e", 0.8), 1.6, [3, 3]);
        cv.arrow(0, 0, w2[0], w2[1], "#e0635e", 2.6);
        cv.text("w₂ ⊥ u₁", w2[0] + 0.15, w2[1] - 0.2, "#e0635e", 12);
      }
      if (st >= 4) {
        cv.arrow(0, 0, u2[0], u2[1], "#e8c96a", 3.4);
        cv.text("u₂", u2[0] + 0.12, u2[1] + 0.22, "#e8c96a", 14);
      }
      ro.set(msgs[st] + " &nbsp;·&nbsp; u₁·u₂ = <b>" + MVU.fmt(st >= 4 ? (u1[0] * u2[0] + u1[1] * u2[1]) : (u1[0] * v2[0] + u1[1] * v2[1]), 3) + (st >= 4 ? "</b> (0 ✓)" : "</b> → should become 0"));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("v1", 30); ctl.set("v2", 70); ctl.set("step", 0); draw(); });
    draw();
    note(host, "<b>What to notice:</b> Gram-Schmidt keeps the SPAN but cleans the members: \\(u_1\\) = normalized \\(v_1\\); then \\(v_2\\)'s shadow on \\(u_1\\) (yellow) is subtracted, leaving the perpendicular remainder \\(w_2\\); normalize → \\(u_2\\). End state: \\(u_1·u_2 = 0\\) with unit lengths — the \\(Q\\) of a QR decomposition.");
  });
})();
