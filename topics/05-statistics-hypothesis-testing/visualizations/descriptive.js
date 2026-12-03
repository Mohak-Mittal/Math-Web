/* MathVerse — T05 visualizations: descriptive.js
   Modules: mv-sample-lab, mv-data-types, mv-central-tendency,
            mv-spread-lab, mv-boxplot-lab, mv-skew-morph, mv-viz-gallery  */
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
  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function sdSample(a) {
    var m = mean(a), s = 0;
    for (var i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m);
    return a.length > 1 ? Math.sqrt(s / (a.length - 1)) : 0;
  }
  function medianOf(sorted) {
    var n = sorted.length;
    return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  }
  function quartilesTukey(a) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    var n = s.length, lo = s.slice(0, Math.floor(n / 2)), hi = s.slice(Math.ceil(n / 2));
    return { q1: medianOf(lo), med: medianOf(s), q3: medianOf(hi) };
  }
  function modeOf(a) {
    var cnt = {}, best = null, bc = 0;
    a.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; if (cnt[v] > bc) { bc = cnt[v]; best = v; } });
    return { v: best, c: bc };
  }
  var GOLD = "#d4af37", LGOLD = "#e8c96a", DGOLD = "#c9a53a", GREY = "#a8a49b", SILVER = "#c2beb4", WHITE = "#eceae4";
  var JADE = "#58b98c", CRIMSON = "#e0635e"; // semantics only: correct/accept, wrong/reject

  /* ============ sample lab: population → sample draws, editable dataset ============ */
  MathVerseViz.register("mv-sample-lab", function (host) {
    head(host, "dice", "Sample lab: from population to sample", "Edit the population, draw samples of size n, and watch sample means pile into a histogram around the truth.");
    var DEF = [12, 18, 9, 21, 15, 24, 11, 17, 14, 20];
    var pop = DEF.slice();
    var mat = MVUI.matrix(host, [pop.slice()], function () { means = []; sample = null; draw(); }, "The population — edit any cell and the lab rebuilds itself.");
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "sample size n", min: 2, max: 10, step: 1, value: 5 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Draw 1 sample", onClick: function () { drawSamples(1); } },
        { label: "Draw 100 samples", onClick: function () { drawSamples(100); } }] },
      { id: "showMeans", type: "checkbox", label: "show sample-mean histogram", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -1, x1: 31, y0: -0.3, y1: 3.4 }, height: 340 });
    var sample = null, means = [];
    function drawSamples(k) {
      var n = Math.round(ctl.get("n"));
      var r = MVU.mulberry32(Math.floor(Math.random() * 1e9));
      for (var it = 0; it < k; it++) {
        var s = [], used = {};
        while (s.length < n) {
          var idx = Math.floor(r() * pop.length) % pop.length;
          if (!used[idx]) { used[idx] = 1; s.push(pop[idx]); }
        }
        sample = s;
        means.push(mean(s));
        if (means.length > 400) means.shift();
      }
      draw();
    }
    function dotRow(vals, y, color, rBase) {
      for (var i = 0; i < vals.length; i++) {
        var jy = ((i * 0.618) % 1 - 0.5) * 0.16;
        cv.point(Math.max(0, vals[i]), y + jy, color, rBase || 5);
      }
    }
    function draw() {
      pop = mat.values[0];
      cv.clear(); cv.axes(5, 1);
      dotRow(pop, 2.8, GREY, 5);
      cv.text("population (every unit)", 0.2, 3.15, GREY, 11);
      if (sample) dotRow(sample, 2.0, GOLD, 6);
      cv.text("current sample (n = " + Math.round(ctl.get("n")) + ")", 0.2, 2.35, GOLD, 11);
      if (ctl.get("showMeans") && means.length) {
        var cnt = {}, mx = 0;
        means.forEach(function (m) { var b = Math.round(m); cnt[b] = (cnt[b] || 0) + 1; if (cnt[b] > mx) mx = cnt[b]; });
        var hMax = 1.25;
        for (var b in cnt) {
          var h = cnt[b] / mx * hMax;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.75);
          var x0 = cv.X(+b - 0.35), x1 = cv.X(+b + 0.35);
          cv.ctx.fillRect(x0, cv.Y(h), x1 - x0, cv.Y(0) - cv.Y(h));
        }
        cv.text("sample means (" + means.length + " draws)", 0.2, 1.5, LGOLD, 11);
      }
      var pm = mean(pop), ps = sdSample(pop);
      if (isFinite(pm)) {
        cv.line(pm, 0, pm, 3.3, DGOLD, 2.4, [6, 4]);
        cv.text("population mean " + MVU.fmt(pm, 1), pm + 0.2, 0.35, DGOLD, 11);
      }
      if (sample) {
        var sm = mean(sample);
        cv.line(sm, 0, sm, 3.3, WHITE, 2);
        cv.text("sample mean " + MVU.fmt(sm, 1), sm + 0.2, 0.6, WHITE, 11);
      }
      var empSE = means.length > 1 ? sdSample(means) : null;
      ro.set("population: \\(\\mu \\approx \\) <b>" + MVU.fmt(pm, 2) + "</b>, \\(\\sigma \\approx \\) <b>" + MVU.fmt(ps, 2) + "</b>" +
        (sample ? " &nbsp;·&nbsp; current sample mean \\(\\bar{x} = \\) <b>" + MVU.fmt(mean(sample), 2) + "</b>" : "") +
        (empSE ? "<br>empirical SD of the means <b>" + MVU.fmt(empSE, 2) + "</b> vs theoretical \\(\\sigma/\\sqrt{n} = \\) <b>" + MVU.fmt(ps / Math.sqrt(Math.round(ctl.get("n"))), 2) + "</b> — the standard error, made visible" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("n", 5); ctl.set("showMeans", true);
      pop = DEF.slice();
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, i) { ip.value = DEF[i]; });
      means = []; sample = null; draw();
    });
    draw();
    note(host, "<b>What to notice:</b> single samples (gold) wobble around the population mean — sometimes above, sometimes below, rarely exactly right. Press <b>Draw 100 samples</b> repeatedly: the pile of sample means centers on the dashed population line while single samples scatter far wider. Raise \\(n\\) and the pile tightens like \\(\\sigma/\\sqrt{n}\\) — the empirical SD of the means converges on the theoretical standard error. Edit a cell (make one value 60): the population mean shifts and every sample mean follows.");
  });

  /* ============ data types: categorical / ordinal / numeric ============ */
  MathVerseViz.register("mv-data-types", function (host) {
    head(host, "layers", "Data types decide the mathematics", "The same collection, three variable types: what you may compute — and what is nonsense — changes with the type.");
    var DATASETS = {
      cat: { labels: ["car", "bus", "bike", "walk"], counts: [18, 12, 9, 6], kind: "categorical", unit: "commuters" },
      ord: { labels: ["1 terrible", "2 poor", "3 ok", "4 good", "5 great"], counts: [3, 7, 14, 10, 6], kind: "ordinal", unit: "users" },
      num: { labels: ["150-155", "155-160", "160-165", "165-170", "170-175", "175-180"], counts: [4, 9, 16, 12, 7, 2], kind: "numeric", unit: "people" }
    };
    var ctl = MVUI.controls(host, [
      { id: "typ", type: "select", label: "variable type", options: [
        ["cat", "Categorical: transport mode"],
        ["ord", "Ordinal: satisfaction 1-5"],
        ["num", "Numeric: height (binned)"]], value: "cat" },
      { id: "stat", type: "select", label: "summary to compute", options: [
        ["mode", "Mode (most frequent)"],
        ["median", "Median (middle)"],
        ["mean", "Mean (average)"]], value: "mode" }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var ds = DATASETS[ctl.get("typ")], stat = ctl.get("stat");
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 300, labels: ds.labels, maxXTicks: 8,
        datasets: [{ label: ds.unit, data: ds.counts, color: GOLD, fillA: 0.55 }],
        yTitle: ds.unit, xTitle: ds.kind === "numeric" ? "value bins" : "categories", beginZero: true
      });
      var N = ds.counts.reduce(function (a, b) { return a + b; }, 0);
      var expanded = [];
      ds.counts.forEach(function (c, i) { for (var k = 0; k < c; k++) expanded.push(i + 1); });
      var mo = modeOf(expanded), md = medianOf(expanded.slice().sort(function (a, b) { return a - b; }));
      var mn = mean(expanded);
      var valid = { categorical: { mode: 1, median: 0, mean: 0 }, ordinal: { mode: 1, median: 1, mean: 0 }, numeric: { mode: 1, median: 1, mean: 1 } }[ds.kind][stat];
      var lab = ds.labels[stat === "mode" ? mo.v - 1 : stat === "median" ? md - 1 : Math.round(mn) - 1];
      var verdict = valid
        ? '<span style="color:' + JADE + '">valid for ' + ds.kind + ' data</span>'
        : '<span style="color:' + CRIMSON + '">NOT meaningful for ' + ds.kind + ' data</span>';
      ro.set("\\(" + N + "\\) observations of <b>" + ds.kind + "</b> type &nbsp;·&nbsp; asked for the <b>" + stat + "</b>: " + verdict +
        "<br>answer: <b>" + lab + "</b> — " + (stat === "mode" ? "the tallest bar always exists, whatever the type" : stat === "median" ? "needs an ORDER to be defined" : "needs real NUMBERS — categories cannot be averaged"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("typ", "cat"); ctl.set("stat", "mode"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the bar chart is the same object; the mathematics it licenses changes. The <b>mode</b> exists everywhere — it is just the tallest bar. The <b>median</b> needs order: fine for satisfaction ranks, nonsense for transport modes. The <b>mean</b> needs genuine numbers: averaging category codes or satisfaction ranks manufactures precision the data never had. Ask ‘what type is this variable?’ before computing anything — it is the first question of every analysis.");
  });

  /* ============ central tendency: editable dot plot, mean/median/mode live ============ */
  MathVerseViz.register("mv-central-tendency", function (host) {
    head(host, "target", "Mean, median, mode — live on the data", "Edit the five values, toggle an outlier, and watch which center moves and which holds firm.");
    var DEF = [2, 4, 4, 7, 8];
    var data = DEF.slice();
    var mat = MVUI.matrix(host, [data.slice()], function () { draw(); }, "The dataset — edit any cell.");
    var ctl = MVUI.controls(host, [
      { id: "out", type: "checkbox", label: "outlier: last value becomes 28", value: false },
      { id: "stat", type: "select", label: "highlight", options: [
        ["mean", "Mean (gold)"], ["median", "Median (silver)"], ["mode", "Mode (deep gold)"]], value: "mean" }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -1.5, x1: 30.5, y0: -0.4, y1: 2.6 }, height: 300 });
    function draw() {
      data = mat.values[0].slice();
      if (ctl.get("out")) data[data.length - 1] = 28;
      cv.clear(); cv.axes(5, 1);
      var cnt = {};
      data.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
      var stacked = {};
      for (var v in cnt) {
        for (var k = 0; k < cnt[v]; k++) {
          cv.point(+v, 0.45 + (stacked[v] || 0) * 0.42, WHITE, 7);
          stacked[v] = (stacked[v] || 0) + 1;
        }
      }
      var mo = modeOf(data), md = medianOf(data.slice().sort(function (a, b) { return a - b; })), mn = mean(data);
      cv.line(mn, 0, mn, 2.3, GOLD, 2.6);
      cv.text("mean " + MVU.fmt(mn, 2), mn, 2.42, GOLD, 12);
      cv.line(md, 0, md, 1.7, SILVER, 2.2, [5, 4]);
      cv.text("median " + MVU.fmt(md, 2), md, 1.85, SILVER, 12);
      cv.line(mo.v, 0, mo.v, 1.15, DGOLD, 2.2, [2, 3]);
      cv.text("mode " + mo.v + " (×" + mo.c + ")", mo.v, 1.3, DGOLD, 12);
      var hl = ctl.get("stat");
      cv.line(hl === "mean" ? mn : hl === "median" ? md : mo.v, 0,
        hl === "mean" ? mn : hl === "median" ? md : mo.v, 2.55, WHITE, 1.2);
      ro.set("\\(n = \\) <b>" + data.length + "</b> &nbsp;·&nbsp; mean <b>" + MVU.fmt(mn, 2) + "</b> &nbsp;·&nbsp; median <b>" + MVU.fmt(md, 2) + "</b> &nbsp;·&nbsp; mode <b>" + mo.v + "</b>" +
        (ctl.get("out") ? "<br><span style='color:" + CRIMSON + "'>outlier 28 active:</span> the mean was dragged up, the median and mode did not move — resistance in action" : ""));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("out", false); ctl.set("stat", "mean");
      data = DEF.slice();
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, i) { ip.value = DEF[i]; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> with [2, 4, 4, 7, 8] all three centers sit near the crowd: mean 5, median 4, mode 4. Tick the outlier box: the value 8 becomes 28 and the <b>mean leaps to 9</b> while the median stays 4 and the mode stays 4 — the mean is the only statistic that consults every value, so it is the only one an outlier can bribe. Edit the middle values: with repeated values the mode wins; with a skewed crowd the median tells the truer story.");
  });

  /* ============ spread lab: deviations, squared, SD ============ */
  MathVerseViz.register("mv-spread-lab", function (host) {
    head(host, "graph", "Spread lab: deviations and their squares", "Drag a point away from the mean and watch the squared area — and the SD — respond twice as dramatically.");
    var DEF = [3, 5, 7, 9, 11];
    var data = DEF.slice();
    var ctl = MVUI.controls(host, [
      { id: "last", type: "slider", label: "last point value", min: 0, max: 14, step: 0.5, value: 11 },
      { id: "squares", type: "checkbox", label: "show squared deviations (areas)", value: true },
      { id: "kind", type: "select", label: "variance formula", options: [
        ["pop", "Population: divide by n"],
        ["samp", "Sample: divide by n − 1"]], value: "samp" }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -1.5, x1: 15.5, y0: -0.5, y1: 5.2 }, height: 340 });
    function draw() {
      data = DEF.slice();
      data[4] = ctl.get("last");
      cv.clear(); cv.axes(2, 1);
      var m = mean(data);
      cv.line(m, 0, m, 3.4, DGOLD, 2.4);
      cv.text("mean " + MVU.fmt(m, 2), m, 3.55, DGOLD, 12);
      data.forEach(function (v, i) {
        var dev = v - m, base = 0.5 + i * 0.06;
        cv.point(v, base, WHITE, 7);
        cv.line(m, base, v, base, dev >= 0 ? SILVER : GREY, 2);
        if (ctl.get("squares") && Math.abs(dev) > 0.05) {
          var side = Math.min(Math.abs(dev), 3.6);
          var sqY = base + side / 2 + 0.12;
          cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.30);
          cv.ctx.strokeStyle = LGOLD; cv.ctx.lineWidth = 1.2;
          var px = cv.X(Math.min(v, m)), pw = cv.X(Math.max(v, m)) - px;
          var py = cv.Y(sqY + side / 2);
          cv.ctx.fillRect(px, py, pw, cv.Y(sqY - side / 2) - py);
          cv.ctx.strokeRect(px, py, pw, cv.Y(sqY - side / 2) - py);
        }
      });
      var ss = data.reduce(function (a, v) { return a + (v - m) * (v - m); }, 0);
      var vaR = ctl.get("kind") === "pop" ? ss / data.length : ss / (data.length - 1);
      ro.set("mean \\(\\bar{x} = \\) <b>" + MVU.fmt(m, 2) + "</b> &nbsp;·&nbsp; sum of squares \\(\\text{SS} = \\) <b>" + MVU.fmt(ss, 2) + "</b>" +
        "<br>\\(\\text{variance} = \\) <b>" + MVU.fmt(vaR, 3) + "</b> (" + (ctl.get("kind") === "pop" ? "/n" : "/(n−1)") + ") &nbsp;·&nbsp; \\(\\text{SD} = \\sqrt{\\text{variance}} = \\) <b>" + MVU.fmt(Math.sqrt(vaR), 3) + "</b>" +
        "<br><span style='color:" + JADE + "'>watch:</span> moving one point 1 unit adds about <b>0.4</b> to the sample SS — the squared penalty grows with distance");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("last", 11); ctl.set("squares", true); ctl.set("kind", "samp"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> each point carries a signed deviation \\(x - \\bar{x}\\) (the stems); signed deviations always sum to exactly 0, so spread must be measured after squaring. The translucent squares ARE the deviations squared — area grows with the square of distance, which is why the point at 11 contributes \\(4^2 = 16\\) while the point 1 unit away contributes 1. Slide the last point from 11 to 14: SS jumps from 20 to 29, and the SD (square root, so gentler) from about 2.24 to 2.69. Flip to population variance (/n) and every estimate shrinks slightly — the \\(n - 1\\) correction is the sample's honesty tax.");
  });

  /* ============ boxplot lab: quartiles, 1.5 IQR fences, outliers ============ */
  MathVerseViz.register("mv-boxplot-lab", function (host) {
    head(host, "chart", "Boxplot lab: quartiles and the 1.5·IQR fences", "A five-number summary with outlier radar: anything beyond 1.5 IQR from the box gets flagged.");
    var DEF = [10, 12, 12, 13, 13, 14, 15, 40];
    var data = DEF.slice();
    var mat = MVUI.matrix(host, [data.slice()], function () { draw(); }, "The dataset — edit any cell (kept in values only).");
    var ctl = MVUI.controls(host, [
      { id: "top", type: "slider", label: "override largest value", min: 14, max: 45, step: 0.5, value: 40 },
      { id: "fences", type: "checkbox", label: "show 1.5·IQR fences", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: 5, x1: 48, y0: -0.6, y1: 2.6 }, height: 280 });
    function draw() {
      data = mat.values[0].slice();
      var mx = Math.max.apply(null, data);
      data[data.indexOf(mx)] = ctl.get("top");
      var s = data.slice().sort(function (a, b) { return a - b; });
      var q = quartilesTukey(s), iqr = q.q3 - q.q1;
      var loF = q.q1 - 1.5 * iqr, hiF = q.q3 + 1.5 * iqr;
      var inl = s.filter(function (v) { return v >= loF && v <= hiF; });
      var outs = s.filter(function (v) { return v < loF || v > hiF; });
      var wLo = inl.length ? inl[0] : s[0], wHi = inl.length ? inl[inl.length - 1] : s[s.length - 1];
      cv.clear();
      // fences
      if (ctl.get("fences")) {
        cv.line(loF, 0, loF, 2.3, GREY, 1.6, [4, 4]);
        cv.line(hiF, 0, hiF, 2.3, GREY, 1.6, [4, 4]);
        cv.text("lower fence " + MVU.fmt(loF, 2), loF, 2.42, GREY, 11);
        cv.text("upper fence " + MVU.fmt(hiF, 2), hiF, 2.42, GREY, 11);
      }
      // points
      s.forEach(function (v, i) {
        var out = v < loF || v > hiF;
        cv.point(v, 2.0, out ? CRIMSON : WHITE, 6);
      });
      // whiskers + box
      cv.line(wLo, 1.0, q.q1, 1.0, GOLD, 2);
      cv.line(q.q3, 1.0, wHi, 1.0, GOLD, 2);
      cv.ctx.strokeStyle = GOLD; cv.ctx.lineWidth = 2; cv.ctx.fillStyle = MVU.rgba(GOLD, 0.22);
      var bx = cv.X(q.q1), bw = cv.X(q.q3) - bx;
      cv.ctx.fillRect(bx, cv.Y(1.35), bw, cv.Y(0.65) - cv.Y(1.35));
      cv.ctx.strokeRect(bx, cv.Y(1.35), bw, cv.Y(0.65) - cv.Y(1.35));
      cv.line(wLo, 1.0, wLo, 1.35, GOLD, 2); cv.line(wHi, 1.0, wHi, 1.35, GOLD, 2);
      cv.line(q.med, 0.65, q.med, 1.35, WHITE, 2.6);
      cv.text("median " + MVU.fmt(q.med, 2), q.med, 0.45, WHITE, 12);
      if (outs.length) {
        cv.text("outlier(s): " + outs.join(", "), Math.max(6, hiF + 1), 1.75, CRIMSON, 12);
      } else {
        cv.text("no outliers", 6.2, 1.75, JADE, 12);
      }
      ro.set("\\(n = \\) <b>" + s.length + "</b> &nbsp;·&nbsp; five-number: min <b>" + s[0] + "</b>, \\(Q_1\\) <b>" + MVU.fmt(q.q1, 2) + "</b>, median <b>" + MVU.fmt(q.med, 2) + "</b>, \\(Q_3\\) <b>" + MVU.fmt(q.q3, 2) + "</b>, max <b>" + s[s.length - 1] + "</b>" +
        "<br>\\(\\text{IQR} = \\) <b>" + MVU.fmt(iqr, 2) + "</b> &nbsp;·&nbsp; fences \\(= Q_1 - 1.5\\,\\text{IQR} = \\) <b>" + MVU.fmt(loF, 2) + "</b> and \\(Q_3 + 1.5\\,\\text{IQR} = \\) <b>" + MVU.fmt(hiF, 2) + "</b>" +
        (outs.length ? " &nbsp;·&nbsp; <span style='color:" + CRIMSON + "'>" + outs.length + " value(s) flagged</span>" : " &nbsp;·&nbsp; <span style='color:" + JADE + "'>all values inside</span>"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      ctl.set("top", 40); ctl.set("fences", true);
      data = DEF.slice();
      var inp = mat.el.querySelectorAll("input");
      inp.forEach(function (ip, i) { ip.value = DEF[i]; });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> the box spans \\(Q_1\\) to \\(Q_3\\) — the middle half of the data — with the median as the white divider. The 1.5·IQR fences sit 1.5 box-widths out; only points beyond them are outliers, and here the 40 is flagged crimson while 15 stays legal. Drag the top value slider down to 18.25: the flag vanishes the instant the point crosses the fence — the rule is mechanical, not a matter of taste. Edit the middle of the data: quartiles shift, fences shift, and the same absolute value can flip from ordinary to outlier.");
  });

  /* ============ skew morph: shape slider, mean vs median split ============ */
  MathVerseViz.register("mv-skew-morph", function (host) {
    head(host, "wave", "Skewness morph: watch mean chase the tail", "Slide from left-skewed through symmetric to right-skewed — the mean moves toward the tail, the median resists.");
    var ctl = MVUI.controls(host, [
      { id: "sk", type: "slider", label: "skew (left … right)", min: -1, max: 1, step: 0.05, value: 0.6 },
      { id: "mode", type: "checkbox", label: "show mode marker too", value: true }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -0.5, x1: 10.5, y0: -0.05, y1: 1.15 }, height: 320 });
    function shape(x, t) {
      // gamma-like: peak near low x with right tail for t > 0 (mirrored for t < 0)
      var u = t >= 0 ? x : 10 - x;
      var a = 1 + 3.2 * Math.abs(t);
      var k = 0.55 + 1.6 * Math.abs(t);
      return Math.exp((a - 1) * Math.log(Math.max(u, 1e-6)) - u / k);
    }
    function draw() {
      var t = ctl.get("sk");
      cv.clear();
      var N = 360, xs = [], ps = [], tot = 0, i;
      for (i = 0; i <= N; i++) {
        var x = 10 * i / N, f = shape(x, t);
        xs.push(x); ps.push(f); tot += f;
      }
      for (i = 0; i <= N; i++) ps[i] /= tot;
      var cdf = 0, med = 5, mn = 0;
      for (i = 0; i <= N; i++) {
        cdf += ps[i] * (10 / N);
        if (med === 5 && cdf >= 0.5) med = xs[i];
        mn += xs[i] * ps[i] * (10 / N);
      }
      var mo = xs[0], best = 0;
      for (i = 0; i <= N; i++) if (ps[i] > best) { best = ps[i]; mo = xs[i]; }
      cv.plot(function (x) { return shape(x, t) / tot; }, GOLD, 2.6);
      cv.ctx.fillStyle = MVU.rgba(LGOLD, 0.25);
      cv.ctx.beginPath(); cv.ctx.moveTo(cv.X(0), cv.Y(0));
      for (i = 0; i <= N; i++) cv.ctx.lineTo(cv.X(xs[i]), cv.Y(ps[i]));
      cv.ctx.lineTo(cv.X(10), cv.Y(0)); cv.ctx.closePath(); cv.ctx.fill();
      cv.line(med, 0, med, Math.max(0.9, best + 0.08), SILVER, 2.4);
      cv.text("median " + MVU.fmt(med, 2), med, Math.max(0.95, best + 0.14), SILVER, 12);
      cv.line(mn, 0, mn, Math.max(0.45, best * 0.55), WHITE, 2.2);
      cv.text("mean " + MVU.fmt(mn, 2), mn, Math.max(0.5, best * 0.55 + 0.1), WHITE, 12);
      if (ctl.get("mode")) {
        cv.line(mo, 0, mo, best * 0.35, DGOLD, 2, [3, 3]);
        cv.text("mode " + MVU.fmt(mo, 2), mo, best * 0.35 + 0.1, DGOLD, 11);
      }
      var dir = t > 0.03 ? "right-skewed: long tail to the RIGHT" : t < -0.03 ? "left-skewed: long tail to the LEFT" : "symmetric";
      var g = mn - med;
      ro.set("\\(\\text{mean} - \\text{median} = \\) <b>" + MVU.fmt(g, 3) + "</b> &nbsp;·&nbsp; shape: <b>" + dir + "</b>" +
        "<br>mean − median is " + (g > 0.03 ? "<span style='color:" + LGOLD + ">positive</span> — the tail drags the mean toward itself" : g < -0.03 ? "<span style='color:" + LGOLD + ">negative</span> — same law, mirrored" : "<span style='color:" + JADE + "'>≈ 0</span> — symmetric data keeps the centers together"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("sk", 0.6); ctl.set("mode", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> at skew 0 the three centers stack; slide right and the long tail peels the <b>mean</b> away first (it weighs every extreme value), the <b>median</b> moves a little (only counting), and the <b>mode</b> barely moves (the peak). The ordering is the classic diagnostic: mean &gt; median &gt; mode for right skew, reversed for left. This is why income reports quote medians — the tail of a few fortunes would otherwise drag the ‘average’ above what the typical person earns.");
  });

  /* ============ viz gallery: one dataset, four lenses ============ */
  MathVerseViz.register("mv-viz-gallery", function (host) {
    head(host, "spark", "Visualization gallery: one dataset, four lenses", "Twelve study days: hours per day and the score that followed. Same data — four honest views.");
    var ctl = MVUI.controls(host, [
      { id: "view", type: "select", label: "view", options: [
        ["bar", "Bar: hours per day (compare categories)"],
        ["hist", "Histogram: distribution of hours (shape)"],
        ["scatter", "Scatter: hours vs score (relationship)"],
        ["line", "Line: score over days (trend)"]], value: "scatter" },
      { id: "bins", type: "slider", label: "histogram bins", min: 3, max: 8, step: 1, value: 4 },
      { id: "btns", type: "buttons", buttons: [{ label: "Regenerate scores (new noise)", onClick: regen }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null, seed = 7;
    var hours = [2.5, 3, 1.5, 4, 3.5, 2, 5, 4.5, 3, 2, 4, 6];
    var scores = [];
    function regen() { seed = Math.floor(Math.random() * 1e9); make(); draw(); }
    function make() {
      var r = MVU.mulberry32(seed);
      scores = hours.map(function (h) { return Math.round(45 + 9 * h + (r() - 0.5) * 12); });
    }
    make();
    function draw() {
      var view = ctl.get("view"), days = hours.map(function (h, i) { return "d" + (i + 1); });
      var cfg;
      if (view === "bar") {
        cfg = { type: "bar", labels: days, datasets: [{ label: "hours studied", data: hours, color: GOLD, fillA: 0.55 }], yTitle: "hours", xTitle: "day" };
      } else if (view === "hist") {
        var b = Math.round(ctl.get("bins")), lo = Math.min.apply(null, hours), hi = Math.max.apply(null, hours);
        var w = (hi - lo) / b, cnt = [];
        for (var i = 0; i < b; i++) cnt.push(0);
        hours.forEach(function (h) { var k = Math.min(b - 1, Math.floor((h - lo) / w)); cnt[k]++; });
        var labels = cnt.map(function (c, i) { return MVU.fmt(lo + i * w, 1) + "-" + MVU.fmt(lo + (i + 1) * w, 1); });
        cfg = { type: "bar", labels: labels, datasets: [{ label: "days in bin", data: cnt, color: LGOLD, fillA: 0.6 }], yTitle: "days", xTitle: "hours bin" };
      } else if (view === "scatter") {
        cfg = { type: "scatter", labels: days, datasets: [{ label: "score vs hours", data: scores, color: WHITE, fill: false }], yTitle: "score", xTitle: "day index" };
      } else {
        cfg = { type: "line", labels: days, datasets: [{ label: "score", data: scores, color: SILVER }], yTitle: "score", xTitle: "day" };
      }
      if (chart) chart.destroy();
      cfg.height = 300; cfg.beginZero = view !== "scatter";
      chart = MVChart.create(host, cfg);
      var mnH = mean(hours), mnS = mean(scores);
      var sxy = 0, sxx = 0;
      hours.forEach(function (h, i) { sxy += (h - mnH) * (scores[i] - mnS); sxx += (h - mnH) * (h - mnH); });
      var b = sxy / sxx, a = mnS - b * mnH;
      var r = sxy / Math.sqrt(sxx * scores.reduce(function (ac, s) { return ac + (s - mnS) * (s - mnS); }, 0));
      ro.set("mean hours <b>" + MVU.fmt(mnH, 2) + "</b> &nbsp;·&nbsp; mean score <b>" + MVU.fmt(mnS, 1) + "</b> &nbsp;·&nbsp; fitted slope <b>" + MVU.fmt(b, 2) + "</b>, \\(r \\approx \\) <b>" + MVU.fmt(r, 3) + "</b>" +
        "<br>" + (view === "bar" ? "bars compare magnitudes across categories — order the days or you see nothing"
          : view === "hist" ? "bins trade detail for shape: slide the bin count and the portrait regrains"
          : view === "scatter" ? "each dot is a day: hours vs score — the positive tilt IS the relationship"
          : "the line connects consecutive days — read trends left to right, not gaps between dots"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("view", "scatter"); ctl.set("bins", 4); seed = 7; make(); draw(); });
    draw();
    note(host, "<b>What to notice:</b> one dataset, four legitimate portraits, four different questions answered. The <b>bar</b> view compares days; the <b>histogram</b> shows how hours are distributed (most cluster near 3); the <b>scatter</b> exposes the hours→score relationship (slope ≈ 9 points per hour, high \\(r\\)); the <b>line</b> adds fake adjacency — days are ordered, but the connective tissue implies continuity the data does not have. Pick the view for the QUESTION, and always ask what structure the chart adds that the raw table hides.");
  });
})();
