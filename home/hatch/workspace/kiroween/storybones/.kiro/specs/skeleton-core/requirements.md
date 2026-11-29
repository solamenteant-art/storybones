# Requirements — Skeleton Core (`packages/skeleton`)

## Introduction

A small, dependency-light TypeScript library that models any domain
expressible as: **actors** (entities) take part in **events** (entries) that
sit in a **definite order** on a **timeline**, where events can be grouped
into **threads** and can **depend on** each other.

Chapterhouse reads: entities = characters, entries = scenes, threads =
storylines. Shiftline reads: entities = people/stations, entries = incidents,
threads = issue chains. Same model, same code, two readings. That reuse is
the product. The core knows nothing about fiction or factories — the apps
give those words meaning.

## Requirements (EARS)

- WHEN a user adds an entry THEN the core SHALL place it at the end of the
  timeline with a valid position and an empty dependency list.
- WHEN a user moves an entry THEN the core SHALL preserve the relative order
  of all other entries.
- WHEN a user deletes an entity THEN the core SHALL remove that entity's id
  from every entry that referenced it.
- WHEN a user deletes an entry THEN the core SHALL remove that entry's id
  from every other entry's dependency list.
- WHEN a user deletes a thread THEN the core SHALL keep its entries and set
  their thread reference to null.
- WHEN a user adds a dependency that would create a cycle THEN the core
  SHALL reject the change and identify the entries forming the cycle.
- WHEN an entry sits before an entry it depends on THEN the core SHALL
  report the pair in its violations list rather than silently reordering.
- WHEN a project is exported and re-imported THEN the resulting project
  SHALL be identical in content to the exported one.
- WHEN the app reloads THEN the core SHALL restore the last saved project
  state from the storage adapter without loss.
- WHEN two apps use the core with different storage namespaces THEN neither
  app SHALL see the other's data.
