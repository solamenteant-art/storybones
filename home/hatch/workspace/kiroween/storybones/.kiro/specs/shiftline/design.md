# Design — Shiftline (`apps/shiftline`)

## Screens (five, one a modal — deliberately the same shape as Chapterhouse)

1. **Home** — shift list + sample shift + new shift.
2. **Board** — the timeline in time order: severity as a labeled left
   border (grey note / amber issue / red stop), status chips, open items
   pinned, filters by status and station. Default screen in a shift.
3. **Entry editor** — side panel (entry fields + follow-up picker).
4. **Chains** — issue chains with their entries in order and counts.
5. **Brief** — the generated handoff with Print / Download buttons.

The parallel five-screen structure is itself part of the category argument:
one skeleton, two bodies.

## Data flow

UI → skeleton core API → localStorage adapter (namespace `shiftline`) → UI.
Identical pattern to Chapterhouse. The brief generator is a pure function
`project → brief text` in the app layer, unit-tested against a fixture
shift (the sample shift's brief is a golden file — if the brief changes,
the diff is reviewed like a behavior change).

## Look

The floor at night: dark steel surfaces, high-contrast type, safety amber
and red used sparingly and always with a text label, monospace for times
and counts. Dense but calm — readable at arm's length, at a glance, with
gloves off for ten seconds.

## Acceptance (demo-able end-to-end)

Open the deployed app → load the sample shift → log a new `stop` entry at
a station in under 15 seconds → mark yesterday's fix resolved and watch
its follow-up turn **due** → chain the new entry to the recurring jam →
generate the brief and read it: the new stop is under *Watch first*, the
follow-up is listed, the chain count is right. If that path works cold,
Shiftline is done.
