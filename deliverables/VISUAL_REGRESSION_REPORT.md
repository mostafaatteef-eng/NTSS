# Visual regression report

Status: **no baseline exists**.

There is no stored screenshot set, so a styling change outside the audited screens would not be caught automatically.

What does exist:

- `scripts/responsive-audit.cjs` measures nine widths and fails on horizontal overflow, text under 11px or a control under 24px.
- `scripts/visual-engine-tests.cjs` asserts 123 properties of the visual engines.
- Phase 08 and 09 screenshots were inspected by eye during those phases but were not stored as a baseline.

Next step: capture the landing page, one lesson per subject and the practice screen at 390px and 1280px, store them under `visual-baseline/`, and diff on every run.