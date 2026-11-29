# Storybones

**One skeleton. Two bodies.**

Storybones is a small engine — *entities, entries, threads, and one
timeline* — proven by two complete apps that share every line of it:

- **[Chapterhouse](apps/chapterhouse)** — a fiction writer's scene planner.
  Lay scenes on a timeline, see who is in them and which storyline each one
  serves, catch a scene that sits before the scene it depends on, and
  export a clean chapter outline.
- **[Shiftline](apps/shiftline)** — a shift-incident log for small
  production teams. Log what happened on the line, in order, and hand the
  next crew a brief that writes itself from the log — by template over the
  same core queries, no AI, no network, nothing invented.

The engine knows nothing about fiction or factories. Chapterhouse reads
entities as *characters* and entries as *scenes*; Shiftline reads entities
as *people and stations* and entries as *incidents*. Same model, same
code, two readings — that reuse is the product.

*Kiroween 2026 · Skeleton Crew category.*

## Live demos

- **Landing:** https://solamenteant-art.github.io/storybones/
- **Chapterhouse:** https://solamenteant-art.github.io/storybones/chapterhouse/
- **Shiftline:** https://solamenteant-art.github.io/storybones/shiftline/

## Run it locally

```bash
npm install
npm run dev --workspace=chapterhouse   # the writer's desk
npm run dev --workspace=shiftline      # the floor
npm test                               # the skeleton's property-based suite
npm run guard                          # domain-word guard on the core
```

Everything is local-first: no backend, no accounts, no network calls in
the shipped apps. State lives in each app's own localStorage namespace and
survives reloads.

## How it was built

The spec pack lives in [`.kiro/`](.kiro/) at the repo root — steering
(product / tech / structure) and three specs (skeleton-core, chapterhouse,
shiftline), each split into requirements, design, and tasks. Two hooks in
`.kiro/hooks` enforce the architecture while it is being built: the
skeleton guard re-runs the domain-word check, typecheck, and property
tests whenever the core changes, and the apps hook typechecks an app
against the core's public API on save.

[`BUILD-LOG.md`](BUILD-LOG.md) is the honest record of the build —
including what went wrong and what was cut, and why.
