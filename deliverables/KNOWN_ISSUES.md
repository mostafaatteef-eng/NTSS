# Known issues

Open, with the reason each one is open.

| Issue | Where | Why open |
|---|---|---|
| One Arabic item (`ar:3:0:5#3`) explains the pillars of friendship instead of why betrayal weakens it | Arabic bank, grade 3, unit 0, lesson 5 | Needs a wording decision from the user |
| Error-cause classification (unit, sign, arithmetic, misconception) not shown after a wrong answer | practice screens | Needs approval for new student-facing wording |
| Academic review of all banks | every subject | Official sources were not supplied |
| No visual regression baseline | whole site | Not built yet; see VISUAL_REGRESSION_REPORT.md |
| `frame-ancestors` cannot be set | hosting | Meta CSP cannot set it and GitHub Pages sends no headers |
| Pyodide and sql.js come from a CDN | code labs | Self-hosting is a size decision |
| Simulation run and reset not automated | lessons | Scene-by-scene automation not built yet |
| Field INP unmeasured | performance | No real-user data |