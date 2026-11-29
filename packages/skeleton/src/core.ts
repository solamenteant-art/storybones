/**
 * Skeleton core operations.
 *
 * Every operation is pure: it takes a project and returns a new one, never
 * mutating its input. That is what lets the property-based suite drive the
 * core with generated operation sequences and prove the invariants hold
 * after every step.
 */
import type {
  AddDependencyResult,
  Entity,
  Entry,
  Project,
  Thread,
  Violation,
} from "./types.js";

function now(): string {
  return new Date().toISOString();
}

function newId(): string {
  return crypto.randomUUID();
}

/** Deep-enough copy: projects are plain data, so a structured clone is exact. */
function clone(project: Project): Project {
  return structuredClone(project);
}

function touch(project: Project): Project {
  project.updatedAt = now();
  return project;
}

/** Restore the total, gapless order after any structural change. */
function resequence(entries: Entry[]): Entry[] {
  const ordered = [...entries].sort((a, b) => a.position - b.position);
  ordered.forEach((entry, index) => {
    entry.position = index;
  });
  return ordered;
}

// ---------------------------------------------------------------- project

export function createProject(name: string): Project {
  const stamp = now();
  return {
    id: newId(),
    name,
    entities: [],
    entries: [],
    threads: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function renameProject(project: Project, name: string): Project {
  const next = clone(project);
  next.name = name;
  return touch(next);
}

export function exportProject(project: Project): string {
  return JSON.stringify(project, null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(value: unknown, what: string): string {
  if (typeof value !== "string") {
    throw new Error(`importProject: ${what} must be a string`);
  }
  return value;
}

/**
 * Parse and validate an exported project. Throws on malformed input rather
 * than returning a half-valid project — an import the user cannot trust is
 * worse than an import that refuses.
 */
export function importProject(json: string): Project {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error("importProject: not valid JSON");
  }
  if (!isRecord(raw)) throw new Error("importProject: project must be an object");

  const entities: Entity[] = (Array.isArray(raw.entities) ? raw.entities : []).map(
    (e, i) => {
      if (!isRecord(e)) throw new Error(`importProject: entity ${i} is malformed`);
      return {
        id: requireString(e.id, `entity ${i} id`),
        name: requireString(e.name, `entity ${i} name`),
        kind: requireString(e.kind, `entity ${i} kind`),
        color: requireString(e.color, `entity ${i} color`),
        notes: requireString(e.notes, `entity ${i} notes`),
      };
    },
  );

  const entries: Entry[] = (Array.isArray(raw.entries) ? raw.entries : []).map(
    (e, i) => {
      if (!isRecord(e)) throw new Error(`importProject: entry ${i} is malformed`);
      if (typeof e.position !== "number") {
        throw new Error(`importProject: entry ${i} position must be a number`);
      }
      const fields: Record<string, string> = {};
      if (isRecord(e.fields)) {
        for (const [k, v] of Object.entries(e.fields)) {
          if (typeof v === "string") fields[k] = v;
        }
      }
      return {
        id: requireString(e.id, `entry ${i} id`),
        title: requireString(e.title, `entry ${i} title`),
        body: requireString(e.body, `entry ${i} body`),
        position: e.position,
        at: typeof e.at === "string" ? e.at : null,
        entityIds: Array.isArray(e.entityIds)
          ? e.entityIds.filter((x): x is string => typeof x === "string")
          : [],
        threadId: typeof e.threadId === "string" ? e.threadId : null,
        dependsOn: Array.isArray(e.dependsOn)
          ? e.dependsOn.filter((x): x is string => typeof x === "string")
          : [],
        status: requireString(e.status, `entry ${i} status`),
        fields,
      };
    },
  );

  const threads: Thread[] = (Array.isArray(raw.threads) ? raw.threads : []).map(
    (t, i) => {
      if (!isRecord(t)) throw new Error(`importProject: thread ${i} is malformed`);
      return {
        id: requireString(t.id, `thread ${i} id`),
        name: requireString(t.name, `thread ${i} name`),
        color: requireString(t.color, `thread ${i} color`),
      };
    },
  );

  const project: Project = {
    id: requireString(raw.id, "project id"),
    name: requireString(raw.name, "project name"),
    entities,
    entries,
    threads,
    createdAt: requireString(raw.createdAt, "project createdAt"),
    updatedAt: requireString(raw.updatedAt, "project updatedAt"),
  };
  project.entries = resequence(project.entries);
  return project;
}

// ---------------------------------------------------------------- entities

export interface NewEntity {
  name: string;
  kind: string;
  color: string;
  notes?: string;
}

export function addEntity(project: Project, input: NewEntity): Project {
  const next = clone(project);
  next.entities.push({
    id: newId(),
    name: input.name,
    kind: input.kind,
    color: input.color,
    notes: input.notes ?? "",
  });
  return touch(next);
}

export function updateEntity(
  project: Project,
  id: string,
  patch: Partial<Omit<Entity, "id">>,
): Project {
  const next = clone(project);
  const entity = next.entities.find((e) => e.id === id);
  if (!entity) return project;
  Object.assign(entity, patch);
  return touch(next);
}

/** Removing an entity strips its id from every entry — never a dangling reference. */
export function removeEntity(project: Project, id: string): Project {
  const next = clone(project);
  next.entities = next.entities.filter((e) => e.id !== id);
  for (const entry of next.entries) {
    entry.entityIds = entry.entityIds.filter((x) => x !== id);
  }
  return touch(next);
}

// ---------------------------------------------------------------- entries

export interface NewEntry {
  title: string;
  body?: string;
  at?: string | null;
  entityIds?: string[];
  threadId?: string | null;
  status?: string;
  fields?: Record<string, string>;
}

/** A new entry goes at the end of the timeline with no dependencies. */
export function addEntry(project: Project, input: NewEntry): Project {
  const next = clone(project);
  next.entries.push({
    id: newId(),
    title: input.title,
    body: input.body ?? "",
    position: next.entries.length,
    at: input.at ?? null,
    entityIds: [...(input.entityIds ?? [])],
    threadId: input.threadId ?? null,
    dependsOn: [],
    status: input.status ?? "",
    fields: { ...(input.fields ?? {}) },
  });
  return touch(next);
}

export function updateEntry(
  project: Project,
  id: string,
  patch: Partial<Omit<Entry, "id" | "position" | "dependsOn">>,
): Project {
  const next = clone(project);
  const entry = next.entries.find((e) => e.id === id);
  if (!entry) return project;
  Object.assign(entry, patch);
  return touch(next);
}

/** Removing an entry strips its id from every other entry's dependency list. */
export function removeEntry(project: Project, id: string): Project {
  const next = clone(project);
  next.entries = next.entries.filter((e) => e.id !== id);
  for (const entry of next.entries) {
    entry.dependsOn = entry.dependsOn.filter((x) => x !== id);
  }
  next.entries = resequence(next.entries);
  return touch(next);
}

// ---------------------------------------------------------------- ordering

/**
 * Move an entry to a new index. The relative order of every other entry is
 * preserved, and positions are re-sequenced so the order stays total and
 * gapless.
 */
export function moveEntry(project: Project, id: string, toIndex: number): Project {
  const next = clone(project);
  const ordered = resequence(next.entries);
  const from = ordered.findIndex((e) => e.id === id);
  if (from === -1) return project;
  const clamped = Math.max(0, Math.min(toIndex, ordered.length - 1));
  const [moved] = ordered.splice(from, 1);
  ordered.splice(clamped, 0, moved!);
  ordered.forEach((entry, index) => {
    entry.position = index;
  });
  next.entries = ordered;
  return touch(next);
}

/**
 * Stable re-order by timestamp. Entries without a timestamp keep their
 * places; the timed entries are sorted into the slots the timed entries
 * already occupy, so nothing untimed is ever displaced by a guess.
 */
export function sortByTime(project: Project): Project {
  const next = clone(project);
  const ordered = resequence(next.entries);
  const timedSlots: number[] = [];
  const timed: Entry[] = [];
  ordered.forEach((entry, index) => {
    if (entry.at !== null) {
      timedSlots.push(index);
      timed.push(entry);
    }
  });
  const sortedTimed = [...timed].sort((a, b) =>
    (a.at as string) < (b.at as string) ? -1 : (a.at as string) > (b.at as string) ? 1 : 0,
  );
  timedSlots.forEach((slot, i) => {
    ordered[slot] = sortedTimed[i]!;
  });
  ordered.forEach((entry, index) => {
    entry.position = index;
  });
  next.entries = ordered;
  return touch(next);
}

// ---------------------------------------------------------------- dependencies

/** Depth-first path from `from` to `to` following dependency edges, if one exists. */
function dependencyPath(project: Project, from: string, to: string): string[] | null {
  const byId = new Map(project.entries.map((e) => [e.id, e]));
  const visited = new Set<string>();
  const stack: Array<{ id: string; path: string[] }> = [{ id: from, path: [from] }];
  while (stack.length > 0) {
    const { id, path } = stack.pop()!;
    if (id === to) return path;
    if (visited.has(id)) continue;
    visited.add(id);
    const entry = byId.get(id);
    if (!entry) continue;
    for (const dep of entry.dependsOn) {
      stack.push({ id: dep, path: [...path, dep] });
    }
  }
  return null;
}

/**
 * Add "entryId must come after dependsOnId". Refused — with the cycle path —
 * when the new edge would close a loop. The graph stays a DAG no matter what
 * the caller asks for.
 */
export function addDependency(
  project: Project,
  entryId: string,
  dependsOnId: string,
): AddDependencyResult {
  const entry = project.entries.find((e) => e.id === entryId);
  const target = project.entries.find((e) => e.id === dependsOnId);
  if (!entry || !target) return { ok: false, reason: "missing", cycle: [] };
  if (entryId === dependsOnId) {
    return { ok: false, reason: "self", cycle: [entryId] };
  }
  if (entry.dependsOn.includes(dependsOnId)) {
    return { ok: true, project };
  }
  // The new edge entryId -> dependsOnId closes a cycle exactly when
  // entryId is already reachable from dependsOnId.
  const path = dependencyPath(project, dependsOnId, entryId);
  if (path !== null) {
    return { ok: false, reason: "cycle", cycle: [entryId, ...path] };
  }
  const next = clone(project);
  const nextEntry = next.entries.find((e) => e.id === entryId)!;
  nextEntry.dependsOn.push(dependsOnId);
  return { ok: true, project: touch(next) };
}

export function removeDependency(
  project: Project,
  entryId: string,
  dependsOnId: string,
): Project {
  const next = clone(project);
  const entry = next.entries.find((e) => e.id === entryId);
  if (!entry) return project;
  entry.dependsOn = entry.dependsOn.filter((x) => x !== dependsOnId);
  return touch(next);
}

// ---------------------------------------------------------------- threads

export interface NewThread {
  name: string;
  color: string;
}

export function addThread(project: Project, input: NewThread): Project {
  const next = clone(project);
  next.threads.push({ id: newId(), name: input.name, color: input.color });
  return touch(next);
}

export function renameThread(project: Project, id: string, name: string): Project {
  const next = clone(project);
  const thread = next.threads.find((t) => t.id === id);
  if (!thread) return project;
  thread.name = name;
  return touch(next);
}

/** Removing a thread keeps its entries; their thread reference becomes null. */
export function removeThread(project: Project, id: string): Project {
  const next = clone(project);
  next.threads = next.threads.filter((t) => t.id !== id);
  for (const entry of next.entries) {
    if (entry.threadId === id) entry.threadId = null;
  }
  return touch(next);
}

export function entriesInThread(project: Project, threadId: string): Entry[] {
  return [...project.entries]
    .filter((e) => e.threadId === threadId)
    .sort((a, b) => a.position - b.position);
}

// ---------------------------------------------------------------- queries

export function entriesForEntity(project: Project, entityId: string): Entry[] {
  return [...project.entries]
    .filter((e) => e.entityIds.includes(entityId))
    .sort((a, b) => a.position - b.position);
}

export function entriesInRange(project: Project, fromPos: number, toPos: number): Entry[] {
  return [...project.entries]
    .filter((e) => e.position >= fromPos && e.position <= toPos)
    .sort((a, b) => a.position - b.position);
}

/**
 * Every dependency-order violation and dangling reference in the project.
 * Dangling references should be impossible through this API — the PBT suite
 * proves it — but violations of ORDER are a feature: an entry sitting before
 * something it depends on is exactly what the apps must surface, never hide.
 */
export function violations(project: Project): Violation[] {
  const found: Violation[] = [];
  const entityIds = new Set(project.entities.map((e) => e.id));
  const threadIds = new Set(project.threads.map((t) => t.id));
  const byId = new Map(project.entries.map((e) => [e.id, e]));
  for (const entry of project.entries) {
    for (const entityId of entry.entityIds) {
      if (!entityIds.has(entityId)) {
        found.push({ entryId: entry.id, dependsOnId: entityId, kind: "dangling-entity" });
      }
    }
    if (entry.threadId !== null && !threadIds.has(entry.threadId)) {
      found.push({ entryId: entry.id, dependsOnId: entry.threadId, kind: "dangling-thread" });
    }
    for (const depId of entry.dependsOn) {
      const dep = byId.get(depId);
      if (!dep) {
        found.push({ entryId: entry.id, dependsOnId: depId, kind: "dangling-dependency" });
      } else if (dep.position > entry.position) {
        found.push({ entryId: entry.id, dependsOnId: depId, kind: "order" });
      }
    }
  }
  return found;
}
