/**
 * Property-based suite for the skeleton invariants (spec §4).
 *
 * The driver generates random operation sequences and applies them through
 * the public API only — the same surface the apps use — then checks the
 * invariants on the resulting project. If an invariant can be broken, some
 * generated sequence will find it.
 */
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  addDependency,
  addEntity,
  addEntry,
  addThread,
  createProject,
  exportProject,
  importProject,
  moveEntry,
  ProjectStore,
  removeEntity,
  removeEntry,
  removeThread,
  sortByTime,
  violations,
} from "../src/index.js";
import type { KeyValueStorage, Project } from "../src/index.js";

// ------------------------------------------------------------ op driver

type Op =
  | { kind: "addEntity" }
  | { kind: "addEntry" }
  | { kind: "addThread" }
  | { kind: "removeEntityAt"; at: number }
  | { kind: "removeEntryAt"; at: number }
  | { kind: "removeThreadAt"; at: number }
  | { kind: "moveEntryAt"; at: number; to: number }
  | { kind: "dependAt"; at: number; on: number }
  | { kind: "sortByTime" };

const opArb: fc.Arbitrary<Op> = fc.oneof(
  fc.constant<Op>({ kind: "addEntity" }),
  fc.constant<Op>({ kind: "addEntry" }),
  fc.constant<Op>({ kind: "addEntry" }),
  fc.constant<Op>({ kind: "addThread" }),
  fc.record({ kind: fc.constant("removeEntityAt" as const), at: fc.nat(7) }),
  fc.record({ kind: fc.constant("removeEntryAt" as const), at: fc.nat(7) }),
  fc.record({ kind: fc.constant("removeThreadAt" as const), at: fc.nat(7) }),
  fc.record({
    kind: fc.constant("moveEntryAt" as const),
    at: fc.nat(7),
    to: fc.nat(7),
  }),
  fc.record({
    kind: fc.constant("dependAt" as const),
    at: fc.nat(7),
    on: fc.nat(7),
  }),
  fc.constant<Op>({ kind: "sortByTime" }),
);

let counter = 0;

function apply(project: Project, op: Op): Project {
  switch (op.kind) {
    case "addEntity":
      return addEntity(project, {
        name: `n${counter++}`,
        kind: "k",
        color: "#123456",
      });
    case "addEntry": {
      const entityIds =
        project.entities.length > 0
          ? [project.entities[counter % project.entities.length]!.id]
          : [];
      const threadId =
        project.threads.length > 0
          ? project.threads[counter % project.threads.length]!.id
          : null;
      return addEntry(project, {
        title: `t${counter++}`,
        at: counter % 3 === 0 ? `2026-01-${String((counter % 27) + 1).padStart(2, "0")}T00:00:00.000Z` : null,
        entityIds,
        threadId,
        status: "s",
      });
    }
    case "addThread":
      return addThread(project, { name: `h${counter++}`, color: "#654321" });
    case "removeEntityAt": {
      if (project.entities.length === 0) return project;
      return removeEntity(project, project.entities[op.at % project.entities.length]!.id);
    }
    case "removeEntryAt": {
      if (project.entries.length === 0) return project;
      return removeEntry(project, project.entries[op.at % project.entries.length]!.id);
    }
    case "removeThreadAt": {
      if (project.threads.length === 0) return project;
      return removeThread(project, project.threads[op.at % project.threads.length]!.id);
    }
    case "moveEntryAt": {
      if (project.entries.length === 0) return project;
      return moveEntry(
        project,
        project.entries[op.at % project.entries.length]!.id,
        op.to % project.entries.length,
      );
    }
    case "dependAt": {
      if (project.entries.length < 2) return project;
      const a = project.entries[op.at % project.entries.length]!;
      const b = project.entries[op.on % project.entries.length]!;
      const result = addDependency(project, a.id, b.id);
      return result.ok ? result.project : project;
    }
    case "sortByTime":
      return sortByTime(project);
  }
}

function buildProject(ops: Op[]): Project {
  counter = 0;
  return ops.reduce(apply, createProject("p"));
}

/** Reachability over dependency edges, for the acyclicity check. */
function reaches(project: Project, from: string, to: string): boolean {
  const byId = new Map(project.entries.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === to) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) stack.push(dep);
  }
  return false;
}

// ------------------------------------------------------------ invariants

describe("skeleton invariants under generated operation sequences", () => {
  it("1. total order: positions are exactly 0..n-1, each entry once", () => {
    fc.assert(
      fc.property(fc.array(opArb, { maxLength: 60 }), (ops) => {
        const project = buildProject(ops);
        const positions = project.entries.map((e) => e.position).sort((a, b) => a - b);
        expect(positions).toEqual(project.entries.map((_, i) => i));
        expect(new Set(project.entries.map((e) => e.id)).size).toBe(project.entries.length);
      }),
      { numRuns: 200 },
    );
  });

  it("2. no dangling references after any sequence, including removals", () => {
    fc.assert(
      fc.property(fc.array(opArb, { maxLength: 60 }), (ops) => {
        const project = buildProject(ops);
        const dangling = violations(project).filter((v) => v.kind !== "order");
        expect(dangling).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  it("3. acyclic: no entry can reach itself through dependency edges", () => {
    fc.assert(
      fc.property(fc.array(opArb, { maxLength: 60 }), (ops) => {
        const project = buildProject(ops);
        for (const entry of project.entries) {
          for (const dep of entry.dependsOn) {
            expect(reaches(project, dep, entry.id)).toBe(false);
          }
        }
      }),
      { numRuns: 200 },
    );
  });

  it("4. round-trip: import(export(p)) deep-equals p", () => {
    fc.assert(
      fc.property(fc.array(opArb, { maxLength: 40 }), (ops) => {
        const project = buildProject(ops);
        expect(importProject(exportProject(project))).toEqual(project);
      }),
      { numRuns: 100 },
    );
  });

  it("5. isolation: operations never mutate their input project", () => {
    fc.assert(
      fc.property(fc.array(opArb, { maxLength: 40 }), (ops) => {
        let project = createProject("p");
        for (const op of ops) {
          const before = exportProject(project);
          const next = apply(project, op);
          expect(exportProject(project)).toBe(before);
          project = next;
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ------------------------------------------------------------ the named catch

describe("cycle rejection", () => {
  it("refuses the edge that closes a loop and names every entry in it", () => {
    let p = createProject("p");
    p = addEntry(p, { title: "alpha" });
    p = addEntry(p, { title: "beta" });
    p = addEntry(p, { title: "gamma" });
    const [alpha, beta, gamma] = p.entries;

    // alpha after beta; beta after gamma. Now gamma after alpha closes the loop.
    const r1 = addDependency(p, alpha!.id, beta!.id);
    expect(r1.ok).toBe(true);
    if (r1.ok) p = r1.project;
    const r2 = addDependency(p, beta!.id, gamma!.id);
    expect(r2.ok).toBe(true);
    if (r2.ok) p = r2.project;

    const r3 = addDependency(p, gamma!.id, alpha!.id);
    expect(r3.ok).toBe(false);
    if (!r3.ok) {
      expect(r3.reason).toBe("cycle");
      expect(new Set(r3.cycle)).toEqual(new Set([alpha!.id, beta!.id, gamma!.id]));
    }
    // The refused edge is absent: the graph is untouched.
    expect(p.entries.find((e) => e.id === gamma!.id)?.dependsOn).toEqual([]);
  });

  it("flags an entry placed before its dependency instead of hiding it", () => {
    let p = createProject("p");
    p = addEntry(p, { title: "alpha" });
    p = addEntry(p, { title: "beta" });
    const [alpha, beta] = p.entries;
    const r = addDependency(p, alpha!.id, beta!.id);
    expect(r.ok).toBe(true);
    if (r.ok) p = r.project;
    // alpha (position 0) must come after beta (position 1): an order violation.
    const found = violations(p).filter((v) => v.kind === "order");
    expect(found).toEqual([{ entryId: alpha!.id, dependsOnId: beta!.id, kind: "order" }]);
  });
});

// ------------------------------------------------------------ storage

class MemoryStorage implements KeyValueStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe("storage adapter", () => {
  it("saves, loads, lists — and namespaces never see each other", () => {
    const shared = new MemoryStorage();
    const storeA = new ProjectStore("a", shared);
    const storeB = new ProjectStore("b", shared);
    const project = addEntry(createProject("kept"), { title: "alpha" });
    storeA.save(project);
    expect(storeA.load(project.id)).toEqual(project);
    expect(storeA.listProjects().map((s) => s.id)).toEqual([project.id]);
    expect(storeB.load(project.id)).toBeNull();
    expect(storeB.listProjects()).toEqual([]);
  });
});
