# Design — Chapterhouse (`apps/chapterhouse`)

## Screens (five, one a modal)

1. **Home** — project list + "Load the sample book" + new project.
2. **Board** — the timeline: scene cards in order, drag to reorder, chapter
   dividers from the `chapter` field, storyline as a colored stripe per
   card, dependency-order warnings on cards. Default screen in a project.
3. **Scene editor** — side panel over the board (scene fields + characters
   multi-select + "must come after" picker).
4. **Storylines** — each storyline with its scenes in order.
5. **Outline** — export preview with Print / Download (Markdown), plus
   project JSON export/import.

## Data flow

UI → skeleton core API → localStorage adapter (namespace `chapterhouse`) →
UI. All state changes go through core operations (never direct mutation), so
the core invariants and PBT suite cover this app for free. Autosave on every
change (debounced); a small "Saved" indicator.

## Look

A writer's desk at night: warm paper cards on deep ink, serif display type
for titles, brass/amber accents, storyline colors as card stripes. Calm,
legible, unhurried — the opposite of a dashboard.

## Acceptance (demo-able end-to-end)

Open the deployed app → load the sample book → add a character → add a
scene with that character and a storyline → drag the scene earlier → set a
"must come after" that the drag just violated and see the warning → fix the
order → export the outline and read it. If that whole path works cold,
Chapterhouse passes.
