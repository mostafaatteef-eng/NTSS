# Phase 12 — quality scoring, evidence first

The brief asks for a 100-point score with evidence for every dimension, and forbids scoring
anything that was not measured. This file scores only what this build can prove and marks the
rest **Not Evaluated** rather than inventing a number.

## Platform score

| Dimension | Weight | Score | Basis |
|---|---:|---:|---|
| Academic Accuracy | 20 | **Not Evaluated** | The official curriculum sources were not supplied; no subject teacher has reviewed the banks |
| Explanation Quality | 20 | **Not Evaluated** | Structure exists (idea, flow, worked example, check); whether the explanations are correct and clear needs a teacher per subject |
| Instructional Design | 12 | 9 | 5-stage path, per-skill mastery map with honest bands, guided mistake review, adaptive ordering, 595 graded banks of 50 |
| Visual Design | 10 | 6 | 123 visual-engine assertions pass and every lesson has scenes; no expert visual review and no screenshot baseline |
| Interactive Learning | 10 | 7 | simulations, labs, mini-games and 29,750 practice items build; scene-by-scene interaction is not automated |
| User Experience | 8 | 6 | nine widths with zero overflow, lesson opens in 104-256 ms, language switch keeps the lesson; no usability testing with students |
| Performance | 8 | 7 | 370 KB and 27 requests, LCP 300 ms mobile and 2336 ms throttled, CLS 0.023; field INP unmeasured |
| Assessment Quality | 5 | 4 | 29,750 items audited: keys valid, no duplicate options, arithmetic consistent; scientific truth of keys not verified |
| Accessibility | 3 | 2 | zero below-24px targets, labels and focus verified; no screen-reader pass, captions unreviewed |
| Security & Privacy | 2 | 2 | strict CSP, no secrets, no accounts, fault scenarios safe |
| Reliability | 2 | 2 | five injected faults, no blank screen |

Measured portion: **45 of 60 points** on the dimensions that could be evidenced, with the
40 points that depend on academic review marked Not Evaluated. No total out of 100 is claimed,
and the term "World-Class" is not used as a certification.

## Per-lesson score

The brief's per-lesson rubric puts 45% of its weight on scientific accuracy and explanation
clarity, both of which need a subject teacher. The measurable part (learning-objective
coverage, visual explanation presence, practical application, assessment alignment, usability)
can be generated per lesson from the same engines the QA suites use; that table is the next
step and is not in this commit.

## Benchmark

A real comparison against reference platforms (Khan Academy, Brilliant, PhET, Duolingo-style
practice) needs the same criteria measured on those products. This build has no such
measurement, so no comparative ranking is claimed here.

## What would move the score

1. Official curriculum sources plus a teacher review per subject: unlocks 40 points.
2. Scene-by-scene interaction automation and a screenshot baseline: raises Visual Design and
   Interactive Learning from partial to evidenced.
3. A student usability session: the only way User Experience moves past 6.
