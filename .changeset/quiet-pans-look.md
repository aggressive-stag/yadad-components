---
"@yadad/components": minor
---

The layout probe is published: `@yadad/components/layout-probe` (`auditLayout`, `splitFindings`, `PROBE_PARTS` and their types) and the plain script `dist/probe/layout-probe.script.js`, for checking a rendered page in a real browser. It has no imports and adds nothing to the other entries.

Against a hand-compiled copy of the earlier check:

- A page the probe cannot judge is now a `V0` finding: no rendered `[data-yadad]` parts (pass `allowNoRoots: true` for a page meant to have none), a `scope` that matches nothing (it used to audit the whole body), a missing `require` selector, a seed whose part is gone.
- `splitFindings` replaces a hand-written allow list. Entries need a reason, and one that matches nothing fails the run.
- Findings carry the viewport `width`, and the `page` name you pass in.
- A single short word on one line is no longer "squeezed text" (`V3`).
- A control under an opaque pinned header is no longer an overlap (`V6`). Two pinned bars on each other still are.
- The one-letter-text rule no longer lays the page out once per element.
