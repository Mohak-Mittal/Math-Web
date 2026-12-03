/* ============================================================
   MathVerse — theme.js
   Dark (default) / light theme switching, persisted locally.
   ============================================================ */
(function () {
  "use strict";

  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.innerHTML = window.MVU.icon(theme === "dark" ? "sun" : "moon");
    // notify canvases to repaint (Chart.js colors etc.)
    window.dispatchEvent(new CustomEvent("mv-theme", { detail: { theme: theme } }));
  }

  function init() {
    apply(window.MVStorage.getTheme() || "dark");
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
        var next = cur === "dark" ? "light" : "dark";
        window.MVStorage.setTheme(next);
        apply(next);
      });
    }
  }

  window.MVTheme = { init: init, apply: apply };
})();
