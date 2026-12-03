/* ============================================================
   MathVerse — storage.js
   Single LocalStorage state container with safe JSON access.
   Schema (key: mv.state.v1):
   {
     theme: "dark" | "light",
     concepts: { "<topic>/<slug>": {
        checklist: [bool,...],   // mastery checklist states
        quizBest: number,        // best score 0-100
        quizAttempts: number,
        notes: string,
        visits: number,
        last: timestamp
     }},
     bookmarks: ["<topic>/<slug>", ...],
     recent: ["<topic>/<slug>", ...],      // most recent first, max 8
     lastConcept: "<topic>/<slug>" | null,
     studyDays: ["YYYY-MM-DD", ...]
   }
   ============================================================ */
(function () {
  "use strict";

  var KEY = "mv.state.v1";

  function defaultState() {
    return { theme: "dark", concepts: {}, bookmarks: [], recent: [], lastConcept: null, studyDays: [] };
  }

  var cache = null;

  function load() {
    if (cache) return cache;
    try {
      var raw = window.localStorage.getItem(KEY);
      cache = raw ? Object.assign(defaultState(), JSON.parse(raw)) : defaultState();
      if (!cache.concepts) cache.concepts = {};
    } catch (e) {
      cache = defaultState();
    }
    return cache;
  }

  function save() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(cache));
    } catch (e) {
      /* storage unavailable (private mode) — app still works, nothing persists */
    }
  }

  function conceptRec(key) {
    var s = load();
    if (!s.concepts[key]) {
      s.concepts[key] = { checklist: [], quizBest: 0, quizAttempts: 0, notes: "", visits: 0, last: 0 };
    }
    return s.concepts[key];
  }

  var MVStorage = {
    get: function () { return load(); },
    save: save,

    /* ---- concept records ---- */
    rec: conceptRec,
    updateRec: function (key, patch) {
      var r = conceptRec(key);
      Object.assign(r, patch);
      r.last = Date.now();
      save();
      return r;
    },
    getNotes: function (key) { return conceptRec(key).notes || ""; },
    setNotes: function (key, text) { conceptRec(key).notes = text; save(); },

    /* ---- checklist / completion ---- */
    getChecklist: function (key) { return conceptRec(key).checklist || []; },
    setChecklist: function (key, arr) { conceptRec(key).checklist = arr; save(); },
    isComplete: function (key) {
      var r = conceptRec(key);
      if (!r.checklist || r.checklist.length === 0) return false;
      return r.checklist.every(Boolean);
    },

    /* ---- quiz ---- */
    recordQuiz: function (key, score) {
      var r = conceptRec(key);
      r.quizAttempts = (r.quizAttempts || 0) + 1;
      if (score > (r.quizBest || 0)) r.quizBest = score;
      save();
      return r;
    },

    /* ---- visits / recency ---- */
    trackVisit: function (key) {
      var s = load();
      var r = conceptRec(key);
      r.visits = (r.visits || 0) + 1;
      r.last = Date.now();
      s.lastConcept = key;
      var i = s.recent.indexOf(key);
      if (i >= 0) s.recent.splice(i, 1);
      s.recent.unshift(key);
      if (s.recent.length > 8) s.recent.length = 8;
      var today = new Date();
      var d = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
      if (s.studyDays.indexOf(d) < 0) s.studyDays.push(d);
      if (s.studyDays.length > 400) s.studyDays = s.studyDays.slice(-400);
      save();
    },

    /* ---- bookmarks ---- */
    isBookmarked: function (key) { return load().bookmarks.indexOf(key) >= 0; },
    toggleBookmark: function (key) {
      var s = load();
      var i = s.bookmarks.indexOf(key);
      if (i >= 0) s.bookmarks.splice(i, 1); else s.bookmarks.push(key);
      save();
      return i < 0; // returns new state: true = bookmarked
    },

    /* ---- theme ---- */
    getTheme: function () { return load().theme || "dark"; },
    setTheme: function (t) { load().theme = t; save(); },

    /* ---- reset everything ---- */
    resetAll: function () {
      cache = defaultState();
      save();
    }
  };

  window.MVStorage = MVStorage;
})();
