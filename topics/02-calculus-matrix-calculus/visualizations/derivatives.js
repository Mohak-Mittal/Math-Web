/* MathVerse — T02 visualizations: derivatives.js
   Modules: mv-derivative-tangent, mv-implicit-circle                 */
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

  /* secant → tangent, higher-order curves */
  MathVerseViz.register("mv-derivative-tangent", function (host) {
    head(host, "wave", "From secant to tangent: derivatives in motion", "Shrink h and watch the secant line rotate onto the tangent — slope becomes f′(x).");
    var cv = MV2D(host, { view: { x0: -1, x1: 5, y0: -2, y1: 10 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "f", type: "select", label: "function", options: [["x2", "x²"], ["x3", "x³"], ["sin", "sin(x)"], ["exp", "eˣ"]], value: "x2" },
      { id: "x", type: "slider", label: "point x", min: 0, max: 4.5, step: 0.05, value: 2 },
      { id: "h", type: "slider", label: "step h", min: 0.001, max: 2, step: 0.001, value: 1.5 },
      { id: "ho", type: "checkbox", label: "show f and f″ (higher-order)", value: false }
    ]);
    var ro = MVUI.readout(host);
    var FS = {
      "x2": { f: function (x) { return x * x; }, d: function (x) { return 2 * x; }, dd: function () { return 2; }, dl: "2x", ddl: "2" },
      "x3": { f: function (x) { return x * x * x; }, d: function (x) { return 3 * x * x; }, dd: function (x) { return 6 * x; }, dl: "3x²", ddl: "6x" },
      "sin": { f: Math.sin, d: Math.cos, dd: function (x) { return -Math.sin(x); }, dl: "cos x", ddl: "−sin x" },
      "exp": { f: Math.exp, d: Math.exp, dd: Math.exp, dl: "eˣ", ddl: "eˣ" }
    };
    function draw() {
      cv.clear(); cv.axes(1, 2);
      var F = FS[ctl.get("f")];
      cv.plot(F.f, "#d4af37", 2.6);
      if (ctl.get("ho")) cv.plot(F.d, "#e2c25c", 1.8, [6, 4]);
      if (ctl.get("ho")) cv.plot(F.dd, "#e0635e", 1.6, [2, 4]);
      var x = ctl.get("x"), h = ctl.get("h");
      var y = F.f(x), yh = F.f(x + h);
      // secant through (x, f(x)) and (x+h, f(x+h))
      var ms = (yh - y) / h;
      var ext = 2.5;
      cv.line(x - ext, y - ext * ms, x + ext, y + ext * ms, MVU.rgba("#e8c96a", 0.85), 1.8, [7, 5]);
      cv.point(x, y, "#eceae4", 6);
      cv.point(x + h, yh, "#e8c96a", 5);
      cv.line(x, y, x + h, y, MVU.rgba("#84817a", 0.8), 1.4, [3, 3]);
      cv.line(x + h, y, x + h, yh, MVU.rgba("#84817a", 0.8), 1.4, [3, 3]);
      cv.text("h", x + h / 2 - 0.15, y - 0.35, "#84817a", 12);
      cv.text("f(x+h)−f(x)", x + h + 0.12, (y + yh) / 2 + 0.3, "#84817a", 11);
      // tangent at h → 0 (reference)
      var mt = F.d(x);
      cv.line(x - ext, y - ext * mt, x + ext, y + ext * mt, MVU.rgba("#a8a49b", 0.9), 1.6, [4, 4]);
      cv.text("tangent (h→0)", x + ext - 1.7, y + ext * mt - 0.45, "#a8a49b", 11);
      ro.set("secant slope = (f(x+h)−f(x))/h = <b>" + MVU.fmt(ms, 4) + "</b> &nbsp;→&nbsp; f'(x) = <b>" + MVU.fmt(mt, 4) + "</b> &nbsp;·&nbsp; " +
        (ctl.get("ho") ? "f''(x) = <b>" + MVU.fmt(F.dd(x), 3) + "</b> (" + F.ddl + ") — curvature" : "shrink h to watch convergence") );
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("f", "x2"); ctl.set("x", 2); ctl.set("h", 1.5); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the yellow secant pivots as \\(h\\) shrinks, locking onto the cyan tangent. Its slope converges to \\(f'(x)\\) — the limit IS the derivative. Enable higher-order curves to see \\(f'\\) (violet) and \\(f''\\) (red): \\(f''\\) tells whether the tangent slopes are bending up or down.");
  });

  /* implicit circle + tangent */
  MathVerseViz.register("mv-implicit-circle", function (host) {
    head(host, "orbit", "Implicit differentiation on a circle", "The tangent slope is −x/y — perpendicular to the radius. Move the point around the rim.");
    var cv = MV2D(host, { view: { x0: -6, x1: 6, y0: -5, y1: 5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "ang", type: "slider", label: "point angle", min: -179, max: 179, step: 1, value: 53 },
      { id: "r", type: "slider", label: "radius", min: 1, max: 4, step: 0.1, value: 4 }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var r = ctl.get("r"), a = ctl.get("ang") * Math.PI / 180;
      // circle x²+y²=r²
      cv.ctx.beginPath();
      cv.ctx.arc(cv.X(0), cv.Y(0), r * (cv.wp / 13), 0, Math.PI * 2);
      cv.ctx.strokeStyle = "#d4af37"; cv.ctx.lineWidth = 2.4; cv.ctx.stroke();
      var x = r * Math.cos(a), y = r * Math.sin(a);
      // radius
      cv.line(0, 0, x, y, MVU.rgba("#e2c25c", 0.9), 2);
      cv.text("radius (slope " + (Math.abs(x) > 1e-6 ? MVU.fmt(y / x, 2) : "∞") + ")", x * 0.5 + 0.15, y * 0.5 - 0.4, "#e2c25c", 11);
      // tangent: slope -x/y
      var m = Math.abs(y) > 1e-6 ? -x / y : NaN;
      if (isFinite(m)) {
        var L = 2.2;
        cv.line(x - L, y - L * m, x + L, y + L * m, "#a8a49b", 2.8);
        cv.text("tangent (slope " + MVU.fmt(m, 2) + ")", x + L * 0.55 + 0.1, y + L * m * 0.55 + 0.25, "#a8a49b", 12);
      } else {
        cv.line(x, y - 2.5, x, y + 2.5, "#a8a49b", 2.8);
        cv.text("vertical tangent (∞)", x + 0.2, y + 2.2, "#a8a49b", 12);
      }
      cv.point(x, y, "#e8c96a", 6);
      ro.set("point: <b>(" + MVU.fmt(x, 2) + ", " + MVU.fmt(y, 2) + ")</b> &nbsp;·&nbsp; radius slope = <b>" + (Math.abs(x) > 1e-6 ? MVU.fmt(y / x, 3) : "∞") + "</b> &nbsp;·&nbsp; tangent slope dy/dx = −x/y = <b>" + (isFinite(m) ? MVU.fmt(m, 3) : "∞") + "</b>" +
        (isFinite(m) && Math.abs(x) > 1e-6 ? " &nbsp;·&nbsp; product of slopes: <b>" + MVU.fmt((y / x) * m, 2) + " = −1 ⇒ perpendicular ✓</b>" : ""));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("ang", 53); ctl.set("r", 4); draw(); });
    draw();
    note(host, "<b>What to notice:</b> differentiating \\(x^2+y^2=r^2\\) implicitly gives \\(dy/dx = -x/y\\). Watch the readout: radius slope × tangent slope = −1 everywhere — tangents are perpendicular to radii, geometry falling out of algebra. At \\(y=0\\) the tangent turns vertical — where explicit \\(y(x)\\) formulas would break, implicit ones survive.");
  });
})();
