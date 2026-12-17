# Functional test report

Produced by `node scripts/qa-run-all.cjs` on this build. Browser suites are added with `--with-browser`.

```
suite                         exit   ms  what
all-lessons-qa.mjs               0   178  every lesson builds a 50-item assessment
assessment-qa.mjs                0   134  question contract, layouts, coding, resume
assessment-grader-qa.mjs         0    32  independent code grading
data-analysis-qa.mjs             0    94  data-analysis lessons and answers
certificate-coverage-qa.mjs      0    59  completion and certificate paths
performance-qa.mjs               0    35  loading architecture
curriculum-coverage.mjs          0    38  curriculum coverage map
security-qa.cjs                  0    63  CSP, secrets, workers, storage
visual-engine-tests.cjs          0   137  visual engine unit tests
question-bank-qa.cjs             0   684  question bank structure

10 suites, 0 failing
```

All static suites exit zero. `question-bank-qa` still reports one item for review: the Arabic item `ar:3:0:5#3` explains the pillars of friendship rather than why betrayal weakens it. That wording is a content decision, not a structural defect, so it does not fail the build.