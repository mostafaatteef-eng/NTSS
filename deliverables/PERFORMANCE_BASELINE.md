# Performance baseline

All numbers below come from `scripts/perf-baseline.cjs` running in headless Chromium
(Playwright), viewport 412×915, page served from a local static server, `waitUntil: load`
plus a 3.5 s settle. LCP and CLS are lab measurements from the page itself, not field data.

## Before

| Metric | Value |
|---|---:|
| Network requests (first load) | 54 |
| Transferred | 967 KB |
| JavaScript | 782 KB |
| CSS | 85 KB |
| Fonts | 63 KB |
| Document | 35 KB |
| DOM nodes | 148 |
| LCP | 392 ms |
| CLS | 0.21 |
| Long tasks | 2 (128 ms total, longest 68 ms) |
| JS heap, landing page | 9.5 MB, unchanged after 3 reloads |

The single heaviest file was `ai-explain.js` at 242 KB — the explanation text of all 54
lessons, downloaded on the landing page before any lesson was opened.

## Changes

1. `ai-explain.js` left the landing page and now loads when a lesson asks for its
   explanation (`lazy-features.js` → `ensureExplain`, `lesson-explain.js` fills the panel
   when the file arrives). The panel reserves its place and fills in, so no wrong
   "under preparation" notice appears for a lesson that does have content.
2. Layout shift: `main#app` reserves the first screen height, and the logo carries its
   intrinsic `width`/`height`, so late content and the late image no longer move the
   footer and navigation.
3. `question-bank-audit.js` (63 KB) is a teacher review engine. It left the landing page
   and downloads the first time the teacher review screen opens; the screen shows a
   reserved block until it arrives.

## After

Step one (lazy explanation data, layout stability), three runs:

| Metric | Run 1 | Run 2 | Run 3 |
|---|---:|---:|---:|
| Requests | 53 | 53 | 53 |
| Transferred | 725 KB | 725 KB | 725 KB |
| LCP | 384 ms | 404 ms | 380 ms |
| CLS | 0.043 | 0.023 | 0.043 |
| Long tasks | 1 (65 ms) | 1 (107 ms) | 1 (67 ms) |
| JS heap | 9.5 MB | 9.5 MB | 9.5 MB |

Step two (teacher review engine on demand):

| Metric | Value |
|---|---:|
| Requests | 52 |
| Transferred | 662 KB |
| JavaScript | 478 KB |
| LCP | 384 ms |
| CLS | 0.043 |
| Page errors | 0 |

Against the baseline: transfer down 31.5% (967 -> 662 KB), JavaScript down 39%
(782 -> 478 KB), CLS 0.21 -> 0.043 (inside the <= 0.1 target), LCP unchanged at about 0.39 s.

## Verified after the change

- The explain panel end to end in the browser: `NTSS_EXPLAIN` absent at load, the panel
  returns a placeholder, the file downloads on demand (54 records), the placeholder is
  replaced with the real panel, no page errors, no failed requests.
- The teacher review engine: absent at load, `NTSS_LAZY.ensureAudit()` brings it in, and
  `audit('ai',1,0,0)` then returns a bank with no page errors.
- `scripts/performance-qa.mjs` (37 non-blocking scripts, sixteen lazy modules, progressive cache),
  `all-lessons-qa.mjs`, `assessment-qa.mjs`, `assessment-grader-qa.mjs`,
  `data-analysis-qa.mjs`, `visual-engine-tests.cjs` (123 passed).

## Lesson rendering (scripted click-through)

| Metric | Value |
|---|---:|
| Time from clicking a lesson to its content | 146–153 ms |
| DOM nodes on the lesson screen | 236 |
| Long tasks during the transition | one, 67 ms |
| Explanation data | loaded on demand during the open, present by the time the panel renders |

`scripts/perf-baseline.cjs` now performs this click-through on every run, so the figure is
reproducible rather than a one-off.

## Three profiles, same build

`--profile=mobile` (412×915), `--profile=desktop` (1366×768) and `--profile=slow`
(412×915, Fast 3G and a 4× slower CPU).

| Profile | Requests | Transferred | LCP | CLS | Blocking | Lesson opens |
|---|---:|---:|---:|---:|---:|---:|
| mobile | 52 | 662 KB | 360 ms | 0.023 | 91 ms | 151 ms |
| desktop | 52 | 662 KB | 408 ms | 0.054 | 83 ms | 140 ms |
| slow | 52 | 662 KB | 3884 ms | 0.023 | 345 ms | 299 ms |

CLS is inside the 0.1 target on all three. LCP is inside the 2.5 s target on mobile and
desktop but **not** on the throttled profile: 3.9 s on Fast 3G with a 4× slower CPU. That
is the honest gap left in this phase, and it is why the remaining CSS and `app-main.js`
weight matters.

## Step three: the lesson stack loads on demand

The assessment and practice modules (question factory, practice workshop, unified practice,
mastery, mistake review, applied missions, session guides, gamified questions, mini games,
labs, puzzles and the rest) no longer load with the landing page. They download the first
time a lesson opens, behind the same loading card the subject modules already used.

| Profile | Requests | Transferred | LCP | CLS | Lesson opens |
|---|---:|---:|---:|---:|---:|
| mobile | 27 | 370 KB | 300 ms | 0.023 | 238 ms |
| desktop | 27 | 370 KB | 160-300 ms | 0.054 | 256 ms |
| slow (Fast 3G, 4x CPU) | 27 | 370 KB | 2336 ms | 0.023 | 494 ms |

Against the original baseline: requests 54 -> 27, transfer 967 -> 370 KB (-62%),
JavaScript 782 -> 173 KB, LCP 392 -> 300 ms on mobile and 3884 -> 2336 ms on the throttled
profile (now inside the 2.5 s target), CLS 0.21 -> 0.023.

A click-through of all nine subject screens (AI, data analysis, mathematics, English,
Arabic, civics, German, business English, physics) opens a lesson with content in 104-211 ms
and zero page errors.

## Not measured yet

- Simulation performance (physics sliders, SQL/Python labs).
- A 26-file deferred stack means the first lesson open waits for those downloads; the
  measured cost on the throttled profile is 494 ms, and the loading card covers it.
- Field INP and real school-device memory (no real-user data).
- Desktop viewport and a throttled mobile profile (CPU 4× slow, Fast 3G).
- Lighthouse scores (Lighthouse is not installed in this environment).
- Field INP: there is no real-user data, so INP is not claimed.

## Next candidates, in order of size

- 11 stylesheets, 85 KB, all render-blocking; several belong to screens the landing page never shows.
- `session-guides.js` 41 KB and `applied-missions.js` 30 KB load before any lesson opens.
- `app-main.js` 80 KB is the largest remaining script; splitting it by screen is a bigger job.


---
Source: `docs/PERFORMANCE_PHASE08.md`
