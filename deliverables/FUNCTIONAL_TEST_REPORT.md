# Functional test report

Produced by `node scripts/qa-run-all.cjs` on this build. Browser suites are added with `--with-browser`.

```
suite                         exit   ms  what
all-lessons-qa.mjs               0   199  every lesson builds a 50-item assessment
assessment-qa.mjs                0   142  question contract, layouts, coding, resume
assessment-grader-qa.mjs         0    34  independent code grading
data-analysis-qa.mjs             0   101  data-analysis lessons and answers
certificate-coverage-qa.mjs      0    62  completion and certificate paths
performance-qa.mjs               0    32  loading architecture
curriculum-coverage.mjs          0    41  curriculum coverage map
security-qa.cjs                  0    61  CSP, secrets, workers, storage
visual-engine-tests.cjs          0   136  visual engine unit tests
question-bank-qa.cjs             0   691  question bank structure

10 suites, 0 failing
```

All static suites exit zero. `question-bank-qa` still reports one item for review: the Arabic item `ar:3:0:5#3` explains the pillars of friendship rather than why betrayal weakens it. That wording is a content decision, not a structural defect, so it does not fail the build.