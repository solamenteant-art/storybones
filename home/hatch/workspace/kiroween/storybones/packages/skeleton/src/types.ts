/**
 * The skeleton data model.
 *
 * Plain serializable objects only. The core stores `kind`, `status`, and
 * `fields` without interpreting them — meaning is assigned by the apps.
 * Ordering is by `position`, not clock time: a sequence can be meaningful
 * even when timestamps are fuzzy or absent.
 */

export interface Entity {
  id: string;
  name: string;
  /** App-defined category string. The core never branches on it. */
  kind: string;
  /** Hex color, for timeline rendering in the apps. */
  color: string;
  notes: string;
}

export interface Entry {
  id: string;
  title: string;
  body: string;
  /** Position on the timeline. The core maintains a total, gapless order. */
  position: number;
  /** Optional ISO-8601 timestamp. */
  at: string | null;
  entityIds: string[];
  threadId: string | null;
  /** Ids of entries that must come before this one. Always a DAG. */
  dependsOn: string[];
  /** App-defined status string. */
  status: string;
  /** App-specific extras, as plain strings. */
  fields: Record<string, string>;
}

export interface Thread {
  id: string;
  name: string;
  color: string;
}

export interface Project {
  id: string;
  name: string;
  entities: Entity[];
  entries: Entry[];
  threads: Thread[];
  createdAt: string;
  updatedAt: string;
}

/** A dependency-order problem: `entryId` sits before `dependsOnId`. */
export interface Violation {
  entryId: string;
  dependsOnId: string;
  kind: "order" | "dangling-entity" | "dangling-thread" | "dangling-dependency";
}

export type AddDependencyResult =
  | { ok: true; project: Project }
  | { ok: false; reason: "cycle" | "self" | "missing"; cycle: string[] };
