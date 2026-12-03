<div align="center">

# MathVerse

**Understand Mathematics. Visualize Everything. Build Intelligence.**

An interactive 3D mathematics lab for **AI, Machine Learning and Data Science**.

![Lessons](https://img.shields.io/badge/lessons-255-d4af37) ![Labs](https://img.shields.io/badge/interactive%20labs-158-d4af37) ![Quiz](https://img.shields.io/badge/quiz%20questions-1%2C020-d4af37) ![Backend](https://img.shields.io/badge/backend-none-2ea44f) ![License](https://img.shields.io/badge/license-MIT-blue)

<img src="assets/screenshots/home.png" alt="MathVerse home page" width="860">

</div>

<table>
<tr>
<td><img src="assets/screenshots/lesson.png" alt="Lesson page"></td>
<td><img src="assets/screenshots/mobile.png" alt="Mobile layout" width="220"></td>
</tr>
</table>

---

A premium, interactive 3D mathematics learning platform preparing learners for
**AI, Machine Learning and Data Science**. Every lesson follows a 12-part
structure (definition → analogy → math → worked examples → mistakes → edge
cases → mastery checklist), includes a 4-question quiz with instant feedback,
and an interactive visualization built with Three.js / canvas / Chart.js.

**No accounts. No installs. No backend.** All progress (completed lessons,
quiz scores, personal notes, bookmarks, streaks) is stored locally in your
browser via LocalStorage.

---

## 🚀 Run it

### Option A — just open it
Extract this project and double-click `index.html`. Everything works offline
(Three.js, KaTeX and Chart.js are vendored inside `global/vendor/`).

### Option B — local server (recommended)
```bash
cd MathVerse
python -m http.server 8000
# open http://localhost:8000
```

### Option C — GitHub Pages (free hosting)
1. Create a GitHub repository (any name, e.g. `mathverse`).
2. Upload **the contents of this folder** (not this README alone — everything:
   `index.html`, `global/`, `topics/`, `curriculum/`, `assets/`, `.nojekyll`)
   to the repository root.
3. Repository **Settings → Pages → Build and deployment → Source:
   "Deploy from a branch"**, Branch: `main`, Folder: `/ (root)` → Save.
4. Your site is live at `https://<your-username>.github.io/<repo>/` within a
   couple of minutes.

> `.nojekyll` is included on purpose — it tells GitHub Pages to serve files
> exactly as they are (no Jekyll processing), which keeps the vendored vendor
> fonts and all relative paths working.

---

## 📚 Curriculum status (Level 01)

| # | Topic | Concepts | Status |
|---|-------|----------|--------|
| 01 | Linear Algebra | 31 lessons + 16 interactive labs | ✅ Live |
| 02 | Calculus & Matrix Calculus | 25 lessons + 12 interactive labs | ✅ Live |
| 03 | Probability Theory | 21 lessons + 9 interactive labs | ✅ Live |
| 04 | Probability Distributions | 25 lessons + 20 interactive labs | ✅ Live |
| 05 | Statistics & Hypothesis Testing | 29 lessons + 20 interactive labs | ✅ Live |
| 06 | Information Theory | 22 lessons + 18 interactive labs | ✅ Live |
| 07 | Optimization Theory | 29 lessons + 20 interactive labs | ✅ Live |
| 08 | Discrete Mathematics & Graph Theory | 33 lessons + 23 interactive labs | ✅ Live |
| 09 | Stochastic Processes & Numerical Methods | 40 lessons + 20 interactive labs | ✅ Live |

**All nine topics are live: 255 lessons, 158 interactive labs, 1,020 quiz
questions** — the full Level 01 curriculum, nothing faked. Completion in
MathVerse is always truthful: a lesson counts as mastered only when *you* check
every item of its mastery checklist.

---

## ✨ Features

- **12-part lesson structure** for every concept, in simple English for
  math-anxious beginners; every formula explained symbol by symbol (KaTeX).
- **Interactive 3D & 2D labs**: orbit/zoom/rotate camera, sliders wired to the
  mathematics, reset buttons, real-time readouts — vectors, matrix
  transformations, Gaussian elimination stepper, eigen-ellipses, SVD stages,
  gradient descent, Riemann sums, Bayes 1000-person grids, LLN/CLT simulators
  and more.
- **Quizzes everywhere**: multiple-choice + numerical questions, immediate
  feedback, full solutions, retry, best-score tracking per concept.
- **Learning dashboard**: overall progress ring, per-topic mastery chart,
  continue-learning, recently studied, bookmarks, notes, day-streak stats.
- **Global search** (press `/`), breadcrumbs, prev/next lesson navigation,
  topic practice hubs, learning roadmap.
- **Fully responsive**: desktop, laptop, tablet, phone. Signature
  **Onyx & Gold** dark theme (black surfaces, warm grey text, gold accents)
  with a light parchment mode.

## 🗂 Project structure

```
MathVerse/
├── index.html                  # homepage (hero, dashboard, roadmap)
├── global/                     # shared css/js + vendored vendor libs
│   ├── css/  variables, global, components, animations, responsive
│   ├── js/   app, navigation, progress, search, storage, theme,
│   │         utilities, quiz, lesson, viz-engine
│   └── vendor/ three.js · Chart.js · KaTeX (+ fonts) — offline ready
├── topics/                     # one folder per subject (see status table)
│   └── 0X-name/
│       ├── index.html          # topic overview + concept navigation
│       ├── style.css / script.js
│       ├── concepts/           # one self-contained lesson per concept
│       ├── visualizations/     # topic-specific interactive modules
│       └── exercises/          # topic practice hub
├── curriculum/                 # curriculum.json (single source of truth)
│                               # + concept-index.json (search index)
└── assets/                     # icons / images / textures / models / fonts
```

## 🤝 Contributing

Issues and pull requests are welcome. Please keep lessons in the 12-part structure, keep every page working offline, and run a quick browser check for console errors before opening a PR.

## 🛠 Tech

HTML5 · CSS3 · Vanilla JavaScript · Three.js (r128) · KaTeX · Chart.js ·
LocalStorage. A small Python generator (not needed at runtime) builds the
topic/lesson pages from `scripts/content/*.py` — the shipped site is 100 %
static.

## 📄 License

MIT — see `LICENSE`.
