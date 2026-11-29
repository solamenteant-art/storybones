# Design — Skeleton Core (`packages/skeleton`)

## Data model

All types are plain serializable objects. IDs are opaque strings (UUID).
Times are ISO-8601 strings or null — the core orders entries primarily by
**position**, not clock time, because both apps have a meaningful sequence
even when timestamps are fuzzy.

```ts
Entity { id, name, kind, color, notes }
Entry  { id, title, body, position, at, entityIds, threadId, dependsOn, status, fields }
Thread { id, name, color }
Project { id, name, entities, entries, threads, createdAt, updatedAt }
```

(`kind`, `status`, and `fields` are app-defined strings; the core stores
them without interpreting them.)

## Public API (the entire surface — deliberately small)

- **Project:** `createProject(name)`, `renameProject`,
  `exportProject(project) → JSON`, `importProject(json) → Project`
  (validated; round-trip lossless).
- **Entities:** `addEntity`, `updateEntity`, `removeEntity(id)` — removal
  strips the id from every entry's `entityIds` (never a dangling reference).
- **Entries:** `addEntry`, `updateEntry`, `removeEntry(id)` — removal strips
  the id from every other entry's `dependsOn`.
- **Ordering:** `moveEntry(id, toIndex)` — re-sequences positions so the
  order stays total and gapless. `sortByTime()` — stable re-order by `at`
  where present (nulls keep relative position).
- **Dependencies:** `addDependency(entryId, dependsOnId)`,
  `removeDependency(...)`. Cycles are rejected with the cycle path. An entry
  moved before one of its dependencies is **flagged** in `violations()`,
  never silently reordered — the apps decide how to display it.
- **Threads:** `addThread`, `renameThread`, `removeThread(id)` (entries
  survive, `threadId` becomes null), `entriesInThread(threadId)`.
- **Queries:** `entriesForEntity(entityId)`, `entriesInRange(fromPos, toPos)`,
  `violations(project)`.
- **Persistence:** `save(project)` / `load(id)` / `listProjects()` against a
  storage adapter. One adapter ships: **localStorage**. Storage is per-app:
  each app passes its own namespace key, so the two apps never see each
  other's data.

All operations are immutable: they return a new project and never mutate
their input, so the PBT suite can drive them with generated operation
sequences.

## Invariants (property-based test targets)

1. **Total order:** after any sequence of operations, sorting entries by
   `position` yields every entry exactly once.
2. **No dangling references:** no entry references a non-existent entity,
   thread, or dependency — after any operation sequence, including removals.
3. **Acyclic dependencies:** the dependency graph is always a DAG.
4. **Round-trip:** `importProject(exportProject(p))` deep-equals `p` for any
   reachable project state.
5. **Isolation:** operations on one project never mutate another.

## Deliberately OUT of the core

- No UI. No backend, no accounts, no sync — local-first only (also a judging
  asset: the demo can never die because a server did).
- **No domain vocabulary.** No "scene," "chapter," "incident," "shift"
  anywhere in core code or comments. A leak is a spec violation — fix the
  leak, don't rename the app concept.
- No rich text, no media, no attachments. No AI features. No undo/redo in v1
  (a last-saved export is the safety net).

## Non-functional constraints

- TypeScript, strict mode. Zero runtime dependencies for the core package.
- Every public function is pure or storage-adapter-mediated — no hidden
  globals.
- The whole core stays small enough to read in one sitting (target ≤ ~1,500
  LOC including test helpers). Lean is the category's brief.
