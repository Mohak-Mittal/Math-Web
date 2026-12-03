/* MathVerse — T01 visualizations: pca.js
   Modules: mv-pca-2d, mv-linear-fit-ml                            */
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

  /* ============ PCA on synthetic 2D data ============ */
  MathVerseViz.register("mv-pca-2d", function (host) {
    head(host, "chart", "PCA: find the data's most informative axes", "Generate correlated data, then watch the principal axes align with the cloud.");
    var cv = MV2D(host, { view: { x0: -5, x1: 5, y0: -4, y1: 4 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "rho", type: "slider", label: "correlation ρ", min: -0.95, max: 0.95, step: 0.05, value: 0.8 },
      { id: "n", type: "slider", label: "points", min: 20, max: 300, step: 10, value: 120 },
      { id: "proj", type: "checkbox", label: "show projections onto PC1", value: true },
      { id: "btns", type: "buttons", buttons: [{ label: "Regenerate data", onClick: regenerate }] }
    ]);
    var ro = MVUI.readout(host);
    var pts = [];
    function regenerate() {
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      pts = [];
      var rho = ctl.get("rho"), n = Math.round(ctl.get("n"));
      for (var i = 0; i < n; i++) {
        var z1 = gauss(r), z2 = gauss(r);
        var x = z1;
        var y = rho * z1 + Math.sqrt(1 - rho * rho) * z2;
        pts.push([x * 1.8, y * 1.2]);
      }
      draw();
    }
    function gauss(r) {
      var u = Math.max(r(), 1e-9), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      // mean + covariance
      var n = pts.length, mx = 0, my = 0;
      pts.forEach(function (p) { mx += p[0]; my += p[1]; });
      mx /= n; my /= n;
      var sxx = 0, syy = 0, sxy = 0;
      pts.forEach(function (p) { var dx = p[0] - mx, dy = p[1] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
      sxx /= (n - 1); syy /= (n - 1); sxy /= (n - 1);
      // eigen of [[sxx, sxy],[sxy, syy]]
      var tr = sxx + syy, dt = sxx * syy - sxy * sxy;
      var disc = Math.max(tr * tr / 4 - dt, 0);
      var l1 = tr / 2 + Math.sqrt(disc), l2 = Math.max(tr / 2 - Math.sqrt(disc), 0);
      var v1 = Math.abs(sxy) > 1e-9 ? [sxy, l1 - sxx] : [1, 0];
      var n1 = Math.sqrt(v1[0] * v1[0] + v1[1] * v1[1]) || 1; v1 = [v1[0] / n1, v1[1] / n1];
      var v2 = [-v1[1], v1[0]];
      // points
      pts.forEach(function (p) { cv.point(p[0], p[1], "rgba(226, 194, 92,0.55)", 3.2); });
      cv.point(mx, my, "#eceae4", 5);
      // principal axes
      var s1 = 2 * Math.sqrt(l1), s2 = 2 * Math.sqrt(l2);
      cv.arrow(mx, my, mx + v1[0] * s1, my + v1[1] * s1, "#a8a49b", 3.2);
      cv.text("PC1 (λ=" + MVU.fmt(l1, 2) + ")", mx + v1[0] * s1 * 0.7 + 0.1, my + v1[1] * s1 * 0.7 + 0.25, "#a8a49b", 12);
      cv.arrow(mx, my, mx + v2[0] * s2, my + v2[1] * s2, "#e8c96a", 3);
      cv.text("PC2", mx + v2[0] * s2 * 0.75 + 0.1, my + v2[1] * s2 * 0.75, "#e8c96a", 12);
      // projections
      if (ctl.get("proj")) {
        pts.forEach(function (p) {
          var dx = p[0] - mx, dy = p[1] - my;
          var c = dx * v1[0] + dy * v1[1];
          var q = [mx + c * v1[0], my + c * v1[1]];
          cv.line(p[0], p[1], q[0], q[1], "rgba(168, 164, 155,0.28)", 1);
          cv.point(q[0], q[1], "rgba(168, 164, 155,0.7)", 2);
        });
      }
      var corr = sxy / Math.sqrt(Math.max(sxx * syy, 1e-12));
      ro.set("explained variance: PC1 <b>" + MVU.fmt(100 * l1 / (l1 + l2), 1) + "%</b>, PC2 <b>" + MVU.fmt(100 * l2 / (l1 + l2), 1) + "%</b> &nbsp;·&nbsp; sample correlation = <b>" + MVU.fmt(corr, 3) + "</b>" +
        "<br>PC1 explains " + MVU.fmt(100 * l1 / (l1 + l2), 0) + "% — in 1D you would keep " + MVU.fmt(100 * l1 / (l1 + l2), 0) + "% of the information and halve the dimensions.");
    }
    ctl.on("__change", function () { if (pts.length !== Math.round(ctl.get("n"))) regenerate(); else draw(); });
    ctl.setReset(function () { ctl.set("rho", 0.8); ctl.set("n", 120); regenerate(); });
    regenerate();
    note(host, "<b>What to notice:</b> PC1 (cyan) points along the cloud's longest spread — the eigenvector of the covariance matrix with the largest eigenvalue. Drop ρ toward 0: axes become irrelevant (any direction works, PCA gains nothing). Push ρ to ±0.9: PC1 captures nearly all variance — perfect compression.");
  });

  /* ============ linear regression as linear algebra ============ */
  MathVerseViz.register("mv-linear-fit-ml", function (host) {
    head(host, "chart", "Linear regression = matrix multiplication + projection", "Fit ŷ = Xw by hand — then let the normal equations project y onto the model space.");
    var cv = MV2D(host, { view: { x0: -1, x1: 11, y0: -1, y1: 11 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "w1", type: "slider", label: "slope w", min: -2, max: 3, step: 0.05, value: 0.4 },
      { id: "w0", type: "slider", label: "intercept b", min: -3, max: 6, step: 0.1, value: 1 },
      { id: "res", type: "checkbox", label: "show residuals", value: true },
      { id: "btns", type: "buttons", buttons: [
        { label: "Fit with normal equations", onClick: fit },
        { label: "New noisy data", onClick: regenerate }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var data = [];
    function regenerate() {
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      data = [];
      for (var i = 0; i < 24; i++) {
        var x = i * 10 / 23;
        data.push([x, 0.6 * x + 1.5 + gauss(r) * 1.1]);
      }
      draw();
    }
    function gauss(r) {
      var u = Math.max(r(), 1e-9), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function fit() {
      var n = data.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
      data.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
      var w = (n * sxy - sx * sy) / (n * sxx - sx * sx);
      var b = (sy - w * sx) / n;
      ctl.set("w1", w); ctl.set("w0", b);
      draw();
    }
    function draw() {
      cv.clear(); cv.axes(1, 2);
      var w = ctl.get("w1"), b = ctl.get("w0");
      data.forEach(function (p) { cv.point(p[0], p[1], "rgba(226, 194, 92,0.85)", 4.4); });
      cv.line(cv.view.x0, w * cv.view.x0 + b, cv.view.x1, w * cv.view.x1 + b, "#a8a49b", 2.8);
      var mse = 0;
      if (ctl.get("res")) {
        data.forEach(function (p) {
          var yh = w * p[0] + b;
          mse += (p[1] - yh) * (p[1] - yh);
          cv.line(p[0], p[1], p[0], yh, "rgba(224, 99, 94,0.55)", 1.6);
        });
        mse /= data.length;
      }
      ro.set("model: \\(\\hat{y} = w\\,x + b\\) = <b>" + MVU.fmt(w, 2) + "·x + " + MVU.fmt(b, 2) + "</b> &nbsp;·&nbsp; MSE (mean squared error) = <b>" + MVU.fmt(mse, 3) + "</b>" +
        "<br>The red segments are residuals \\(y - \\hat{y}\\) — their squared lengths are what the normal equations minimize. Press <i>Fit</i> to project \\(\\vec{y}\\) onto the model's column space.");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { regenerate(); ctl.set("w1", 0.4); ctl.set("w0", 1); draw(); });
    regenerate(); draw();
    note(host, "<b>What to notice:</b> the model is \\(\\hat{\\vec{y}} = X\\vec{w}\\) — matrix times weight vector. Your sliders change \\(\\vec{w}\\); MSE is \\(\\|\\vec{y}-X\\vec{w}\\|^2\\). The <i>Fit</i> button solves \\(X^TX\\vec{w} = X^T\\vec{y}\\) — geometrically, projecting the target onto the column space of \\(X\\): the closest predictions a linear model can make.");
  });
})();
