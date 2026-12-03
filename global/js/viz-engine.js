/* ============================================================
   MathVerse — viz-engine.js
   Shared visualization infrastructure used by every topic:
   • MVUI    – control panel builder (sliders, selects, buttons,
               checkboxes, readouts, matrix inputs) + Reset
   • MV2D    – 2D canvas helper (DPR-aware axes, function plots)
   • MVChart – Chart.js wrapper with MathVerse dark theme
   • MV3D    – Three.js wrapper: custom orbit (rotate/zoom/pan),
               arrows, labels, grids, parametric surfaces,
               animation loop, reset, dispose
   • Registry– topic files call MathVerseViz.register(name, factory);
               lesson pages mount via <div data-viz="name">
   ============================================================ */
(function () {
  "use strict";

  /* =================== MVUI : controls =================== */
  var MVUI = {
    /** Build a controls row inside `host`. Returns {values(), on(id,fn), el} */
    controls: function (host, defs) {
      var row = document.createElement("div");
      row.className = "viz-ctrls";
      var state = {};
      var handlers = {};
      defs.forEach(function (d) {
        if (d.type === "slider") {
          var c = document.createElement("div");
          c.className = "viz-ctrl";
          c.innerHTML = "<label><span>" + d.label + "</span><span class='val'></span></label>";
          var inp = document.createElement("input");
          inp.type = "range"; inp.min = d.min; inp.max = d.max; inp.step = d.step || 0.1; inp.value = d.value;
          var val = c.querySelector(".val");
          function show() { val.textContent = d.fmt ? d.fmt(+inp.value) : MVU.fmt(+inp.value, (d.step && d.step < 1) ? 2 : 0); }
          inp.addEventListener("input", function () {
            show();
            state[d.id] = +inp.value;
            if (handlers[d.id]) handlers[d.id].forEach(function (f) { f(+inp.value); });
            if (d.live !== false && handlers.__change) handlers.__change.forEach(function (f) { f(); });
          });
          show();
          state[d.id] = +d.value;
          c.appendChild(inp);
          row.appendChild(c);
        } else if (d.type === "select") {
          var c2 = document.createElement("div");
          c2.className = "viz-ctrl";
          c2.innerHTML = "<label><span>" + d.label + "</span></label>";
          var sel = document.createElement("select");
          (d.options || []).forEach(function (o) {
            var op = document.createElement("option");
            op.value = o[0]; op.textContent = o[1];
            if (String(o[0]) === String(d.value)) op.selected = true;
            sel.appendChild(op);
          });
          sel.addEventListener("change", function () {
            state[d.id] = sel.value;
            if (handlers[d.id]) handlers[d.id].forEach(function (f) { f(sel.value); });
            if (handlers.__change) handlers.__change.forEach(function (f) { f(); });
          });
          state[d.id] = d.value;
          c2.appendChild(sel);
          row.appendChild(c2);
        } else if (d.type === "checkbox") {
          var c3 = document.createElement("div");
          c3.className = "viz-ctrl";
          c3.innerHTML = "<label><span>" + d.label + "</span></label>";
          var cb = document.createElement("input");
          cb.type = "checkbox"; cb.checked = !!d.value; cb.style.accentColor = "#d4af37";
          cb.addEventListener("change", function () {
            state[d.id] = cb.checked;
            if (handlers[d.id]) handlers[d.id].forEach(function (f) { f(cb.checked); });
            if (handlers.__change) handlers.__change.forEach(function (f) { f(); });
          });
          state[d.id] = !!d.value;
          c3.appendChild(cb);
          row.appendChild(c3);
        } else if (d.type === "buttons") {
          var c4 = document.createElement("div");
          c4.className = "viz-ctrl viz-btnrow";
          (d.buttons || []).forEach(function (b) {
            var bt = document.createElement("button");
            bt.type = "button";
            bt.className = "btn btn-ghost btn-sm";
            bt.textContent = b.label;
            bt.addEventListener("click", function () { b.onClick && b.onClick(); });
            c4.appendChild(bt);
          });
          row.appendChild(c4);
        }
      });
      // Reset button — always present, calls the viz-defined reset
      var rc = document.createElement("div");
      rc.className = "viz-ctrl viz-btnrow";
      rc.style.flex = "0 0 auto";
      var rst = document.createElement("button");
      rst.type = "button";
      rst.className = "btn btn-ghost btn-sm";
      rst.innerHTML = MVU.icon("refresh", 13) + " Reset";
      rc.appendChild(rst);
      row.appendChild(rc);
      host.appendChild(row);
      return {
        el: row,
        values: function () { return Object.assign({}, state); },
        get: function (id) { return state[id]; },
        set: function (id, v) {
          state[id] = v;
          var inp = row.querySelectorAll(".viz-ctrl input[type=range], .viz-ctrl select, .viz-ctrl input[type=checkbox]");
          row.querySelectorAll(".viz-ctrl").forEach(function (c) {
            var lab = c.querySelector("label span");
          });
          // update matching control element
          var idx = defs.findIndex(function (d) { return d.id === id; });
          var node = row.querySelectorAll(".viz-ctrl")[idx];
          if (node) {
            var n = node.querySelector("input[type=range], select, input[type=checkbox]");
            if (n) {
              if (n.type === "checkbox") n.checked = !!v; else n.value = v;
              if (n.type === "range") {
                var lab = node.querySelector(".val");
                if (lab) lab.textContent = MVU.fmt(+v, 2);
              }
            }
          }
        },
        on: function (id, fn) { (handlers[id] = handlers[id] || []).push(fn); },
        setReset: function (fn) { rst.addEventListener("click", fn); },
        resetButton: rst
      };
    },

    /** Readout line(s) under the stage */
    readout: function (host) {
      var d = document.createElement("div");
      d.className = "viz-readout";
      host.appendChild(d);
      return {
        el: d,
        set: function (html) { d.innerHTML = html; }
      };
    },

    /** Matrix input grid; values is 2D array; onChange fires on any edit */
    matrix: function (host, values, onChange, labels) {
      var wrap = document.createElement("div");
      wrap.style.cssText = "display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;padding:6px 16px;";
      var box = document.createElement("div");
      box.style.cssText = "display:grid;gap:6px;grid-template-columns:repeat(" + values[0].length + ",64px);padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--bg-input);";
      var inputs = [];
      values.forEach(function (r, ri) {
        r.forEach(function (v, ci) {
          var inp = document.createElement("input");
          inp.type = "text"; inp.value = v;
          inp.style.cssText = "width:100%;background:none;border:none;border-bottom:1px solid var(--line);color:var(--tx-1);font-family:var(--font-mono);font-size:0.9rem;text-align:center;outline:none;padding:4px 0;";
          inp.addEventListener("change", function () {
            var x = MVU.num(inp.value);
            if (isNaN(x)) inp.value = values[ri][ci];
            else { values[ri][ci] = x; onChange && onChange(); }
          });
          inputs.push(inp);
          box.appendChild(inp);
        });
      });
      wrap.appendChild(box);
      if (labels) {
        var lb = document.createElement("div");
        lb.style.cssText = "font-size:0.75rem;color:var(--tx-3);max-width:260px;line-height:1.5;";
        lb.innerHTML = labels;
        wrap.appendChild(lb);
      }
      host.appendChild(wrap);
      return { el: wrap, values: values };
    }
  };

  /* =================== MV2D : 2D canvas =================== */
  function MV2D(host, opts) {
    opts = opts || {};
    var stage = document.createElement("div");
    stage.className = "viz-stage";
    stage.style.height = (opts.height || 340) + "px";
    var cv = document.createElement("canvas");
    stage.appendChild(cv);
    host.appendChild(stage);
    var ctx = cv.getContext("2d");
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = stage.clientWidth; h = stage.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.width = w + "px"; cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      opts.onResize && opts.onResize();
      draw();
    }

    // view box mapping (x0..x1, y0..y1) → pixels
    var view = opts.view || { x0: -5, x1: 5, y0: -3.5, y1: 3.5 };
    function X(x) { return (x - view.x0) / (view.x1 - view.x0) * w; }
    function Y(y) { return h - (y - view.y0) / (view.y1 - view.y0) * h; }
    function invX(px) { return view.x0 + px / w * (view.x1 - view.x0); }
    function invY(py) { return view.y0 + (h - py) / h * (view.y1 - view.y0); }

    var drawFns = [];
    function draw() {
      ctx.clearRect(0, 0, w, h);
      drawFns.forEach(function (f) { f(api); });
    }

    var api = {
      canvas: cv, ctx: ctx, w: w, h: h,
      X: X, Y: Y, invX: invX, invY: invY, view: view,
      resize: resize, redraw: draw,
      /** draw grid + axes */
      axes: function (stepX, stepY) {
        var theme = document.documentElement.getAttribute("data-theme");
        var grid = theme === "light" ? "rgba(120, 105, 70,0.09)" : "rgba(190, 175, 135,0.10)";
        var axisC = theme === "light" ? "rgba(120, 105, 70,0.55)" : "rgba(190, 175, 135,0.5)";
        var txt = theme === "light" ? "#6a675f" : "#8a867d";
        stepX = stepX || 1; stepY = stepY || 1;
        ctx.lineWidth = 1;
        ctx.strokeStyle = grid;
        for (var x = Math.ceil(view.x0 / stepX) * stepX; x <= view.x1; x += stepX) {
          ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), h); ctx.stroke();
        }
        for (var y = Math.ceil(view.y0 / stepY) * stepY; y <= view.y1; y += stepY) {
          ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(w, Y(y)); ctx.stroke();
        }
        ctx.strokeStyle = axisC; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X(view.x0), Y(0)); ctx.lineTo(X(view.x1), Y(0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(0), Y(view.y0)); ctx.lineTo(X(0), Y(view.y1)); ctx.stroke();
        ctx.fillStyle = txt; ctx.font = "10px " + getComputedStyle(document.body).fontFamily;
        for (var x2 = Math.ceil(view.x0 / stepX) * stepX; x2 <= view.x1; x2 += stepX) {
          if (Math.abs(x2) > 1e-9) ctx.fillText(MVU.fmt(x2, 2), X(x2) + 3, Y(0) + 12);
        }
        for (var y2 = Math.ceil(view.y0 / stepY) * stepY; y2 <= view.y1; y2 += stepY) {
          if (Math.abs(y2) > 1e-9) ctx.fillText(MVU.fmt(y2, 2), X(0) + 5, Y(y2) - 3);
        }
      },
      /** plot f(x) with color, width, dash */
      plot: function (f, color, lw, dash, x0, x1) {
        var a = (x0 === undefined ? view.x0 : x0), b = (x1 === undefined ? view.x1 : x1);
        ctx.save();
        ctx.strokeStyle = color; ctx.lineWidth = lw || 2.4;
        ctx.setLineDash(dash || []);
        ctx.beginPath();
        var started = false, py = null;
        for (var px = 0; px <= w; px += 1.5) {
          var x = invX(px);
          var y;
          try { y = f(x); } catch (e) { y = NaN; }
          if (!isFinite(y)) { started = false; continue; }
          var sy = Y(MVU.clamp(y, view.y0 - 2, view.y1 + 2));
          if (py !== null && Math.abs(sy - py) > h * 1.5) { started = false; }
          if (!started) { ctx.moveTo(px, sy); started = true; } else ctx.lineTo(px, sy);
          py = sy;
        }
        ctx.stroke();
        ctx.restore();
      },
      point: function (x, y, color, r) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(X(x), Y(y), r || 5, 0, Math.PI * 2); ctx.fill();
      },
      line: function (x1, y1, x2, y2, color, lw, dash) {
        ctx.save();
        ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.setLineDash(dash || []);
        ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke();
        ctx.restore();
      },
      text: function (s, x, y, color, size, px) {
        ctx.fillStyle = color || "#b5b1a8";
        ctx.font = (size || 12) + "px " + getComputedStyle(document.body).fontFamily;
        ctx.fillText(s, px === undefined ? X(x) : x, px === undefined ? Y(y) : y);
      },
      rect: function (x, y, wpx, hpx, fill, stroke) {
        if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, wpx, hpx); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.strokeRect(x, y, wpx, hpx); }
      },
      arrow: function (x1, y1, x2, y2, color, lw) {
        var ax1 = X(x1), ay1 = Y(y1), ax2 = X(x2), ay2 = Y(y2);
        var ang = Math.atan2(ay2 - ay1, ax2 - ax1);
        var hl = 9 + (lw || 2) * 1.2;
        ctx.save();
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw || 2.4;
        ctx.beginPath(); ctx.moveTo(ax1, ay1); ctx.lineTo(ax2, ay2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax2, ay2);
        ctx.lineTo(ax2 - hl * Math.cos(ang - 0.42), ay2 - hl * Math.sin(ang - 0.42));
        ctx.lineTo(ax2 - hl * Math.cos(ang + 0.42), ay2 - hl * Math.sin(ang + 0.42));
        ctx.closePath(); ctx.fill();
        ctx.restore();
      },
      clear: function () { ctx.clearRect(0, 0, w, h); },
      add: function (fn) { drawFns.push(fn); return fn; },
      remove: function (fn) { var i = drawFns.indexOf(fn); if (i >= 0) drawFns.splice(i, 1); }
    };
    api.w = w; api.h = h;
    Object.defineProperty(api, "wp", { get: function () { return w; } });
    Object.defineProperty(api, "hp", { get: function () { return h; } });

    var ro = new ResizeObserver(resize);
    ro.observe(stage);
    window.addEventListener("mv-theme", draw);
    resize();
    return api;
  }

  /* =================== MVChart : Chart.js =================== */
  function chartTheme() {
    var light = document.documentElement.getAttribute("data-theme") === "light";
    return {
      grid: light ? "rgba(120, 105, 70,0.10)" : "rgba(190, 175, 135,0.12)",
      tick: light ? "#6a675f" : "#8a867d",
      font: getComputedStyle(document.body).fontFamily
    };
  }

  var MVChart = {
    /** bar / line / scatter chart in host; cfg = {type, labels, datasets:[{label,data,color,fill}], yTitle, xTitle, beginZero} */
    create: function (host, cfg) {
      var stage = document.createElement("div");
      stage.className = "viz-stage";
      var cv = document.createElement("canvas");
      cv.className = "chart-cv";
      cv.style.height = (cfg.height || 300) + "px";
      stage.appendChild(cv);
      host.appendChild(stage);
      var th = chartTheme();
      var datasets = (cfg.datasets || []).map(function (d, i) {
        var c = d.color || ["#d4af37", "#e2c25c", "#a8a49b", "#58b98c", "#e8c96a", "#e0635e"][i % 6];
        var base = {
          label: d.label || "S" + (i + 1),
          data: d.data,
          borderColor: c,
          backgroundColor: d.fill === false ? "transparent" : MVU.rgba(c, d.fillA !== undefined ? d.fillA : 0.25),
          borderWidth: 2.2,
          pointRadius: cfg.type === "scatter" ? 3.5 : (d.points === false ? 0 : 2.5),
          pointBackgroundColor: c,
          tension: 0.35
        };
        if (cfg.type === "bar" || d.type === "bar") { base.backgroundColor = MVU.rgba(c, 0.55); base.borderColor = c; base.borderWidth = 1.4; }
        return Object.assign(base, d.extra || {});
      });
      var chart = new window.Chart(cv, {
        type: cfg.type || "bar",
        data: { labels: cfg.labels || [], datasets: datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: cfg.animate === false ? false : { duration: 320 },
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: cfg.legend !== false, labels: { color: th.tick, font: { family: th.font, size: 11 }, boxWidth: 12 } },
            tooltip: { backgroundColor: "rgba(10,15,28,0.92)", titleColor: "#eceae4", bodyColor: "#b5b1a8", borderColor: "rgba(190, 175, 135,0.3)", borderWidth: 1 }
          },
          scales: {
            x: { grid: { color: th.grid }, ticks: { color: th.tick, font: { family: th.font, size: 10.5 }, maxTicksLimit: cfg.maxXTicks || 14 }, title: { display: !!cfg.xTitle, text: cfg.xTitle || "", color: th.tick, font: { size: 10.5 } } },
            y: { grid: { color: th.grid }, beginAtZero: cfg.beginZero !== false, ticks: { color: th.tick, font: { family: th.font, size: 10.5 } }, title: { display: !!cfg.yTitle, text: cfg.yTitle || "", color: th.tick, font: { size: 10.5 } } }
          }
        }
      });
      var onTheme = function () {
        var t2 = chartTheme();
        chart.options.plugins.legend.labels.color = t2.tick;
        ["x", "y"].forEach(function (ax) {
          chart.options.scales[ax].grid.color = t2.grid;
          chart.options.scales[ax].ticks.color = t2.tick;
          if (chart.options.scales[ax].title) chart.options.scales[ax].title.color = t2.tick;
        });
        chart.update("none");
      };
      window.addEventListener("mv-theme", onTheme);
      return chart;
    }
  };

  /* =================== MV3D : Three.js wrapper =================== */
  function MV3D(host, opts) {
    opts = opts || {};
    var T = window.THREE;
    if (!T) return null;
    var stage = document.createElement("div");
    stage.className = "viz-stage three-holder";
    host.appendChild(stage);

    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    stage.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "none";

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(50, 1, 0.05, 400);
    var homeCam = {
      pos: opts.camPos || [7, 6, 9],
      target: opts.target || [0, 0, 0]
    };
    camera.position.set(homeCam.pos[0], homeCam.pos[1], homeCam.pos[2]);
    camera.lookAt(homeCam.target[0], homeCam.target[1], homeCam.target[2]);

    var lights = [
      new T.AmbientLight(0xffffff, 0.62),
      new T.DirectionalLight(0xffffff, 0.85),
      new T.PointLight(0xd4af37, 0.5, 100)
    ];
    lights[1].position.set(8, 10, 6);
    lights[2].position.set(-6, -4, -6);
    lights.forEach(function (l) { scene.add(l); });

    /* ---- custom orbit control: drag=rotate, wheel/pinch=zoom, right-drag/two-finger=pan ---- */
    var sph = new T.Spherical().setFromVector3(camera.position.clone().sub(new T.Vector3().fromArray(homeCam.target)));
    var panOffset = new T.Vector3();
    var dom = renderer.domElement;
    var dragging = 0, lastX = 0, lastY = 0, pinchD = 0;
    var minR = opts.minDist || 2.5, maxR = opts.maxDist || 60;

    function updateCam() {
      var off = new T.Vector3().setFromSpherical(sph).add(panOffset);
      camera.position.copy(new T.Vector3().fromArray(homeCam.target)).add(off);
      camera.lookAt(new T.Vector3().fromArray(homeCam.target).add(panOffset));
    }
    dom.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    dom.addEventListener("pointerdown", function (e) {
      dragging = (e.button === 2 || e.ctrlKey) ? 2 : 1;
      lastX = e.clientX; lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    });
    dom.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (dragging === 1) {
        sph.theta -= dx * 0.006;
        sph.phi = MVU.clamp(sph.phi - dy * 0.006, 0.08, Math.PI - 0.08);
      } else {
        var pan = new T.Vector3().sub(camera.position).setLength(0.02 * (sph.radius / 8));
        var right = new T.Vector3().crossVectors(camera.up, camera.getWorldDirection(new T.Vector3())).normalize();
        panOffset.addScaledVector(right, dx * pan.length() * 0.5);
        panOffset.addScaledVector(new T.Vector3(0, 1, 0), dy * pan.length() * 0.5);
      }
      updateCam();
    });
    dom.addEventListener("pointerup", function (e) { dragging = 0; try { dom.releasePointerCapture(e.pointerId); } catch (err) {} });
    dom.addEventListener("wheel", function (e) {
      e.preventDefault();
      sph.radius = MVU.clamp(sph.radius * (1 + Math.sign(e.deltaY) * 0.09), minR, maxR);
      updateCam();
    }, { passive: false });
    dom.addEventListener("touchmove", function (e) {
      if (e.touches.length === 2) {
        e.preventDefault();
        var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinchD) sph.radius = MVU.clamp(sph.radius * (pinchD / d), minR, maxR);
        pinchD = d;
      }
    }, { passive: false });
    dom.addEventListener("touchend", function () { pinchD = 0; });

    /* ---- helpers ---- */
    var api = {
      scene: scene, camera: camera, renderer: renderer, stage: stage, THREE: T,
      target: homeCam.target,
      dispose: function () {
        running = false;
        ro.disconnect();
        renderer.dispose();
        if (stage.parentNode) stage.parentNode.removeChild(stage);
      },
      resetView: function () {
        sph = new T.Spherical().setFromVector3(new T.Vector3(homeCam.pos[0], homeCam.pos[1], homeCam.pos[2]).sub(new T.Vector3().fromArray(homeCam.target)));
        panOffset.set(0, 0, 0);
        updateCam();
        resetUser && resetUser();
      },
      onReset: function (fn) { resetUser = fn; },
      onFrame: function (fn) { frameFns.push(fn); },
      grid: function (size, divisions) {
        var g = new T.GridHelper(size || 8, divisions || 16, 0x3a5aa0, 0x223452);
        g.material.transparent = true; g.material.opacity = 0.5;
        scene.add(g);
        return g;
      },
      axesLines: function (len, colors) {
        len = len || 3;
        var cols = colors || [0xe0635e, 0x58b98c, 0xa8a49b]; // x red, y green, z cyan
        var g = new T.Group();
        [[len, 0, 0], [0, len, 0], [0, 0, len]].forEach(function (p, i) {
          var geo = new T.BufferGeometry().setFromPoints([new T.Vector3(-p[0], -p[1], -p[2]), new T.Vector3(p[0], p[1], p[2])]);
          g.add(new T.Line(geo, new T.LineBasicMaterial({ color: cols[i], transparent: true, opacity: 0.75 })));
        });
        scene.add(g);
        return g;
      },
      /** arrow (THREE.ArrowHelper) */
      arrow: function (dir, origin, length, color, headW) {
        var a = new T.ArrowHelper(
          new T.Vector3().fromArray(dir).normalize(),
          new T.Vector3().fromArray(origin || [0, 0, 0]),
          length || 2, color || 0xd4af37, (headW || 0.28), (headW || 0.28) * 0.6);
        scene.add(a);
        return a;
      },
      /** text label sprite */
      label: function (text, pos, color, scale) {
        var c = document.createElement("canvas");
        var ctx2 = c.getContext("2d");
        var fs = 42;
        ctx2.font = "700 " + fs + "px Segoe UI, sans-serif";
        var wpx = Math.ceil(ctx2.measureText(text).width) + 18;
        c.width = wpx; c.height = fs + 16;
        ctx2 = c.getContext("2d");
        ctx2.font = "700 " + fs + "px Segoe UI, sans-serif";
        ctx2.fillStyle = color || "#b5b1a8";
        ctx2.textBaseline = "middle";
        ctx2.fillText(text, 9, c.height / 2);
        var tex = new T.CanvasTexture(c);
        tex.minFilter = T.LinearFilter;
        var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        sp.scale.set((scale || 0.011) * c.width, (scale || 0.011) * c.height, 1);
        sp.position.fromArray(pos || [0, 0, 0]);
        scene.add(sp);
        return sp;
      },
      /** parametric surface mesh: f(u,v)->[x,y,z], u,v in [a,b] */
      surface: function (f, uR, vR, segsU, segsV, color, opacity) {
        var geo = new T.ParametricGeometry(function (u, v, target) {
          var p = f(uR[0] + u * (uR[1] - uR[0]), vR[0] + v * (vR[1] - vR[0]));
          target.set(p[0], p[1], p[2]);
        }, segsU || 48, segsV || 48);
        var mat = new T.MeshPhongMaterial({
          color: color || 0xd4af37, side: T.DoubleSide,
          transparent: true, opacity: opacity === undefined ? 0.85 : opacity,
          shininess: 36, flatShading: false
        });
        var mesh = new T.Mesh(geo, mat);
        scene.add(mesh);
        return mesh;
      },
      /** line strip through points array [[x,y,z],...] */
      polyline: function (pts, color, opacity) {
        var geo = new T.BufferGeometry().setFromPoints(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
        var ln = new T.Line(geo, new T.LineBasicMaterial({ color: color || 0xa8a49b, transparent: true, opacity: opacity === undefined ? 1 : opacity }));
        scene.add(ln);
        return ln;
      },
      /** small sphere marker */
      ball: function (pos, color, r) {
        var m = new T.Mesh(new T.SphereGeometry(r || 0.09, 18, 18), new T.MeshPhongMaterial({ color: color || 0xa8a49b, emissive: color || 0xa8a49b, emissiveIntensity: 0.35 }));
        m.position.fromArray(pos || [0, 0, 0]);
        scene.add(m);
        return m;
      },
      /** point cloud */
      cloud: function (positions, color, size) {
        var geo = new T.BufferGeometry();
        var arr = new Float32Array(positions.length * 3);
        positions.forEach(function (p, i) { arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; });
        geo.setAttribute("position", new T.BufferAttribute(arr, 3));
        var pts = new T.Points(geo, new T.PointsMaterial({ color: color || 0xe8c96a, size: size || 0.07, transparent: true, opacity: 0.9 }));
        scene.add(pts);
        return pts;
      },
      /** 2D rectangle mesh lying in a plane (for regions) */
      plane: function (w, h, color, opacity, pos, rot) {
        var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity === undefined ? 0.25 : opacity, side: T.DoubleSide }));
        if (pos) m.position.fromArray(pos);
        if (rot) m.rotation.fromArray(rot);
        scene.add(m);
        return m;
      },
      clearUser: function () {
        var keep = [lights[0], lights[1], lights[2]];
        for (var i = scene.children.length - 1; i >= 0; i--) {
          if (keep.indexOf(scene.children[i]) < 0) scene.remove(scene.children[i]);
        }
        resetUser = null;
      }
    };

    var frameFns = [];
    var resetUser = null;
    var running = true;
    var ro = new ResizeObserver(function () {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (w && h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    });
    ro.observe(stage);

    function loop() {
      if (!running) return;
      requestAnimationFrame(loop);
      frameFns.forEach(function (f) { f(api); });
      renderer.render(scene, camera);
    }
    updateCam();
    loop();
    return api;
  }

  /* =================== registry & loader =================== */
  var registry = {};

  var MathVerseViz = {
    register: function (name, factory) { registry[name] = factory; },
    has: function (name) { return !!registry[name]; },
    get: function (name) { return registry[name] || null; },
    /** find [data-viz] nodes inside root and mount factories */
    mount: function (root) {
      root = root || document;
      MVU.qsa("[data-viz]", root).forEach(function (host) {
        if (host.__mounted) return;
        var name = host.getAttribute("data-viz");
        var params = {};
        var raw = host.getAttribute("data-params");
        if (raw) { try { params = JSON.parse(raw); } catch (e) {} }
        var f = registry[name];
        if (!f) {
          host.innerHTML = '<div class="callout warn"><div class="co-title">Visualization unavailable</div>Module "' + MVU.esc(name) + '" could not be loaded.</div>';
          return;
        }
        host.__mounted = true;
        try { f(host, params); }
        catch (e) {
          host.innerHTML = '<div class="callout danger"><div class="co-title">Visualization error</div>' + MVU.esc(e.message) + "</div>";
          if (window.console) console.error("MathVerse viz error [" + name + "]:", e);
        }
      });
    }
  };

  window.MVUI = MVUI;
  window.MV2D = MV2D;
  window.MVChart = MVChart;
  window.MV3D = MV3D;
  window.MathVerseViz = MathVerseViz;
})();
