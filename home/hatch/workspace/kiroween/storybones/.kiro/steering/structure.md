# Structure — Storybones

```
/
├── .kiro/
│   ├── specs/
│   │   ├── skeleton-core/     requirements.md · design.md · tasks.md
│   │   ├── chapterhouse/      requirements.md · design.md · tasks.md
│   │   └── shiftline/         requirements.md · design.md · tasks.md
│   ├── steering/              product.md · tech.md · structure.md
│   └── hooks/                 hook definitions (test-on-save, docs refresh)
├── packages/
│   └── skeleton/              the core engine + its PBT suite
├── apps/
│   ├── chapterhouse/          App 1 (separate folder — a category requirement)
│   └── shiftline/             App 2 (separate folder — a category requirement)
├── LICENSE                    MIT
└── README.md                  what it is, how to run each app, links to demos
```

**Placement rules.**
- If code is used by both apps, it belongs in `packages/skeleton` — or it is
  duplicated knowingly and the duplication is logged. Never a third shared
  folder that quietly becomes a second core.
- App-specific vocabulary, screens, and templates live inside that app's
  folder only. Chapterhouse code never imports from Shiftline or vice versa;
  both import only from the skeleton.
- Demo/sample data lives inside each app (it is part of that app's first-run
  experience), built from the app's own domain fixtures.
- The README links both live demos in its first screenful — a judge who lands
  on the repo should be one click from a running app.

**Definition of done for any spec task.**
The feature works in the deployed build (not only locally) · its tests pass ·
the build log has its entry · if it changed user-visible behavior, the app's
sample data or walkthrough still makes sense.
