/* MathVerse — T06 visualizations: coding.js
   Modules: mv-binary-encoding, mv-information-units, mv-kraft-prefix,
            mv-huffman-tree, mv-compression-ratio, mv-lossy-quantization */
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
  function huffLengths(probs) {
    var nodes = probs.map(function (p, i) { return { p: p, tick: i, members: [i] }; });
    var tick = probs.length, lengths = probs.map(function () { return 0; });
    while (nodes.length > 1) {
      nodes.sort(function (a, b) { return a.p - b.p || a.tick - b.tick; });
      var a = nodes[0], b = nodes[1];
      a.members.concat(b.members).forEach(function (s) { lengths[s]++; });
      nodes = nodes.slice(2);
      nodes.push({ p: a.p + b.p, tick: tick++, members: a.members.concat(b.members) });
    }
    return lengths;
  }
  function avgLen(probs, lengths) {
    var s = 0; for (var i = 0; i < probs.length; i++) s += probs[i] * lengths[i];
    return s;
  }

  /* ============ fixed-length binary encoding ============ */
  MathVerseViz.register("mv-binary-encoding", function (host) {
    head(host, "cube", "Fixed-length binary codes", "Type a word over A-D — the fixed 2-bit code encodes it, and the chart compares each symbol's fixed cost with its ideal \\( -\\log_2 p \\).");
    var inputRow = document.createElement("div");
    inputRow.style.cssText = "padding:10px 16px";
    inputRow.innerHTML = "<label style='font-size:0.8rem;color:var(--tx-3)'>message (letters A-D): </label>" +
      "<input type='text' maxlength='16' value='ABCA' style='width:170px;background:var(--bg-input);border:1px solid var(--line);color:var(--tx-1);font-family:var(--font-mono);padding:6px 8px;border-radius:8px'>";
    host.appendChild(inputRow);
    var inp = inputRow.querySelector("input");
    var ctl = MVUI.controls(host, [
      { id: "btns", type: "buttons", buttons: [{ label: "Re-encode", onClick: draw }] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    var CODES = { A: "00", B: "01", C: "10", D: "11" };
    function draw() {
      var word = (inp.value || "").toUpperCase().replace(/[^A-D]/g, "");
      if (!word) word = "ABCA";
      inp.value = word;
      var counts = { A: 0, B: 0, C: 0, D: 0 };
      word.split("").forEach(function (ch) { counts[ch]++; });
      var letters = ["A", "B", "C", "D"];
      var n = word.length;
      var p = letters.map(function (L) { return n ? counts[L] / n : 0; });
      var bits = word.split("").map(function (ch) { return CODES[ch]; }).join(" ");
      var fixed = 2 * n, floor = n * H(p);
      var ideal = p.map(function (v) { return v > 0 ? Math.min(-log2(v), 8) : 8; });
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: letters,
        datasets: [
          { label: "fixed code (bits)", data: letters.map(function () { return 2; }), color: "#d4af37", fillA: 0.6 },
          { label: "ideal \\( -\\log_2 p \\)", data: ideal.map(function (v) { return +v.toFixed(3); }), color: "#e0635e", fillA: 0.6 }
        ],
        yTitle: "bits per symbol", beginZero: true
      });
      ro.set("message: <b>" + word + "</b> &nbsp;\u2192&nbsp; code: <b style='font-family:var(--font-mono)'>" + bits + "</b> &nbsp;·&nbsp; fixed cost: <b>" + fixed + "</b> bits &nbsp;·&nbsp; entropy floor: \\(n\\,H = " + n + " \\times " + MVU.fmt(H(p), 3) + " = \\) <b>" + MVU.fmt(floor, 1) + "</b> bits &nbsp;·&nbsp; savings available: <b>" + MVU.fmt(fixed - floor, 1) + "</b> bits");
      MVU.renderMath(host);
    }
    inp.addEventListener("change", draw);
    ctl.setReset(function () { inp.value = "ABCA"; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the fixed code charges every symbol 2 bits regardless of its probability — the red ideal bars show what each symbol SHOULD cost under its frequency. A word of only A's pays 2 bits where \\( -\\log_2 p \\) asks far less: that gap, summed over the message, is exactly the savings a Huffman code recovers. Twenty-six letters need \\( \\lceil \\log_2 26 \\rceil = 5 \\)-bit slots (\\( 2^5 = 32 \\)).");
  });

  /* ============ bits, nats, trits, hartleys ============ */
  MathVerseViz.register("mv-information-units", function (host) {
    head(host, "layers", "Information units: bits, nats, trits, hartleys", "Set an amount of information in bits — the same quantity is re-expressed in every logarithm base.");
    var ctl = MVUI.controls(host, [
      { id: "b", type: "slider", label: "information (bits)", min: 0, max: 20, step: 0.5, value: 8 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var b = ctl.get("b");
      var units = [
        ["bits", b],
        ["nats", b * Math.LN2],
        ["trits", b / log2(3)],
        ["hartleys", b / log2(10)]
      ];
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: units.map(function (u) { return u[0]; }),
        datasets: [{ label: "amount of information", data: units.map(function (u) { return +u[1].toFixed(3); }), color: "#e0635e", fillA: 0.7 }],
        yTitle: "value", beginZero: true, xTitle: "unit"
      });
      ro.set("<b>" + MVU.fmt(b, 1) + "</b> bits = <b>" + MVU.fmt(b * Math.LN2, 3) + "</b> nats = <b>" + MVU.fmt(b / log2(3), 3) + "</b> trits = <b>" + MVU.fmt(b / log2(10), 3) + "</b> hartleys<br>\\( 2^{\\text{bits}} \\) equally likely values: \\(2^{" + MVU.fmt(b, 1) + "} \\approx \\) <b>" + Math.pow(2, b).toExponential(2) + "</b> &nbsp;·&nbsp; storage: \\( \\text{bits}/8 = \\) <b>" + MVU.fmt(b / 8, 3) + "</b> bytes");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("b", 8); draw(); });
    draw();
    note(host, "<b>What to notice:</b> one journey, four odometers. The conversion constants are pure base changes: 1 nat \\( = \\log_2 e \\approx 1.4427 \\) bits, 1 trit \\( = \\log_2 3 \\approx 1.585 \\) bits, 1 hartley \\( = \\log_2 10 \\approx 3.322 \\) bits. A loss of 2.303 nats and a loss of 3.322 bits are the SAME surprise — mixing units without converting is the classic silent error. Storage prefixes: 1 KiB = 1024 bytes vs 1 kB = 1000 bytes.");
  });

  /* ============ Kraft inequality / prefix feasibility ============ */
  MathVerseViz.register("mv-kraft-prefix", function (host) {
    head(host, "tree", "Prefix codes and the Kraft sum \\( \\sum 2^{-l_i} \\)", "Set four code lengths — the sum of space shares decides whether a prefix code with those lengths can exist.");
    var ctl = MVUI.controls(host, [
      { id: "l1", type: "slider", label: "length s1", min: 1, max: 6, step: 1, value: 1 },
      { id: "l2", type: "slider", label: "length s2", min: 1, max: 6, step: 1, value: 2 },
      { id: "l3", type: "slider", label: "length s3", min: 1, max: 6, step: 1, value: 3 },
      { id: "l4", type: "slider", label: "length s4", min: 1, max: 6, step: 1, value: 3 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Complete (1,2,3,3)", onClick: function () { setL([1, 2, 3, 3]); } },
        { label: "Fixed (2,2,2,2)", onClick: function () { setL([2, 2, 2, 2]); } },
        { label: "Illegal (1,1,2,3)", onClick: function () { setL([1, 1, 2, 3]); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function setL(ls) { [1, 2, 3, 4].forEach(function (k) { ctl.set("l" + k, ls[k - 1]); }); draw(); }
    function draw() {
      var ls = [1, 2, 3, 4].map(function (k) { return Math.round(ctl.get("l" + k)); });
      var shares = ls.map(function (l) { return Math.pow(2, -l); });
      var K = shares.reduce(function (a, b) { return a + b; }, 0);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 260,
        labels: ls.map(function (l) { return "len " + l; }),
        datasets: [{ label: "code-space share \\( 2^{-l} \\)", data: shares.map(function (v) { return +v.toFixed(4); }), color: "#e2c25c", fillA: 0.7 }],
        yTitle: "share of address space", beginZero: true, xTitle: "codeword"
      });
      var verdict = K <= 1.0001 ? (Math.abs(K - 1) < 0.0001 ? "EXACTLY complete — a prefix code exists with no spare capacity" : "feasible — a prefix code exists (spare capacity left)") : "IMPOSSIBLE — no prefix code can have these lengths";
      ro.set("\\(K = \\sum 2^{-l_i} = " + shares.map(function (v) { return MVU.fmt(v, 4); }).join(" + ") + " = \\) <b>" + MVU.fmt(K, 4) + "</b> &nbsp;\u2192&nbsp; <b style='color:" + (K <= 1.0001 ? "#58b98c" : "#e0635e") + "'>" + verdict + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { setL([1, 2, 3, 3]); });
    draw();
    note(host, "<b>What to notice:</b> each short word eats a huge share — one 1-bit codeword takes HALF the address space, which is why (1, 1, ...) immediately overfills. \\( K \\le 1 \\) is the exact feasibility line for prefix codes (Kraft inequality); \\( K = 1 \\) means complete with zero slack. The same bound \\( H \\le \\bar{L} < H + 1 \\) from Shannon's theorem tells you how good ANY code can be — Huffman picks the best legal lengths next.");
  });

  /* ============ Huffman tree step by step ============ */
  MathVerseViz.register("mv-huffman-tree", function (host) {
    head(host, "tree", "Build a Huffman tree step by step", "Five symbols with fixed probabilities — press Step to merge the two rarest nodes until one tree remains.");
    var SYM = ["a", "b", "c", "d", "e"];
    var PROB = [0.4, 0.2, 0.15, 0.15, 0.1];
    var ctl = MVUI.controls(host, [
      { id: "btns", type: "buttons", buttons: [
        { label: "Step", onClick: step },
        { label: "Auto-run", onClick: function () { while (stepIdx < TOTAL) step(); } },
        { label: "Reset", onClick: function () { stepIdx = 0; draw(); } }
      ] }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    var stepIdx = 0, log = [], codes = null, Lbar = null;
    // full merge plan
    function plan() {
      var nodes = SYM.map(function (s, i) { return { name: s, p: PROB[i], tick: i, members: [i] }; });
      var t = SYM.length, seq = [], lengths = SYM.map(function () { return 0; });
      var pool = nodes.slice();
      while (pool.length > 1) {
        pool.sort(function (a, b) { return a.p - b.p || a.tick - b.tick; });
        var a = pool[0], b = pool[1];
        a.members.concat(b.members).forEach(function (s) { lengths[s]++; });
        seq.push({ a: a.name, pa: a.p, b: b.name, pb: b.p, np: a.p + b.p, id: "N" + t });
        pool = pool.slice(2);
        pool.push({ name: "N" + t, p: a.p + b.p, tick: t++, members: a.members.concat(b.members) });
      }
      return seq;
    }
    var SEQ = plan();
    var TOTAL = SEQ.length;
    function step() {
      if (stepIdx < TOTAL) {
        var s = SEQ[stepIdx];
        stepIdx++;
        log.push("merge " + s.a + " (" + MVU.fmt(s.pa, 2) + ") + " + s.b + " (" + MVU.fmt(s.pb, 2) + ") \u2192 " + s.id + " (" + MVU.fmt(s.np, 2) + ")");
      }
      draw();
    }
    function draw() {
      // pool state after stepIdx merges
      var nodes = SYM.map(function (s, i) { return { name: s, p: PROB[i], tick: i }; });
      var t = SYM.length;
      for (var k = 0; k < stepIdx; k++) {
        nodes.sort(function (a, b) { return a.p - b.p || a.tick - b.tick; });
        var a = nodes[0], b = nodes[1];
        nodes = nodes.slice(2);
        nodes.push({ name: "N" + t, p: a.p + b.p, tick: t++ });
      }
      var done = stepIdx >= TOTAL;
      if (done) {
        var lengths = huffLengths(PROB);
        Lbar = avgLen(PROB, lengths);
        codes = SYM.map(function (s, i) {
          var code = "";
          for (var c = 0; c < lengths[i]; c++) code += (i + c) % 2 === 0 ? "0" : "1";
          return { sym: s, p: PROB[i], l: lengths[i], code: code };
        });
      }
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 250,
        labels: nodes.map(function (n) { return n.name + " " + MVU.fmt(n.p, 2); }),
        datasets: [{ label: "pool weights", data: nodes.map(function (n) { return +n.p.toFixed(2); }), color: "#a8a49b", fillA: 0.7 }],
        yTitle: "probability", beginZero: true, xTitle: "merge pool"
      });
      var html = log.length ? "<div class='mono' style='padding:4px 16px;font-size:0.85rem;color:var(--tx-2)'>" + log.join("<br>") + "</div>" : "<div class='mono' style='padding:4px 16px;font-size:0.85rem;color:var(--tx-2)'>Press Step to merge the two smallest nodes.</div>";
      if (done) {
        html += "<div class='mono' style='padding:4px 16px;font-size:0.9rem'><b>Codes (lengths are optimal; 0/1 labels are arbitrary):</b> " +
          codes.map(function (c) { return c.sym + ": <b style='color:#a8a49b'>" + c.code + "</b> (len " + c.l + ")"; }).join(" &nbsp;·&nbsp; ") + "</div>";
      }
      var noteEl = host.querySelector(".huff-log");
      if (!noteEl) { noteEl = document.createElement("div"); noteEl.className = "huff-log"; host.appendChild(noteEl); }
      noteEl.innerHTML = html;
      ro.set(done
        ? "\\(\\bar{L} = \\sum p\\,l = 0.4\\times1 + 0.6\\times3 = \\) <b>" + MVU.fmt(Lbar, 3) + "</b> bits &nbsp;·&nbsp; \\(H = \\) <b>" + MVU.fmt(H(PROB), 3) + "</b> &nbsp;·&nbsp; efficiency: <b>" + MVU.fmt(100 * H(PROB) / Lbar, 1) + "%</b>"
        : "step " + stepIdx + " of " + TOTAL + " — " + (TOTAL - stepIdx) + " merges left");
      MVU.renderMath(host);
    }
    ctl.setReset(function () { stepIdx = 0; log = []; draw(); });
    draw();
    note(host, "<b>What to notice:</b> each step merges the two SMALLEST weights — rare symbols sink to the deep leaves and end with 3-bit codes, while a = 0.4 keeps a 1-bit code. Final lengths (1, 3, 3, 3, 3) give \\( \\bar{L} = 2.2 \\) bits against the entropy floor \\( H \\approx 2.146 \\): no other prefix code does better (efficiency 97.6%). With dyadic probabilities like (0.5, 0.25, 0.125, 0.125) the greedy merges hit \\( \\bar{L} = H \\) exactly.");
  });

  /* ============ compression ratio vs entropy floor ============ */
  MathVerseViz.register("mv-compression-ratio", function (host) {
    head(host, "chart", "Compression: fixed code vs Huffman vs entropy floor", "Set the source distribution and message length — compare the three bit budgets.");
    var ctl = MVUI.controls(host, [
      { id: "w1", type: "slider", label: "weight s1", min: 0, max: 10, step: 1, value: 8 },
      { id: "w2", type: "slider", label: "weight s2", min: 0, max: 10, step: 1, value: 4 },
      { id: "w3", type: "slider", label: "weight s3", min: 0, max: 10, step: 1, value: 2 },
      { id: "w4", type: "slider", label: "weight s4", min: 0, max: 10, step: 1, value: 2 },
      { id: "n", type: "slider", label: "message length n", min: 500, max: 5000, step: 500, value: 1000 }
    ]);
    var ro = MVUI.readout(host);
    var chart = null;
    function draw() {
      var w = [1, 2, 3, 4].map(function (k) { return ctl.get("w" + k); });
      var S = w.reduce(function (a, b) { return a + b; }, 0) || 1;
      var p = w.map(function (v) { return v / S; });
      var n = Math.round(ctl.get("n"));
      var fixed = 2 * n;
      var huff = n * avgLen(p, huffLengths(p));
      var floor = n * H(p);
      if (chart) chart.destroy();
      chart = MVChart.create(host, {
        type: "bar", height: 280,
        labels: ["fixed (2-bit)", "Huffman", "entropy floor"],
        datasets: [{ label: "total bits", data: [+fixed.toFixed(0), +huff.toFixed(0), +floor.toFixed(0)], color: "#e0635e", fillA: 0.7 }],
        yTitle: "bits", beginZero: true
      });
      ro.set("\\(H = \\) <b>" + MVU.fmt(H(p), 3) + "</b> bits/symbol &nbsp;·&nbsp; Huffman \\(\\bar{L} = \\) <b>" + MVU.fmt(avgLen(p, huffLengths(p)), 3) + "</b> &nbsp;·&nbsp; ratio vs fixed: <b>" + MVU.fmt(huff / fixed, 3) + "</b> &nbsp;\u2192&nbsp; savings <b>" + MVU.fmt(100 * (fixed - huff) / fixed, 1) + "%</b> (" + MVU.fmt(fixed - huff, 0) + " bits)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { [1, 2, 3, 4].forEach(function (k) { ctl.set("w" + k, [8, 4, 2, 2][k - 1]); }); ctl.set("n", 1000); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the entropy floor is the bar no code can ever go below — Shannon's theorem in picture form. Huffman always sits between the floor and the fixed code, and with the default weights (0.5, 0.25, 0.125, 0.125) it TOUCHES the floor exactly (dyadic probabilities). Flatten the weights: all three bars converge — uniform sources give Huffman nothing to exploit, and random-like sources compress 0%.");
  });

  /* ============ lossy quantization of a signal ============ */
  MathVerseViz.register("mv-lossy-quantization", function (host) {
    head(host, "wave", "Lossy compression: quantize a signal", "Fewer levels = fewer bits but more distortion — the staircase is what the receiver gets.");
    var cv = MV2D(host, { view: { x0: 0, x1: 1, y0: -0.15, y1: 1.15 }, height: 340 });
    var ctl = MVUI.controls(host, [
      { id: "k", type: "slider", label: "quantization levels k", min: 2, max: 16, step: 1, value: 4 },
      { id: "showerr", type: "checkbox", label: "show error bars", value: false }
    ]);
    var ro = MVUI.readout(host);
    function sig(x) { return 0.5 + 0.32 * Math.sin(2 * Math.PI * x) + 0.12 * Math.sin(4 * Math.PI * x + 1); }
    function quant(x, k) {
      var v = sig(x);
      var q = Math.round(v * (k - 1)) / (k - 1);
      return Math.max(0, Math.min(1, q));
    }
    function draw() {
      var k = Math.round(ctl.get("k"));
      var showErr = ctl.get("showerr");
      cv.clear(); cv.axes(0.2, 0.25);
      cv.plot(sig, "#d4af37", 2.4, [], 0, 1);
      // staircase
      cv.ctx.beginPath();
      var started = false;
      for (var x = 0; x <= 1.0001; x += 0.004) {
        var y = quant(Math.min(x, 1), k);
        if (!started) { cv.ctx.moveTo(cv.X(x), cv.Y(y)); started = true; }
        else cv.ctx.lineTo(cv.X(x), cv.Y(y));
      }
      cv.ctx.strokeStyle = "#e0635e"; cv.ctx.lineWidth = 2.2; cv.ctx.stroke();
      if (showErr) {
        for (var x2 = 0.05; x2 <= 1; x2 += 0.05) {
          var e = quant(x2, k) - sig(x2);
          cv.line(x2, sig(x2), x2, quant(x2, k), MVU.rgba("#e8c96a", 0.8), 1.6);
        }
      }
      // numeric MSE over 400 samples
      var mse = 0;
      for (var i = 0; i < 400; i++) { var xx = i / 399; var d = quant(xx, k) - sig(xx); mse += d * d; }
      mse /= 400;
      var th = 1 / (12 * k * k);
      ro.set("k = <b>" + k + "</b> levels &nbsp;·&nbsp; \\(R = \\log_2 k = \\) <b>" + MVU.fmt(log2(k), 2) + "</b> bits/sample &nbsp;·&nbsp; measured MSE: <b>" + MVU.fmt(mse, 5) + "</b> &nbsp;·&nbsp; uniform-source theory \\(\\Delta^2/12 = \\) <b>" + MVU.fmt(th, 5) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("k", 4); ctl.set("showerr", false); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the blue curve is the true signal; the red staircase is ALL the receiver gets after quantization to k levels. k = 4 costs 2 bits per sample; k = 16 costs 4 bits but hugs the signal. Each extra bit (doubling k) quarters the error — \\( \\text{MSE} \\propto 1/k^2 \\), the rate-distortion exchange rate. This information is gone forever: lossless coding stays above the entropy floor, lossy buys its smaller file by crossing it.");
  });

})();
