/**
 * Persistence against a storage adapter.
 *
 * One adapter ships: localStorage. Each app constructs its own store with
 * its own namespace, so two apps sharing this core never see each other's
 * data. The adapter interface is the whole surface — a second adapter is a
 * new file, not a change here.
 */
import type { Project } from "./types.js";
import { importProject, exportProject } from "./core.js";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
}

export class ProjectStore {
  private readonly namespace: string;
  private readonly storage: KeyValueStorage;

  constructor(namespace: string, storage?: KeyValueStorage) {
    this.namespace = namespace;
    const resolved = storage ?? (globalThis as { localStorage?: KeyValueStorage }).localStorage;
    if (!resolved) {
      throw new Error("ProjectStore: no storage available and none was provided");
    }
    this.storage = resolved;
  }

  private projectKey(id: string): string {
    return `${this.namespace}:project:${id}`;
  }

  private indexKey(): string {
    return `${this.namespace}:index`;
  }

  private readIndex(): ProjectSummary[] {
    const raw = this.storage.getItem(this.indexKey());
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ProjectSummary[]) : [];
    } catch {
      return [];
    }
  }

  save(project: Project): void {
    this.storage.setItem(this.projectKey(project.id), exportProject(project));
    const index = this.readIndex().filter((s) => s.id !== project.id);
    index.push({ id: project.id, name: project.name, updatedAt: project.updatedAt });
    index.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    this.storage.setItem(this.indexKey(), JSON.stringify(index));
  }

  load(id: string): Project | null {
    const raw = this.storage.getItem(this.projectKey(id));
    if (!raw) return null;
    return importProject(raw);
  }

  listProjects(): ProjectSummary[] {
    return this.readIndex();
  }

  remove(id: string): void {
    this.storage.removeItem(this.projectKey(id));
    const index = this.readIndex().filter((s) => s.id !== id);
    this.storage.setItem(this.indexKey(), JSON.stringify(index));
  }
}
