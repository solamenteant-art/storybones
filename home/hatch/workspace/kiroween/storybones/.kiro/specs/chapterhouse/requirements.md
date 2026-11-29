# Requirements — Chapterhouse (`apps/chapterhouse`)

**One-line pitch:** a fiction writer's scene-and-chapter planner — lay your
scenes on a timeline, see who is in them and which storyline each serves, and
export a clean chapter outline.

**Who it is for:** a writer drafting a novel or long story who currently
tracks scenes in a spreadsheet, a notebook margin, or their head. The test
the app must pass: a writer can plan a chapter in five minutes and answer
"where does Maria learn the truth?" by looking, not remembering.

## Skeleton mapping

| Skeleton | Chapterhouse |
|---|---|
| Entity (kind: `character`) | A character — name, color, notes (role, want, secret) |
| Entry | A **scene** — title, summary, status (`idea` / `drafted` / `revised`) |
| Entry `fields` | `pov`, `location`, `chapter` (label) |
| Thread | A **storyline** |
| Dependency | "This scene must come after that one" |
| Timeline position | Scene order in the book |

No skeleton changes are permitted for this app. A needed core feature is a
skeleton-core spec amendment for *both* apps, or it does not happen.

## Functional requirements

- WHEN a writer opens the app THEN they SHALL be able to create, open, and
  rename book projects, with multiple projects kept in local storage.
- WHEN a writer clicks "load sample" THEN the app SHALL load a complete
  sample book ("The Salt Road," ~10 scenes, 4 characters, 2 storylines) so
  the app is never first seen empty.
- WHEN a writer adds, edits, or removes a character THEN scene membership
  SHALL follow the core's reference rules, with a confirmation before a
  destructive removal.
- WHEN a writer adds or edits a scene THEN they SHALL be able to set title,
  summary, POV, location, chapter label, status, characters, storyline, and
  "must come after" scenes.
- WHEN a writer drags a scene on the timeline board THEN the order SHALL
  change and persist, and chapter labels SHALL appear as dividers in
  timeline order.
- WHEN a scene sits before a scene it must come after THEN the board SHALL
  show a visible warning on that scene's card — never silently fix it.
- WHEN a writer tries to create a dependency cycle THEN the app SHALL
  refuse it and show the core's reason in plain words.
- WHEN a writer opens the storylines view THEN each storyline SHALL list
  its scenes in order, so a storyline that vanishes for six chapters is
  visible at a glance.
- WHEN a writer exports THEN the app SHALL produce a clean printable
  chapter outline (chapter headings, scene titles, one-line summaries,
  POV + location) plus a Markdown download, and full project JSON
  export/import as the backup path.
- WHEN anything changes THEN the app SHALL autosave and show a "Saved"
  indicator.

## Out of scope

No manuscript editor, no accounts, no cloud, no collaboration, no AI
generation, no corkboard/freeform canvas — order is the product. Responsive
basics only.
