# CLAUDE.md

Guidance for Claude Code in this repository.

## Commands

```bash
npm install
npm run dev           # Vite dev server
npm run build         # static build in dist/
npm run check:course  # validate course JSON; run after editing lessons
```

## Architecture

Vue 3 + Naive UI single-page app built with Vite. Hash routing (`createWebHashHistory`) so it runs on GitHub Pages and any static host. No backend.

- `src/components/AppShell.vue`: sidebar menu on desktop, header and bottom tab bar on phones (≤800px).
- `src/App.vue`: Naive UI theme overrides for light and dark. Brand green `#254c3e` (light) / `#8fc7a4` (dark). Fonts: DM Sans (UI), Lora (headings), Amiri and Amiri Quran (Arabic). CSS variables for custom styling live in `src/styles.css`.
- `src/store/progress.js`: the single source of learner state (`lessons`, `activity`, `missed`, `drills`, `ayahs`, `attempts`), persisted to `localStorage` key `bayanProgress` and synced to Supabase table `progress` when `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` are set. `merge()` combines devices without losing completions.
- `src/lib/course.js`: loads `public/course/*.json`; `rich()` renders `[[Arabic]]` and `**bold**`.
- `src/lib/quran.js`: Ayah Study data. Local `public/data/surah-N.json` first, then quranapi.pages.dev plus CORS proxies. `sanitize()` strips third-party Iʿrab HTML to safe tags; always pass Iʿrab through it before `v-html`. Word meanings come from api.quran.com; word analysis matches against `public/data/word-morphology.json` and `word-syntax.json`.
- Views in `src/views/`, one per route.

## Content rules

- Lessons, quizzes and glossary entries must be original writing. The reference PDFs in the repo root are git-ignored and must never be copied from.
- Every lesson needs a five-question `quiz` (four distinct options) or a `passage`.
- Only course-authored HTML may use the `html` block type.

## Conventions

- Arabic text gets `lang="ar" dir="rtl"` and the Amiri font; Quran text uses `.quran` (Amiri Quran).
- Check pages at desktop and 375px phone width, light and dark.
- Old `.html` URLs in `public/` are redirect stubs into the app; keep them. `public/haadi.html` (with `style.css`, `script.js`) is a separate support page; leave it.
- `scraper/` writes to `public/data/`.
