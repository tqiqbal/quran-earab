# Bayān Study

Bayān is a Vue 3 + Naive UI learning platform for Quranic Arabic (reading, Nahw, Sarf, Iʿrab), built with Vite. See CLAUDE.md for architecture and README.md for content format, accounts and deployment. Run `git status --short` before editing and preserve existing changes. The project domain is `baynastudy.com`.

## Preview

`npm install`, then `npm run dev` and open the printed localhost URL. Learner progress is stored per origin.

## Checks

- `npm run check:course` and `npm run build` must pass.
- Verify at 1440 × 900 and 375 × 812, in light and dark themes.
- Open `#/ayah/1/5?word=4` and confirm **نَسْتَعِينُ** opens with root **ع و ن** and links to the Weak verbs lesson.
- Complete a lesson check with 4 of 5 correct and confirm the lesson is marked complete and the missed question appears under Practice → Review mistakes.
