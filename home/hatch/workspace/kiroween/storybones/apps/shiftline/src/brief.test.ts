/**
 * The sample shift's brief is a golden fixture: the brief generator is a
 * pure function, so the acceptance path can be asserted exactly — the new
 * stop lands under Watch first, the follow-up is listed as due, and the
 * chain count is right. If a change alters the brief, it alters this test
 * on purpose, in review — never by accident.
 */
import { describe, expect, it } from "vitest";
import { buildSampleShift } from "./sample";
import { buildBrief, isDue } from "./brief";

describe("sample shift brief (acceptance)", () => {
  const project = buildSampleShift();
  const brief = buildBrief(project);

  it("names the shift and counts by severity", () => {
    expect(brief).toContain("# Handoff brief — Nov 28 — Nights");
    expect(brief).toContain("note: 4 · issue: 2 · stop: 1");
  });

  it("puts the open stop under Watch first", () => {
    const watch = brief.split("## Watch first")[1]!.split("## Still open")[0]!;
    expect(watch).toContain("Jam at Station 3 — film misfeed again");
  });

  it("lists the follow-up as due — its predecessor is resolved", () => {
    const followUp = project.entries.find((e) => e.title === "Re-check the Conveyor B sensor")!;
    expect(isDue(project, followUp)).toBe(true);
    const watch = brief.split("## Watch first")[1]!.split("## Still open")[0]!;
    expect(watch).toContain("Re-check the Conveyor B sensor");
    expect(watch).toContain("follow-up now due");
  });

  it("reports the recurring jam as a chain of two — a pattern, not an anecdote", () => {
    expect(brief).toContain("Chain: Station 3 film jams");
    expect(brief).toContain("2 entries this shift");
  });

  it("lists what is still open and what was resolved, from the log alone", () => {
    const open = brief.split("## Still open")[1]!.split("## Resolved this shift")[0]!;
    expect(open).toContain("Jam at Station 3 — film misfeed again");
    expect(open).toContain("Re-check the Conveyor B sensor");
    const resolved = brief.split("## Resolved this shift")[1]!;
    expect(resolved).toContain("Quality hold — seal check failed on two cases");
    expect(resolved).toContain("Sensor fault on Conveyor B");
  });

  it("is deterministic: the same log writes the same brief", () => {
    expect(buildBrief(buildSampleShift())).toBe(buildBrief(buildSampleShift()));
  });
});
