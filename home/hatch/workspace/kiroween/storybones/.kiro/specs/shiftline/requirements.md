# Requirements — Shiftline (`apps/shiftline`)

**One-line pitch:** a shift-incident timeline for small production teams —
log what happened on the line, in order, and hand the next crew a brief that
writes itself from the log.

**Who it is for:** a shift lead at a small plant whose current handoff
system is a paper logbook, a group text, and memory. The test the app must
pass: at shift change, the outgoing lead produces a complete handoff brief
in under two minutes, and the incoming lead can answer "what's still open,
and what do I watch first?" without asking anyone.

## Skeleton mapping

| Skeleton | Shiftline |
|---|---|
| Entity (kind: `person`) | A crew member — name, role |
| Entity (kind: `station`) | A station or machine on the line |
| Entry | An **incident / log entry** |
| Entry `fields` | `severity` (`note` / `issue` / `stop`), `station` (entity id) |
| Entry status | `open` / `acknowledged` / `resolved` |
| Thread | An **issue chain** |
| Dependency | "This entry follows up that one" |
| Timeline position + `at` | Order in the shift + the time it happened |

Same rule as Chapterhouse: no skeleton changes for this app.

## Functional requirements

- WHEN a lead opens the app THEN they SHALL be able to open the current
  shift (a project per shift, named by date + shift label), list previous
  shifts, and load a realistic sample shift in one click.
- WHEN a lead manages the roster THEN they SHALL be able to add, edit, and
  remove people (with roles) and stations, kept visually separate by kind.
- WHEN a lead logs an entry THEN title + severity + station SHALL be
  enterable in under 15 seconds on the happy path; everything else is
  editable later.
- WHEN the board renders THEN entries SHALL appear in time order with
  severity as a labeled left border (never color alone), open items
  visually pinned, and filters by status and by station.
- WHEN entries are grouped into an issue chain THEN the board SHALL show
  the chain and its count, so recurrence is a pattern, not an anecdote.
- WHEN an open entry follows up a resolved one THEN the board SHALL show
  it as **due** — "go re-check the fix."
- WHEN a lead generates the handoff brief THEN the app SHALL build it by
  template over core queries — no LLM, no network — containing: shift name
  and window; counts by severity; **Still open** (title, station, severity,
  owner, age); **Resolved this shift** (title, station, resolution note);
  **Watch first** (open `stop`-severity items + due follow-ups + chains
  with ≥2 entries this shift). Output: printable page + plain-text/Markdown
  download.
- WHEN anything changes THEN the app SHALL autosave and show a "Saved"
  indicator.

## Out of scope

No real-time sync, no accounts, no notifications, no voice/photos/scanning,
no LLM structuring — the brief is a template over structured fields, which
is a feature of the pitch: offline, instant, and it never invents a detail
that is not in the log. No MES/ERP integration, no dashboards beyond the brief.
