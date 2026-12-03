/* MathVerse — T02 visualizations: functions.js
   Module: mv-function-grapher (graphs, domain holes, limits)        */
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

  MathVerseViz.register("mv-function-grapher", function (host) {
    head(host, "wave", "Function grapher & limit explorer", "Pick a function, move the probe point, watch values, slopes and limits update live.");
    var cv = MV2D(host, { view: { x0: -4, x1: 4, y0: -3, y1: 5 }, height: 380 });
    var ctl = MVUI.controls(host, [
      { id: "f", type: "select", label: "function", options: [
        ["x2", "f(x) = x²"], ["x2-4", "f(x) = x² − 4"], ["sin", "f(x) = sin(x)"], ["exp", "f(x) = eˣ"], ["1/x", "f(x) = 1/x"],
        ["hole", "f(x) = (x²−4)/(x−2)  — removable hole"], ["sig", "f(x) = 1/(1+e⁻ˣ)"], ["abs", "f(x) = |x|"] ], value: "x2" },
      { id: "px", type: "slider", label: "probe x", min: -4, max: 4, step: 0.05, value: 1 },
      { id: "showD", type: "checkbox", label: "show derivative curve", value: false },
      { id: "showL", type: "checkbox", label: "show limit probe table", value: true }
    ]);
    var ro = MVUI.readout(host);
    var FUNCS = {
      "x2": { f: function (x) { return x * x; }, d: function (x) { return 2 * x; }, dl: "2x", hole: null },
      "x2-4": { f: function (x) { return x * x - 4; }, d: function (x) { return 2 * x; }, dl: "2x", hole: null },
      "sin": { f: Math.sin, d: Math.cos, dl: "cos(x)", hole: null },
      "exp": { f: Math.exp, d: Math.exp, dl: "eˣ", hole: null },
      "1/x": { f: function (x) { return x === 0 ? NaN : 1 / x; }, d: function (x) { return x === 0 ? NaN : -1 / (x * x); }, dl: "−1/x²", hole: 0 },
      "hole": { f: function (x) { return x === 2 ? NaN : (x * x - 4) / (x - 2); }, d: function (x) { return x === 2 ? NaN : 2 * x; }, dl: "2x (for x≠2)", hole: 2 },
      "sig": { f: function (x) { return 1 / (1 + Math.exp(-x)); }, d: function (x) { var s = 1 / (1 + Math.exp(-x)); return s * (1 - s); }, dl: "σ(1−σ)", hole: null },
      "abs": { f: Math.abs, d: function (x) { return x < 0 ? -1 : (x > 0 ? 1 : NaN); }, dl: "sign(x)", hole: null }
    };
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var F = FUNCS[ctl.get("f")];
      cv.plot(F.f, "#d4af37", 2.6);
      if (ctl.get("showD")) cv.plot(F.d, "#e0635e", 2, [6, 4]);
      // hole marker
      if (F.hole !== null && F.hole !== undefined) {
        try {
          var y = (F.f === FUNCS["hole"].f) ? 4 : F.f(F.hole);
          cv.ctx.beginPath(); cv.ctx.arc(cv.X(F.hole), cv.Y(F.f === FUNCS["hole"].f ? 4 : F.f(F.hole)), 5, 0, 7);
          cv.ctx.fillStyle = document.documentElement.getAttribute("data-theme") === "light" ? "#f5f3ef" : "#0b0b0d";
          cv.ctx.fill(); cv.ctx.strokeStyle = "#e0635e"; cv.ctx.lineWidth = 2; cv.ctx.stroke();
          cv.text("hole", F.hole + 0.15, (F.f === FUNCS["hole"].f ? 4 : F.f(F.hole)) + 0.3, "#e0635e", 12);
        } catch (e) {}
      }
      var px = ctl.get("px");
      var py = F.f(px);
      if (isFinite(py)) {
        cv.point(px, py, "#a8a49b", 6);
        cv.line(px, cv.view.y0, px, py, MVU.rgba("#a8a49b", 0.4), 1.4, [3, 3]);
        cv.line(cv.view.x0, py, px, py, MVU.rgba("#a8a49b", 0.4), 1.4, [3, 3]);
        // tangent
        var m = F.d(px);
        if (isFinite(m)) cv.line(px - 1.2, py - 1.2 * m, px + 1.2, py + 1.2 * m, MVU.rgba("#e8c96a", 0.9), 1.8);
      }
      var rows = "";
      if (ctl.get("showL")) {
        [0.5, 0.1, 0.01].forEach(function (h) {
          rows += "f(" + MVU.fmt(px + h, 2) + ") = " + (isFinite(F.f(px + h)) ? MVU.fmt(F.f(px + h), 4) : "undef") + " &nbsp; ";
        });
      }
      var dm = F.d(px);
      ro.set("f(" + MVU.fmt(px, 2) + ") = <b>" + (isFinite(py) ? MVU.fmt(py, 4) : "undefined") + "</b> &nbsp;·&nbsp; f'(" + MVU.fmt(px, 2) + ") = <b>" + (isFinite(dm) ? MVU.fmt(dm, 3) : "undefined (kink/hole)") + "</b> &nbsp;·&nbsp; f' rule: " + F.dl +
        (ctl.get("showL") ? "<br><span class='muted'>approach from the right: " + rows + "</span>" : ""));
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("f", "x2"); ctl.set("px", 1); draw(); });
    draw();
    note(host, "<b>Try:</b> select the <i>removable hole</i> function and slide the probe to x = 2 — f is undefined there, yet the approach table shows values homing in on 4: that IS the limit. Switch to <i>|x|</i> and probe 0: the tangent never settles — no derivative at the kink (but the curve is still continuous).");
  });
})();
