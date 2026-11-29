/**
 * The sample shift — one realistic night on a small line.
 *
 * Built through the core API so ids, positions, and follow-ups are valid
 * by construction. It contains the three things the brief exists for: a
 * recurring jam (a chain, not an anecdote), a resolved fix with an open
 * follow-up that is therefore DUE, and one stop-severity item still open.
 */
import {
  addDependency,
  addEntity,
  addEntry,
  addThread,
  createProject,
} from "@storybones/skeleton";
import type { Project } from "@storybones/skeleton";

const DAY = "2026-11-28";
const NEXT = "2026-11-29"; // the night crosses midnight; early hours are the 29th

export function buildSampleShift(): Project {
  let p = createProject("Nov 28 — Nights");

  p = addEntity(p, { name: "Dana", kind: "person", color: "#e0aa54", notes: "Shift lead" });
  p = addEntity(p, { name: "Marcus", kind: "person", color: "#7ab648", notes: "Operator" });
  p = addEntity(p, { name: "Priya", kind: "person", color: "#5ea8a0", notes: "Operator" });
  p = addEntity(p, { name: "Tom", kind: "person", color: "#a86a9a", notes: "Maintenance" });
  p = addEntity(p, { name: "Station 1 — Filler", kind: "station", color: "#4a6fa8", notes: "" });
  p = addEntity(p, { name: "Station 3 — Packer", kind: "station", color: "#a83a4a", notes: "" });
  p = addEntity(p, { name: "Station 5 — Labeler", kind: "station", color: "#7a5ea8", notes: "" });
  p = addEntity(p, { name: "Conveyor B", kind: "station", color: "#8a7a2e", notes: "" });
  const person = (name: string) => p.entities.find((e) => e.name === name)!;
  const station = (name: string) => p.entities.find((e) => e.name.startsWith(name))!;

  p = addThread(p, { name: "Station 3 film jams", color: "#a83a4a" });
  const jams = p.threads[0]!;

  const log = (
    time: string,
    title: string,
    severity: string,
    st: string,
    who: string[],
    status: string,
    body: string,
    threadId: string | null = null,
  ) => {
    p = addEntry(p, {
      title,
      body,
      at: `${Number(time.slice(0, 2)) >= 12 ? DAY : NEXT}T${time}:00`,
      status,
      entityIds: who,
      threadId,
      fields: { severity, station: station(st).id },
    });
  };

  log("22:05", "Shift start — line at rate", "note", "Station 1", [person("Dana").id, person("Marcus").id], "resolved",
    "All stations staffed. Rate at plan from 22:05.");
  log("23:40", "Jam at Station 3 — film misfeed", "issue", "Station 3", [person("Marcus").id], "resolved",
    "Cleared the misfeed and re-threaded the film. Ran clean for the next hour.", jams.id);
  log("00:15", "Quality hold — seal check failed on two cases", "issue", "Station 5", [person("Priya").id], "resolved",
    "Two cases pulled and re-sealed. Hold released at 00:40 after a passing re-check.");
  log("01:20", "Sensor fault on Conveyor B", "note", "Conveyor B", [person("Tom").id], "resolved",
    "Photo-eye was fouled with film dust. Cleaned and tested — reading true.");
  log("02:45", "Jam at Station 3 — film misfeed again", "stop", "Station 3", [person("Marcus").id, person("Dana").id], "open",
    "Second misfeed tonight, same corner of the infeed. Line stopped. Watching the splice on the new roll.", jams.id);
  log("03:10", "Re-check the Conveyor B sensor", "note", "Conveyor B", [person("Tom").id], "open",
    "Follow-up on the 01:20 clean: confirm the photo-eye is still reading true before days come on.");
  log("04:30", "Film roll change — splice checked", "note", "Station 3", [person("Marcus").id], "acknowledged",
    "New roll on. Splice marked and checked twice.");

  const byTitle = (title: string) => p.entries.find((e) => e.title === title)!;
  const r = addDependency(
    p,
    byTitle("Re-check the Conveyor B sensor").id,
    byTitle("Sensor fault on Conveyor B").id,
  );
  if (r.ok) p = r.project;

  return p;
}
