/**
 * The sample book — "The Salt Road."
 *
 * Built through the core API, like everything else in this app, so its ids,
 * positions, and dependencies are valid by construction. It ships with one
 * armed pair: the inscription scene must come after the bell scene, which
 * must come after the priest's warning. Drag the reveal above its setup on
 * the board and the card warns — that warning is the app keeping a promise.
 */
import {
  addDependency,
  addEntity,
  addEntry,
  addThread,
  createProject,
} from "@storybones/skeleton";
import type { Project } from "@storybones/skeleton";

const PALETTE = {
  sella: "#c96f2e",
  tomas: "#3e7d74",
  ines: "#7a5ea8",
  rurik: "#a83a4a",
  main: "#b8862e",
  bell: "#3e7d74",
};

export function buildSampleBook(): Project {
  let p = createProject("The Salt Road");

  p = addEntity(p, { name: "Sella", kind: "character", color: PALETTE.sella, notes: "Salt-runner. Owes the customs house more than she can carry." });
  p = addEntity(p, { name: "Tomas", kind: "character", color: PALETTE.tomas, notes: "Tide-priest at the Shrine of Bells. Knows what the water took." });
  p = addEntity(p, { name: "Ines", kind: "character", color: PALETTE.ines, notes: "The cartographer's daughter. Draws coasts that aren't on any map her father sold." });
  p = addEntity(p, { name: "Rurik", kind: "character", color: PALETTE.rurik, notes: "Customs captain. Keeps a second ledger, and a reason for it." });
  const [sella, tomas, ines, rurik] = p.entities;

  p = addThread(p, { name: "The Salt Road", color: PALETTE.main });
  p = addThread(p, { name: "The Drowned Bell", color: PALETTE.bell });
  const [main, bell] = p.threads;

  const scene = (
    title: string,
    chapter: string,
    pov: string,
    location: string,
    status: string,
    who: string[],
    thread: string | null,
    body: string,
  ) => {
    p = addEntry(p, {
      title,
      body,
      status,
      entityIds: who,
      threadId: thread,
      fields: { chapter, pov, location },
    });
  };

  scene("The road out of Marrowgate", "Chapter 1", "Sella", "The salt flats", "drafted", [sella!.id], main!.id,
    "Sella leaves before dawn with a light cart and a heavy debt, and does not look back at the customs house.");
  scene("A price in salt", "Chapter 1", "Sella", "Marrowgate market", "drafted", [sella!.id, rurik!.id], main!.id,
    "Rurik names the price for looking the other way. It is more salt than the road has ever paid.");
  scene("The tide-priest's warning", "Chapter 1", "Tomas", "The Shrine of Bells", "revised", [tomas!.id, sella!.id], bell!.id,
    "Tomas tells Sella what the drowned bell says when the tide is low — and makes her promise not to listen for it.");
  scene("What the caravans carry", "Chapter 2", "Ines", "The Long Stair", "idea", [ines!.id, sella!.id], main!.id,
    "Ines joins the caravan and inventories it the way her father taught her: what is declared, and what is true.");
  scene("Rurik's ledger", "Chapter 2", "Rurik", "The customs house", "drafted", [rurik!.id], main!.id,
    "Alone at night, Rurik writes in the second ledger. The names in it are all people the road has swallowed.");
  scene("The bell under the water", "Chapter 2", "Sella", "The drowned causeway", "drafted", [sella!.id, tomas!.id], bell!.id,
    "At low tide the causeway shows its stones, and below them, green with weed, the bell that sank a hundred years ago.");
  scene("Ines draws the true coast", "Chapter 2", "Ines", "The map room", "idea", [ines!.id], main!.id,
    "Ines draws the coast as it is, not as the maps swear it is. The difference is where the caravans are dying.");
  scene("A reckoning at the customs house", "Chapter 3", "Rurik", "The customs house", "idea", [rurik!.id, sella!.id], main!.id,
    "Sella comes back with the true coast in her hand and lays it on Rurik's desk, over both ledgers.");
  scene("Sella reads the inscription", "Chapter 3", "Sella", "The drowned causeway", "idea", [sella!.id], bell!.id,
    "The inscription on the bell names the first salt-runner who ever broke the road's law — and it is a name Sella knows.");
  scene("The road home is a different road", "Chapter 3", "Sella", "The salt flats", "idea", [sella!.id, ines!.id, tomas!.id], main!.id,
    "The caravan crosses at dawn by the true coast. The road home is a different road, and Sella is a different runner.");

  const byTitle = (title: string) => p.entries.find((e) => e.title === title)!;
  // The bell must be seen before its inscription can be read, and the
  // warning must land before the bell means anything.
  let r = addDependency(p, byTitle("The bell under the water").id, byTitle("The tide-priest's warning").id);
  if (r.ok) p = r.project;
  r = addDependency(p, byTitle("Sella reads the inscription").id, byTitle("The bell under the water").id);
  if (r.ok) p = r.project;

  return p;
}
