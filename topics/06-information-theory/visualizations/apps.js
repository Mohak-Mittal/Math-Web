/* MathVerse — T06 visualizations: apps.js
   Modules: mv-max-entropy, mv-tree-info-gain, mv-nn-bce */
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
  function log2(x) { return Math.log(x) / Math.LN2; }
  function ent(p) { return p <= 0 ? 0 : -p * log2(p); }
  function H(probs) { var s = 0; for (var i = 0; i < probs.length; i++) s += ent(probs[i]); return s; }
  function H2(p) { return ent(p) + ent(1 - p); }

  /* ============ maximum entropy on a weighted die ============ */
  MathVerseViz.register("mv-max-entropy", function (host) {
    head(host, "dice", "Maximum entropy: flatten the die", "Six outcome weights — the per-outcome contribution bars \\( -p\\log_2 p \\) must all reach the same height to hit the ceiling \\( \\log_2 6 \\).");
    var ctl = MVUI.controls(host, [
      { id: "w1", type: "slider", label: "weight 1", min: 0, max: 10, step: 1, value: 4 },
      { id: "w2", type: "slider", label: "weight 2", min: 0, max: 10, step: 1, value: 3 },
      { id: "w3", type: "slider", label: "weight 3", min: 0, max: 10, step: 1, value: 2 },
      { id: "w4", type: "slider", label: "weight 4", min: 0, max: 10, step: 1, value: 1 },
      { id: "w5", type: "slider", label: "weight 5", min: 0, max: 10, step: 1, value: 0 },
      { id: "w6", type: "slider", label: "weight 6", min: 0, max: 10, step: 1, value: 0 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Flatten (max entropy)", onClick: function () { setW([1, 1, 1, 1, 1, 1]); } },
        { label: "All on 6", onClick: function () { setW([0, 0, 0, 0, 0, 10]); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function setW(ws) { [1, 2, 3, 4, 5, 6].forEach(function (k) { ctl.set("w" + k, ws[k - 1]); }); draw(); }
    function draw() {
      var w = [1, 2, 3, 4, 5, 6].map(function (k) { return ctl.get("w" + k); });
      var S = w.reduce(function (a, b) { return a + b; }, 0);
      var p = w.map(function (v) { return S > 0 ? v / S : 0; });
      var contrib = p.map(function (v) { return ent(v); });
      var Hv = H(p), Hmax = log2(6);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: ["1", "2", "3", "4", "5", "6"],
        datasets: [{ label: "contribution \\( -p\\log_2 p \\)", data: contrib.map(function (v) { return +v.toFixed(3); }), color: "#c9a53a", fillA: 0.7 }],
        yTitle: "bits contributed", beginZero: true, xTitle: "face"
      });
      ro.set("\\(H = \\) <b>" + MVU.fmt(Hv, 3) + "</b> bits &nbsp;·&nbsp; ceiling \\(\\log_2 6 = \\) <b>" + MVU.fmt(Hmax, 3) + "</b> &nbsp;·&nbsp; gap: <b>" + MVU.fmt(Hmax - Hv, 3) + "</b>" +
        (Math.abs(Hmax - Hv) < 0.005 ? " — uniform: the maximum-entropy distribution" : " — bias costs bits"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { setW([4, 3, 2, 1, 0, 0]); });
    draw();
    note(host, "<b>What to notice:</b> entropy is the SUM of the orange bars; the maximum \\( \\log_2 6 \\approx 2.585 \\) is reached exactly when all bars stand at the same height (uniform weights). Press Flatten: gap 0 — the maximum-entropy principle says this flattest shape is the least-biased guess when nothing else is known. Press All on 6: every bar vanishes, \\( H = 0 \\) — certainty. Every skew you introduce between those poles lowers the ceiling you can reach.");
  });

  /* ============ decision-tree information gain ============ */
  MathVerseViz.register("mv-tree-info-gain", function (host) {
    head(host, "tree", "Choosing splits with information gain", "Two features compete on a 10-sample dataset — the readout scores each split, the chart shows parent and child entropies.");
    var ctl = MVUI.controls(host, [
      { id: "feat", type: "select", label: "split on", options: [
        ["windy", "Windy? (1y,4n) / (4y,1n)"],
        ["humid", "Humidity (2y,3n) / (3y,2n)"]], value: "windy" },
      { id: "btns", type: "buttons", buttons: [{ label: "Show both scores", onClick: draw }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function splitH(a, b) { return H2(a / (a + b)); }
    function score(feat) {
      // parent: 5 yes / 5 no -> H = 1
      return feat === "windy"
        ? 0.5 * splitH(1, 4) + 0.5 * splitH(4, 1)
        : 0.5 * splitH(2, 3) + 0.5 * splitH(3, 2);
    }
    function draw() {
      var feat = ctl.get("feat");
      var Hp = 1.0;
      var after = score(feat), ig = Hp - after;
      var other = score(feat === "windy" ? "humid" : "windy");
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 270,
        labels: ["parent H(S)", feat === "windy" ? "H after Windy" : "H after Humidity", "the other feature"],
        datasets: [{ label: "entropy (bits)", data: [+Hp.toFixed(3), +after.toFixed(3), +other.toFixed(3)], color: "#d4af37", fillA: 0.7 }],
        yTitle: "bits", beginZero: true
      });
      ro.set("\\(H(S) = 1\\) (5 yes / 5 no) &nbsp;·&nbsp; \\(H\\text{ after split} = \\) <b>" + MVU.fmt(after, 4) + "</b> &nbsp;·&nbsp; <b style='color:#a8a49b'>IG = " + MVU.fmt(ig, 4) + "</b> bits &nbsp;·&nbsp; other feature's IG: " + MVU.fmt(1 - other, 4) +
        (ig > 1 - other ? " &nbsp;\u2192 this split wins" : " &nbsp;\u2192 the other feature wins"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("feat", "windy"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the parent is a fair 50/50 coin (\\( H = 1 \\) bit). Windy splits into (1, 4) and (4, 1) groups — each an 80/20 coin, entropy 0.722, weighted average 0.722, so \\( IG = 0.278 \\). Humidity's (2, 3)/(3, 2) groups stay near 50/50 (entropy 0.971): \\( IG = 0.029 \\) — ten times less. The tree always books the bigger gain; ties and tiny datasets are exactly where greedy splitting gets fooled. On the classic 14-sample tennis data the same arithmetic gives Outlook 0.247, Humidity 0.152, Wind 0.048.");
  });

  /* ============ binary cross-entropy for one neuron ============ */
  MathVerseViz.register("mv-nn-bce", function (host) {
    head(host, "zap", "Neuron loss: binary cross-entropy", "Slide the predicted probability and flip the true label — the loss curve punishes confident errors hardest.");
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: 0, y1: 4.4 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "p", type: "slider", label: "predicted p", min: 0.01, max: 0.99, step: 0.01, value: 0.9 },
      { id: "y", type: "select", label: "true label y", options: [["1", "y = 1"], ["0", "y = 0"]], value: "1" },
      { id: "btns", type: "buttons", buttons: [
        { label: "confident right", onClick: function () { ctl.set("p", 0.9); ctl.set("y", "1"); draw(); } },
        { label: "confident wrong", onClick: function () { ctl.set("p", 0.1); ctl.set("y", "1"); draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    function bceBits(p, y) { return -(y * log2(p) + (1 - y) * log2(1 - p)); }
    function draw() {
      var p = ctl.get("p"), y = parseInt(ctl.get("y"), 10);
      cv.clear(); cv.axes(0.2, 1);
      cv.plot(function (x) { return x > 0 && x < 1 ? Math.min(bceBits(x, y), 4.4) : NaN; }, "#e0635e", 2.6, [], 0.004, 0.996);
      var L = bceBits(p, y);
      cv.line(p, 0, p, L, MVU.rgba("#eceae4", 0.55), 1.4, [3, 3]);
      cv.point(p, L, "#d4af37", 6);
      cv.text("loss " + (y ? "\\( -\\log_2 p \\)" : "\\( -\\log_2 (1-p) \\)"), 0.55, 4.1, "#8a867d", 12);
      var natL = -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      var verdict = "";
      if ((y === 1 && p > 0.9) || (y === 0 && p < 0.1)) verdict = " — cheap: confidently right";
      else if ((y === 1 && p < 0.2) || (y === 0 && p > 0.8)) verdict = " — expensive: confidently wrong";
      ro.set("y = <b>" + y + "</b>, p = <b>" + MVU.fmt(p, 2) + "</b> &nbsp;\u2192&nbsp; \\(L = \\) <b>" + MVU.fmt(L, 4) + "</b> bits = <b>" + MVU.fmt(natL, 4) + "</b> nats &nbsp;·&nbsp; logit gradient \\(p - y = \\) <b>" + MVU.fmt(p - y, 2) + "</b>" + verdict);
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("p", 0.9); ctl.set("y", "1"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> with \\( y = 1 \\) the loss is \\( -\\log_2 p \\): p = 0.9 costs 0.152 bits, p = 0.1 costs 3.322 — confident errors explode while confident successes are nearly free. Flip to \\( y = 0 \\) and the curve mirrors. The gradient against the logit is simply \\( p - y \\): largest exactly where the model is confidently wrong — the failure mode where squared error stalls. This curve IS the self-information \\( -\\log_2 p \\) from the start of the topic, wearing a training-loss badge.");
  });

})();
