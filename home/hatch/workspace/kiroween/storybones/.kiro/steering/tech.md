# Tech — Storybones

**Stack.** TypeScript (strict) · Vite · React · Vitest + fast-check
(property-based tests) · localStorage persistence · GitHub Pages hosting.
The skeleton core package has **zero runtime dependencies**.

**Hard constraints.**
- The core (`packages/skeleton`) contains **no domain vocabulary** — no
  "scene," "chapter," "incident," "shift" in code, comments, or test names.
  Domain words live in the apps only. A hook enforces this (see `.kiro/hooks`).
- Apps never mutate state objects directly; all changes go through the core API.
- All state must survive a page reload via the storage adapter. No
  in-memory-only state for anything the user typed.
- No network calls in the shipped apps. (Dev-time tooling is exempt; the
  bundle is not.)
- Accessibility floor: full keyboard operability for add/edit/reorder basics,
  visible focus, severity/status never conveyed by color alone (always a
  label too).

**Code conventions.**
- Types first: define/extend the data model before the functions that use it.
- Small pure functions in the core; side effects only in the storage adapter
  and UI.
- Every core invariant (skeleton-core spec §4) has a property-based test.
  A core change without its test is unfinished.
- Names: verbs for operations (`moveEntry`, `addDependency`), nouns for
  types, no abbreviations beyond `id`.
- Comments explain *why*, never *what* the next line does. No commented-out
  code in commits.
- Commits are small and spec-shaped: one spec task per commit where
  practical, so the repo history reads as the spec being executed.

**Credit discipline (Kiro).** Default/Auto model for routine spec tasks;
premium models only for genuinely hard problems, and note the spend in the
build log when it happens. Hooks must earn their credits — a hook that fires
constantly and helps rarely gets deleted, and the log says why.
