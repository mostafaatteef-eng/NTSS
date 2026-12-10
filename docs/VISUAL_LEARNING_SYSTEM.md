# Visual learning system

A scene-based layer that replaces the text-and-chips explanation with a correct visual, one idea
at a time. It is additive: nothing in the existing site was modified, and the old explanation keeps
working as the fallback until the merge is approved.

```
design/tokens.css            colour, type, space, radius, elevation, motion — one source of truth
design/components.css        lesson shell, stage, rail, controls, tables, code panel, gallery
visual-engine/math.js        pure maths + the small SQL subset + the monitoring model (unit-tested)
visual-engine/svg.js         dependency-free SVG builders
visual-engine/core.js        scene runtime: register / mount / pause / destroy, reduced motion
visual-engine/narration.js   browser speech with real word-boundary highlighting
visual-engine/sims/*.js      ten interactive engines
assets/diagrams/*.svg        23 bilingual concept diagrams + manifest.json
visual-lessons/              the five reference lessons (data, shell, page)
scripts/build-diagrams.mjs   regenerates the diagram library
scripts/visual-engine-tests.cjs   52 accuracy and asset checks
scripts/measure-visual-lessons.mjs  before/after performance harness
```

## Design system

`design/tokens.css` holds the school palette exactly as the brand defines it, plus derived steps that
are contrast-checked, a categorical data-viz series that never relies on colour alone, a 4px spacing
scale, one type scale, two elevation levels and motion durations that collapse to 0 under
`prefers-reduced-motion`. No component hard-codes a raw value.

| Group | Tokens |
|---|---|
| Brand | `--c-turquoise #1CA29A`, `--c-teal #116B65`, `--c-gold #FFD700`, `--c-cream #FFEAAF`, `--c-beige #CBC0A3`, `--c-ink #172E2C`, `--c-paper #F5F8F7` |
| Derived neutrals | `--c-ink-2`, `--c-ink-3`, `--c-line`, `--c-line-strong`, `--c-surface`, `--c-surface-2`, `--c-surface-3` |
| Semantic | `--c-positive`, `--c-caution`, `--c-critical` (always paired with a word or a shape) |
| Data series | `--v-1 … --v-6`, `--v-grid`, `--v-axis` |
| Type | Cairo (the two woff2 files the site already ships), system mono for code, `--fs-display … --fs-2xs` |
| Space | `--sp-1 … --sp-11` (4px base, 8px rhythm) |
| Motion | `--d-fast/base/slow/draw`, `--ease-out`, `--ease-inout` |
| Layout | `--lesson-max 1320px`, `--visual-ratio 68%`, `--rail-w 264px`, `--tap 44px` |

Components: `.vl-stage` (the educational visual, 65–75% of the column), `.vl-rail` (short explanation,
one interaction, the "what to notice" card, source), `.vl-controls`, `.vl-readouts`, `.vl-table`,
`.vl-code`, `.vl-legend`, `.vl-progress`, `.vl-tile` for the gallery. Every interactive control is at
least 44px tall; focus rings are 3px teal.

## Scene structure

Every scene is one idea: a short title, one large visual, a caption that changes with the visual, a
short explanation, one interaction, and the next-scene control. The learning sequence the master
prompt asks for maps directly:

| Step | Where it lives |
|---|---|
| See | the stage, first paint, before any text |
| Understand | the caption + "what to notice" card |
| Watch | Step / Play on a trace, or the state change on a control |
| Explore | the slider, chip or toggle inside the stage |
| Apply | the worked example in the same scene (table or numbers on the visual) |
| Remember | the single keyline in the rail |

## Engine contract

`VL.engine.register(id, factory)`; a factory receives `(host, api)` and returns
`{start, pause, step, back, reset, destroy}` (only `destroy` is required). The runtime:

- mounts one scene at a time and destroys the previous one (no leaked timers or observers)
- starts a sim only when it is in the viewport (`IntersectionObserver`, 15% threshold)
- pauses on `visibilitychange` and when the scene scrolls away
- honours `prefers-reduced-motion` (no draw-in animation, no auto-advance)
- stops speech synthesis on scene change

Nothing is a framework: 5 scripts, ~1,400 lines total, no runtime dependency, no build step.

## Diagram library

`assets/diagrams/manifest.json` lists 23 figures with a stable id, title in both languages, domain and
viewBox. Each SVG carries bilingual `<text data-lang="ar|en">` nodes, so the page switches language
with CSS instead of shipping two files. The SVGs are inlined by `fetch` + `DOMParser` (no `<img>`, so
the labels stay selectable and screen-readable) and total 152 KB for all 22.

Ids: computer-systems, cpu-memory, data-flow, binary-representation, variables-memory, functions,
conditionals, loops, oop, data-structures, math-operations, probability, distributions,
vectors-matrices, database-relationships, data-pipelines, ai-models, data-annotation,
industrial-sensors, ai-monitoring, server-infrastructure, backup-recovery.

## Interactive engines

| id | Domain | What the student changes |
|---|---|---|
| `memory` | programming | steps through `x = 5 → y = x → x = x + 1 → print(y)`, sees names bind to objects |
| `flow` | programming | moves `score`, sees which branch runs |
| `loops` | programming | steps four iterations, watches counter + accumulator + exit condition |
| `stats-mean` | statistics | pushes an outlier, watches mean vs median |
| `stats-test` | statistics | moves the sample mean, reads z, p and the decision against α |
| `er` | databases | highlights primary keys, foreign keys, cardinality |
| `sql` | databases | walks WHERE → JOIN → GROUP BY → ORDER BY with the result computed each step |
| `vectors` | mathematics | changes components, reads sum, dot product, angle, projection |
| `gradient` | mathematics | changes the learning rate, watches converge / oscillate / diverge |
| `factory` | industrial AI | changes load and a memory leak, compares symptom with root cause |

## Accuracy policy

1. Every number on screen is computed, never typed twice. The same functions run in the browser and
   in `scripts/visual-engine-tests.cjs` (52 checks: normal CDF and p-values, descriptive statistics,
   vectors, gradient-descent verdicts, the SQL subset, the monitoring model, the asset manifest).
2. A simulation says it is a simulation. The memory trace and the code panel state that this is one
   traced program, not a Python runtime. The SQL panel says it runs a documented subset.
3. Every scene names its source in the rail (Python data model and tutorial, PostgreSQL SELECT and
   constraints, z-test, gradient descent, database normalisation, inter-annotator agreement).
4. No generated image carries text, code or a formula. All labels are SVG/HTML text.
5. A drawing is rejected when it is decorative: each figure in the library has to show a relationship,
   a flow or a cause.

## Bilingual and RTL

The page sets `lang` and `dir` on `<html>`; Arabic mode flips the shell, keeps code left-to-right and
keeps Python identifiers in Latin. Numbers in Arabic copy use Arabic-Indic digits where the copy is
Arabic, and the visuals keep Latin digits for values that are read as code. English is the default,
matching the live site's default since 9 Dec 2026, with a one-click Arabic switch.

## Narration

`visual-engine/narration.js` uses the browser's speech synthesis and highlights words from the real
`boundary` events, so the highlight follows the voice instead of guessed timings. When the device has
no voice for the language, the button reports that instead of pretending to play.

## What is not here yet

- The 54 lessons are not migrated. Stage 4 maps each lesson's existing `visual` record in
  `ai-explain.js` to scene specs and keeps the current figures as a fallback per lesson.
- No video layer and no scene-level audio files; narration is device speech.
- Normalisation is a table scene, not a step-by-step migration of rows.

## Generalisation batches

The user approved the five reference lessons on 10 Dec 2026, and generalisation runs in batches of
ten lessons. Each batch closes with a desktop and a mobile screenshot per changed lesson and a short
report.

| Batch | Lessons | Scenes | Files |
|---|---|---|---|
| 1 | 10 (`1:0:0`, `1:0:4`, `1:0:6`, `1:0:7`, `1:1:2`, `1:1:3`, `1:1:4`, `2:0:1`, `2:0:5`, `3:0:0`) | 21 | `visual-lessons/lesson-data-batch1.js` |

Batch 1 is diagram-led: every scene uses a figure whose own labels and numbers carry the idea, so the
scene text can name what is on screen without repeating a number the figure already computed. Lessons
that need an interaction the current ten engines do not cover wait for batch 2, where the engine is
built for them rather than reused from another domain.
