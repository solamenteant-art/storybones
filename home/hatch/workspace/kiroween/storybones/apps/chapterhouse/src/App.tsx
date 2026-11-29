import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDependency,
  addEntity,
  addEntry,
  addThread,
  createProject,
  entriesInThread,
  exportProject,
  importProject,
  moveEntry,
  ProjectStore,
  removeDependency,
  removeEntity,
  removeEntry,
  removeThread,
  renameProject,
  renameThread,
  updateEntity,
  updateEntry,
  violations,
} from "@storybones/skeleton";
import type { Entry, Project } from "@storybones/skeleton";
import { buildSampleBook } from "./sample";

const store = new ProjectStore("chapterhouse");
const CHARACTER_COLORS = ["#c96f2e", "#3e7d74", "#7a5ea8", "#a83a4a", "#4a6fa8", "#8a7a2e", "#2e8a6e", "#94553a"];
const THREAD_COLORS = ["#b8862e", "#3e7d74", "#7a5ea8", "#a83a4a", "#4a6fa8"];
const STATUSES = ["idea", "drafted", "revised"];

type View = "home" | "board" | "storylines" | "outline";

function download(filename: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function outlineMarkdown(project: Project): string {
  const lines: string[] = [`# ${project.name} — outline`, ""];
  let chapter = "";
  for (const entry of [...project.entries].sort((a, b) => a.position - b.position)) {
    const ch = entry.fields.chapter || "Unchaptered";
    if (ch !== chapter) {
      chapter = ch;
      lines.push(`## ${ch}`, "");
    }
    const bits = [entry.fields.pov && `POV: ${entry.fields.pov}`, entry.fields.location]
      .filter(Boolean)
      .join(" · ");
    lines.push(`- **${entry.title}**${bits ? ` — ${bits}` : ""}`);
    if (entry.body) lines.push(`  ${entry.body.split("\n")[0]}`);
  }
  return lines.join("\n");
}

export default function App() {
  const [summaries, setSummaries] = useState(() => store.listProjects());
  const [project, setProject] = useState<Project | null>(null);
  const [view, setView] = useState<View>("home");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [newName, setNewName] = useState("");
  const saveTimer = useRef<number | undefined>(undefined);

  const commit = (next: Project) => {
    setProject(next);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      store.save(next);
      setSummaries(store.listProjects());
      setSavedAt(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    }, 250);
  };

  const openProject = (id: string) => {
    const loaded = store.load(id);
    if (loaded) {
      setProject(loaded);
      setView("board");
      setEditingId(null);
    }
  };

  const loadSample = () => {
    const sample = buildSampleBook();
    store.save(sample);
    setSummaries(store.listProjects());
    setProject(sample);
    setView("board");
    setNotice("The Salt Road is loaded — a full sample book. Drag a scene above the scene it must come after, and watch its card.");
  };

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(""), 9000);
    return () => window.clearTimeout(t);
  }, [notice]);

  if (view === "home" || !project) {
    return (
      <div className="page">
        <header className="masthead">
          <p className="kicker">Storybones presents</p>
          <h1>Chapterhouse</h1>
          <p className="tagline">Plan the book, scene by scene — who is in them, which storyline each serves, and what must come before what.</p>
        </header>
        <main className="home">
          <section className="panel">
            <h2>Your books</h2>
            {summaries.length === 0 && <p className="dim">No books yet. Start one, or open the sample and take it apart.</p>}
            <ul className="project-list">
              {summaries.map((s) => (
                <li key={s.id}>
                  <button className="project-open" onClick={() => openProject(s.id)}>
                    <span className="project-name">{s.name}</span>
                    <span className="dim">last saved {new Date(s.updatedAt).toLocaleDateString()}</span>
                  </button>
                  <button
                    className="ghost danger"
                    aria-label={`Delete ${s.name}`}
                    onClick={() => {
                      if (window.confirm(`Delete "${s.name}" for good?`)) {
                        store.remove(s.id);
                        setSummaries(store.listProjects());
                      }
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            <div className="row">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name a new book…"
                aria-label="New book name"
              />
              <button
                onClick={() => {
                  if (!newName.trim()) return;
                  const p = createProject(newName.trim());
                  store.save(p);
                  setSummaries(store.listProjects());
                  setNewName("");
                  setProject(p);
                  setView("board");
                }}
              >
                Begin
              </button>
            </div>
            <button className="sample" onClick={loadSample}>
              Load the sample book — <em>The Salt Road</em>
            </button>
          </section>
          <section className="panel how">
            <h2>How it works</h2>
            <p>Every scene sits on one timeline. Give a scene a storyline and the people in it; tell the book when one scene <strong>must come after</strong> another, and Chapterhouse will warn you — on the card, in plain sight — when the order breaks. It will never quietly fix your book for you.</p>
            <p className="dim">Everything is saved on this device, in your browser. No account, no server.</p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <ProjectView
      project={project}
      view={view}
      setView={setView}
      editingId={editingId}
      setEditingId={setEditingId}
      commit={commit}
      savedAt={savedAt}
      notice={notice}
      setNotice={setNotice}
      goHome={() => {
        setProject(null);
        setView("home");
        setSummaries(store.listProjects());
      }}
    />
  );
}

interface ProjectViewProps {
  project: Project;
  view: View;
  setView: (v: View) => void;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  commit: (p: Project) => void;
  savedAt: string;
  notice: string;
  setNotice: (s: string) => void;
  goHome: () => void;
}

function ProjectView({ project, view, setView, editingId, setEditingId, commit, savedAt, notice, setNotice, goHome }: ProjectViewProps) {
  const ordered = useMemo(
    () => [...project.entries].sort((a, b) => a.position - b.position),
    [project],
  );
  const orderViolations = useMemo(
    () => violations(project).filter((v) => v.kind === "order"),
    [project],
  );
  const violationByEntry = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const v of orderViolations) {
      const dep = project.entries.find((e) => e.id === v.dependsOnId);
      const list = map.get(v.entryId) ?? [];
      list.push(dep ? dep.title : "a missing scene");
      map.set(v.entryId, list);
    }
    return map;
  }, [orderViolations, project]);

  const [dragId, setDragId] = useState<string | null>(null);
  const [newSceneTitle, setNewSceneTitle] = useState("");
  const [newCharacter, setNewCharacter] = useState("");
  const [newThreadName, setNewThreadName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const editing = editingId ? project.entries.find((e) => e.id === editingId) ?? null : null;

  const addScene = () => {
    if (!newSceneTitle.trim()) return;
    const next = addEntry(project, { title: newSceneTitle.trim(), status: "idea" });
    commit(next);
    setNewSceneTitle("");
    const created = next.entries[next.entries.length - 1];
    if (created) setEditingId(created.id);
  };

  return (
    <div className="page">
      <header className="topbar no-print">
        <button className="ghost" onClick={goHome}>← All books</button>
        <input
          className="book-title"
          value={project.name}
          aria-label="Book title"
          onChange={(e) => commit(renameProject(project, e.target.value))}
        />
        <nav className="tabs" aria-label="Views">
          <button className={view === "board" ? "tab active" : "tab"} onClick={() => setView("board")}>Board</button>
          <button className={view === "storylines" ? "tab active" : "tab"} onClick={() => setView("storylines")}>Storylines</button>
          <button className={view === "outline" ? "tab active" : "tab"} onClick={() => setView("outline")}>Outline</button>
        </nav>
        <span className="saved" role="status">{savedAt ? `Saved ${savedAt}` : "Autosaves on this device"}</span>
      </header>

      {notice && <p className="notice no-print" role="status">{notice}</p>}
      {orderViolations.length > 0 && view !== "outline" && (
        <p className="violation-banner no-print" role="alert">
          {orderViolations.length} scene{orderViolations.length > 1 ? "s sit" : " sits"} before a scene {orderViolations.length > 1 ? "they depend" : "it depends"} on. The cards below say which.
        </p>
      )}

      {view === "board" && (
        <main className="board-wrap">
          <section className="roster no-print" aria-label="Characters and storylines">
            <h2>Characters</h2>
            <ul className="chips">
              {project.entities.map((c, i) => (
                <li key={c.id} className="chip">
                  <span className="dot" style={{ background: c.color }} />
                  <input
                    value={c.name}
                    aria-label={`Character ${i + 1} name`}
                    onChange={(e) => commit(updateEntity(project, c.id, { name: e.target.value }))}
                  />
                  <button
                    className="ghost danger"
                    aria-label={`Remove ${c.name}`}
                    onClick={() => {
                      if (window.confirm(`Remove ${c.name}? They will come out of every scene they are in.`)) {
                        commit(removeEntity(project, c.id));
                      }
                    }}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <div className="row">
              <input value={newCharacter} onChange={(e) => setNewCharacter(e.target.value)} placeholder="New character…" aria-label="New character name" />
              <button
                onClick={() => {
                  if (!newCharacter.trim()) return;
                  commit(addEntity(project, {
                    name: newCharacter.trim(),
                    kind: "character",
                    color: CHARACTER_COLORS[project.entities.length % CHARACTER_COLORS.length]!,
                  }));
                  setNewCharacter("");
                }}
              >
                Add
              </button>
            </div>
            <h2>Storylines</h2>
            <ul className="chips">
              {project.threads.map((t) => (
                <li key={t.id} className="chip">
                  <span className="dot" style={{ background: t.color }} />
                  <input
                    value={t.name}
                    aria-label="Storyline name"
                    onChange={(e) => commit(renameThread(project, t.id, e.target.value))}
                  />
                  <span className="dim">{entriesInThread(project, t.id).length}</span>
                  <button
                    className="ghost danger"
                    aria-label={`Remove storyline ${t.name}`}
                    onClick={() => {
                      if (window.confirm(`Remove the storyline "${t.name}"? Its scenes stay; they just lose the storyline.`)) {
                        commit(removeThread(project, t.id));
                      }
                    }}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <div className="row">
              <input value={newThreadName} onChange={(e) => setNewThreadName(e.target.value)} placeholder="New storyline…" aria-label="New storyline name" />
              <button
                onClick={() => {
                  if (!newThreadName.trim()) return;
                  commit(addThread(project, {
                    name: newThreadName.trim(),
                    color: THREAD_COLORS[project.threads.length % THREAD_COLORS.length]!,
                  }));
                  setNewThreadName("");
                }}
              >
                Add
              </button>
            </div>
          </section>

          <section className="board" aria-label="Scene timeline">
            {ordered.map((entry, index) => {
              const thread = project.threads.find((t) => t.id === entry.threadId);
              const prevChapter = index > 0 ? ordered[index - 1]!.fields.chapter : undefined;
              const showDivider = (entry.fields.chapter || "") !== (prevChapter || "") && (entry.fields.chapter || "") !== "";
              const warns = violationByEntry.get(entry.id);
              return (
                <div key={entry.id}>
                  {showDivider && <h3 className="divider">{entry.fields.chapter}</h3>}
                  <article
                    className={`card${warns ? " warns" : ""}${dragId === entry.id ? " dragging" : ""}`}
                    draggable
                    onDragStart={() => setDragId(entry.id)}
                    onDragEnd={() => setDragId(null)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragId && dragId !== entry.id) {
                        commit(moveEntry(project, dragId, index));
                      }
                      setDragId(null);
                    }}
                    style={{ borderLeftColor: thread?.color ?? "transparent" }}
                  >
                    <div className="card-main">
                      <button className="card-title" onClick={() => setEditingId(entry.id)}>
                        {entry.title}
                      </button>
                      <p className="card-body">{entry.body.split("\n")[0]}</p>
                      <p className="card-meta">
                        {entry.fields.pov && <span>POV: {entry.fields.pov}</span>}
                        {entry.fields.location && <span>{entry.fields.location}</span>}
                        {thread && <span className="thread-name">{thread.name}</span>}
                        <span className={`status st-${entry.status}`}>{entry.status}</span>
                      </p>
                      <p className="card-people">
                        {entry.entityIds.map((id) => {
                          const c = project.entities.find((x) => x.id === id);
                          return c ? (
                            <span key={id} className="person">
                              <span className="dot small" style={{ background: c.color }} />{c.name}
                            </span>
                          ) : null;
                        })}
                      </p>
                      {warns && (
                        <p className="warn" role="alert">
                          ⚠ This scene must come <strong>after</strong> “{warns.join("”, “")}” — right now it sits before {warns.length > 1 ? "them" : "it"}.
                        </p>
                      )}
                    </div>
                    <div className="card-tools no-print">
                      <button aria-label={`Move ${entry.title} earlier`} disabled={index === 0} onClick={() => commit(moveEntry(project, entry.id, index - 1))}>↑</button>
                      <button aria-label={`Move ${entry.title} later`} disabled={index === ordered.length - 1} onClick={() => commit(moveEntry(project, entry.id, index + 1))}>↓</button>
                      <button aria-label={`Delete ${entry.title}`} onClick={() => {
                        if (window.confirm(`Delete the scene "${entry.title}"?`)) commit(removeEntry(project, entry.id));
                      }}>×</button>
                    </div>
                  </article>
                </div>
              );
            })}
            <div className="row add-scene no-print">
              <input
                value={newSceneTitle}
                onChange={(e) => setNewSceneTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addScene()}
                placeholder="Name a new scene…"
                aria-label="New scene title"
              />
              <button onClick={addScene}>Add scene</button>
            </div>
          </section>

          {editing && (
            <SceneEditor
              project={project}
              entry={editing}
              commit={commit}
              close={() => setEditingId(null)}
              setNotice={setNotice}
            />
          )}
        </main>
      )}

      {view === "storylines" && (
        <main className="storylines">
          {project.threads.map((t) => (
            <section key={t.id} className="panel">
              <h2><span className="dot" style={{ background: t.color }} /> {t.name}</h2>
              <ol>
                {entriesInThread(project, t.id).map((e) => (
                  <li key={e.id}>
                    <button className="linklike" onClick={() => { setView("board"); setEditingId(e.id); }}>{e.title}</button>
                    <span className="dim"> — {e.fields.chapter || "unchaptered"}</span>
                    {violationByEntry.has(e.id) && <span className="warn-inline"> ⚠ out of order</span>}
                  </li>
                ))}
              </ol>
              {entriesInThread(project, t.id).length === 0 && <p className="dim">No scenes yet.</p>}
            </section>
          ))}
          <section className="panel">
            <h2>No storyline</h2>
            <ol>
              {ordered.filter((e) => !e.threadId).map((e) => (
                <li key={e.id}>{e.title}</li>
              ))}
            </ol>
            {ordered.every((e) => e.threadId) && <p className="dim">Every scene serves a storyline.</p>}
          </section>
        </main>
      )}

      {view === "outline" && (
        <main className="outline-wrap">
          <div className="row no-print outline-tools">
            <button onClick={() => window.print()}>Print outline</button>
            <button onClick={() => download(`${project.name.replace(/\s+/g, "-").toLowerCase()}-outline.md`, outlineMarkdown(project), "text/markdown")}>
              Download Markdown
            </button>
            <button onClick={() => download(`${project.name.replace(/\s+/g, "-").toLowerCase()}.storybones.json`, exportProject(project), "application/json")}>
              Export book (JSON)
            </button>
            <button onClick={() => fileRef.current?.click()}>Import book (JSON)</button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const imported = importProject(await file.text());
                  store.save(imported);
                  commit(imported);
                  setNotice(`Imported "${imported.name}".`);
                } catch {
                  setNotice("That file could not be read as a Storybones book.");
                }
                e.target.value = "";
              }}
            />
          </div>
          <article className="print-area outline">
            <h1>{project.name}</h1>
            {(() => {
              const groups: Array<{ chapter: string; scenes: Entry[] }> = [];
              for (const entry of ordered) {
                const ch = entry.fields.chapter || "Unchaptered";
                const last = groups[groups.length - 1];
                if (last && last.chapter === ch) last.scenes.push(entry);
                else groups.push({ chapter: ch, scenes: [entry] });
              }
              return groups.map((g) => (
                <section key={g.chapter}>
                  <h2>{g.chapter}</h2>
                  <ol>
                    {g.scenes.map((e) => (
                      <li key={e.id}>
                        <strong>{e.title}</strong>
                        {(e.fields.pov || e.fields.location) && (
                          <span className="dim"> — {[e.fields.pov && `POV: ${e.fields.pov}`, e.fields.location].filter(Boolean).join(" · ")}</span>
                        )}
                        {e.body && <p>{e.body.split("\n")[0]}</p>}
                      </li>
                    ))}
                  </ol>
                </section>
              ));
            })()}
          </article>
        </main>
      )}
    </div>
  );
}

interface SceneEditorProps {
  project: Project;
  entry: Entry;
  commit: (p: Project) => void;
  close: () => void;
  setNotice: (s: string) => void;
}

function SceneEditor({ project, entry, commit, close, setNotice }: SceneEditorProps) {
  const [refusal, setRefusal] = useState("");
  const patch = (p: Partial<Omit<Entry, "id" | "position" | "dependsOn">>) =>
    commit(updateEntry(project, entry.id, p));
  const patchField = (key: string, value: string) =>
    patch({ fields: { ...entry.fields, [key]: value } });

  const toggleDependency = (otherId: string, on: boolean) => {
    setRefusal("");
    if (!on) {
      commit(removeDependency(project, entry.id, otherId));
      return;
    }
    const result = addDependency(project, entry.id, otherId);
    if (result.ok) {
      commit(result.project);
    } else if (result.reason === "cycle") {
      const names = result.cycle
        .map((id) => project.entries.find((e) => e.id === id)?.title ?? "…")
        .join(" → ");
      setRefusal(`That would tie the book in a knot: ${names}. A scene can't depend on itself, even by a long road.`);
    } else {
      setRefusal("That link couldn't be made.");
    }
  };

  return (
    <aside className="editor no-print" aria-label="Scene editor">
      <div className="editor-head">
        <h2>Scene</h2>
        <button className="ghost" onClick={close}>Close</button>
      </div>
      <label>Title
        <input value={entry.title} onChange={(e) => patch({ title: e.target.value })} />
      </label>
      <label>What happens
        <textarea rows={4} value={entry.body} onChange={(e) => patch({ body: e.target.value })} />
      </label>
      <div className="grid2">
        <label>Chapter
          <input value={entry.fields.chapter ?? ""} onChange={(e) => patchField("chapter", e.target.value)} placeholder="Chapter 1" />
        </label>
        <label>POV
          <input value={entry.fields.pov ?? ""} onChange={(e) => patchField("pov", e.target.value)} placeholder="Whose eyes?" />
        </label>
        <label>Location
          <input value={entry.fields.location ?? ""} onChange={(e) => patchField("location", e.target.value)} />
        </label>
        <label>Status
          <select value={entry.status} onChange={(e) => patch({ status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Who is in it</legend>
        {project.entities.map((c) => (
          <label key={c.id} className="check">
            <input
              type="checkbox"
              checked={entry.entityIds.includes(c.id)}
              onChange={(e) => patch({
                entityIds: e.target.checked
                  ? [...entry.entityIds, c.id]
                  : entry.entityIds.filter((x) => x !== c.id),
              })}
            />
            <span className="dot small" style={{ background: c.color }} /> {c.name}
          </label>
        ))}
        {project.entities.length === 0 && <p className="dim">Add characters on the board first.</p>}
      </fieldset>
      <label>Storyline
        <select
          value={entry.threadId ?? ""}
          onChange={(e) => patch({ threadId: e.target.value || null })}
        >
          <option value="">None</option>
          {project.threads.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Must come after</legend>
        {project.entries.filter((e) => e.id !== entry.id).map((other) => (
          <label key={other.id} className="check">
            <input
              type="checkbox"
              checked={entry.dependsOn.includes(other.id)}
              onChange={(e) => toggleDependency(other.id, e.target.checked)}
            />
            {other.title}
          </label>
        ))}
        {refusal && <p className="warn" role="alert">{refusal}</p>}
      </fieldset>
      <button
        className="ghost danger"
        onClick={() => {
          if (window.confirm(`Delete the scene "${entry.title}"?`)) {
            commit(removeEntry(project, entry.id));
            close();
          }
        }}
      >
        Delete scene
      </button>
    </aside>
  );
}
