# Product — Storybones

**Storybones is a skeleton** — a small engine for entities, events, and one
timeline — proven by two complete apps: **Chapterhouse** (a fiction writer's
scene/chapter planner) and **Shiftline** (a manufacturing shift-incident log
with a generated handoff brief). It is an entry in the Kiroween 2026
hackathon, Skeleton Crew category.

**Users.** Two, and both are real:
- A fiction writer planning a book's scenes who needs order, characters, and
  storylines visible at a glance.
- A shift lead on a small production line who needs the shift's events in
  order and a handoff brief that writes itself from the log.

**Principles (in priority order when they conflict):**
1. **The skeleton is the product.** The apps are proofs. Any decision that
   makes the core clearer or smaller beats a decision that adds an app feature.
2. **Complete over broad.** A small thing that works end-to-end beats a bigger
   thing that almost works. Judges — and users — only ever see the working path.
3. **Local-first, always.** No backend, no accounts, no network dependency for
   core use. The demo must work on a cold load with no keys and no server.
4. **Never invent data.** Exports and the handoff brief contain only what the
   user put in. Templates assemble; they do not embellish.
5. **Plain words in the UI.** "Must come after," not "dependency edge." "Still
   open," not "unresolved entities." The users are a writer and a floor lead,
   not engineers.
6. **Honest build.** The build log says what the tools did and didn't do. If a
   feature was cut, the log says so and why.
