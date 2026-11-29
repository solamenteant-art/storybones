# Build log — Storybones

The honest record of the build: what was done, in what order, what the
tools did and didn't do, and what was cut and why. This log becomes the
basis of the submission write-up; nothing here is polished after the fact.

## Sun Nov 29, 2026 — the sprint starts

- The project existed as a complete spec pack (skeleton-core, chapterhouse,
  shiftline, steering) written Nov 19, but **no code had been built** when
  the day began. A benchmark check against the 2025 winners found no repo,
  no scaffold, no deploys — the gap was reported plainly, and the call was
  an emergency sprint from the specs, both apps, starting today.
- The 4,000 Kiroween credits landed this morning (approved; redeemed by the
  entrant). The demo narration was recorded today by the entrant (take 2,
  1:49, zero edit points) — before the apps it narrates existed. The edit
  will carry the length; the performance stays his.
- Repo creation route, honestly: the GitHub App integration refused
  repo creation (403, not accessible by integration) and the legacy API
  credential on file returned 401 (a token rotated during an unrelated
  Nov 27–28 infrastructure episode). The repo was therefore created in the
  entrant's own signed-in browser session — the route the plan originally
  specified — and code pushes ride the API routes that do work.
- `.kiro` structure committed first, before any code: steering split into
  product / tech / structure; each spec split into requirements / design /
  tasks. The `.gitignore` deliberately does **not** ignore `.kiro`.
- The skeleton-guard hook was written before the core it guards: on any
  save under `packages/skeleton`, it runs the domain-word guard, the core
  typecheck, and the PBT suite. If the category's central claim — one
  domain-free engine — ever leaks, the hook is the thing that says so.
- Tooling note, kept honest: the sandbox's bundled npm crashed on the
  vitest 4 packument (`edgesOut` in arborist) — the suite pins vitest 3 /
  fast-check 3, which install cleanly. No behavior difference for our use.
- Skeleton core built and verified the same day: types, all operations
  (project / entity / entry / ordering / dependencies / threads / queries),
  localStorage adapter with per-app namespaces. Typecheck clean under
  strict + noUncheckedIndexedAccess. PBT suite green: 8 tests, five
  invariants at 100–200 generated runs each, plus the named cycle catch —
  closing a dependency loop is refused and the refusal names every entry
  in the loop (that refusal is what Chapterhouse's plot-hole warning and
  Shiftline's follow-ups stand on). Domain guard: clean.
- Repo created: https://github.com/solamenteant-art/storybones (public,
  MIT, description set). The `.kiro` pack went in ahead of the code.
- Chapterhouse built to its spec: home / board (drag reorder + keyboard
  moves, chapter dividers, storyline stripes, order-violation warnings on
  the card) / scene editor (characters, storyline, must-come-after with
  the core's cycle refusal in plain words) / storylines / outline (print
  stylesheet, Markdown download, JSON export-import). Sample book "The
  Salt Road" loads in one click, with its bell → inscription dependency
  armed for the plot-hole demonstration. Typecheck clean; production
  build green (~77 KB gzip).
- Shiftline built to its spec: home / board (quick-add in seconds,
  labeled severity borders, status + station filters, FOLLOW-UP DUE
  badges) / entry editor (follow-ups with cycle refusal) / chains with
  counts / brief. The brief generator is a pure function over core
  queries; its acceptance test is a golden fixture on the sample shift —
  6 tests green, including "the same log writes the same brief."
- Both apps are five screens with the same shape on purpose: one
  skeleton, two bodies. Neither imports a line from the other.
- Layout fix, same day: the first five pushes carried absolute local
  paths as repository paths, so the whole tree landed nested under a
  `home/hatch/...` folder and GitHub Actions saw no workflow at all.
  Caught by checking the deployed URL (404) instead of trusting the push
  receipts. Re-pushed at the true root in five commits, deleted the
  nested copies file by file, and set the Pages source to GitHub Actions.
  Lesson kept: a push receipt proves a commit exists, not that the tree
  is shaped the way you think it is — verify the layout, then the URL.
- Deployed: GitHub Pages live at solamenteant-art.github.io/storybones
  (landing + both apps, all verified 200). The workflow file itself had
  to be created through the web UI — the API integration lacks the
  workflows permission (403) — one commit, run #1 green in 33 s.
- Cold acceptance walks passed on the deployed builds: Chapterhouse's
  plot-hole warning fires and clears exactly as specced; Shiftline's
  brief leads with the open stop, flags the due follow-up, and names
  the chain a pattern. Both sample fixtures load clean.
