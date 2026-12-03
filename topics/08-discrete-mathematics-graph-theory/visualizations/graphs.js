/* MathVerse — T08 visualizations: graphs.js
   Modules: mv-t08-graph-basics, mv-t08-connectivity, mv-t08-tree-bin,
            mv-t08-spanning-tree, mv-t08-bfs-dfs, mv-t08-dijkstra,
            mv-t08-adjacency, mv-t08-ai-apps                                */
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
  var C = { node: "#b5b1a8", hi: "#c2beb4", go: "#58b98c", bad: "#e0635e", blue: "#d4af37", cyan: "#a8a49b", dim: "#6a675f" };
  // shared graph painter: nodes [{id,x,y}], edges [{a,b,w,directed}]
  function drawGraph(cv, nodes, edges, opts) {
    opts = opts || {};
    var pos = {};
    nodes.forEach(function (n) { pos[n.id] = n; });
    edges.forEach(function (e) {
      var a = pos[e.a], b = pos[e.b];
      var col = e.color || (opts.edgeColor || MVU.rgba("#b3a37a", 0.75));
      if (e.state === "ok") col = C.go;
      if (e.state === "no") col = C.bad;
      if (e.state === "hi") col = C.hi;
      if (e.state === "walk") col = C.cyan;
      var lw = e.state ? 3 : 2;
      if (opts.directed || e.directed) cv.arrow(a.x, a.y, b.x, b.y, col, lw);
      else cv.line(a.x, a.y, b.x, b.y, col, lw);
      if (e.w !== undefined) {
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        cv.text(String(e.w), mx + 0.15, my + 0.22, opts.showWeights === false ? "transparent" : C.cyan, 12);
      }
    });
    nodes.forEach(function (n) {
      var col = n.color || C.node, r = n.r || 10;
      if (n.state === "cur") { col = C.hi; r = 13; }
      else if (n.state === "seen") col = C.go;
      else if (n.state === "front") col = "#e8c96a";
      cv.point(n.x, n.y, col, r);
      cv.text(n.id, n.x + (n.tx || 0.28), n.y + (n.ty || 0.34), col, 13);
    });
  }

  /* ===== 20-24 graph builder: degree, paths, cycles, directed, weighted ===== */
  MathVerseViz.register("mv-t08-graph-basics", function (host) {
    head(host, "graph", "Graph builder: degrees, paths, cycles, direction, weights", "Click near an edge midpoint to toggle it; click a node to inspect its degree; buttons highlight routes.");
    var nodes = [
      { id: "A", x: 2.0, y: 5.0 }, { id: "B", x: 4.4, y: 5.6 }, { id: "C", x: 3.0, y: 3.0 },
      { id: "D", x: 5.8, y: 4.0 }, { id: "E", x: 4.6, y: 1.4 }, { id: "F", x: 7.8, y: 2.6 }
    ];
    var allEdges = [
      { a: "A", b: "B", w: 4 }, { a: "A", b: "C", w: 2 }, { a: "B", b: "D", w: 5 },
      { a: "C", b: "D", w: 8 }, { a: "C", b: "E", w: 3 }, { a: "D", b: "F", w: 3 }
    ];
    var st = { on: allEdges.map(function () { return true; }), sel: null, mode: "build", directed: false, weighted: false };
    var cv = MV2D(host, { view: { x0: 0.5, x1: 9.5, y0: 0.4, y1: 6.6 }, height: 320 });
    var ro = MVUI.readout(host);
    var ctl = MVUI.controls(host, [
      { id: "dir", type: "checkbox", label: "directed (arrows)", value: false },
      { id: "wt", type: "checkbox", label: "show weights", value: false },
      { id: "btns", type: "buttons", buttons: [
        { label: "highlight path A-B-D-F", onClick: function () { st.mode = "path"; draw(); } },
        { label: "highlight cycle A-B-D-C-A", onClick: function () { st.mode = "cycle"; draw(); } },
        { label: "clear highlights", onClick: function () { st.mode = "build"; st.sel = null; draw(); } }
      ] }
    ]);
    ctl.on("dir", function (v) { st.directed = v; draw(); });
    ctl.on("wt", function (v) { st.weighted = v; draw(); });
    function edgeSet() {
      var s = {};
      allEdges.forEach(function (e, i) { if (st.on[i]) s[e.a + e.b] = 1; });
      return s;
    }
    function degrees() {
      var deg = {};
      nodes.forEach(function (n) { deg[n.id] = 0; });
      var es = edgeSet();
      allEdges.forEach(function (e) {
        if (es[e.a + e.b]) { deg[e.a]++; deg[e.b]++; }
      });
      return deg;
    }
    function draw() {
      cv.clear();
      var deg = degrees(), m = 0;
      nodes.forEach(function (n) { n.color = C.node; n.r = 10; n.state = null; });
      allEdges.forEach(function (e, i) { e.state = null; });
      var es = edgeSet();
      allEdges.forEach(function (e) { if (es[e.a + e.b]) m++; });
      if (st.mode === "path") {
        var pEdges = ["AB", "BD", "DF"];
        allEdges.forEach(function (e) { if (pEdges.indexOf(e.a + e.b) >= 0 && es[e.a + e.b]) e.state = "walk"; });
        ["A", "B", "D", "F"].forEach(function (id) { var n = nodes.filter(function (x) { return x.id === id; })[0]; n.state = "seen"; });
      } else if (st.mode === "cycle") {
        var cEdges = ["AB", "BD", "DC", "CA"];
        allEdges.forEach(function (e) { if (cEdges.indexOf(e.a + e.b) >= 0 && es[e.a + e.b]) e.state = "hi"; });
        ["A", "B", "D", "C"].forEach(function (id) { var n = nodes.filter(function (x) { return x.id === id; })[0]; n.state = "seen"; });
      }
      if (st.sel) {
        var sn = nodes.filter(function (x) { return x.id === st.sel; })[0];
        sn.state = "cur";
        allEdges.forEach(function (e) {
          if (es[e.a + e.b] && (e.a === st.sel || e.b === st.sel)) e.state = e.state || "hi";
        });
      }
      drawGraph(cv, nodes, allEdges, { directed: st.directed, showWeights: st.weighted });
      var sum = nodes.reduce(function (acc, n) { return acc + deg[n.id]; }, 0);
      var selTxt = st.sel ? " — " + st.sel + " has degree " + deg[st.sel] : "";
      ro.set("\\( n = 6 \\), \\( m = " + m + " \\) &nbsp;·&nbsp; degrees: " + nodes.map(function (n) { return n.id + ":" + deg[n.id]; }).join(", ") +
        " &nbsp;·&nbsp; \\( \\sum \\text{deg} = " + sum + " = 2|E| = \\) <b>" + 2 * m + "</b> ✓ (handshaking)" + selTxt +
        (st.mode === "path" ? " &nbsp;·&nbsp; path A-B-D-F: 3 edges, no repeats" : st.mode === "cycle" ? " &nbsp;·&nbsp; cycle A-B-D-C-A: closes back to A" : ""));
      MVU.renderMath(host);
    }
    cv.canvas.addEventListener("click", function (ev) {
      var px = cv.invX(ev.offsetX), py = cv.invY(ev.offsetY);
      // node?
      for (var i = 0; i < nodes.length; i++) {
        if (Math.hypot(nodes[i].x - px, nodes[i].y - py) < 0.45) { st.sel = (st.sel === nodes[i].id) ? null : nodes[i].id; st.mode = "build"; draw(); return; }
      }
      // edge midpoint?
      allEdges.forEach(function (e, i) {
        var a = nodes.filter(function (n) { return n.id === e.a; })[0];
        var b = nodes.filter(function (n) { return n.id === e.b; })[0];
        if (Math.hypot((a.x + b.x) / 2 - px, (a.y + b.y) / 2 - py) < 0.5) { st.on[i] = !st.on[i]; st.mode = "build"; draw(); }
      });
    });
    ctl.setReset(function () { st.on = allEdges.map(function () { return true; }); st.mode = "build"; st.sel = null; ctl.set("dir", false); ctl.set("wt", false); st.directed = false; st.weighted = false; draw(); });
    draw();
    note(host, "<b>What to notice:</b> click edge midpoints to delete/restore edges — the handshaking identity \\( \\sum \\text{deg} = 2|E| \\) holds after EVERY edit (try breaking it: impossible). Click a node to light its degree. The path button traces A-B-D-F (no vertex repeats: a real path); the cycle button closes A-B-D-C-A back to start. Toggle directed: arrows replace lines and \\( \\{A,B\\} \\) becomes arc (A,B) — same dots, different rules. Toggle weights: A-B 4, B-D 5, D-F 3 sum to 12 along the path.");
  });

  /* ===== 25 connectivity / components / bridge ===== */
  MathVerseViz.register("mv-t08-connectivity", function (host) {
    head(host, "layers", "Connected components and the fragile bridge", "Remove the bridge and watch one landmass split into two; BFS from A shows what stays reachable.");
    var nodes = [
      { id: "A", x: 1.6, y: 4.6 }, { id: "B", x: 3.6, y: 5.4 }, { id: "C", x: 2.8, y: 2.6 },
      { id: "D", x: 6.6, y: 4.8 }, { id: "E", x: 8.2, y: 2.4 }
    ];
    var edges = [
      { a: "A", b: "B" }, { a: "A", b: "C" }, { a: "B", b: "C" }, { a: "C", b: "D", bridge: true }, { a: "D", b: "E" }
    ];
    var st = { bridgeOn: true, reach: false };
    var cv = MV2D(host, { view: { x0: 0.5, x1: 9.5, y0: 0.8, y1: 6.2 }, height: 300 });
    var ro = MVUI.readout(host);
    var ctl = MVUI.controls(host, [
      { id: "br", type: "checkbox", label: "keep bridge C-D", value: true },
      { id: "btns", type: "buttons", buttons: [{ label: "BFS reachability from A", onClick: function () { st.reach = !st.reach; draw(); } }] }
    ]);
    ctl.on("br", function (v) { st.bridgeOn = v; draw(); });
    function bfsFrom(start, adj) {
      var seen = {}; seen[start] = 1;
      var q = [start];
      while (q.length) {
        var u = q.shift();
        (adj[u] || []).forEach(function (v) { if (!seen[v]) { seen[v] = 1; q.push(v); } });
      }
      return seen;
    }
    function draw() {
      cv.clear();
      var live = edges.filter(function (e) { return !e.bridge || st.bridgeOn; });
      var adj = {};
      live.forEach(function (e) { (adj[e.a] = adj[e.a] || []).push(e.b); (adj[e.b] = adj[e.b] || []).push(e.a); });
      var seen = bfsFrom("A", adj);
      var compA = 0, compB = 0;
      nodes.forEach(function (n) { n.state = null; if (seen[n.id]) compA++; else compB++; });
      if (st.reach) nodes.forEach(function (n) { if (seen[n.id]) n.state = "seen"; });
      edges.forEach(function (e) {
        e.state = null;
        if (e.bridge && st.bridgeOn) e.state = "hi";
        if (!st.bridgeOn && e.bridge) e.state = "no";
      });
      drawGraph(cv, nodes, edges, {});
      var n = nodes.length, c = compB ? 2 : 1;
      var minE = n - c;
      ro.set("components: <b>" + c + "</b> (A-side: " + compA + " vertices, other: " + compB + ") &nbsp;·&nbsp; \\( |E| \\ge n - c = " + n + " - " + c + " = \\) <b>" + minE + "</b> minimum edges" +
        (st.bridgeOn ? " &nbsp;·&nbsp; C-D is a BRIDGE: its removal splits the graph" : " &nbsp;·&nbsp; bridge removed: A, B, C can never reach D, E") +
        (st.reach ? " &nbsp;·&nbsp; BFS from A visits exactly its component" : ""));
      MVU.renderMath(host);
    }
    ctl.setReset(function () { st.bridgeOn = true; st.reach = false; ctl.set("br", true); draw(); });
    draw();
    note(host, "<b>What to notice:</b> with the bridge, one BFS from A reaches all 5 vertices — connected. Uncheck the bridge: two components appear and BFS-from-A stops at C (green covers only its side). Every tree edge is a bridge like this one — trees have zero redundancy; the fix for fragility is a second crossing, which creates a cycle. The floor \\( n - c \\) updates live: connected needs 4 edges, split needs only 3.");
  });

  /* ===== 26 trees and binary trees ===== */
  MathVerseViz.register("mv-t08-tree-bin", function (host) {
    head(host, "tree", "Binary tree anatomy: levels, height, traversals", "Highlight a level, or step through the three depth-first traversal orders.");
    var nodes = [
      { id: "R", x: 5.0, y: 5.6 }, { id: "L", x: 3.0, y: 3.9 }, { id: "Rt", x: 7.0, y: 3.9 },
      { id: "LL", x: 1.8, y: 2.1 }, { id: "LM", x: 4.2, y: 2.1 }, { id: "RL", x: 5.8, y: 2.1 }, { id: "RR", x: 8.2, y: 2.1 }
    ];
    var edges = [
      { a: "R", b: "L" }, { a: "R", b: "Rt" }, { a: "L", b: "LL" }, { a: "L", b: "LM" }, { a: "Rt", b: "RL" }, { a: "Rt", b: "RR" }
    ];
    var level = { R: 0, L: 1, Rt: 1, LL: 2, LM: 2, RL: 2, RR: 2 };
    var orders = {
      pre: ["R", "L", "LL", "LM", "Rt", "RL", "RR"],
      in: ["LL", "L", "LM", "R", "RL", "Rt", "RR"],
      post: ["LL", "LM", "L", "RL", "RR", "Rt", "R"]
    };
    var st = { mode: "level", lv: 0, order: null, step: -1 };
    var cv = MV2D(host, { view: { x0: 0.8, x1: 9.2, y0: 1.2, y1: 6.2 }, height: 300 });
    var ro = MVUI.readout(host);
    var ctl = MVUI.controls(host, [
      { id: "lv", type: "slider", label: "highlight level", min: 0, max: 2, step: 1, value: 0 },
      { id: "btns", type: "buttons", buttons: [
        { label: "Preorder", onClick: function () { st.order = "pre"; st.step = -1; draw(); } },
        { label: "Inorder", onClick: function () { st.order = "in"; st.step = -1; draw(); } },
        { label: "Postorder", onClick: function () { st.order = "post"; st.step = -1; draw(); } },
        { label: "Next step", onClick: function () { if (st.order) { st.step = (st.step + 1) % 7; draw(); } } },
        { label: "Clear", onClick: function () { st.order = null; st.step = -1; draw(); } }
      ] }
    ]);
    ctl.on("lv", function (v) { st.lv = Math.round(v); st.mode = "level"; draw(); });
    function draw() {
      cv.clear();
      nodes.forEach(function (n) { n.state = null; });
      edges.forEach(function (e) { e.state = null; });
      if (st.mode === "level") {
        nodes.forEach(function (n) { if (level[n.id] === st.lv) n.state = "cur"; });
        edges.forEach(function (e) { if (level[e.a] === st.lv || level[e.b] === st.lv) e.state = "hi"; });
      }
      if (st.order && st.step >= 0) {
        var seq = orders[st.order];
        for (var i = 0; i <= st.step; i++) {
          var n = nodes.filter(function (x) { return x.id === seq[i]; })[0];
          n.state = i === st.step ? "cur" : "seen";
        }
      }
      drawGraph(cv, nodes, edges, {});
      var counts = [1, 2, 4], cap = 0;
      for (var i2 = 0; i2 <= st.lv; i2++) cap += counts[i2];
      var trav = "";
      if (st.order) {
        var seq2 = orders[st.order];
        trav = " &nbsp;·&nbsp; " + st.order + "order so far: <b>" + seq2.slice(0, st.step + 1).join(" → ") + "</b>";
      }
      ro.set("\\( n = 7 \\), \\( |E| = 6 = n - 1 \\) ✓ tree &nbsp;·&nbsp; level " + st.lv + " holds <b>" + counts[st.lv] + "</b> nodes (max \\( 2^{" + st.lv + "} \\)) &nbsp;·&nbsp; nodes through level " + st.lv + ": <b>" + cap + "</b> (cap \\( 2^{" + (st.lv + 1) + "} - 1 \\)) &nbsp;·&nbsp; leaves: LL, LM, RL, RR" + trav);
      MVU.renderMath(host);
    }
    ctl.setReset(function () { st.mode = "level"; st.lv = 0; st.order = null; st.step = -1; ctl.set("lv", 0); draw(); });
    draw();
    note(host, "<b>What to notice:</b> level 0 holds 1 node, level 1 holds 2, level 2 holds 4 — each level at most DOUBLES, so height h caps the tree at \\( 2^{h+1} - 1 \\) nodes (through level 2: \\( 2^3 - 1 = 7 \\), and this tree is exactly full). Six edges for seven vertices: \\( n - 1 \\) every time. The traversal buttons re-visit the same tree in three orders — pre (root first) reads like a file listing; in sorts a binary search tree; post evaluates children before parents.");
  });

  /* ===== 27 spanning trees / Kruskal ===== */
  MathVerseViz.register("mv-t08-spanning-tree", function (host) {
    head(host, "layers", "Kruskal's MST, step by step", "Cheapest edge first; reject any edge that would close a cycle. Watch the weight climb to the minimum.");
    var nodes = [
      { id: "A", x: 1.8, y: 3.2 }, { id: "B", x: 4.4, y: 5.2 }, { id: "C", x: 4.4, y: 1.4 }, { id: "D", x: 7.8, y: 3.2 }
    ];
    var edges = [
      { a: "A", b: "B", w: 1 }, { a: "B", b: "C", w: 2 }, { a: "A", b: "C", w: 3 }, { a: "C", b: "D", w: 4 }, { a: "B", b: "D", w: 5 }
    ];
    var st = { step: 0, decided: [] };
    var cv = MV2D(host, { view: { x0: 0.8, x1: 9.2, y0: 0.8, y1: 6.0 }, height: 300 });
    var ro = MVUI.readout(host);
    var ctl = MVUI.controls(host, [
      { id: "btns", type: "buttons", buttons: [
        { label: "Kruskal step", onClick: function () { if (st.step < 5) { st.step++; draw(); } } },
        { label: "Run all", onClick: function () { st.step = 5; draw(); } },
        { label: "Reset", onClick: function () { st.step = 0; st.decided = []; draw(); } }
      ] }
    ]);
    function draw() {
      cv.clear();
      st.decided = [];
      // decisions in sorted order: AB1, BC2, AC3, CD4, BD5
      // accepted: AB, BC, CD ; rejected: AC (cycle A-B-C), BD (cycle)
      var order = ["AB", "BC", "AC", "CD", "BD"];
      var accepted = { AB: true, BC: true, CD: true }, rejected = { AC: true, BD: true };
      edges.forEach(function (e) { e.state = null; });
      for (var i = 0; i < st.step; i++) {
        var id = order[i];
        edges.forEach(function (e) {
          if (e.a + e.b === id) e.state = accepted[id] ? "ok" : "no";
        });
        st.decided.push(id + (accepted[id] ? " ✓ accept (" + edges.filter(function (e) { return e.a + e.b === id; })[0].w + ")" : " ✗ reject (would close a cycle)"));
      }
      var pickNode = null;
      if (st.step < 5) {
        var nid = order[st.step];
        edges.forEach(function (e) { if (e.a + e.b === nid) e.state = "front"; });
        pickNode = "next candidate: edge " + nid + " (weight " + edges.filter(function (e) { return e.a + e.b === nid; })[0] ? edges.filter(function (e) { return e.a + e.b === nid; })[0].w : "" + ")";
      }
      nodes.forEach(function (n) { n.state = st.step >= 3 ? "seen" : null; });
      drawGraph(cv, nodes, edges, { showWeights: true });
      var wsum = 0;
      edges.forEach(function (e) { if (e.state === "ok") wsum += e.w; });
      var acceptedCount = st.decided.filter(function (s) { return s.indexOf("✓") >= 0; }).length;
      ro.set("sorted scan: <b>" + (st.decided.join(", ") || "press Kruskal step") + "</b>" +
        "<br>accepted " + acceptedCount + " of \\( n - 1 = 3 \\) edges &nbsp;·&nbsp; current MST weight: <b>" + wsum + "</b>" +
        (st.step >= 5 ? " — <b style='color:#58b98c'>minimum spanning tree: A-B (1) + B-C (2) + C-D (4) = 7</b>" : " &nbsp;·&nbsp; green = accepted, red = cycle-maker"));
      MVU.renderMath(host);
    }
    ctl.setReset(function () { st.step = 0; st.decided = []; draw(); });
    draw();
    note(host, "<b>What to notice:</b> the scan goes 1, 2, 3, 4, 5. Edge 3 (A-C) is CHEAP but rejected: A, B, C are already connected through 1 and 2, so 3 would close cycle A-B-C. Edge 5 dies the same way. Three edges remain — exactly \\( n - 1 \\) — weight 7. Greedy works here because of the cut property: the cheapest edge across any split is always safe. Trying to beat 7 by hand always leaves a pricier connection somewhere.");
  });

  /* ===== 28/29 BFS and DFS animated ===== */
  MathVerseViz.register("mv-t08-bfs-dfs", function (host) {
    head(host, "orbit", "BFS (queue) vs DFS (stack) on a 6-node graph", "Step through the traversal; the readout shows the queue/stack trace and BFS distances.");
    var nodes = [
      { id: "A", x: 1.8, y: 4.8 }, { id: "B", x: 4.0, y: 5.6 }, { id: "C", x: 2.8, y: 2.6 },
      { id: "D", x: 5.6, y: 3.8 }, { id: "E", x: 4.6, y: 1.2 }, { id: "F", x: 7.8, y: 2.4 }
    ];
    var edges = [
      { a: "A", b: "B" }, { a: "A", b: "C" }, { a: "B", b: "D" }, { a: "C", b: "D" }, { a: "C", b: "E" }, { a: "D", b: "F" }
    ];
    var adj = { A: ["B", "C"], B: ["A", "D"], C: ["A", "D", "E"], D: ["B", "C", "F"], E: ["C"], F: ["D"] };
    var st = { algo: "bfs", start: "A", steps: [], idx: -1 };
    function buildSteps() {
      var steps = [];
      if (st.algo === "bfs") {
        var dist = {}; dist[st.start] = 0;
        var visited = {}; visited[st.start] = true;
        var q = [st.start];
        steps.push({ cur: st.start, q: q.slice(), visited: Object.assign({}, visited), dist: Object.assign({}, dist), msg: "visit start " + st.start + " — queue [" + q.join(", ") + "]" });
        while (q.length) {
          var u = q.shift();
          adj[u].forEach(function (v) {
            if (!visited[v]) {
              visited[v] = true; dist[v] = dist[u] + 1; q.push(v);
              steps.push({ cur: v, q: q.slice(), visited: Object.assign({}, visited), dist: Object.assign({}, dist), msg: "pop " + u + " → discover " + v + " at distance " + dist[v] + " — queue [" + q.join(", ") + "]" });
            }
          });
          steps.push({ cur: u, q: q.slice(), visited: Object.assign({}, visited), dist: Object.assign({}, dist), msg: "process " + u + " — queue [" + q.join(", ") + "]" });
        }
      } else {
        var visited2 = {}; visited2[st.start] = true;
        var stk = [st.start];
        steps.push({ cur: st.start, q: stk.slice(), visited: Object.assign({}, visited2), msg: "push start " + st.start + " — stack [" + stk.join(", ") + "]" });
        while (stk.length) {
          var u2 = stk[stk.length - 1];
          var next = null;
          for (var i = 0; i < adj[u2].length; i++) if (!visited2[adj[u2][i]]) { next = adj[u2][i]; break; }
          if (next) {
            visited2[next] = true; stk.push(next);
            steps.push({ cur: next, q: stk.slice(), visited: Object.assign({}, visited2), msg: "dive " + u2 + " → " + next + " — stack [" + stk.join(", ") + "]" });
          } else {
            stk.pop();
            steps.push({ cur: u2, q: stk.slice(), visited: Object.assign({}, visited2), msg: stk.length ? "backtrack from " + u2 + " — stack [" + stk.join(", ") + "]" : "done — stack empty" });
          }
        }
      }
      return steps;
    }
    var cv = MV2D(host, { view: { x0: 0.8, x1: 9.2, y0: 0.6, y1: 6.3 }, height: 310 });
    var ro = MVUI.readout(host);
    var ctl = MVUI.controls(host, [
      { id: "algo", type: "select", label: "algorithm", options: [["bfs", "BFS from A (queue)"], ["dfs", "DFS from A (stack)"]], value: "bfs" },
      { id: "btns", type: "buttons", buttons: [
        { label: "Step", onClick: function () { if (st.idx < st.steps.length - 1) { st.idx++; draw(); } } },
        { label: "Run all", onClick: function () { st.idx = st.steps.length - 1; draw(); } },
        { label: "Restart", onClick: function () { st.idx = -1; draw(); } }
      ] }
    ]);
    ctl.on("algo", function (v) { st.algo = v; st.idx = -1; st.steps = buildSteps(); draw(); });
    function draw() {
      cv.clear();
      nodes.forEach(function (n) { n.state = null; });
      edges.forEach(function (e) { e.state = null; });
      var s = st.idx >= 0 ? st.steps[st.idx] : null;
      if (s) {
        nodes.forEach(function (n) { if (s.visited[n.id]) n.state = "seen"; });
        nodes.forEach(function (n) { if (n.id === s.cur) n.state = "cur"; });
        // highlight tree edges: visited pairs along discovery
        edges.forEach(function (e) {
          if (s.visited[e.a] && s.visited[e.b]) e.state = "walk";
        });
      }
      drawGraph(cv, nodes, edges, {});
      if (!s) {
        ro.set("press <b>Step</b> — BFS sweeps level by level (distance 0, 1, 2, 3), DFS dives deep then backtracks");
      } else if (st.algo === "bfs") {
        var d = ["A", "B", "C", "D", "E", "F"].filter(function (id) { return s.dist[id] !== undefined; }).map(function (id) { return id + "=" + s.dist[id]; }).join(", ");
        ro.set("<b>" + s.msg + "</b><br>visited order so far: " + Object.keys(s.visited).join(", ") + " &nbsp;·&nbsp; BFS distances: <b>" + d + "</b>" +
          (s.dist.F === 3 ? " &nbsp;·&nbsp; \\( d(A, F) = 3 \\): A-B-D-F or A-C-D-F — first arrival IS shortest" : ""));
      } else {
        ro.set("<b>" + s.msg + "</b><br>visited order so far: " + Object.keys(s.visited).join(", ") + " &nbsp;·&nbsp; DFS dives as deep as possible, then backtracks (watch the stack shrink)");
      }
      MVU.renderMath(host);
    }
    ctl.setReset(function () { st.algo = "bfs"; st.idx = -1; ctl.set("algo", "bfs"); st.steps = buildSteps(); draw(); });
    st.steps = buildSteps();
    draw();
    note(host, "<b>What to notice:</b> BFS pops A, discovers B and C (distance 1), then D and E (2), then F (3) — the queue processes rings in order, so first arrival = shortest path. DFS instead dives A → B → D → C → E, hits the dead end, backtracks to D and only then finds F: visit order A, B, D, C, E, F. Same graph, same \\( O(V + E) \\) cost, completely different SHAPE of exploration — queue versus stack is the whole difference.");
  });

  /* ===== 30 Dijkstra step-by-step ===== */
  MathVerseViz.register("mv-t08-dijkstra", function (host) {
    head(host, "target", "Dijkstra on a 5-node weighted digraph — distance table live", "Step: settle the smallest tentative vertex, relax its edges. Arcs: A→B 4, A→C 2, C→B 1, B→D 5, C→D 8, D→E 3, B→E 6.");
    var nodes = [
      { id: "A", x: 1.2, y: 3.4 }, { id: "B", x: 4.2, y: 5.4 }, { id: "C", x: 3.4, y: 1.2 },
      { id: "D", x: 7.0, y: 4.6 }, { id: "E", x: 8.8, y: 2.0 }
    ];
    var arcs = [
      { a: "A", b: "B", w: 4 }, { a: "A", b: "C", w: 2 }, { a: "C", b: "B", w: 1 },
      { a: "B", b: "D", w: 5 }, { a: "C", b: "D", w: 8 }, { a: "D", b: "E", w: 3 }, { a: "B", b: "E", w: 6 }
    ];
    var order = ["A", "B", "C", "D", "E"];
    var trace = [
      { settle: "A", d: { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity }, parent: {}, msg: "settle A (0) — the source" },
      { settle: "A", d: { A: 0, B: 4, C: 2, D: Infinity, E: Infinity }, parent: { B: "A", C: "A" }, msg: "relax A→B (4), A→C (2)" },
      { settle: "C", d: { A: 0, B: 3, C: 2, D: 10, E: Infinity }, parent: { B: "C", C: "A", D: "C" }, msg: "settle C (2); relax C→B: 2+1=3 beats 4; C→D: 2+8=10" },
      { settle: "B", d: { A: 0, B: 3, C: 2, D: 8, E: 9 }, parent: { B: "C", C: "A", D: "B", E: "B" }, msg: "settle B (3); relax B→D: 3+5=8 beats 10; B→E: 3+6=9" },
      { settle: "D", d: { A: 0, B: 3, C: 2, D: 8, E: 9 }, parent: { B: "C", C: "A", D: "B", E: "B" }, msg: "settle D (8); relax D→E: 8+3=11 does NOT beat 9" },
      { settle: "E", d: { A: 0, B: 3, C: 2, D: 8, E: 9 }, parent: { B: "C", C: "A", D: "B", E: "B" }, msg: "settle E (9) — all reachable vertices settled" }
    ];
    var st = { idx: 0 };
    var cv = MV2D(host, { view: { x0: 0.4, x1: 9.8, y0: 0.6, y1: 6.2 }, height: 300 });
    var ro = MVUI.readout(host);
    var tblHost = document.createElement("div");
    tblHost.style.cssText = "padding:4px 16px;overflow-x:auto";
    host.appendChild(tblHost);
    var ctl = MVUI.controls(host, [
      { id: "btns", type: "buttons", buttons: [
        { label: "Next step", onClick: function () { if (st.idx < trace.length - 1) { st.idx++; draw(); } } },
        { label: "Run all", onClick: function () { st.idx = trace.length - 1; draw(); } },
        { label: "Reset", onClick: function () { st.idx = 0; draw(); } }
      ] }
    ]);
    function draw() {
      cv.clear();
      var t = trace[st.idx];
      nodes.forEach(function (n) {
        n.state = (t.settle === n.id && t.msg.indexOf("settle") === 0) ? "cur" : (isFinite(t.d[n.id]) ? "seen" : null);
        n.tx = 0.3; n.ty = 0.4;
      });
      var settledSet = {};
      for (var i = 0; i <= st.idx; i++) settledSet[trace[i].settle] = 1;
      arcs.forEach(function (e) {
        e.state = null;
        if (t.parent[e.b] === e.a && settledSet[e.b]) e.state = "ok";
      });
      drawGraph(cv, nodes, arcs, { directed: true, showWeights: true });
      nodes.forEach(function (n) {
        var dv = t.d[n.id];
        cv.text(isFinite(dv) ? String(dv) : "∞", n.x - 0.15, n.y + 0.75, "#e8c96a", 12);
      });
      var h = "<table style='border-collapse:collapse;font-family:var(--font-mono);font-size:0.85rem'><tr><td style='padding:4px 10px;color:var(--tx-3)'>round</td>";
      order.forEach(function (id) { h += "<td style='padding:4px 12px;color:#c2beb4;font-weight:700'>" + id + "</td>"; });
      h += "</tr>";
      for (var r = 0; r <= st.idx; r++) {
        var tr = trace[r];
        h += "<tr><td style='padding:3px 10px;color:var(--tx-3)'>" + r + "</td>";
        order.forEach(function (id) {
          var v = tr.d[id];
          var cell = isFinite(v) ? String(v) : "∞";
          var emph = (r > 0 && trace[r - 1].d[id] !== v) ? "color:#e8c96a;font-weight:700" : (settledSet[id] && r >= 1 ? "color:#58b98c" : "color:var(--tx-1)");
          if (r === st.idx) emph += ";background:rgba(194, 190, 180,0.12)";
          h += "<td style='padding:3px 12px;" + emph + "'>" + cell + "</td>";
        });
        h += "</tr>";
      }
      h += "</table><div style='font-size:0.75rem;color:var(--tx-3);padding:2px 10px'>amber = improved this round · green = settled · yellow labels on canvas = tentative distance</div>";
      tblHost.innerHTML = h;
      ro.set("<b>" + t.msg + "</b><br>tentative: " + order.map(function (id) { return id + "=" + (isFinite(t.d[id]) ? t.d[id] : "∞"); }).join(", ") +
        (st.idx >= trace.length - 1 ? "<br><b style='color:#58b98c'>final: A=0, B=3 (via A-C-B), C=2, D=8 (via A-C-B-D), E=9 (via B)</b>" : ""));
      MVU.renderMath(host);
    }
    ctl.setReset(function () { st.idx = 0; draw(); });
    draw();
    note(host, "<b>What to notice:</b> each round settles the globally smallest tentative value — C (2) before B (4), even though B sits closer on the drawing. Settling C relaxes C→B and improves B from 4 to \\( 2 + 1 = 3 \\): tentative values only ever DROP. Settling D offers E \\( 8 + 3 = 11 \\), but E already holds 9 via B→E — relaxation never raises a value. Final row: A = 0, B = 3, C = 2, D = 8, E = 9, with green arcs forming the shortest-path tree. Non-negative weights are what let each settle be final.");
  });

  /* ===== 31 adjacency matrix <-> graph ===== */
  MathVerseViz.register("mv-t08-adjacency", function (host) {
    head(host, "cube", "Adjacency matrix ↔ graph: edit either side, both sync", "Click graph edges or edit matrix cells (0/1) — row sums are degrees, live.");
    var nodes = [
      { id: "1", x: 3.0, y: 5.2 }, { id: "2", x: 6.6, y: 5.2 }, { id: "3", x: 6.6, y: 1.8 }, { id: "4", x: 3.0, y: 1.8 }
    ];
    var edges = [
      { a: "1", b: "2" }, { a: "2", b: "3" }, { a: "3", b: "4" }, { a: "4", b: "1" }
    ];
    var st = { on: edges.map(function () { return true; }) };
    var cv = MV2D(host, { view: { x0: 1.8, x1: 7.8, y0: 0.8, y1: 6.2 }, height: 280 });
    var ro = MVUI.readout(host);
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;gap:24px;flex-wrap:wrap;padding:6px 16px;align-items:flex-start";
    host.appendChild(wrap);
    var matHost = document.createElement("div");
    wrap.appendChild(matHost);
    function draw() {
      cv.clear();
      nodes.forEach(function (n) { n.state = null; n.tx = 0.26; n.ty = 0.3; });
      edges.forEach(function (e, i) { e.state = st.on[i] ? "hi" : null; });
      drawGraph(cv, nodes, edges, {});
      var live = edges.filter(function (e, i) { return st.on[i]; });
      var deg = { 1: 0, 2: 0, 3: 0, 4: 0 };
      live.forEach(function (e) { deg[e.a]++; deg[e.b]++; });
      var h = "<table style='border-collapse:collapse;font-family:var(--font-mono)'><tr><td style='padding:4px 8px;color:var(--tx-3)'>A</td>";
      ["1", "2", "3", "4"].forEach(function (c) { h += "<td style='padding:4px 10px;color:#c2beb4;font-weight:700'>" + c + "</td>"; });
      h += "<td style='padding:4px 10px;color:#e8c96a;font-weight:700'>Σ</td></tr>";
      ["1", "2", "3", "4"].forEach(function (r) {
        h += "<tr><td style='padding:4px 8px;color:#d4af37;font-weight:700'>" + r + "</td>";
        ["1", "2", "3", "4"].forEach(function (c) {
          var v = 0;
          edges.forEach(function (e, i) {
            if (st.on[i] && ((e.a === r && e.b === c) || (e.a === c && e.b === r))) v = 1;
          });
          h += "<td data-r='" + r + "' data-c='" + c + "' style='padding:6px 14px;border:1px solid var(--line);text-align:center;cursor:pointer;" +
            (v ? "background:rgba(194, 190, 180,0.2);color:#c2beb4;font-weight:700" : "color:var(--tx-3)") + "'>" + v + "</td>";
        });
        h += "<td style='padding:4px 10px;color:#e8c96a;font-weight:700'>" + deg[r] + "</td></tr>";
      });
      h += "</table><div style='font-size:0.75rem;color:var(--tx-3)'>click a cell to toggle its edge</div>";
      matHost.innerHTML = h;
      matHost.querySelectorAll("td[data-r]").forEach(function (td) {
        td.addEventListener("click", function () {
          var r = td.dataset.r, c = td.dataset.c;
          edges.forEach(function (e, i) {
            if ((e.a === r && e.b === c) || (e.a === c && e.b === r)) st.on[i] = !st.on[i];
          });
          draw();
        });
      });
      var m = live.length;
      ro.set("\\( |E| = " + m + " \\), degree sum \\( = " + (2 * m) + " = 2|E| \\) ✓ &nbsp;·&nbsp; matrix is " + (m === 0 || m === 4 ? "symmetric ✓ (undirected)" : "symmetric ✓ (undirected)") +
        " &nbsp;·&nbsp; \\( A^2 \\) diagonal would count round trips &nbsp;·&nbsp; sparse networks prefer LISTS: \\( O(V+E) \\) vs \\( O(V^2) \\) here");
      MVU.renderMath(host);
    }
    cv.canvas.addEventListener("click", function (ev) {
      var px = cv.invX(ev.offsetX), py = cv.invY(ev.offsetY);
      edges.forEach(function (e, i) {
        var a = nodes.filter(function (n) { return n.id === e.a; })[0];
        var b = nodes.filter(function (n) { return n.id === e.b; })[0];
        if (Math.hypot((a.x + b.x) / 2 - px, (a.y + b.y) / 2 - py) < 0.45) st.on[i] = !st.on[i];
      });
      draw();
    });
    ctlReset(host, function () { st.on = edges.map(function () { return true; }); draw(); });
    draw();
    note(host, "<b>What to notice:</b> toggle edge 1-2 (click its midpoint or the matrix cell): TWO symmetric cells flip at once — undirected edges live in mirrored pairs. The amber Σ column is each row sum = that vertex's degree, and their total is always \\( 2|E| \\) (handshaking, again). Delete all four edges and the matrix goes all-zero with degrees 0. For this 4-vertex toy the matrix is cheap; for a million-user network it would be \\( 10^{12} \\) cells — lists win.");
  });
  function ctlReset(host, fn) {
    var d = document.createElement("div");
    d.style.cssText = "padding:0 16px 10px";
    d.innerHTML = "<button class='btn btn-ghost btn-sm'>" + MVU.icon("refresh", 13) + " Reset</button>";
    d.querySelector("button").addEventListener("click", fn);
    host.appendChild(d);
  }

  /* ===== 33 applications: recommendation via common neighbors ===== */
  MathVerseViz.register("mv-t08-ai-apps", function (host) {
    head(host, "brain", "AI application: friend recommendation by common neighbors", "Pick a person — candidates get scored by shared friends \\( |N(u) \\cap N(v)| \\); add the top link and re-score.");
    var nodes = [
      { id: "A", x: 1.8, y: 4.6 }, { id: "B", x: 4.0, y: 5.6 }, { id: "C", x: 2.6, y: 2.8 },
      { id: "D", x: 5.4, y: 3.8 }, { id: "E", x: 6.6, y: 1.6 }, { id: "F", x: 8.2, y: 4.4 }
    ];
    var edges = [
      { a: "A", b: "B" }, { a: "A", b: "C" }, { a: "A", b: "D" }, { a: "B", b: "D" },
      { a: "B", b: "E" }, { a: "C", b: "E" }, { a: "D", b: "F" }, { a: "B", b: "F" }
    ];
    var st = { who: "A" };
    var cv = MV2D(host, { view: { x0: 0.8, x1: 9.4, y0: 0.8, y1: 6.3 }, height: 300 });
    var ro = MVUI.readout(host);
    var ctl = MVUI.controls(host, [
      { id: "who", type: "select", label: "profile u", options: ["A", "B", "C", "D", "E", "F"].map(function (id) { return [id, id]; }), value: "A" },
      { id: "btns", type: "buttons", buttons: [
        { label: "Add top recommended edge", onClick: addTop },
        { label: "Reset graph", onClick: function () {
          edges.length = 0;
          [{ a: "A", b: "B" }, { a: "A", b: "C" }, { a: "A", b: "D" }, { a: "B", b: "D" }, { a: "B", b: "E" }, { a: "C", b: "E" }, { a: "D", b: "F" }, { a: "B", b: "F" }].forEach(function (e) { edges.push(e); });
          draw();
        } }
      ] }
    ]);
    function nbrs(u, live) {
      var s = {};
      live.forEach(function (e) { if (e.a === u) s[e.b] = 1; if (e.b === u) s[e.a] = 1; });
      return s;
    }
    function addTop() {
      var live = edges.slice();
      var u = st.who, nu = nbrs(u, live);
      var best = null, bestScore = 0;
      nodes.forEach(function (n) {
        if (n.id === u || nu[n.id]) return;
        var nv = nbrs(n.id, live), s = 0;
        Object.keys(nu).forEach(function (k) { if (nv[k]) s++; });
        if (s > bestScore) { bestScore = s; best = n.id; }
      });
      if (best) edges.push({ a: u, b: best, newEdge: true });
      draw();
    }
    function draw() {
      cv.clear();
      var u = st.who;
      var live = edges.slice();
      var nu = nbrs(u, live);
      nodes.forEach(function (n) {
        n.state = null;
        if (n.id === u) n.state = "cur";
        else if (nu[n.id]) n.state = "seen";
      });
      edges.forEach(function (e) { e.state = (e.a === u || e.b === u) ? "hi" : null; if (e.newEdge) e.state = "ok"; });
      drawGraph(cv, nodes, edges, {});
      var scores = [];
      nodes.forEach(function (n) {
        if (n.id === u || nu[n.id]) return;
        var nv = nbrs(n.id, live), common = [];
        Object.keys(nu).forEach(function (k) { if (nv[k]) common.push(k); });
        scores.push({ id: n.id, s: common.length, common: common });
      });
      scores.sort(function (a, b) { return b.s - a.s; });
      var top = scores[0];
      nodes.forEach(function (n) { if (top && n.id === top.id && top.s > 0) n.color = "#e8c96a"; });
      ro.set("profile <b>" + u + "</b> — candidates: " + (scores.map(function (s) {
        return s.id + ": \\( |N(" + u + ") \\cap N(" + s.id + ")| = \\) <b>" + s.s + "</b>" + (s.common.length ? " (via " + s.common.join(", ") + ")" : "");
      }).join(" &nbsp;·&nbsp; ") || "everyone is already a friend") +
        (top && top.s > 0 ? "<br><b style='color:#e8c96a'>recommend " + u + " ↔ " + top.id + "</b> — score " + top.s + "; press the button to add the link (GNNs and link predictors generalize exactly this signal)" : ""));
      MVU.renderMath(host);
    }
    ctl.on("who", function (v) { st.who = v; draw(); });
    ctl.setReset(function () {
      st.who = "A"; ctl.set("who", "A");
      edges.length = 0;
      [{ a: "A", b: "B" }, { a: "A", b: "C" }, { a: "A", b: "D" }, { a: "B", b: "D" }, { a: "B", b: "E" }, { a: "C", b: "E" }, { a: "D", b: "F" }, { a: "B", b: "F" }].forEach(function (e) { edges.push(e); });
      draw();
    });
    draw();
    note(host, "<b>What to notice:</b> with profile A, candidate E shares friends B and C — score \\( |N(A) \\cap N(E)| = 2 \\) — while F shares D and B... check the labels. Adding the recommended edge (A-E) closes a social triangle: recommendation systems, link prediction and graph neural networks all amplify this common-neighbor signal with weights and embeddings. This is discrete math running in production: vertices, edges, neighbor sets, intersection counts.");
  });
})();
