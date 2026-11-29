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
  ProjectStore,
  removeDependency,
  removeEntity,
  removeEntry,
  removeThread,
  renameProject,
  renameThread,
  updateEntity,
  updateEntry,
} from "@storybones/skeleton";
import type { Entry, Project } from "@storybones/skeleton";
import { buildSampleShift } from "./sample";
import { buildBrief, isDue, ownerName, severityOf, stationName } from "./brief";

const store = new ProjectStore("shiftline");
const PEOPLE_COLORS = ["#e0aa54", "#7ab648", "#5ea8a0", "#a86a9a", "#5e8ad8", "#d87a5e"];
const STATION_COLORS = ["#4a6fa8", "#a83a4a", "#7a5ea8", "#8a7a2e", "#3e7d74", "#94553a"];
const STATUSES = ["open", "acknowledged", "resolved"];
const SEVERITIES = ["note", "issue", "stop"];

type View = "home" | "board" | "chains" | "brief";

function download(filename: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fmtTime(at: string | null): string {
  if (!at) return "—";
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function toLocalInput(at: string | null): string {
  if (!at) return "";
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function App() {
  const [summaries, setSummaries] = useState(() => store.listProjects());
  const [project, setProject] = useState<Project | null>(null);
  const [view, setView] = useState<View>("home");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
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
    const sample = buildSampleShift();
    store.save(sample);
    setSummaries(store.listProjects());
    setProject(sample);
    setView("board");
    setNotice("Sample shift loaded — a jam that keeps happening, a fix waiting on its re-check, and one stop still open. Generate the brief when you're ready.");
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
          <h1>Shiftline</h1>
          <p className="tagline">Log what happened on the line, in order — and hand the next crew a brief that writes itself from the log.</p>
        </header>
        <main className="home">
          <section className="panel">
            <h2>Shifts</h2>
            {summaries.length === 0 && <p className="dim">No shifts yet. Start one, or open the sample night.</p>}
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
                      if (window.confirm(`Delete the shift log "${s.name}" for good?`)) {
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
                placeholder="Name a shift — e.g. Nov 29 — Nights…"
                aria-label="New shift name"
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
                Start shift
              </button>
            </div>
            <button className="sample" onClick={loadSample}>
              Load the sample shift — <em>one night on the line</em>
            </button>
          </section>
          <section className="panel how">
            <h2>How it works</h2>
            <p>Every entry is timed, placed, and owned. Group the repeats into a <strong>chain</strong> and the board shows the count — recurrence becomes a pattern, not an anecdote. At shift change, the <strong>brief</strong> is built from the log alone: still open, resolved, and what to watch first. Nothing in it that isn't in the log.</p>
            <p className="dim">Everything is saved on this device, in your browser. No account, no server, no signal required on the floor.</p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <ShiftView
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

interface ShiftViewProps {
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

function ShiftView({ project, view, setView, editingId, setEditingId, commit, savedAt, notice, setNotice, goHome }: ShiftViewProps) {
  const people = project.entities.filter((e) => e.kind === "person");
  const stations = project.entities.filter((e) => e.kind === "station");
  const byTime = useMemo(
    () =>
      [...project.entries].sort((a, b) => {
        if (a.at && b.at) return a.at < b.at ? -1 : a.at > b.at ? 1 : a.position - b.position;
        if (a.at) return -1;
        if (b.at) return 1;
        return a.position - b.position;
      }),
    [project],
  );

  const [statusFilter, setStatusFilter] = useState("all");
  const [stationFilter, setStationFilter] = useState("all");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickSeverity, setQuickSeverity] = useState("note");
  const [quickStation, setQuickStation] = useState("");
  const [newPerson, setNewPerson] = useState("");
  const [newStation, setNewStation] = useState("");
  const [newChain, setNewChain] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const editing = editingId ? project.entries.find((e) => e.id === editingId) ?? null : null;
  const visible = byTime.filter((e) => {
    if (statusFilter === "open" && e.status === "resolved") return false;
    if (statusFilter !== "all" && statusFilter !== "open" && e.status !== statusFilter) return false;
    if (stationFilter !== "all" && e.fields.station !== stationFilter) return false;
    return true;
  });
  const openCount = project.entries.filter((e) => e.status !== "resolved").length;
  const dueCount = project.entries.filter((e) => isDue(project, e)).length;

  const quickAdd = () => {
    if (!quickTitle.trim()) return;
    const next = addEntry(project, {
      title: quickTitle.trim(),
      at: new Date().toISOString(),
      status: "open",
      fields: { severity: quickSeverity, station: quickStation || stations[0]?.id || "" },
    });
    commit(next);
    setQuickTitle("");
  };

  return (
    <div className="page">
      <header className="topbar no-print">
        <button className="ghost" onClick={goHome}>← All shifts</button>
        <input
          className="book-title"
          value={project.name}
          aria-label="Shift name"
          onChange={(e) => commit(renameProject(project, e.target.value))}
        />
        <nav className="tabs" aria-label="Views">
          <button className={view === "board" ? "tab active" : "tab"} onClick={() => setView("board")}>Board</button>
          <button className={view === "chains" ? "tab active" : "tab"} onClick={() => setView("chains")}>Chains</button>
          <button className={view === "brief" ? "tab active" : "tab"} onClick={() => setView("brief")}>Brief</button>
        </nav>
        <span className="saved" role="status">{savedAt ? `Saved ${savedAt}` : "Autosaves on this device"}</span>
      </header>

      {notice && <p className="notice no-print" role="status">{notice}</p>}
      {(openCount > 0 || dueCount > 0) && view === "board" && (
        <p className="status-strip no-print">
          <strong>{openCount}</strong> still open{dueCount > 0 && <> · <strong>{dueCount}</strong> follow-up{dueCount > 1 ? "s" : ""} due</>}
        </p>
      )}

      {view === "board" && (
        <main className="board-wrap">
          <section className="roster no-print" aria-label="Crew and stations">
            <h2>Crew</h2>
            <ul className="chips">
              {people.map((c) => (
                <li key={c.id} className="chip">
                  <span className="dot" style={{ background: c.color }} />
                  <input value={c.name} aria-label="Person name" onChange={(e) => commit(updateEntity(project, c.id, { name: e.target.value }))} />
                  <input className="role" value={c.notes} aria-label="Role" placeholder="role" onChange={(e) => commit(updateEntity(project, c.id, { notes: e.target.value }))} />
                  <button className="ghost danger" aria-label={`Remove ${c.name}`} onClick={() => {
                    if (window.confirm(`Remove ${c.name} from the roster? They come off every entry they are on.`)) commit(removeEntity(project, c.id));
                  }}>×</button>
                </li>
              ))}
            </ul>
            <div className="row">
              <input value={newPerson} onChange={(e) => setNewPerson(e.target.value)} placeholder="Add a person…" aria-label="New person name" />
              <button onClick={() => {
                if (!newPerson.trim()) return;
                commit(addEntity(project, { name: newPerson.trim(), kind: "person", color: PEOPLE_COLORS[people.length % PEOPLE_COLORS.length]! }));
                setNewPerson("");
              }}>Add</button>
            </div>
            <h2>Stations</h2>
            <ul className="chips">
              {stations.map((s) => (
                <li key={s.id} className="chip">
                  <span className="dot square" style={{ background: s.color }} />
                  <input value={s.name} aria-label="Station name" onChange={(e) => commit(updateEntity(project, s.id, { name: e.target.value }))} />
                  <button className="ghost danger" aria-label={`Remove ${s.name}`} onClick={() => {
                    if (window.confirm(`Remove ${s.name}? Entries keep their text; the station tag comes off.`)) commit(removeEntity(project, s.id));
                  }}>×</button>
                </li>
              ))}
            </ul>
            <div className="row">
              <input value={newStation} onChange={(e) => setNewStation(e.target.value)} placeholder="Add a station…" aria-label="New station name" />
              <button onClick={() => {
                if (!newStation.trim()) return;
                commit(addEntity(project, { name: newStation.trim(), kind: "station", color: STATION_COLORS[stations.length % STATION_COLORS.length]! }));
                setNewStation("");
              }}>Add</button>
            </div>
            <h2>Issue chains</h2>
            <ul className="chips">
              {project.threads.map((t) => (
                <li key={t.id} className="chip">
                  <span className="dot" style={{ background: t.color }} />
                  <input value={t.name} aria-label="Chain name" onChange={(e) => commit(renameThread(project, t.id, e.target.value))} />
                  <span className="count">{entriesInThread(project, t.id).length}</span>
                  <button className="ghost danger" aria-label={`Remove chain ${t.name}`} onClick={() => {
                    if (window.confirm(`Remove the chain "${t.name}"? Its entries stay in the log.`)) commit(removeThread(project, t.id));
                  }}>×</button>
                </li>
              ))}
            </ul>
            <div className="row">
              <input value={newChain} onChange={(e) => setNewChain(e.target.value)} placeholder="Name a chain…" aria-label="New chain name" />
              <button onClick={() => {
                if (!newChain.trim()) return;
                commit(addThread(project, { name: newChain.trim(), color: "#a83a4a" }));
                setNewChain("");
              }}>Add</button>
            </div>
          </section>

          <section className="board" aria-label="Shift timeline">
            <div className="quickadd no-print">
              <input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && quickAdd()}
                placeholder="What happened? Type it, pick severity + station, Enter."
                aria-label="Quick entry title"
              />
              <select value={quickSeverity} onChange={(e) => setQuickSeverity(e.target.value)} aria-label="Severity">
                {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={quickStation} onChange={(e) => setQuickStation(e.target.value)} aria-label="Station">
                <option value="">station…</option>
                {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button onClick={quickAdd}>Log it</button>
            </div>
            <div className="filters no-print">
              <label>Status
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All</option>
                  <option value="open">Still open (incl. acknowledged)</option>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>Station
                <select value={stationFilter} onChange={(e) => setStationFilter(e.target.value)}>
                  <option value="all">All stations</option>
                  {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <span className="dim">{visible.length} of {project.entries.length} shown</span>
            </div>

            {visible.map((entry) => {
              const sev = severityOf(entry);
              const chain = project.threads.find((t) => t.id === entry.threadId);
              const due = isDue(project, entry);
              return (
                <article key={entry.id} className={`card sev-${sev}${entry.status !== "resolved" ? " is-open" : ""}`}>
                  <div className="card-main">
                    <div className="card-head">
                      <span className="time">{fmtTime(entry.at)}</span>
                      <button className="card-title" onClick={() => setEditingId(entry.id)}>{entry.title}</button>
                      <span className={`sev-label sev-text-${sev}`}>{sev}</span>
                      <span className={`status st-${entry.status}`}>{entry.status}</span>
                      {due && <span className="due">FOLLOW-UP DUE</span>}
                    </div>
                    {entry.body && <p className="card-body">{entry.body.split("\n")[0]}</p>}
                    <p className="card-meta">
                      <span>{stationName(project, entry)}</span>
                      <span>{ownerName(project, entry)}</span>
                      {chain && <span className="chain-name">chain: {chain.name} ({entriesInThread(project, chain.id).length})</span>}
                      {entry.dependsOn.length > 0 && (
                        <span>follows up: {entry.dependsOn.map((id) => project.entries.find((e) => e.id === id)?.title ?? "—").join(", ")}</span>
                      )}
                    </p>
                  </div>
                  <div className="card-tools no-print">
                    {entry.status !== "resolved" && (
                      <button onClick={() => commit(updateEntry(project, entry.id, { status: "resolved" }))}>Resolve</button>
                    )}
                    <button aria-label={`Delete ${entry.title}`} onClick={() => {
                      if (window.confirm(`Delete the entry "${entry.title}"?`)) commit(removeEntry(project, entry.id));
                    }}>×</button>
                  </div>
                </article>
              );
            })}
            {visible.length === 0 && <p className="dim empty">Nothing matches. Log the first entry above — title, severity, station, done.</p>}
          </section>

          {editing && (
            <EntryEditor project={project} entry={editing} commit={commit} close={() => setEditingId(null)} setNotice={setNotice} />
          )}
        </main>
      )}

      {view === "chains" && (
        <main className="chains">
          {project.threads.map((t) => (
            <section key={t.id} className="panel">
              <h2><span className="dot" style={{ background: t.color }} /> {t.name} <span className="count-big">{entriesInThread(project, t.id).length} entries</span></h2>
              <ol>
                {entriesInThread(project, t.id).map((e) => (
                  <li key={e.id}>
                    <span className="time">{fmtTime(e.at)}</span>{" "}
                    <button className="linklike" onClick={() => { setView("board"); setEditingId(e.id); }}>{e.title}</button>
                    <span className="dim"> — {stationName(project, e)} · {severityOf(e)} · {e.status}</span>
                  </li>
                ))}
              </ol>
              {entriesInThread(project, t.id).length === 0 && <p className="dim">No entries in this chain yet.</p>}
              {entriesInThread(project, t.id).length >= 2 && <p className="pattern">This has happened {entriesInThread(project, t.id).length} times in the log. A pattern, not an anecdote.</p>}
            </section>
          ))}
          {project.threads.length === 0 && <p className="dim">No chains yet. When the same thing happens twice, give it a chain on the board.</p>}
        </main>
      )}

      {view === "brief" && (
        <main className="brief-wrap">
          <div className="row no-print brief-tools">
            <button onClick={() => window.print()}>Print brief</button>
            <button onClick={() => download(`${project.name.replace(/\s+/g, "-").toLowerCase()}-brief.md`, buildBrief(project), "text/markdown")}>
              Download brief (.md)
            </button>
            <button onClick={() => download(`${project.name.replace(/\s+/g, "-").toLowerCase()}.shiftline.json`, exportProject(project), "application/json")}>
              Export log (JSON)
            </button>
            <button onClick={() => fileRef.current?.click()}>Import log (JSON)</button>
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
                  setNotice("That file could not be read as a Shiftline log.");
                }
                e.target.value = "";
              }}
            />
          </div>
          <article className="print-area brief">
            <pre>{buildBrief(project)}</pre>
          </article>
          <p className="dim no-print">Built from the log alone, the moment you open this page. Edit the log and the brief follows.</p>
        </main>
      )}
    </div>
  );
}

interface EntryEditorProps {
  project: Project;
  entry: Entry;
  commit: (p: Project) => void;
  close: () => void;
  setNotice: (s: string) => void;
}

function EntryEditor({ project, entry, commit, close, setNotice }: EntryEditorProps) {
  const [refusal, setRefusal] = useState("");
  const patch = (p: Partial<Omit<Entry, "id" | "position" | "dependsOn">>) =>
    commit(updateEntry(project, entry.id, p));
  const patchField = (key: string, value: string) =>
    patch({ fields: { ...entry.fields, [key]: value } });

  const toggleFollowUp = (otherId: string, on: boolean) => {
    setRefusal("");
    if (!on) {
      commit(removeDependency(project, entry.id, otherId));
      return;
    }
    const result = addDependency(project, entry.id, otherId);
    if (result.ok) commit(result.project);
    else if (result.reason === "cycle") {
      const names = result.cycle.map((id) => project.entries.find((e) => e.id === id)?.title ?? "…").join(" → ");
      setRefusal(`That follow-up would chase its own tail: ${names}.`);
    } else {
      setRefusal("That follow-up couldn't be set.");
    }
  };

  return (
    <aside className="editor no-print" aria-label="Entry editor">
      <div className="editor-head">
        <h2>Entry</h2>
        <button className="ghost" onClick={close}>Close</button>
      </div>
      <label>What happened
        <input value={entry.title} onChange={(e) => patch({ title: e.target.value })} />
      </label>
      <label>Details / resolution note
        <textarea rows={4} value={entry.body} onChange={(e) => patch({ body: e.target.value })} />
      </label>
      <div className="grid2">
        <label>Time
          <input type="datetime-local" value={toLocalInput(entry.at)} onChange={(e) => patch({ at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
        </label>
        <label>Severity
          <select value={severityOf(entry)} onChange={(e) => patchField("severity", e.target.value)}>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>Station
          <select value={entry.fields.station ?? ""} onChange={(e) => patchField("station", e.target.value)}>
            <option value="">—</option>
            {project.entities.filter((x) => x.kind === "station").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Status
          <select value={entry.status} onChange={(e) => patch({ status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Who handled it</legend>
        {project.entities.filter((x) => x.kind === "person").map((c) => (
          <label key={c.id} className="check">
            <input
              type="checkbox"
              checked={entry.entityIds.includes(c.id)}
              onChange={(e) => patch({
                entityIds: e.target.checked ? [...entry.entityIds, c.id] : entry.entityIds.filter((x) => x !== c.id),
              })}
            />
            <span className="dot small" style={{ background: c.color }} /> {c.name}
          </label>
        ))}
      </fieldset>
      <label>Issue chain
        <select value={entry.threadId ?? ""} onChange={(e) => patch({ threadId: e.target.value || null })}>
          <option value="">None</option>
          {project.threads.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Follows up on</legend>
        {project.entries.filter((e) => e.id !== entry.id).map((other) => (
          <label key={other.id} className="check">
            <input
              type="checkbox"
              checked={entry.dependsOn.includes(other.id)}
              onChange={(e) => toggleFollowUp(other.id, e.target.checked)}
            />
            {other.title} <span className="dim">({other.status})</span>
          </label>
        ))}
        {refusal && <p className="warn" role="alert">{refusal}</p>}
        {isDue(project, entry) && <p className="due-note">This follow-up is <strong>due</strong> — the work it follows up is resolved.</p>}
      </fieldset>
      <button
        className="ghost danger"
        onClick={() => {
          if (window.confirm(`Delete the entry "${entry.title}"?`)) {
            commit(removeEntry(project, entry.id));
            close();
          }
        }}
      >
        Delete entry
      </button>
    </aside>
  );
}
