# Tasks — Skeleton Core

- [x] 1. Types: `Entity`, `Entry`, `Thread`, `Project` in `src/types.ts`
- [x] 2. Project operations: create / rename / export / import (validated)
- [x] 3. Entity operations: add / update / remove (reference-stripping)
- [x] 4. Entry operations: add / update / remove (dependency-stripping)
- [x] 5. Ordering: `moveEntry` (total, gapless), `sortByTime` (stable)
- [x] 6. Dependencies: add / remove with cycle rejection + cycle path;
      `violations()` reporting
- [x] 7. Threads: add / rename / remove / entriesInThread
- [x] 8. Queries: entriesForEntity / entriesInRange / violations
- [x] 9. Storage: localStorage adapter with per-app namespace
      (save / load / listProjects)
- [x] 10. PBT suite (fast-check): all five invariants over generated
      operation sequences
- [x] 11. Domain-word guard: `scripts/check-domain-words.mjs` + Kiro hook —
      fails the build if an app-domain word appears in `packages/skeleton`
