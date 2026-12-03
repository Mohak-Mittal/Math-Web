/* ============================================================
   MathVerse — progress.js
   Reads LocalStorage + curriculum manifest and computes all
   progress/statistics shown across the site. Completion is
   truthful: a concept counts ONLY when every mastery checklist
   item is checked by the learner.
   ============================================================ */
(function () {
  "use strict";

  function allConcepts() {
    var out = [];
    var C = window.CURRICULUM || { topics: [] };
    C.topics.forEach(function (t) {
      (t.concepts || []).forEach(function (c) {
        out.push({ key: c.key, topicId: t.id, topicTitle: t.title, title: c.title, n: c.n, checklistLen: (c.checklist || []).length });
      });
    });
    return out;
  }

  window.MVProgress = {
    concepts: allConcepts,

    /* a concept is complete only when its whole checklist is checked */
    isComplete: function (key) { return window.MVStorage.isComplete(key); },

    isStarted: function (key) {
      var r = window.MVStorage.rec(key);
      return (r && ((r.checklist || []).some(Boolean) || (r.quizAttempts || 0) > 0 || (r.visits || 0) > 0));
    },

    topicStats: function (topicId) {
      var topics = (window.CURRICULUM && window.CURRICULUM.topics) || [];
      var t = null;
      for (var i = 0; i < topics.length; i++) if (topics[i].id === topicId) t = topics[i];
      if (!t) return { total: 0, done: 0, started: 0, pct: 0, quizAvg: 0, quizTaken: 0 };
      var done = 0, started = 0, quizSum = 0, quizTaken = 0;
      (t.concepts || []).forEach(function (c) {
        if (window.MVStorage.isComplete(c.key)) done++;
        else if (MVProgress.isStarted(c.key)) started++;
        var r = window.MVStorage.rec(c.key);
        if ((r.quizAttempts || 0) > 0) { quizTaken++; quizSum += r.quizBest || 0; }
      });
      var total = (t.concepts || []).length;
      return {
        total: total, done: done, started: started,
        pct: window.MVU.pct(done, total),
        quizAvg: quizTaken ? Math.round(quizSum / quizTaken) : 0,
        quizTaken: quizTaken
      };
    },

    overall: function () {
      var cs = MVProgress.concepts();
      var done = 0, started = 0, quizTaken = 0, quizSum = 0, notes = 0, visits = 0;
      var s = window.MVStorage.get();
      cs.forEach(function (c) {
        var r = s.concepts[c.key];
        if (window.MVStorage.isComplete(c.key)) done++;
        else if (MVProgress.isStarted(c.key)) started++;
        if (r) {
          if ((r.quizAttempts || 0) > 0) { quizTaken++; quizSum += r.quizBest || 0; }
          if (r.notes && r.notes.trim().length > 0) notes++;
          visits += r.visits || 0;
        }
      });
      // study streak: consecutive days ending today or yesterday
      var days = (s.studyDays || []).slice().sort();
      var streak = 0;
      var d = new Date();
      function iso(dt) {
        return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
      }
      if (days.indexOf(iso(d)) < 0) d.setDate(d.getDate() - 1);
      while (days.indexOf(iso(d)) >= 0) { streak++; d.setDate(d.getDate() - 1); }
      return {
        total: cs.length, done: done, started: started,
        pct: window.MVU.pct(done, cs.length),
        quizTaken: quizTaken,
        quizAvg: quizTaken ? Math.round(quizSum / quizTaken) : 0,
        notes: notes, visits: visits,
        streak: streak,
        bookmarks: (s.bookmarks || []).length
      };
    },

    /* continue-learning target: last visited concept that is not yet complete */
    continueTarget: function () {
      var s = window.MVStorage.get();
      var keys = [];
      if (s.lastConcept) keys.push(s.lastConcept);
      (s.recent || []).forEach(function (k) { keys.push(k); });
      for (var i = 0; i < keys.length; i++) {
        if (!MVProgress.isComplete(keys[i])) return keys[i];
      }
      // fallback: first incomplete concept in curriculum order
      var cs = MVProgress.concepts();
      for (var j = 0; j < cs.length; j++) if (!MVProgress.isComplete(cs[j].key)) return cs[j].key;
      return null;
    },

    lookup: function (key) {
      var cs = MVProgress.concepts();
      for (var i = 0; i < cs.length; i++) if (cs[i].key === key) return cs[i];
      return null;
    }
  };
})();
