#!/usr/bin/env node
/**
 * Domain-word guard for the skeleton core.
 *
 * The skeleton-core spec (§6) forbids app-domain vocabulary anywhere in
 * packages/skeleton — code, comments, or test names. If a domain word
 * appears there, the spec has leaked: fix the leak, don't rename the app
 * concept. This script is run by the skeleton-guard Kiro hook on every
 * core save and in CI.
 *
 * Exit 0 = clean. Exit 1 = leak(s) printed with file:line.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = new URL("../packages/skeleton", import.meta.url).pathname;

// App-domain words from both apps. Word-boundary matched, case-insensitive.
// "entry/entries/entity/project/thread" are CORE words and are allowed.
// Plurals included explicitly so "scenes" can't slip past "scene".
const DOMAIN_WORDS = [
  "scene", "scenes", "chapter", "chapters", "storyline", "storylines",
  "character", "characters", "novel", "fiction", "writer", "book", "books",
  "incident", "incidents", "shift", "shifts", "station", "stations",
  "factory", "floor", "crew", "handoff", "brief", "severity",
  "operator", "operators", "manuscript", "plot",
];

const pattern = new RegExp(`\\b(${DOMAIN_WORDS.join("|")})\\b`, "i");
const exts = new Set([".ts", ".tsx", ".js", ".md", ".json"]);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (exts.has(extname(name))) out.push(p);
  }
  return out;
}

let leaks = 0;
for (const file of walk(ROOT)) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    const m = line.match(pattern);
    if (m) {
      leaks++;
      console.error(`DOMAIN LEAK ${file}:${i + 1} — "${m[0]}" :: ${line.trim()}`);
    }
  });
}

if (leaks > 0) {
  console.error(`\n${leaks} domain leak(s) in packages/skeleton. The core stays domain-free — fix the leak.`);
  process.exit(1);
}
console.log("Domain guard: packages/skeleton is clean.");
