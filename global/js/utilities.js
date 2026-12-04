/* ============================================================
   MathVerse — utilities.js
   DOM helpers, math rendering, escaping, formatting, misc.
   ============================================================ */
(function () {
  "use strict";

  var MVU = {
    /* ---- DOM ---- */
    el: function (tag, cls, html) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html !== undefined) e.innerHTML = html;
      return e;
    },
    qs: function (sel, root) { return (root || document).querySelector(sel); },
    qsa: function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); },

    esc: function (s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },

    fmt: function (n, dec) {
      if (typeof n !== "number" || !isFinite(n)) return String(n);
      if (dec === undefined) dec = 2;
      var v = Math.abs(n) < 1e-12 ? 0 : n;
      return Number(v.toFixed(dec)).toString();
    },

    clamp: function (v, a, b) { return Math.min(b, Math.max(a, v)); },
    lerp: function (a, b, t) { return a + (b - a) * t; },

    /* ---- deterministic RNG for stable visualizations ---- */
    mulberry32: function (seed) {
      var a = seed >>> 0;
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },

    /* ---- colors ---- */
    hexToRgb: function (hex) {
      var h = hex.replace("#", "");
      if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    rgba: function (hex, a) {
      var c = MVU.hexToRgb(hex);
      return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
    },


    /* ---- <option> text cannot hold rendered math: convert simple LaTeX to Unicode ---- */
    latexToText: function (s) {
      var M = { lnot: "¬", land: "∧", lor: "∨", rightarrow: "→", leftrightarrow: "↔", Rightarrow: "⇒", Leftrightarrow: "⇔", times: "×", cup: "∪", cap: "∩", le: "≤", leq: "≤", ge: "≥", geq: "≥", neq: "≠", gamma: "γ", eta: "η", lambda: "λ", mu: "μ", sigma: "σ", theta: "θ", pi: "π", alpha: "α", beta: "β", cdot: "·", infty: "∞", in: "∈", subseteq: "⊆", subset: "⊂", forall: "∀", exists: "∃", sum: "Σ", prod: "Π", sqrt: "√", mid: "|", emptyset: "∅", approx: "≈", oplus: "⊕", text: "", mathbb: "", vec: "", sin: "sin", cos: "cos", log: "log", ln: "ln", exp: "exp" };
      var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "n": "ⁿ", "+": "⁺", "-": "⁻", "c": "ᶜ", "T": "ᵀ" };
      var SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", "=": "₌", "n": "ₙ", "i": "ᵢ", "k": "ₖ", "j": "ⱼ" };
      function map(str, tbl) { return str.split("").map(function (c) { return tbl[c] || c; }).join(""); }
      return String(s)
        .replace(/\\\(|\\\)/g, "")
        .replace(/\\,|\\;|\\ /g, " ")
        .replace(/\\([A-Za-z]+)/g, function (m, n) { return M.hasOwnProperty(n) ? M[n] : n; })
        .replace(/\^\{([^}]*)\}/g, function (m, a) { return map(a, SUP); })
        .replace(/\^(.)/g, function (m, a) { return map(a, SUP); })
        .replace(/_\{([^}]*)\}/g, function (m, a) { return map(a, SUB); })
        .replace(/_(.)/g, function (m, a) { return map(a, SUB); })
        .replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
    },
    fixOptions: function (root) {
      var r = root || document.body, list = [];
      if (r.tagName === "OPTION") list.push(r);
      if (r.querySelectorAll) Array.prototype.push.apply(list, r.querySelectorAll("option"));
      list.forEach(function (o) { if (o.textContent.indexOf("\\(") > -1) o.textContent = window.MVU.latexToText(o.textContent); });
    },
    /* ---- KaTeX rendering over a container ---- */
    renderMath: function (root) {
      try { window.MVU.fixOptions(root); } catch (e) {}
      if (window.renderMathInElement) {
        try {
          window.renderMathInElement(root || document.body, {
            delimiters: [
              { left: "$$", right: "$$", display: true },
              { left: "\\[", right: "\\]", display: true },
              { left: "\\(", right: "\\)", display: false }
            ],
            throwOnError: false,
            ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"]
          });
        } catch (e) { /* math lib missing — formulas show as source text */ }
      }
    },

    /* ---- scroll reveal ---- */
    reveal: function (root) {
      var els = MVU.qsa(".reveal", root || document);
      if (!("IntersectionObserver" in window)) {
        els.forEach(function (e) { e.classList.add("vis"); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("vis"); io.unobserve(en.target); }
        });
      }, { threshold: 0.08 });
      els.forEach(function (e) { io.observe(e); });
    },

    /* ---- number parse tolerant of comma decimal ---- */
    num: function (v) {
      var n = parseFloat(String(v).replace(",", "."));
      return isNaN(n) ? NaN : n;
    },

    /* ---- tiny icon set (inline SVG, stroke style) ---- */
    icon: function (name, size) {
      var s = size || 18;
      var paths = {
        search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
        home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
        book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H19"/>',
        star: '<path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.6l6.5-.9z"/>',
        check: '<path d="M4 12.5l5 5L20 6.5"/>',
        x: '<path d="M5 5l14 14M19 5L5 19"/>',
        sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.5 4.5l1.8 1.8M17.7 17.7l1.8 1.8M19.5 4.5l-1.8 1.8M6.3 17.7l-1.8 1.8"/>',
        moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        chevron: '<path d="M9 5l7 7-7 7"/>',
        brain: '<path d="M9.5 3a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.6A3.2 3.2 0 0 0 7 17.5c.4 1.8 1.9 3.5 3.5 3.5s2-1 2-2V5.5A2.5 2.5 0 0 0 9.5 3z"/><path d="M14.5 3a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.6A3.2 3.2 0 0 1 17 17.5c-.4 1.8-1.9 3.5-3.5 3.5"/>',
        spark: '<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/>',
        target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
        refresh: '<path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 5v6h-6"/>',
        play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
        note: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
        arrowL: '<path d="M15 5l-7 7 7 7"/>',
        arrowR: '<path d="M9 5l7 7-7 7"/>',
        layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
        graph: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M7 7.5l3.5 9M17 7.5l-3.5 9M7.5 6h9"/>',
        cube: '<path d="M12 2.8l8.5 5v8.4l-8.5 5-8.5-5V7.8z"/><path d="M12 11.5l8.5-4.7M12 11.5L3.5 6.8M12 11.5v9.7"/>',
        dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="8.5" cy="8.5" r="1.3"/><circle cx="15.5" cy="8.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="8.5" cy="15.5" r="1.3"/><circle cx="15.5" cy="15.5" r="1.3"/>',
        bell: '<path d="M3 9.5a9 9 0 0 1 18 0c0 6 2 7.5 2 7.5H1s2-1.5 2-7.5z" transform="scale(0.85) translate(2 1)"/><path d="M10 20a2.4 2.4 0 0 0 4 0"/>',
        chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8M20 16v-3" transform="translate(-1 0)"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
        warn: '<path d="M12 3L2 20h20z"/><path d="M12 10v5M12 17.5v.5"/>',
        calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 7h6M9 12h.5M12 12h.5M15 12h.5M9 16h.5M12 16h.5M15 16h.5"/>',
        zap: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
        orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-24 12 12)"/>',
        tree: '<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="17" r="2.2"/><circle cx="18" cy="17" r="2.2"/><path d="M11 7l-4 8M13 7l4 8"/>',
        wave: '<path d="M2 12c2.5 0 2.5-6 5-6s2.5 12 5 12 2.5-12 5-12 2.5 6 5 6"/>',
        bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>'
      };
      return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || "") + "</svg>";
    },

    /* ---- debounce ---- */
    debounce: function (fn, ms) {
      var t;
      return function () {
        var args = arguments, self = this;
        clearTimeout(t);
        t = setTimeout(function () { fn.apply(self, args); }, ms);
      };
    },

    /* ---- fraction / percent ---- */
    pct: function (a, b) { return b > 0 ? Math.round((a / b) * 100) : 0; },

    /* ---- topic accent colors (single source used by JS theming) ---- */
    topicColors: {
      "01": "#e2c25c", "02": "#d9b94e", "03": "#e8c96a", "04": "#d4af37",
      "05": "#c9a53a", "06": "#dfc167", "07": "#d0ab42", "08": "#e6cd7f", "09": "#cba945"
    }
  };

  window.MVU = MVU;
})();

/* ---- Auto-render math in dynamically inserted content (viz captions, readouts) ----
   Visualizations insert text such as "\(a\) parts of \(u\)" after the page-level KaTeX pass,
   so a lightweight observer renders any newly added node that still contains raw delimiters. */
(function () {
  if (!window.MutationObserver || !window.MVU) return;
  var pending = [], timer = null;
  function needsMath(s) { return s && (s.indexOf("\\(") > -1 || s.indexOf("$$") > -1); }
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        var el = n.nodeType === 1 ? n : n.parentElement;
        if (!el || (el.closest && el.closest(".katex, script, style, textarea"))) return;
        if (needsMath(el.textContent) && pending.indexOf(el) === -1) pending.push(el);
      });
    });
    if (!pending.length) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var list = pending; pending = [];
      list.forEach(function (el) { if (document.body.contains(el) && needsMath(el.textContent)) window.MVU.renderMath(el); });
    }, 60);
  }).observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
