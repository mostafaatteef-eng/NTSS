# Deployment verification

Nothing was deployed from this branch. `main` is unchanged and the published site still serves its previous build.

## Quality gates before a merge

| Gate | Command | Result on this branch |
|---|---|---|
| JavaScript syntax | `assessment-qa.mjs` | pass |
| Curriculum integrity | `all-lessons-qa.mjs`, `curriculum-coverage.mjs` | pass |
| Missing assets | `BROKEN_LINKS_REPORT.csv` | 0 missing of 91 references |
| Lesson coverage | `all-lessons-qa.mjs` | 603 slots, 595 graded banks |
| Question bank validation | `question-bank-qa.cjs` | 1 known content item |
| Browser smoke | `resilience-qa.cjs` | 5 scenarios, no blank screen |
| Accessibility | `a11y-audit.cjs`, `responsive-audit.cjs` | pass |
| Performance | `perf-baseline.cjs` | pass |
| Security regression | `security-qa.cjs` | pass, 1 header note |

## What a merge would need

1. The user says «ادمج».
2. The pull request summarises the branch and links this file.
3. After a Pages deploy, open the published URL, confirm the version, open a lesson from the live link and confirm no stale cache.
4. Rollback: the previous `main` commit is the revert target; the site is static, so a revert and re-deploy restores it.