# Performance — baseline and after

Measured 10 Dec 2026. Every number below was produced by a tool, not estimated.

## 1. Live site baseline (GitHub Pages, before any change)

Lighthouse 12, real CDN, no cache, `--headless=new`:

| | Performance | FCP | LCP | TBT | CLS | Requests | Transfer | JS |
|---|---|---|---|---|---|---|---|---|
| Mobile | **0.91** | 1.0 s | **2.4 s** | 0 ms | **0.163** | 54 | 298 KB | 197 KB |
| Desktop | **0.76** | 0.2 s | 0.5 s | 0 ms | **0.86** | 54 | 298 KB | 197 KB |

Accessibility scored 1.00 on both. The two numbers that miss the master prompt's targets on the
shipped site are CLS (0.163 mobile, 0.86 desktop against a ≤0.10 target) and, on desktop, the
performance score.

## 2. Lesson screen, before vs after (same server, same conditions)

`scripts/measure-visual-lessons.mjs`, 1440×900, 4× CPU slowdown, 1.6 Mbps / 750 Kbps / 150 ms,
cache disabled, both runs back to back on the same machine. "Before" is the shipped lesson screen
(index → Grade 1 → AI & Data Engineering → Unit 1 → Lesson 1 → name gate → explanation). "After" is
`visual-lessons.html?lesson=programming&scene=1`.

| | FCP | LCP | CLS | JS transferred | Requests |
|---|---|---|---|---|---|
| Before — current lesson screen | 508 ms | 2256 ms | 0.254 | 845 KB | 61 |
| After — visual lesson | **248 ms** | **448 ms** | **0.059** | **139 KB** | **24** |

Local server sends files uncompressed, so the KB figures are larger than what GitHub Pages serves;
both sides were measured the same way, which is what makes the comparison fair.

## 3. Lighthouse on the same two pages, same local server

| Page | Viewport | Perf | FCP | LCP | TBT | CLS | A11y | Best practices |
|---|---|---|---|---|---|---|---|---|
| `index.html` (before) | Mobile | 0.62 | 1.7 s | 7.2 s | 120 ms | 0.253 | 1.00 | 1.00 |
| `index.html` (before) | Desktop | 0.90 | 0.4 s | 1.3 s | 0 ms | 0.158 | 1.00 | 1.00 |
| visual lesson (after) | Mobile | **0.93** | 1.1 s | 2.6 s | 20–30 ms | 0.122 | **1.00** | **1.00** |
| visual lesson (after) | Desktop | **0.99** | 0.3 s | 0.5 s | 0 ms | 0.074 | **1.00** | **1.00** |

## 4. Against the master prompt's targets

| Target | Mobile | Desktop | Status |
|---|---|---|---|
| Lighthouse Performance ≥ 90 | 0.93 | 0.99 | met |
| LCP ≤ 2.5 s | 2.6 s (local, uncompressed) | 0.5 s | desktop met; mobile is 0.1 s over on an uncompressed local server, and the live CDN will serve less bytes |
| INP ≤ 200 ms | TBT 20–30 ms | 0 ms | met (Lighthouse reports TBT as the lab proxy for INP) |
| CLS ≤ 0.1 | 0.122 | 0.074 | desktop met; mobile still has one deterministic reflow of 0.122 — open item |

## 5. Why the new page is lighter

- One page, 15 small scripts, 139 KB of JS in total against the 845 KB the current lesson screen pulls.
- No framework, no animation library, no icon font, no background video, no WebGL.
- SVG only, inlined on demand; the whole 22-figure library is 152 KB, and a scene loads only its own.
- One font family already on the site; mono comes from the system stack.
- A scene is destroyed when you leave it, so a long lesson does not accumulate DOM or timers.

## 6. Open items

1. Mobile CLS 0.122: one deterministic shift, reported by Lighthouse against the footer while the
   stage grows after the first paint. Fix candidates: reserve the exact stage height per scene type,
   or render the shell after the first sim mounts.
2. The lesson page is measured standalone. Once the 54 lessons are migrated it will be measured
   inside the real site shell, with the same harness.
3. No load test yet (300 concurrent students), same as the current site.
