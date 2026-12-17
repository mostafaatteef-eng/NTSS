# Accessibility report

Two scripts do the measuring, both runnable against any build:

- `scripts/responsive-audit.cjs` — nine widths (320, 360, 390, 430, 768, 1024, 1280, 1440, 1920),
  landing page and lesson, reports horizontal overflow, elements outside the viewport,
  text under the 11px floor and touch targets under 40px.
- `scripts/a11y-audit.cjs` — alt text, accessible names, labelled inputs, document lang/dir,
  duplicate ids, heading order, focus outline on Tab, and WCAG contrast for text on a
  solid background.

## Responsive, after the fixes

| Width | Home overflow | Lesson overflow | Text under 11px |
|---:|---:|---:|---:|
| 320 | 0 | 0 | 0 |
| 360 | 0 | 0 | 0 |
| 390 | 0 | 0 | 0 |
| 430 | 0 | 0 | 0 |
| 768 | 0 | 0 | 0 |
| 1024 | 0 | 0 | 0 |
| 1280 | 0 | 0 | 0 |
| 1440 | 0 | 0 | 0 |
| 1920 | 0 | 0 | 0 |

Two defects were found and fixed:

1. At 768px the landing page scrolled sideways by 83px: the hero preview is a fixed
   310px card, and without `min-width:0` its grid column refused to shrink.
2. The logo tagline was set at 9px, under the 11px floor.

Touch targets: WCAG 2.2 AA asks for 24×24 CSS px. The practice answer box was 16px tall, so
text inputs now carry a 40px minimum height; after that change no control is below 24px at
any of the nine widths. Two controls stay below the stricter 40px touch guideline: the logo
link (33px tall) and a 36px reset button.

## Accessibility, landing page at 390px

| Check | Result |
|---|---|
| Images without `alt` | 0 |
| Buttons or links without an accessible name | 0 |
| Inputs without a label | 0 |
| Duplicate ids | 0 |
| Heading order | H1 → H2 → H3 |
| Focus outline on Tab | solid 3px plus a shadow, on every stop tested |
| Text below WCAG AA contrast | 0 among elements a script can judge |

## Switching language inside a lesson

Opened a lesson in English, pressed the language toggle, and measured again: the student
stays in the same lesson (`Idea` becomes `الفكرة`), the document flips from `lang="en" dir="ltr"`
to `lang="ar" dir="rtl"`, the DOM keeps the same 244 nodes and no page error appears.

## Not covered by these scripts

- A screen-reader pass, captions and transcript review, and a manual keyboard walk-through.
- Contrast over gradients and background images: the script skips those elements rather than
  guessing, so the hero text and the gradient headline still need an eye.
- Reduced motion: the stylesheet carries a `prefers-reduced-motion` block, but whether every
  animation honours it was not verified per scene.
- That the attempt itself (answers, current question) survives the language switch; only the
  lesson screen was verified.


---
Source: `docs/ACCESSIBILITY_PHASE09.md`
