/* MathVerse — T01 visualizations: matrices.js
   Modules: mv-matrix-playground, mv-determinant-2d,
            mv-inverse-system, mv-gauss-elimination                  */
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
  function fmtM(M) {
    return M.map(function (r) { return r.map(function (v) { return MVU.fmt(v, 2); }).join("  "); }).join("\n");
  }
  function matHtml(M, hl) {
    var s = "<table style='border-collapse:collapse;margin:0 auto'><tr><td style='padding-right:4px;font-size:1.6em;color:var(--tx-3)'>[</td><td>";
    s += "<table style='border-collapse:collapse'>" + M.map(function (r, i) {
      return "<tr>" + r.map(function (v, j) {
        var on = hl && hl.r === i && hl.c === j;
        return "<td style='padding:2px 10px;font-family:var(--font-mono);font-size:0.92rem;" + (on ? "background:rgba(168, 164, 155,0.25);border-radius:4px;color:#fff" : "color:var(--tx-2)") + "'>" + MVU.fmt(v, 2) + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</table></td><td style='padding-left:4px;font-size:1.6em;color:var(--tx-3)'>]</td></tr></table>";
    return s;
  }

  /* ============ matrix operations playground ============ */
  MathVerseViz.register("mv-matrix-playground", function (host) {
    head(host, "layers", "Matrix operations lab", "A + B, A − B, A·B, Aᵀ, A·I — every operation computed entry-by-entry as you edit.");
    var ops = document.createElement("div");
    ops.className = "viz-ctrls";
    ops.innerHTML = '<div class="viz-ctrl" style="max-width:260px"><label><span>operation</span></label><select id="mp-op">' +
      '<option value="add">A + B</option><option value="sub">A − B</option><option value="mul">A · B (matrix product)</option>' +
      '<option value="tr">Aᵀ (transpose)</option><option value="id">A · I (identity)</option><option value="had">A ⊙ B (entry-wise)</option></select></div>' +
      '<div class="viz-ctrl viz-btnrow"><button class="btn btn-ghost btn-sm" id="mp-rand">Randomize</button><button class="btn btn-ghost btn-sm" id="mp-reset">Reset</button></div>';
    host.appendChild(ops);
    var gridWrap = document.createElement("div");
    gridWrap.style.cssText = "display:flex;gap:18px;flex-wrap:wrap;justify-content:center;padding:14px 16px 4px;";
    host.appendChild(gridWrap);
    var ro = MVUI.readout(host);

    var A = [[1, 2, 0], [3, 1, 2], [0, 1, 1]], B = [[2, 0, 1], [1, 3, 0], [0, 2, 2]];
    function buildInputs() {
      gridWrap.innerHTML = "";
      // direct grids
      function grid(M) {
        var g = document.createElement("div");
        g.style.cssText = "display:grid;gap:5px;grid-template-columns:repeat(3,58px);padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--bg-input)";
        M.forEach(function (row, i) {
          row.forEach(function (val, j) {
            var inp = document.createElement("input");
            inp.type = "text"; inp.value = val;
            inp.style.cssText = "width:100%;background:none;border:none;border-bottom:1px solid var(--line);color:var(--tx-1);font-family:var(--font-mono);font-size:0.9rem;text-align:center;outline:none;padding:3px 0";
            inp.addEventListener("change", function () {
              var x = MVU.num(inp.value);
              if (isNaN(x)) inp.value = M[i][j]; else { M[i][j] = x; draw(); }
            });
            g.appendChild(inp);
          });
        });
        return g;
      }
      var wA = document.createElement("div"); wA.innerHTML = "<div class='mono muted mb-1' style='text-align:center'>A</div>"; wA.appendChild(grid(A));
      var wB = document.createElement("div"); wB.innerHTML = "<div class='mono muted mb-1' style='text-align:center'>B</div>"; wB.appendChild(grid(B));
      var wR = document.createElement("div"); wR.innerHTML = "<div class='mono muted mb-1' style='text-align:center'>result</div>";
      var resBox = document.createElement("div"); wR.appendChild(resBox);
      gridWrap.appendChild(wA); gridWrap.appendChild(wB); gridWrap.appendChild(wR);
      return function (R) {
        resBox.innerHTML = "";
        var g = document.createElement("div");
        g.style.cssText = "display:grid;gap:5px;grid-template-columns:repeat(" + R[0].length + ",64px);padding:10px;border:1px solid rgba(168, 164, 155,0.4);border-radius:10px;background:rgba(168, 164, 155,0.06)";
        R.forEach(function (row) {
          row.forEach(function (val) {
            var d = document.createElement("div");
            d.textContent = MVU.fmt(val, 2);
            d.style.cssText = "font-family:var(--font-mono);font-size:0.92rem;text-align:center;color:#a8a49b;padding:3px 0;border-bottom:1px solid var(--line)";
            g.appendChild(d);
          });
        });
        resBox.appendChild(g);
      };
    }
    var renderResult = buildInputs();

    function compute() {
      var op = document.getElementById("mp-op").value;
      if (op === "add") return A.map(function (r, i) { return r.map(function (v, j) { return v + B[i][j]; }); });
      if (op === "sub") return A.map(function (r, i) { return r.map(function (v, j) { return v - B[i][j]; }); });
      if (op === "had") return A.map(function (r, i) { return r.map(function (v, j) { return v * B[i][j]; }); });
      if (op === "tr") return A[0].map(function (_, j) { return A.map(function (r) { return r[j]; }); });
      if (op === "id") return A.map(function (r, i) { return r.map(function (v, j) { return v * (i === j ? 1 : 0); }); });
      // mul
      return A.map(function (r) {
        return B[0].map(function (_, j) {
          return r.reduce(function (s, v, k) { return s + v * B[k][j]; }, 0);
        });
      });
    }
    var lastRes = null;
    function draw() {
      lastRes = compute();
      renderResult(lastRes);
      var op = document.getElementById("mp-op").value;
      var msg = {
        add: "Entry-wise: cᵢⱼ = aᵢⱼ + bᵢⱼ — only equal shapes combine.",
        sub: "Entry-wise subtraction: cᵢⱼ = aᵢⱼ − bᵢⱼ.",
        mul: "Row×column dot products: cᵢⱼ = Σₖ aᵢₖ·bₖⱼ — note A·B ≠ B·A.",
        tr: "Transpose: rows become columns, shape 3×3 → 3×3 mirrored across the diagonal.",
        id: "A·I = A: the identity matrix is the multiplicative neutral — nothing changed.",
        had: "Hadamard (entry-wise) product — NOT the matrix product; used for masks and gating in ML."
      }[op];
      ro.set(msg);
    }
    document.getElementById("mp-op").addEventListener("change", draw);
    document.getElementById("mp-rand").addEventListener("click", function () {
      A = A.map(function (r) { return r.map(function () { return Math.round(Math.random() * 6 - 2); }); });
      B = B.map(function (r) { return r.map(function () { return Math.round(Math.random() * 6 - 2); }); });
      renderResult = buildInputs(); draw();
    });
    document.getElementById("mp-reset").addEventListener("click", function () {
      A = [[1, 2, 0], [3, 1, 2], [0, 1, 1]]; B = [[2, 0, 1], [1, 3, 0], [0, 2, 2]];
      renderResult = buildInputs(); draw();
    });
    draw();
    note(host, "<b>Try:</b> switch to <i>A · B</i>, then compute \\(A\\cdot B\\) vs \\(B\\cdot A\\) mentally for one entry — they differ (non-commutative). Switch to \\(A^T\\) to see the mirror flip, and \\(A\\cdot I\\) to see the identity change nothing.");
  });

  /* ============ determinant as signed area ============ */
  MathVerseViz.register("mv-determinant-2d", function (host) {
    head(host, "chart", "Determinant = signed area of the transformed unit square", "Edit A — the unit square becomes a parallelogram whose signed area IS det(A).");
    var cv = MV2D(host, { view: { x0: -5, x1: 5, y0: -4, y1: 4 }, height: 380 });
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A = [[3, 1], [1, 2]];
    var mgrid = MVUI.matrix(wrap, A, draw, "Matrix A = [[a, b], [c, d]] — columns are where the basis vectors e₁, e₂ land.");
    var btnrow = document.createElement("div");
    btnrow.className = "viz-ctrl viz-btnrow";
    btnrow.innerHTML = '<button class="btn btn-ghost btn-sm" id="det-rand">Randomize</button><button class="btn btn-ghost btn-sm" id="det-sing">Make singular</button>';
    wrap.appendChild(btnrow);
    var ro = MVUI.readout(host);
    function det() { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var pts = [[0, 0], [A[0][0], A[1][0]], [A[0][0] + A[0][1], A[1][0] + A[1][1]], [A[0][1], A[1][1]]];
      // parallelogram (unit square corners transformed: (0,0),(1,0)->col1,(1,1),(0,1)->col2)
      var poly = [[0, 0], [A[0][0], A[1][0]], [A[0][0] + A[0][1], A[1][0] + A[1][1]], [A[0][1], A[1][1]]];
      cv.ctx.beginPath();
      poly.forEach(function (p, i) { if (i === 0) cv.ctx.moveTo(cv.X(p[0]), cv.Y(p[1])); else cv.ctx.lineTo(cv.X(p[0]), cv.Y(p[1])); });
      cv.ctx.closePath();
      var d = det();
      cv.ctx.fillStyle = d >= 0 ? "rgba(212, 175, 55,0.30)" : "rgba(224, 99, 94,0.30)";
      cv.ctx.fill();
      cv.ctx.strokeStyle = d >= 0 ? "#d4af37" : "#e0635e"; cv.ctx.lineWidth = 2.4; cv.ctx.stroke();
      cv.arrow(0, 0, A[0][0], A[1][0], "#d4af37", 3); cv.text("a₁=(col 1)", A[0][0] * 0.55 + 0.2, A[1][0] * 0.55, "#d4af37", 13);
      cv.arrow(0, 0, A[0][1], A[1][1], "#e2c25c", 3); cv.text("a₂=(col 2)", A[0][1] * 0.55 + 0.2, A[1][1] * 0.55 + 0.3, "#e2c25c", 13);
      ro.set("A = <b>[[ " + MVU.fmt(A[0][0], 1) + ", " + MVU.fmt(A[0][1], 1) + " ], [ " + MVU.fmt(A[1][0], 1) + ", " + MVU.fmt(A[1][1], 1) + " ]]</b> &nbsp;·&nbsp; det = ad−bc = <b>" + MVU.fmt(d, 3) + "</b>" +
        "<br>" + (Math.abs(d) < 1e-6 ? "<b>det = 0 ⇒ SINGULAR:</b> the square collapses to a line — columns dependent, no inverse." :
          d > 0 ? "Positive det: area ×" + MVU.fmt(d, 2) + ", orientation preserved." : "Negative det: area ×" + MVU.fmt(-d, 2) + " and the plane is FLIPPED (mirror)."));
    }
    document.getElementById("det-rand").addEventListener("click", function () {
      A = [[Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 6 - 2)], [Math.round(Math.random() * 6 - 2), Math.round(Math.random() * 8 - 3)]];
      mgrid.values = A; wrap.querySelectorAll(".viz-ctrl input").forEach(function () {}); draw();
    });
    document.getElementById("det-sing").addEventListener("click", function () {
      var k = Math.random() * 2 - 1;
      A = [[1, 2], [k, 2 * k]];
      mgrid.values = A;
      // sync displayed inputs
      var inputs = wrap.querySelectorAll("input");
      inputs[0].value = A[0][0]; inputs[1].value = A[0][1]; inputs[2].value = A[1][0]; inputs[3].value = A[1][1];
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> det = ad−bc is literally the (signed) area of the blue parallelogram. Push the second column toward a multiple of the first: the parallelogram flattens → det → 0 → singular. Negative det mirrors the plane (watch orientation flip).");
  });

  /* ============ inverse & solving Ax=b ============ */
  MathVerseViz.register("mv-inverse-system", function (host) {
    head(host, "zap", "Solve A·x = b — intersection of two lines", "Each row of A defines a line; the solution x is where they cross. Singular A = parallel lines.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -6, y1: 6 }, height: 380 });
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A = [[2, 1], [1, 3]], b = [5, 10];
    var mA = MVUI.matrix(wrap, A, draw, "A (2×2)");
    var mB = MVUI.matrix(wrap, [b], draw, "b (right-hand side)");
    var btnrow = document.createElement("div");
    btnrow.className = "viz-ctrl viz-btnrow";
    btnrow.innerHTML = '<button class="btn btn-ghost btn-sm" id="is-rand">Randomize</button>';
    wrap.appendChild(btnrow);
    var ro = MVUI.readout(host);
    function det() { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var d = det();
      // line 1: a11 x + a12 y = b1  → y = (b1 - a11 x)/a12
      function linePts(r) {
        if (Math.abs(A[r][1]) > 1e-9) {
          return [[cv.view.x0, (b[r] - A[r][0] * cv.view.x0) / A[r][1]], [cv.view.x1, (b[r] - A[r][0] * cv.view.x1) / A[r][1]]];
        }
        if (Math.abs(A[r][0]) > 1e-9) { var x = b[r] / A[r][0]; return [[x, cv.view.y0], [x, cv.view.y1]]; }
        return null;
      }
      var l1 = linePts(0), l2 = linePts(1);
      if (l1) cv.line(l1[0][0], l1[0][1], l1[1][0], l1[1][1], "#d4af37", 2.6);
      if (l2) cv.line(l2[0][0], l2[0][1], l2[1][0], l2[1][1], "#e2c25c", 2.6);
      var sol = null;
      if (Math.abs(d) > 1e-9) {
        sol = [(b[0] * A[1][1] - b[1] * A[0][1]) / d, (A[0][0] * b[1] - A[1][0] * b[0]) / d];
        cv.point(sol[0], sol[1], "#a8a49b", 8);
        cv.text("x = (" + MVU.fmt(sol[0], 2) + ", " + MVU.fmt(sol[1], 2) + ")", sol[0] + 0.25, sol[1] + 0.3, "#a8a49b", 13);
      }
      ro.set("det(A) = <b>" + MVU.fmt(d, 3) + "</b> &nbsp;·&nbsp; " + (Math.abs(d) < 1e-9 ?
        "<b>SINGULAR:</b> lines are parallel (or identical) — no unique solution, A⁻¹ does not exist." :
        "x = A⁻¹b = <b>(" + MVU.fmt(sol[0], 3) + ", " + MVU.fmt(sol[1], 3) + ")</b> — the unique crossing point."));
    }
    document.getElementById("is-rand").addEventListener("click", function () {
      var ok = false, tries = 0;
      while (!ok && tries < 50) {
        A = [[Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 6 - 2)], [Math.round(Math.random() * 6 - 2), Math.round(Math.random() * 8 - 3)]];
        b = [Math.round(Math.random() * 12 - 5), Math.round(Math.random() * 12 - 5)];
        ok = Math.abs(det()) > 0.5; tries++;
      }
      [mA, mB].forEach(function () {});
      var inputs = wrap.querySelectorAll("input");
      var vals = [A[0][0], A[0][1], A[1][0], A[1][1], b[0]];
      vals.forEach(function (v, i) { inputs[i].value = v; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> solving \\(A\\vec{x}=\\vec{b}\\) is drawing lines \\(a_{i1}x + a_{i2}y = b_i\\) and finding their crossing. Make det = 0 (row 2 a multiple of row 1, b inconsistent): lines turn parallel — that's why singular matrices have no inverse.");
  });

  /* ============ Gaussian elimination stepper ============ */
  MathVerseViz.register("mv-gauss-elimination", function (host) {
    head(host, "play", "Gaussian elimination, step by step", "Watch pivots emerge, rows get eliminated, and back-substitution unravel the answer.");
    var wrap = document.createElement("div");
    wrap.className = "viz-ctrls";
    host.appendChild(wrap);
    var A, b, steps, si;
    function makeSystem() {
      do {
        A = [[Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 6 - 2)],
             [Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 6 - 2)],
             [Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 8 - 3), Math.round(Math.random() * 6 - 2)]];
        var d = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
        var ok = Math.abs(d) > 1;
      } while (!ok);
      b = [Math.round(Math.random() * 16 - 8), Math.round(Math.random() * 16 - 8), Math.round(Math.random() * 16 - 8)];
      buildSteps();
    }
    function buildSteps() {
      steps = [{ A: A.map(function (r) { return r.slice(); }), b: b.slice(), desc: "Start: augmented system [A | b]" }];
      var M = A.map(function (r) { return r.slice(); }), bb = b.slice();
      var n = 3;
      for (var col = 0; col < n; col++) {
        // find pivot
        var p = -1;
        for (var r = col; r < n; r++) if (Math.abs(M[r][col]) > 1e-9) { p = r; break; }
        if (p < 0) continue;
        if (p !== col) {
          var t = M[col]; M[col] = M[p]; M[p] = t;
          var tb = bb[col]; bb[col] = bb[p]; bb[p] = tb;
          steps.push({ A: M.map(function (r) { return r.slice(); }), b: bb.slice(), desc: "Swap R" + (col + 1) + " ↔ R" + (p + 1) + " to bring a nonzero pivot into position", pivot: [col, col] });
        }
        for (var r2 = col + 1; r2 < n; r2++) {
          if (Math.abs(M[r2][col]) < 1e-9) continue;
          var f = M[r2][col] / M[col][col];
          for (var c2 = 0; c2 < n; c2++) M[r2][c2] -= f * M[col][c2];
          bb[r2] -= f * bb[col];
          steps.push({ A: M.map(function (r) { return r.slice(); }), b: bb.slice(), desc: "R" + (r2 + 1) + " → R" + (r2 + 1) + " − (" + MVU.fmt(f, 3) + ")·R" + (col + 1) + "  — eliminate below the pivot", pivot: [col, col] });
        }
      }
      // back substitution solutions
      var x = [0, 0, 0];
      for (var i2 = n - 1; i2 >= 0; i2--) {
        var s = bb[i2];
        for (var j2 = i2 + 1; j2 < n; j2++) s -= M[i2][j2] * x[j2];
        x[i2] = s / M[i2][i2];
      }
      steps.push({ A: M.map(function (r) { return r.slice(); }), b: bb.slice(), desc: "Row echelon form reached — back-substitute from the bottom", pivot: [2, 2], solution: x });
      si = 0;
    }
    var matBox = document.createElement("div");
    matBox.style.cssText = "padding:6px 16px;text-align:center";
    host.appendChild(matBox);
    var stepLabel = document.createElement("div");
    stepLabel.className = "mono";
    stepLabel.style.cssText = "text-align:center;color:var(--acc-cyan);font-size:0.9rem;padding:6px";
    host.appendChild(stepLabel);
    var ctl = MVUI.controls(host, [
      { id: "btns", type: "buttons", buttons: [
        { label: "◀ Prev step", onClick: function () { si = Math.max(0, si - 1); render(); } },
        { label: "Next step ▶", onClick: function () { si = Math.min(steps.length - 1, si + 1); render(); } },
        { label: "New system", onClick: function () { makeSystem(); render(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function render() {
      var st = steps[si];
      var html = "<table style='border-collapse:collapse;margin:0 auto'>";
      for (var i = 0; i < 3; i++) {
        html += "<tr>";
        for (var j = 0; j < 3; j++) {
          var isP = st.pivot && st.pivot[0] === i && st.pivot[1] === j;
          html += "<td style='padding:3px 12px;font-family:var(--font-mono);" + (isP ? "background:rgba(212, 175, 55,0.3);border-radius:4px;color:#fff;font-weight:700" : "color:var(--tx-2)") + "'>" + MVU.fmt(st.A[i][j], 2) + "</td>";
        }
        html += "<td style='color:var(--tx-4);padding:0 6px'>|</td><td style='padding:3px 12px;font-family:var(--font-mono);color:#e8c96a'>" + MVU.fmt(st.b[i], 2) + "</td></tr>";
      }
      html += "</table>";
      matBox.innerHTML = html;
      stepLabel.textContent = "Step " + si + "/" + (steps.length - 1) + " — " + st.desc;
      if (st.solution) {
        ro.set("Solution: <b>x₁ = " + MVU.fmt(st.solution[0], 3) + ", x₂ = " + MVU.fmt(st.solution[1], 3) + ", x₃ = " + MVU.fmt(st.solution[2], 3) + "</b> &nbsp;·&nbsp; 3 pivots ⇒ rank 3 ⇒ unique solution");
      } else {
        ro.set("Pivots found so far: <b>" + countPivots(st) + "</b> (pivot count at the end = the matrix's RANK)");
      }
    }
    function countPivots(st) {
      var c = 0;
      for (var i = 0; i < 3; i++) {
        var has = false;
        for (var j = 0; j < 3; j++) if (Math.abs(st.A[i][j]) > 1e-9 && j >= i && !has && st.A[i].slice(0, j).every(function (v) { return Math.abs(v) < 1e-9; })) { has = true; }
        if (has) c++;
      }
      return c;
    }
    ctl.setReset(function () { makeSystem(); render(); });
    makeSystem(); render();
    note(host, "<b>What to notice:</b> each step creates one zero below a pivot using \\(R_i \\to R_i - f\\cdot R_j\\) — legal because it rewrites an equation without changing its solutions. The final staircase (echelon form) is solved bottom-up: one unknown per row. Blue cells mark the active pivot; the yellow column is \\(\\vec{b}\\) riding along.");
  });
})();
