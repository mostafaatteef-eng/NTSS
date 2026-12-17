# Simulation validation report

Simulation and lab modules in the repository:

- `advanced-labs.js` (7135 bytes)
- `case-labs.js` (7040 bytes)
- `coding-labs.js` (7950 bytes)
- `experiments.js` (12173 bytes)
- `lab-specialists.js` (4450 bytes)
- `lab-studio.js` (22726 bytes)
- `physics-special-sims.js` (11240 bytes)
- `physics-visual-lab.js` (4181 bytes)
- `python-lab-worker.js` (3254 bytes)
- `scenario-labs.js` (4845 bytes)
- `sql-lab-worker.js` (2891 bytes)
- `visual-playground.js` (8233 bytes)

## What is verified

- Every lesson builds its interaction set: `scripts/all-lessons-qa.mjs` and `scripts/visual-engine-tests.cjs` (123 assertions).
- The physics practice engine prints the formula it used, and the audit recomputes it: 2,451 items verified against their own printed working, 0 contradictions.
- The Python and SQL labs are graded by independent tests inside a worker: `scripts/assessment-grader-qa.mjs`.

## Not verified

- Each simulation run in the browser with its values changed and reset, scene by scene.
- Physical correctness of the simplified models; the page itself says they are illustrative.