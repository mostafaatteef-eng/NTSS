# Security audit

Two scripts: `scripts/security-qa.cjs` (static checks) and `scripts/resilience-qa.cjs`
(real browser fault injection). Both run against any build.

## Static checks

| Check | Result |
|---|---|
| Content-Security-Policy | present, 13 directives, `script-src` without `unsafe-inline` or `unsafe-eval` |
| `frame-ancestors` | missing; a meta CSP cannot set it, and GitHub Pages cannot send headers |
| Inline event handlers in generated markup | none (and the CSP would block them anyway) |
| Embedded API keys or passwords | none across 78 scripts |
| External hosts referenced | github.com, drive.google.com, cdn.jsdelivr.net, youtube-nocookie.com, i.ytimg.com, openstax.org, w3.org |
| Web workers | three, each with a timeout |
| Local-data clearing control | present (clear saved practice, on-device only) |
| Student accounts | none; only a local display name for the certificate |

Two things worth a decision later, neither a defect:

- `cdn.jsdelivr.net` serves the Pyodide runtime for the Python lab. Self-hosting it would remove
  a supply-chain dependency at the cost of a large download; the CSP already pins the host.
- `frame-ancestors` and other header-level protections need a host that allows custom headers.

## Fault tolerance, injected in the browser

| Scenario | Result |
|---|---|
| Corrupted saved progress in local storage | page renders (908 characters of text), no page error |
| Local storage refused entirely | page renders, no page error |
| Offline after the first load | page renders, no page error |
| WebAssembly unavailable | page renders, no page error |
| A lesson module fails to download | lesson screen renders, no page error |

## Not covered

- A penetration test, or a review of GitHub repository permissions and branch protection.
- Whether every failure shows a retry control, not just a readable page; the blocked-module
  scenario rendered the lesson but the practice section's recovery path was not inspected.
- Video unavailability and speech-synthesis absence.


---
Source: `docs/SECURITY_PHASE10.md`
