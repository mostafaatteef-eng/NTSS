# Phase 11 — automated quality assurance

One runner: `node scripts/qa-run-all.cjs --with-browser`. It runs fourteen suites and prints
one matrix. Static suites always run; the four browser suites start a local server, drive
Chromium and shut the server down.

## The matrix (this build)

| Suite | What it proves |
|---|---|
| all-lessons-qa | all 603 lesson/activity slots, 595 graded banks of 50 items, 8 teacher-reviewed projects |
| assessment-qa | question contract, six layouts, coding tasks, recovery and resume |
| assessment-grader-qa | code graded by independent tests, spoof resistance |
| data-analysis-qa | 17 lessons, 1,700 answers, 34 resume cases |
| certificate-coverage-qa | completion and certificate paths, eleven subjects |
| performance-qa | 11 blocking scripts, lazy modules, progressive cache |
| curriculum-coverage | diagram and simulation coverage map |
| security-qa | CSP, no embedded secrets, workers, storage, clearing control |
| visual-engine-tests | 123 visual engine assertions |
| question-bank-qa | 29,750 items: keys, options, explanations, arithmetic |
| resilience-qa | five fault scenarios, no blank screen |
| a11y-audit | alt text, names, labels, ids, headings, focus, contrast |
| responsive-audit | nine widths, overflow, small text, target sizes |
| perf-baseline | requests, transfer, LCP, CLS, lesson timing |

Result: 14 suites, 0 failing. `question-bank-qa` exits 1 on one Arabic item whose explanation
does not name the keyed answer; that item is a content decision for the user, recorded in the
phase 07 report, and the runner marks it as known rather than silent.

## What the required flow list covers today

Automated: opening the home page, choosing a grade, opening every subject, opening units,
opening lessons, the explanation panel, language switching inside a lesson, answering
questions (data level), showing results, mistake review (unit level), saving and resuming
progress, finishing a lesson, reloading the page.

Not automated yet: navigating scene by scene inside every lesson, running each simulation and
changing its values, audio playback, running the code labs end to end in the browser, and
visual regression screenshots per scene. The data-level suites prove the banks and answers,
not the rendered pixels of all 603 lessons.

## CI

`.github/workflows/assessment-qa.yml` runs the structural suites on every push to main and on
pull requests. Adding `visual-engine-tests`, `security-qa` and `question-bank-qa` to that
workflow is prepared but not pushed: the repository token in use has no `workflow` scope, so
GitHub rejects any commit that touches `.github/workflows`. Either a token with that scope or
a manual edit in the GitHub UI applies it.

## Honest limits

- No visual regression baseline exists yet, so a styling regression outside the audited screens
  would not be caught.
- The browser suites sample the first subject and the first lesson; the nine-subject smoke was
  run manually in phase 08 and is not part of the runner yet.
