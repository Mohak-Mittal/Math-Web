/* MathVerse — T08 visualizations: logic.js
   Modules: mv-t08-discrete-continuous, mv-t08-propositions, mv-t08-truth-table,
            mv-t08-de-morgan, mv-t08-implication-cases, mv-t08-quantifiers,
            mv-t08-venn, mv-t08-boolean                                */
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
  var T = "T", F = "F";
  function tcol(v) { return v ? T : F; }
  function chipRow(host, items, active, onToggle) {
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;padding:4px 16px;";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-sm " + (active(it) ? "btn-ghost" : "btn-ghost");
      b.style.cssText = "border:1px solid var(--line);border-radius:8px;padding:4px 10px;cursor:pointer;" + (active(it) ? "background:rgba(212, 175, 55,0.25);" : "background:var(--bg-input);");
      b.textContent = it.label;
      b.addEventListener("click", function () { onToggle(it.id); });
      wrap.appendChild(b);
    });
    host.appendChild(wrap);
    return wrap;
  }
  function tbl(headers, rows, hlCol, hlTrue) {
    var h = "<table style='border-collapse:collapse;font-family:var(--font-mono);font-size:0.9rem;margin:6px 16px'><tr>";
    headers.forEach(function (hd, i) {
      var emph = (i === hlCol) ? "color:#c2beb4;font-weight:700;" : "color:var(--tx-3);";
      h += "<td style='padding:5px 14px;" + emph + "border-bottom:1px solid var(--line)'>" + hd + "</td>";
    });
    h += "</tr>";
    rows.forEach(function (r) {
      h += "<tr>";
      r.forEach(function (c, i) {
        var emph = (i === hlCol) ? "color:#c2beb4;font-weight:700;" : "color:var(--tx-1);";
        if (i === hlCol && c === (hlTrue ? T : F)) emph += "background:rgba(194, 190, 180,0.18);";
        h += "<td style='padding:4px 14px;" + emph + "'>" + c + "</td>";
      });
      h += "</tr>";
    });
    return h + "</table>";
  }

  /* ===== 01 discrete vs continuous ===== */
  MathVerseViz.register("mv-t08-discrete-continuous", function (host) {
    head(host, "layers", "Discrete versus continuous: stairs and ramps", "Slide n — the integers 1..n are separate dots; the interval below is a solid continuum.");
    var cv = MV2D(host, { view: { x0: -0.5, x1: 12.5, y0: -1.2, y1: 2.6 }, height: 300 });
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "n (count of integers)", min: 1, max: 12, step: 1, value: 6 },
      { id: "show", type: "select", label: "discrete set", options: [["all", "integers 1..n"], ["even", "evens 2..n"], ["sq", "squares 1..n"]], value: "all" }
    ]);
    var ro = MVUI.readout(host);
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var n = Math.round(ctl.get("n"));
      var mode = ctl.get("show");
      cv.line(0, 0.4, 12, 0.4, MVU.rgba("#a8a49b", 0.9), 6);
      var xs = [];
      for (var k = 1; k <= n; k++) {
        if (mode === "even" && k % 2 !== 0) continue;
        if (mode === "sq" && Math.sqrt(k) % 1 !== 0) continue;
        xs.push(k);
      }
      xs.forEach(function (x) { cv.point(x, 1.6, "#c2beb4", 7); cv.text(String(x), x, 1.95, "#c2beb4", 11); });
      ro.set("\\(|\\{1, ..., " + n + "\\}| = " + xs.length + " \\)(separate dots above — each one countable)" +
        "<br>the cyan interval \\([0, " + n + "]\\) holds " + "<b>infinitely many</b> points — measure, not count");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("n", 6); ctl.set("show", "all"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> the dots come in jumps — you can always name the next one, and counting them gives a whole number (the readout). The solid line below has NO jumps: between any two points lies another point, so it cannot be counted, only measured. Discrete math counts dots; calculus measures lines. Switch the set to evens or squares: still discrete, different counting rules — that is combinatorics.");
  });

  /* ===== 02 propositions ===== */
  MathVerseViz.register("mv-t08-propositions", function (host) {
    head(host, "brain", "Proposition machine: atoms in, truth value out", "Toggle p and q, pick a compound form — the value computes by substitution, negations first.");
    var ctl = MVUI.controls(host, [
      { id: "form", type: "select", label: "compound", options: [["notp", "\\( \\lnot p \\)"], ["and", "\\( p \\land q \\)"], ["or", "\\( p \\lor q \\)"], ["pandnotq", "\\( p \\land \\lnot q \\)"], ["notor", "\\( \\lnot (p \\lor q) \\)"]], value: "and" }
    ]);
    var st = { p: true, q: false };
    chipRow(host, [
      { id: "p", label: "p = “7 is prime”" },
      { id: "q", label: "q = “8 is prime”" }
    ], function (it) { return st[it.id]; }, function (id) { st[id] = !st[id]; draw(); });
    var ro = MVUI.readout(host);
    function draw() {
      var p = st.p, q = st.q, v, name = "";
      switch (ctl.get("form")) {
        case "notp": v = !p; name = "\\( \\lnot p \\)"; break;
        case "and": v = p && q; name = "\\( p \\land q \\)"; break;
        case "or": v = p || q; name = "\\( p \\lor q \\)"; break;
        case "pandnotq": v = p && !q; name = "\\( p \\land \\lnot q \\)"; break;
        case "notor": v = !(p || q); name = "\\( \\lnot(p \\lor q) \\)"; break;
      }
      ro.set("p = " + tcol(p) + " (7 is prime: " + (p ? "true" : "false") + ") &nbsp;·&nbsp; q = " + tcol(q) + " (8 is prime: " + (q ? "true" : "false") + ")" +
        "<br>" + name + " evaluates to <b style='color:" + (v ? "#58b98c" : "#e0635e") + ";font-size:1.1rem'>" + tcol(v) + "</b> — negations first, then AND, then OR");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { st = { p: true, q: false }; ctl.set("form", "and"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> each button is an ATOMIC proposition with one settled value; the select builds a compound from them and the value falls out mechanically. Both-true makes AND true; the same inputs under \\( \\lnot(p \\lor q) \\) make everything false. A false sentence (q) is still a proposition — it just evaluates to F. “x + 1 = 2” would break this machine: with a free variable there is no single value to display.");
  });

  /* ===== 03/04 truth table generator ===== */
  MathVerseViz.register("mv-t08-truth-table", function (host) {
    head(host, "calc", "Truth-table generator: editable rows, every column", "Click a p or q cell to flip it; choose which operator column to highlight.");
    var ops = [
      { id: "notp", label: "\\( \\lnot p \\)" }, { id: "and", label: "\\( \\land \\)" }, { id: "or", label: "\\( \\lor \\)" },
      { id: "xor", label: "XOR" }, { id: "imp", label: "\\( \\rightarrow \\)" }, { id: "iff", label: "\\( \\leftrightarrow \\)" }
    ];
    var ctl = MVUI.controls(host, [
      { id: "hl", type: "select", label: "highlight column", options: ops.map(function (o) { return [o.id, o.label]; }), value: "imp" }
    ]);
    var rows = [[true, true], [true, false], [false, true], [false, false]];
    var ro = MVUI.readout(host);
    var holder = document.createElement("div");
    host.appendChild(holder);
    function val(kind, p, q) {
      switch (kind) {
        case "notp": return !p;
        case "and": return p && q;
        case "or": return p || q;
        case "xor": return p !== q;
        case "imp": return !p || q;
        case "iff": return p === q;
      }
    }
    function draw() {
      var hl = ctl.get("hl");
      var headers = ["p", "q", "\\( \\lnot p \\)", "\\( p \\land q \\)", "\\( p \\lor q \\)", "XOR", "\\( p \\rightarrow q \\)", "\\( p \\leftrightarrow q \\)"];
      var kinds = ["notp", "and", "or", "xor", "imp", "iff"];
      var data = rows.map(function (r) {
        var out = [tcol(r[0]), tcol(r[1])];
        kinds.forEach(function (k) { out.push(tcol(val(k, r[0], r[1]))); });
        return out;
      });
      var hlCol = 2 + ["notp", "and", "or", "xor", "imp", "iff"].indexOf(hl);
      holder.innerHTML = tbl(headers, data, hlCol, true);
      holder.querySelectorAll("td").forEach(function (td, i) {
        var rowIdx = Math.floor(i / 8), colIdx = i % 8;
        if (colIdx < 2) {
          td.style.cursor = "pointer";
          td.style.color = colIdx === 0 ? "#d4af37" : "#e2c25c";
          td.addEventListener("click", function () {
            rows[rowIdx][colIdx] = !rows[rowIdx][colIdx];
            draw();
          });
        }
      });
      var trueRows = rows.filter(function (r) { return val(hl, r[0], r[1]); }).length;
      var all = trueRows === 4, none = trueRows === 0;
      ro.set("highlighted column true on <b>" + trueRows + "</b> of 4 rows — " +
        (all ? "<b style='color:#58b98c'>tautology</b> (every row true)" : none ? "<b style='color:#e0635e'>contradiction</b> (no row true)" : "a contingency (mixed)") +
        " &nbsp;·&nbsp; click any p/q cell to flip that row");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { rows = [[true, true], [true, false], [false, true], [false, false]]; ctl.set("hl", "imp"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> four rows cover every possible (p, q) assignment — that completeness is what makes the table a proof, not a sample. \\( \\rightarrow \\) is false on exactly one row (T, F); XOR lights up on the two mixed rows; \\( \\leftrightarrow \\) matches on the two equal rows. Flip cells to edit — the highlighted column recomputes instantly, and a column true on ALL rows would be a tautology.");
  });

  /* ===== 05 logical equivalence checker ===== */
  MathVerseViz.register("mv-t08-de-morgan", function (host) {
    head(host, "check", "Equivalence checker: do two formulas agree everywhere?", "Pick a classic identity — the table compares the two columns row by row.");
    var presets = [
      { id: "dm1", label: "De Morgan 1: \\( \\lnot(p \\land q) \\) vs \\( \\lnot p \\lor \\lnot q \\)" },
      { id: "dm2", label: "De Morgan 2: \\( \\lnot(p \\lor q) \\) vs \\( \\lnot p \\land \\lnot q \\)" },
      { id: "impl", label: "Implication law: \\( p \\rightarrow q \\) vs \\( \\lnot p \\lor q \\)" },
      { id: "contra", label: "Contrapositive: \\( p \\rightarrow q \\) vs \\( \\lnot q \\rightarrow \\lnot p \\)" },
      { id: "conv", label: "Converse trap: \\( p \\rightarrow q \\) vs \\( q \\rightarrow p \\)" },
      { id: "dist", label: "Distributive (3 vars): \\( p \\land (q \\lor r) \\) vs \\( (p \\land q) \\lor (p \\land r) \\)" }
    ];
    var ctl = MVUI.controls(host, [
      { id: "pair", type: "select", label: "formula pair", options: presets.map(function (p) { return [p.id, p.label]; }), value: "dm1" }
    ]);
    var ro = MVUI.readout(host);
    var holder = document.createElement("div");
    host.appendChild(holder);
    function evalA(kind, p, q, r) {
      switch (kind) {
        case "dm1": return !(p && q);
        case "dm2": return !(p || q);
        case "impl": return !p || q;
        case "contra": return !p || q;
        case "conv": return q || !p;
        case "dist": return p && (q || r);
      }
    }
    function evalB(kind, p, q, r) {
      switch (kind) {
        case "dm1": return !p || !q;
        case "dm2": return !p && !q;
        case "impl": return !p || q;
        case "contra": return q ? false : !p; // ¬q → ¬p : (¬¬q) ∨ ¬p
        case "conv": return !p || q;          // q → p
        case "dist": return (p && q) || (p && r);
      }
    }
    function draw() {
      var kind = ctl.get("pair");
      var nv = kind === "dist" ? 8 : 4;
      var headers = ["p", "q"].concat(kind === "dist" ? ["r"] : []).concat(["formula A", "formula B", "match?"]);
      var data = [], agree = 0;
      for (var mask = 0; mask < nv; mask++) {
        var p = !!(mask & 1), q = !!(mask & 2), r = !!(mask & 4);
        var a = evalA(kind, p, q, r), b = evalB(kind, p, q, r);
        if (a === b) agree++;
        var row = [tcol(p), tcol(q)];
        if (kind === "dist") row.push(tcol(r));
        row.push(tcol(a), tcol(b), a === b ? "=" : "<b style='color:#e0635e'>≠</b>");
        data.push(row);
      }
      holder.innerHTML = tbl(headers, data, -1, false);
      var eq = agree === nv;
      ro.set("rows agreeing: <b>" + agree + " / " + nv + "</b> — " +
        (eq ? "<b style='color:#58b98c'>logically EQUIVALENT</b> (safe to swap anywhere)" : "<b style='color:#e0635e'>NOT equivalent</b> — the ≠ rows show exactly where they diverge"));
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("pair", "dm1"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> equivalence is a COLUMN comparison, nothing deeper — identical columns on every row and the swap is always safe. De Morgan pairs agree on all 4 rows; the implication law too. Watch the converse trap: \\( p \\rightarrow q \\) vs \\( q \\rightarrow p \\) differ on TWO rows — reversing an arrow is not a legal move. The distributive preset needs 8 rows: a third variable doubles the census.");
  });

  /* ===== 06 implication cases ===== */
  MathVerseViz.register("mv-t08-implication-cases", function (host) {
    head(host, "zap", "The four cases of \\( p \\rightarrow q \\): when is a promise broken?", "Toggle each row's p and q — the verdict column explains kept, vacuous, or broken.");
    var rows = [[true, true], [true, false], [false, true], [false, false]];
    var ro = MVUI.readout(host);
    var holder = document.createElement("div");
    host.appendChild(holder);
    function verdict(p, q) {
      if (p && !q) return "<span style='color:#e0635e;font-weight:700'>BROKEN</span> — true premise, false conclusion";
      if (!p && q) return "kept (vacuous) — premise never fired";
      if (!p && !q) return "kept (vacuous) — nothing promised";
      return "kept — promise honored";
    }
    function draw() {
      var headers = ["p (it rains)", "q (street wet)", "\\( p \\rightarrow q \\)", "verdict"];
      var data = rows.map(function (r) { return [tcol(r[0]), tcol(r[1]), tcol(!r[0] || r[1]), verdict(r[0], r[1])]; });
      holder.innerHTML = tbl(headers, data, 2, false);
      holder.querySelectorAll("td").forEach(function (td, i) {
        var colIdx = i % 4;
        if (colIdx === 0 || colIdx === 1) {
          td.style.cursor = "pointer";
          td.style.color = colIdx === 0 ? "#d4af37" : "#e2c25c";
          td.addEventListener("click", function () {
            var rowIdx = Math.floor(i / 4);
            rows[rowIdx][colIdx] = !rows[rowIdx][colIdx];
            draw();
          });
        }
      });
      var broken = rows.filter(function (r) { return r[0] && !r[1]; }).length;
      var vacuous = rows.filter(function (r) { return !r[0]; }).length;
      ro.set("\\( p \\rightarrow q \\) false on <b>" + broken + "</b> row(s) — the single broken case is (T, F)" +
        "<br>vacuously true on <b>" + vacuous + "</b> row(s): a false premise cannot break a promise");
      MVU.renderMath(host);
    }
    draw();
    var ctl = MVUI.controls(host, [
      { id: "btns", type: "buttons", buttons: [
        { label: "Set the broken case", onClick: function () { rows = [[true, false], [true, true], [false, true], [false, false]]; draw(); } },
        { label: "Reset rows", onClick: function () { rows = [[true, true], [true, false], [false, true], [false, false]]; draw(); } }
      ] }
    ]);
    ctl.setReset(function () { rows = [[true, true], [true, false], [false, true], [false, false]]; draw(); });
    note(host, "<b>What to notice:</b> click cells to try all four (p, q) combos. Only rain-TRUE and street-DRY breaks the promise. When p is false, the implication is true NO MATTER what q does — vacuous truth, the row that surprises everyone. Biconditional flavor: \\( p \\leftrightarrow q \\) would demand rows 1 and 4 to match AND rows 2 and 3 to match — a stricter two-way contract.");
  });

  /* ===== 07 quantifiers ===== */
  MathVerseViz.register("mv-t08-quantifiers", function (host) {
    head(host, "search", "Quantifier lab: \\( \\forall \\) hunts counterexamples, \\( \\exists \\) hunts witnesses", "Set the domain and predicate — see the satisfying elements, the verdict, and the deciding element.");
    function isPrime(x) {
      if (x < 2) return false;
      for (var d = 2; d * d <= x; d++) if (x % d === 0) return false;
      return true;
    }
    var ctl = MVUI.controls(host, [
      { id: "n", type: "slider", label: "domain \\( \\{1, ..., n\\} \\)", min: 1, max: 20, step: 1, value: 10 },
      { id: "pred", type: "select", label: "predicate P(x)", options: [
        ["even", "x is even"], ["gt3", "x > 3"], ["prime", "x is prime"], ["sq", "\\( x^2 < 20 \\)"], ["gtX", "\\( x^2 \\ge x \\)"]
      ], value: "even" }
    ]);
    var ro = MVUI.readout(host);
    var cv = MV2D(host, { view: { x0: -0.5, x1: 20.5, y0: -0.6, y1: 1.8 }, height: 170 });
    function P(pred, x) {
      switch (pred) {
        case "even": return x % 2 === 0;
        case "gt3": return x > 3;
        case "prime": return isPrime(x);
        case "sq": return x * x < 20;
        case "gtX": return x * x >= x;
      }
    }
    function draw() {
      cv.clear(); cv.axes(1, 1);
      var n = Math.round(ctl.get("n")), pred = ctl.get("pred");
      var sat = [], fail = [];
      for (var x = 1; x <= n; x++) (P(pred, x) ? sat : fail).push(x);
      sat.forEach(function (x) { cv.point(x, 0.8, "#58b98c", 6); });
      fail.forEach(function (x) { cv.point(x, 0.8, "#e0635e", 6); });
      cv.text("green = P true, red = P false", 0.2, 1.5, "#b5b1a8", 12);
      var all = fail.length === 0, some = sat.length > 0;
      var decide = all ? (fail.length ? "counterexample: x = " + fail[0] : "no counterexample in the domain") :
        (some ? "witness: x = " + sat[0] : "no witness in the domain");
      ro.set("\\(\\forall x\\): " + (all ? "<b style='color:#58b98c'>TRUE</b>" : "<b style='color:#e0635e'>FALSE</b>") + " — " + decide +
        " &nbsp;·&nbsp; \\(\\exists x\\): " + (some ? "<b style='color:#58b98c'>TRUE</b>" : "<b style='color:#e0635e'>FALSE</b>") +
        " — satisfying count: <b>" + sat.length + "</b> of " + n);
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("n", 10); ctl.set("pred", "even"); draw(); });
    draw();
    note(host, "<b>What to notice:</b> \\( \\forall \\) is decided by ONE red dot (a counterexample); \\( \\exists \\) by ONE green dot (a witness) — different hunts, opposite stopping rules. Try \\( x^2 < 20 \\): exactly \\( x = 1, 2, 3, 4 \\) pass, so the count is 4. Enlarge the domain and \\( \\forall \\) claims can flip from true to false: the domain is half the sentence. \\( x^2 \\ge x \\) stays green forever over \\( \\mathbb{N} \\) — some \\( \\forall \\) claims survive every domain check (they need a proof, not a slider).");
  });

  /* ===== 08 set operations Venn ===== */
  MathVerseViz.register("mv-t08-venn", function (host) {
    head(host, "layers", "Set-operation Venn: editable A and B over U = 1..8", "Click an element chip to move it in or out of A / B; pick the operation to shade.");
    var st = { A: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false, 7: false, 8: false }, B: { 1: false, 2: false, 3: true, 4: true, 5: false, 6: false, 7: false, 8: false } };
    var ctl = MVUI.controls(host, [
      { id: "op", type: "select", label: "operation", options: [
        ["union", "\\( A \\cup B \\)"], ["inter", "\\( A \\cap B \\)"], ["amb", "\\( A - B \\)"], ["bma", "\\( B - A \\)"],
        ["compA", "\\( A^c \\)"], ["sym", "symmetric difference"]
      ], value: "union" }
    ]);
    var ro = MVUI.readout(host);
    var chips = document.createElement("div");
    chips.style.cssText = "padding:4px 16px;";
    host.appendChild(chips);
    var cv = MV2D(host, { view: { x0: 0, x1: 10, y0: 0, y1: 5 }, height: 260 });
    function inResult(x) {
      var a = st.A[x], b = st.B[x], op = ctl.get("op");
      switch (op) {
        case "union": return a || b;
        case "inter": return a && b;
        case "amb": return a && !b;
        case "bma": return b && !a;
        case "compA": return !a;
        case "sym": return a !== b;
      }
    }
    function fmtSet(m) {
      var out = [];
      for (var k = 1; k <= 8; k++) if (m[k]) out.push(k);
      return "\\( \\{" + out.join(", ") + "\\} \\)";
    }
    function drawChips() {
      var h = "";
      for (var k = 1; k <= 8; k++) {
        var a = st.A[k], b = st.B[k];
        var col = a && b ? "#c2beb4" : a ? "#d4af37" : b ? "#e2c25c" : "var(--tx-3)";
        h += "<button type='button' data-k='" + k + "' style='margin:3px;padding:4px 10px;border-radius:8px;border:1px solid var(--line);cursor:pointer;font-family:var(--font-mono);background:" + (a || b ? "rgba(194, 190, 180,0.14)" : "var(--bg-input)") + ";color:" + col + "'>" + k + (a ? "A" : "") + (b ? "B" : "") + "</button>";
      }
      h += "<span style='font-size:0.8rem;color:var(--tx-3);margin-left:8px'>click to cycle: none → A → A+B → B → none</span>";
      chips.innerHTML = h;
      chips.querySelectorAll("button").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var k = +btn.dataset.k;
          if (!st.A[k] && !st.B[k]) st.A[k] = true;
          else if (st.A[k] && !st.B[k]) st.B[k] = true;
          else if (st.A[k] && st.B[k]) { st.A[k] = false; st.B[k] = false; }
          else st.A[k] = true;
          draw();
        });
      });
    }
    function draw() {
      drawChips();
      cv.clear();
      var theme = document.documentElement.getAttribute("data-theme") === "light" ? "rgba(120, 105, 70,0.10)" : "rgba(190, 175, 135,0.14)";
      cv.ctx.beginPath(); cv.ctx.arc(cv.X(3.6), cv.Y(2.7), cv.X(7.2) - cv.X(3.6) > 0 ? (cv.X(7.2) - cv.X(3.6)) : 1, 0, Math.PI * 2); cv.ctx.closePath();
      // draw circles manually for pixel-correct radii
      var cx1 = cv.X(3.6), cy1 = cv.Y(2.8), cx2 = cv.X(6.4), cy2 = cv.Y(2.8), rad = cv.X(6.4) - cv.X(3.6);
      cv.ctx.fillStyle = MVU.rgba("#d4af37", 0.18);
      cv.ctx.beginPath(); cv.ctx.arc(cx1, cy1, rad, 0, Math.PI * 2); cv.ctx.fill();
      cv.ctx.strokeStyle = "#d4af37"; cv.ctx.lineWidth = 2; cv.ctx.stroke();
      cv.ctx.fillStyle = MVU.rgba("#e2c25c", 0.18);
      cv.ctx.beginPath(); cv.ctx.arc(cx2, cy2, rad, 0, Math.PI * 2); cv.ctx.fill();
      cv.ctx.strokeStyle = "#e2c25c"; cv.ctx.stroke();
      cv.text("A", cx1 - rad + 8, cy1 - 6, "#d4af37", 14);
      cv.text("B", cx2 + rad - 20, cy1 - 6, "#e2c25c", 14);
      for (var k = 1; k <= 8; k++) {
        var px, py;
        if (st.A[k] && st.B[k]) { px = 5.0 + ((k % 2) ? -0.3 : 0.3); py = 2.8 + (k > 4 ? 0.35 : -0.35); }
        else if (st.A[k]) { px = 2.2 + ((k - 1) % 2) * 1.0; py = 2.8 + (k <= 2 ? 0.5 : -0.5); }
        else if (st.B[k]) { px = 7.0 + ((k - 1) % 2) * 1.0; py = 2.8 + (k <= 4 ? 0.5 : -0.5); }
        else { px = 0.6 + (k - 1) * 1.15; py = 0.55; }
        var res = inResult(k);
        cv.point(px, py, res ? "#58b98c" : (st.A[k] || st.B[k] ? "#c2beb4" : "#6a675f"), res ? 8 : 6);
        cv.text(String(k), px, py - 0.32, res ? "#58b98c" : "#b5b1a8", 11);
      }
      var cnt = 0; for (var k2 = 1; k2 <= 8; k2++) if (inResult(k2)) cnt++;
      ro.set("A = " + fmtSet(st.A) + " &nbsp;·&nbsp; B = " + fmtSet(st.B) + " &nbsp;·&nbsp; result holds <b>" + cnt + "</b> of the 8 elements (green dots)");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () {
      st = { A: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false, 7: false, 8: false }, B: { 1: false, 2: false, 3: true, 4: true, 5: false, 6: false, 7: false, 8: false } };
      ctl.set("op", "union"); draw();
    });
    draw();
    note(host, "<b>What to notice:</b> green dots are the operation's members — union sweeps both circles, intersection keeps only the lens, complement empties circle A. De Morgan is checkable here: shade \\( (A \\cup B)^c \\) via \\( A^c \\) logic — the green set outside both circles equals NOT-in-A AND NOT-in-B. Edit membership with the chips and watch inclusion-exclusion: \\( |A \\cup B| = |A| + |B| - |A \\cap B| \\) reads straight off the chip labels.");
  });

  /* ===== 32 Boolean algebra / bitwise ===== */
  MathVerseViz.register("mv-t08-boolean", function (host) {
    head(host, "zap", "Boolean algebra and bitwise operations on 4-bit numbers", "Slide two numbers 0..15 — the bit columns compute AND, OR, XOR and NOT live.");
    var ctl = MVUI.controls(host, [
      { id: "a", type: "slider", label: "a", min: 0, max: 15, step: 1, value: 12 },
      { id: "b", type: "slider", label: "b", min: 0, max: 15, step: 1, value: 10 }
    ]);
    var ro = MVUI.readout(host);
    var holder = document.createElement("div");
    holder.style.cssText = "padding:0 16px;";
    host.appendChild(holder);
    function bits(v) { var s = []; for (var i = 3; i >= 0; i--) s.push((v >> i) & 1); return s; }
    function draw() {
      var a = Math.round(ctl.get("a")), b = Math.round(ctl.get("b"));
      var A = bits(a), B = bits(b);
      var AND = A.map(function (v, i) { return v & B[i]; });
      var OR = A.map(function (v, i) { return v | B[i]; });
      var XOR = A.map(function (v, i) { return v ^ B[i]; });
      var NOTA = A.map(function (v) { return v ? 0 : 1; });
      function val(arr) { return arr.reduce(function (acc, v) { return acc * 2 + v; }, 0); }
      function rowHtml(label, arr, color) {
        var h = "<tr><td style='padding:4px 12px;color:" + color + ";font-weight:700'>" + label + "</td>";
        arr.forEach(function (v) { h += "<td style='padding:4px 16px;font-family:var(--font-mono);font-size:1rem'>" + v + "</td>"; });
        h += "<td style='padding:4px 12px;color:var(--tx-2)'>= " + val(arr) + "</td></tr>";
        return h;
      }
      var h = "<table style='border-collapse:collapse'><tr><td></td><td colspan='4' style='text-align:center;color:var(--tx-3);padding:2px 12px'>bits (8 4 2 1)</td><td></td></tr>";
      h += rowHtml("a = " + a, A, "#d4af37");
      h += rowHtml("b = " + b, B, "#e2c25c");
      h += rowHtml("a AND b", AND, "#58b98c");
      h += rowHtml("a OR b", OR, "#a8a49b");
      h += rowHtml("a XOR b", XOR, "#e8c96a");
      h += rowHtml("NOT a", NOTA, "#e0635e");
      h += "</table>";
      holder.innerHTML = h;
      ro.set("\\(a \\text{ AND } b = \\) <b>" + val(AND) + "</b> &nbsp;·&nbsp; \\(a \\text{ OR } b = \\) <b>" + val(OR) + "</b> &nbsp;·&nbsp; \\(a \\text{ XOR } b = \\) <b>" + val(XOR) + "</b> &nbsp;·&nbsp; \\(\\text{NOT } a = \\) <b>" + val(NOTA) + "</b> (4-bit)" +
        "<br>absorption check: \\( a \\lor (a \\land b) = \\) <b>" + (a | (a & b)) + "</b> = a ✓ &nbsp;·&nbsp; De Morgan bitwise: \\( \\lnot(a \\land b) = \\lnot a \\lor \\lnot b \\): <b>" + (~val(AND) & 15) + "</b> vs <b>" + ((~a | ~b) & 15) + "</b>");
      MVU.renderMath(host);
    }
    ctl.on("__change", draw);
    ctl.setReset(function () { ctl.set("a", 12); ctl.set("b", 10); draw(); });
    draw();
    note(host, "<b>What to notice:</b> each bit column obeys the one-bit laws independently — AND needs both 1s, OR needs one, XOR wants exactly one. Defaults 12 (1100) and 10 (1010) give AND 8, OR 14, XOR 6. Boolean algebra is NOT school algebra: \\( a + a = a \\) (OR with itself changes nothing) and absorption \\( a \\lor (a \\land b) = a \\) collapses circuits. The De Morgan line shows the bitwise law matching on all four bits.");
  });
})();
