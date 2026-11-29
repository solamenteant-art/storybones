/**
 * The handoff brief generator.
 *
 * A pure function from a project to brief text — a template over core
 * queries. No LLM, no network, no embellishment: every line in the brief
 * traces to something a person typed into the log. If it isn't in the log,
 * it isn't in the brief.
 *
 * Ages are measured against the newest timestamp in the log, so the brief
 * is a function of the log alone — the same log always writes the same
 * brief (which is what makes the golden-file test possible).
 */
import { entriesInThread } from "@storybones/skeleton";
import type { Entry, Project } from "@storybones/skeleton";

export const SEVERITIES = ["note", "issue", "stop"] as const;

export function severityOf(entry: Entry): string {
  return entry.fields.severity || "note";
}

export function stationName(project: Project, entry: Entry): string {
  const id = entry.fields.station;
  if (!id) return "—";
  return project.entities.find((e) => e.id === id)?.name ?? "—";
}

export function ownerName(project: Project, entry: Entry): string {
  const person = entry.entityIds
    .map((id) => project.entities.find((e) => e.id === id))
    .find((e) => e?.kind === "person");
  return person?.name ?? "—";
}

/** An entry is DUE when it follows up work that is already resolved. */
export function isDue(project: Project, entry: Entry): boolean {
  if (entry.status === "resolved" || entry.dependsOn.length === 0) return false;
  return entry.dependsOn.every((id) => {
    const dep = project.entries.find((e) => e.id === id);
    return dep !== undefined && dep.status === "resolved";
  });
}

function fmtTime(at: string | null): string {
  if (!at) return "—";
  const d = new Date(at);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function ageText(project: Project, entry: Entry): string {
  if (!entry.at) return "no time logged";
  const times = project.entries
    .map((e) => e.at)
    .filter((x): x is string => x !== null)
    .sort();
  const latest = times[times.length - 1];
  if (!latest) return "";
  const ms = new Date(latest).getTime() - new Date(entry.at).getTime();
  const mins = Math.max(0, Math.round(ms / 60000));
  if (mins < 60) return `${mins}m old at last entry`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, "0")}m old at last entry`;
}

function line(project: Project, entry: Entry): string {
  return `- ${fmtTime(entry.at)} — **${entry.title}** (${stationName(project, entry)}, ${severityOf(entry)}, ${ownerName(project, entry)}, ${ageText(project, entry)})`;
}

export function buildBrief(project: Project): string {
  const entries = [...project.entries].sort((a, b) => a.position - b.position);
  const timed = entries.filter((e) => e.at !== null);
  const windowText =
    timed.length > 0
      ? `${fmtTime(timed[0]!.at)} – ${fmtTime(timed[timed.length - 1]!.at)}`
      : "no timed entries";

  const counts = new Map<string, number>();
  for (const e of entries) counts.set(severityOf(e), (counts.get(severityOf(e)) ?? 0) + 1);

  const open = entries.filter((e) => e.status !== "resolved");
  const resolved = entries.filter((e) => e.status === "resolved");
  const due = entries.filter((e) => isDue(project, e));
  const openStops = open.filter((e) => severityOf(e) === "stop");
  const busyChains = project.threads
    .map((t) => ({ thread: t, entries: entriesInThread(project, t.id) }))
    .filter((c) => c.entries.length >= 2);

  const watchFirst: string[] = [
    ...openStops.map((e) => line(project, e)),
    ...due
      .filter((e) => !openStops.includes(e))
      .map((e) => `${line(project, e)} — follow-up now due`),
    ...busyChains.map(
      (c) => `- **Chain: ${c.thread.name}** — ${c.entries.length} entries this shift. It is a pattern, not an anecdote.`,
    ),
  ];

  const out: string[] = [
    `# Handoff brief — ${project.name}`,
    "",
    `Window: ${windowText} · ${entries.length} entries · ` +
      SEVERITIES.map((s) => `${s}: ${counts.get(s) ?? 0}`).join(" · "),
    "",
    "## Watch first",
    ...(watchFirst.length > 0 ? watchFirst : ["- Nothing flagged."]),
    "",
    "## Still open",
    ...(open.length > 0 ? open.map((e) => line(project, e)) : ["- Nothing open. The line is clean."]),
    "",
    "## Resolved this shift",
    ...resolved.map((e) => {
      const note = e.body.split("\n")[0];
      return `- ${fmtTime(e.at)} — **${e.title}** (${stationName(project, e)})${note ? ` — ${note}` : ""}`;
    }),
    ...(resolved.length === 0 ? ["- Nothing resolved yet."] : []),
    "",
    "_Built from the log alone. If it isn't in the log, it isn't in the brief._",
  ];
  return out.join("\n");
}
