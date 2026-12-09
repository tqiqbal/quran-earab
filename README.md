# Bayān · Quranic Arabic Study

A learning platform for the Arabic of the Quran: a course in five separate studies (Reading, Nahw, Sarf, Balāghah and Iʿrab) from the alphabet to full Iʿrab, with quizzes, writing and spot drills, spaced review, progress tracking, and Ayah Study for analysing any ayah word by word.

Project domain: `baynastudy.com`.

## Quick start

Requires Node.js 20 or later.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build in dist/
npm run preview      # serve the production build
npm run check:course # validate lesson, quiz, drill and glossary data
```

Built with [Vue 3](https://vuejs.org), [Naive UI](https://www.naiveui.com) and [Vite](https://vitejs.dev). There is no backend: the build is static files.

## What learners get

| Area | Route | What it does |
|---|---|---|
| Home | `#/` | Landing page for new learners; dashboard with next lesson, stats and the number of questions due for review for returning ones |
| Course | `#/learn` | 5 studies, 27 levels, 186 lessons, 775 quiz questions, one tab per study. Each lesson has a five-question check; 80% completes it. Each level (except the Iʿrab passages and one-lesson levels) ends with a checkpoint row |
| Lesson | `#/learn/:id` | Lesson content, Quranic practice questions linked to Ayah Study, writing drills (Sarf), spot-the-role drills (Nahw), spot-the-device drills (Balāghah), quiz, and Iʿrab passages |
| Practice | `#/practice` | Spaced review of missed questions, glossary terms and spot drills (due today, then after 1, 3, 7 and 21 days), mixed quizzes by scope, glossary term cards (Arabic → meaning or back) by area, whole-ayah parsing (16 ayahs from the Iʿrab passages, every word part named with its role and status), spot drills (56 Nahw roles, 41 Balāghah devices) by branch, 96 Sarf writing drills by topic. `?tab=spot` opens a tab directly |
| Ayah Study | `#/ayah/:surah/:ayah` | Translation, word-by-word meanings, word analysis (root, form, role) and the full Iʿrab |
| Progress | `#/progress` | Streaks, XP, activity calendar, progress by level, quiz history |
| Glossary | `#/glossary` | Grammar terms with meanings and links to their lessons, and a link to practise them. `?q=` prefills the filter |
| Checkpoint | `#/checkpoint/:level` | A 15-question test drawn evenly from a level's lesson checks, new each attempt. 80% masters the level; missed questions join Review and the lessons they came from are listed |
| Search | `#/search` | Lessons (titles, summaries and body text), glossary terms and surahs, ignoring vowel marks and accents. `2:255` opens that ayah. Press `/` anywhere, or use the header button |
| Account | `#/account` | Optional sign-in and cross-device sync |
| Privacy | `#/privacy` | Privacy policy (also at `privacy.html`, for Google's consent screen) |

The studies, each numbered from level 1: **Reading** (1 level) · **Nahw** (13: chapters 1–20, the extra chapters on Quranic style, and topics beyond the book) · **Sarf** (6: chapters 1–13 and nisbah) · **Balāghah** (4: chapters 1–13) · **Iʿrab** (3: famous short surahs and ayahs, the rest of Juz ʿAmma, and longer passages; notes cite Nahw, Sarf and Balāghah sections). `curriculum.json` lists the studies under `tracks`; each level has a `track` and a `number` within it, and its `id` names its file. Each study follows its book chapter by chapter, using the book's terms and labels: in Nahw, mubtadaʾ, khabar and mutaʿalliq bil-khabar, the six kinds of mafʿūl, normal, light and lightest; in Sarf, jidhr, bāb and ṣīghah, the ṣarf ṣaghīr and Families II–X by their bāb names; in Balāghah, the four components of tashbīh, istiʿārah taṣrīḥiyyah and makniyyah, majāz mursal and ʿaqlī, khabar and inshāʾ, ījāz and iṭnāb, through to jinās, sajʿ and tahakkum. Explanations and examples are original; examples are taken from the Quran.

Old URLs (`nahw.html?surah=…`, `sarf-learn.html#…`, `learn.html#lesson/…`) redirect into the app. `haadi.html` is a separate support page and is served unchanged.

## Project structure

```
index.html              Vite entry
src/
  main.js, router.js    App start and hash routes
  App.vue               Theme (light/dark) and Naive UI providers
  components/           AppShell (sidebar, header, mobile nav), QuizRunner, DrillRunner,
                        ArabicKeyboard, LessonBlocks
  views/                One file per route
  store/progress.js     Learner progress, streaks, XP and Supabase sync
  lib/course.js         Course data loading and text formatting
  lib/quran.js          Ayah data, Iʿrab sanitising, word meanings, word analysis
  lib/search.js         Course search index, matching and snippets
public/
  course/               curriculum.json, level-1…27.json, drills.json, nahw-drills.json, balaghah-drills.json, irab-drills.json, glossary.json
  data/                 Pre-scraped ayah data and word annotation indexes
  sw.js                 Offline support (network first, cache fallback)
scripts/check-course.mjs
supabase/schema.sql
scraper/                Python scraper for public/data
```

## Writing lessons

`public/course/curriculum.json` lists levels and lessons. Each level points to a `level-N.json` file whose `lessons` object holds, per lesson id:

- `blocks`: `p`, `h`, `note`, `examples` (`items` of `ar`, `tr`, `en`), `table` (`head`, `rows`), or `html` (course-authored HTML only). In text, wrap Arabic in `[[...]]` and emphasis in `**...**`.
- `quiz`: five questions of `q`, four `options`, the answer index `a`, and `why`.
- `progress.levels` holds checkpoint results: `{ passed, best, tries, at, last }` per level id. A pass is never undone; syncing keeps either device's pass and the higher best. A mastered level adds 100 XP.
- `progress.missed` is the review queue: `{ step, due, misses, seen }` per quiz question (`lesson#index`), spot drill (`role:id`, `spot:id`), glossary term (`term:tr@lesson`) or parsed word part (`parse:ayahId.n`). A miss sets step 0, due today. A correct answer to a due item moves it on by `REVIEW_DAYS` (1, 3, 7, 21) and retires it after the last; an early answer changes nothing. Older saves with a miss count convert to due-today entries. Syncing keeps the entry answered most recently, and Practice drops keys whose question no longer exists.
- `nahw-drills.json` and `balaghah-drills.json` share one shape: `branches`, `labels` (name, Arabic, branch, and the lessons that show them) and `drills` (`label`, `surah`, `ayah`, optional `to`, `ar`, `why`, plus `mark`, the index of the word to name in Nahw, or `look`, what to read for in Balāghah). The wrong choices come from the label's own branch. `ar` must be cut exactly from `public/data/surah-N.json`; `check:course` compares it with that text. Answers are stored in `progress.drills` as `role:<id>` (Nahw) or `spot:<id>` (Balāghah).
- Optional `practice` (Quranic questions `q`/`a` with `surah`, `ayah` and optional `word`, linking into Ayah Study; set `rich: true` to write them with `[[...]]` markup instead of HTML), `drills` (drill topics from `drills.json`), or `passage` (`[surah, from, to]`, completed by studying each ayah).

Run `npm run check:course` after editing. Lesson text is original to this project: do not copy passages or exercises from published textbooks.

## Learner accounts

Progress is saved in the browser. Accounts are optional and add sign-in and sync across devices through [Supabase](https://supabase.com).

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor. It creates one `progress` table with row level security, so learners can only read and write their own row, and a `delete_account()` function that lets a signed-in learner delete their own account (their progress row goes with it).
2. Under Authentication → URL Configuration, add the site address as the site URL and as a redirect URL.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key. For GitHub Pages, add the same names as repository **variables** (Settings → Secrets and variables → Actions → Variables).
4. Set `VITE_GOOGLE_SIGN_IN=true` only after enabling the Google provider in Supabase.

Sign-in links (Google, email confirmation, password reset) use the PKCE flow and return to the site root with `?code=`; the page to reopen is kept in `sessionStorage`. In the Google Cloud OAuth client, the authorised redirect URI is the Supabase callback, `https://<project>.supabase.co/auth/v1/callback`.

Sync merges the account's copy with the browser's on sign-in, when the tab comes back into view (at most every 30 seconds), and on reconnecting; each change uploads a second later. The Account page shows when progress last synced, with **Sync now**, and the header shows a cloud icon while sync is offline or failing. Anyone, signed in or not, can download progress as a JSON backup and add one back; adding merges, so nothing already done is lost.

## Deploying

`.github/workflows/deploy.yml` validates the course, builds, and publishes `dist/` to GitHub Pages on every push to `main`. In the repository settings, set **Pages → Source** to **GitHub Actions**. For the custom domain, set it under Pages settings or add `public/CNAME`.

The build uses relative paths and hash routes, so it also works from any static host or subfolder.

## Disclaimer

**IMPORTANT: Please read this disclaimer carefully before using this application.**

This application is an educational tool created for learning purposes only. Users should be aware of the following:

### Third-Party Services
- This application uses **third-party APIs and websites** that are **NOT owned, controlled, or maintained** by this project
- The content is fetched from:
  - **quranapi.pages.dev** - for Surah lists and translations
  - **surahquran.com** - for E'arab (grammatical analysis) content
  - **api.quran.com** - for English word-by-word meanings
- These services are independent and may change, become unavailable, or modify their content at any time

### Content Ownership
- **All Quranic content, translations, and E'arab analysis belong to their respective original sources**
- This application does not claim ownership of any fetched content
- Content is displayed in its original form from the source websites
- All copyrights and intellectual property rights remain with the original content providers

### Service Availability
- The application depends on external services and CORS proxy servers
- **Service availability is NOT guaranteed** and may be affected by:
  - API or website downtime
  - CORS proxy service interruptions
  - Network connectivity issues
  - Changes to source website structure
- If content fails to load, users can access the original sources directly via provided links

### CORS Proxy Usage
- This application uses public CORS proxy services to fetch content:
  - api.allorigins.win
  - corsproxy.io
  - 
  - api.codetabs.com
- **These are third-party services** with their own terms and usage policies
- The availability and reliability of these proxies are beyond our control
- Users should be aware that content passes through these intermediate servers

### Educational Purpose
- This application is intended **solely for educational purposes** to facilitate learning Arabic grammar through Quranic verses
- It is designed to supplement traditional learning methods, not replace them
- Users are encouraged to verify content with authentic Islamic scholarly sources

### No Warranty
- This application is provided "AS IS" without any warranties, express or implied
- The developers make no guarantees about:
  - Accuracy of fetched content
  - Availability or uptime of the service
  - Compatibility with all browsers or devices
  - Freedom from errors or interruptions

### Respect for Source Terms
- Users are expected to respect the terms of service of all source websites and APIs
- Commercial use of content should comply with the original sources' licensing terms
- This tool should not be used to circumvent any access restrictions or terms of service of source websites

### Privacy
- This application runs entirely in the user's browser (client-side)
- Study progress and preferences are saved locally in the browser
- However, requests to third-party APIs and proxy services are subject to their respective privacy policies

### Recommendation
For the most authentic and reliable content, users are encouraged to visit the source websites directly:
- [surahquran.com](https://surahquran.com) - for E'arab analysis
- [quranapi.pages.dev](https://quranapi.pages.dev) - for Quran data and translations
- [Quran.com](https://quran.com) - for English word-by-word meanings

**By using this application, you acknowledge that you have read and understood this disclaimer.**

---

## Performance Enhancement: Python Scraper

### Overview

To eliminate dependency on unreliable CORS proxy servers and improve performance, this project includes a Python scraper that pre-fetches all E'arab (grammatical analysis) and translation data.

### Benefits

- ⚡ **Fast Loading**: Load times reduced from 5-10 seconds to <1 second
- 🚀 **No CORS Issues**: Eliminates dependency on third-party proxy servers
- 📴 **Offline Capability**: Complete offline functionality with pre-scraped data
- 🔄 **Backward Compatible**: Automatically falls back to CORS proxies if local data unavailable

### Data Architecture

**Pre-Scraped Data:**
- 114 JSON files (one per surah) in `/data` folder
- Contains E'arab HTML and translations for all ~6,236 ayahs
- Total size: ~50-100MB
- Committed to repository for instant availability

**Loading Strategy:**
1. **Primary**: Load from local JSON files (`public/data/surah-{N}.json`)
2. **Fallback**: Use CORS proxies if local data unavailable

### Using the Scraper

#### Quick Start

```bash
cd scraper

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Scrape all surahs (takes 2-4 hours)
python scraper.py
```

#### Commands

```bash
# Scrape all 114 surahs
python scraper.py

# Test with single surah
python scraper.py --surah 1

# Scrape range of surahs
python scraper.py --start 1 --end 10
```

#### Output

- **Data files**: `public/data/surah-{1-114}.json`
- **Manifest**: `public/data/manifest.json` (index of all files)
- **Errors**: `public/data/scraping_errors.json` (if any errors occur)

### Scraper Features

- ✅ Respectful rate limiting (1 second between requests)
- ✅ Automatic retry with exponential backoff
- ✅ Progress bars and logging
- ✅ Error tracking and recovery
- ✅ Resume capability

See [scraper/README.md](scraper/README.md) for detailed documentation.

## APIs Used

### 1. Surah List API
**Endpoint**: `https://quranapi.pages.dev/api/surah.json`

**Purpose**: Fetches list of all 114 Surahs

**Response Structure**:
```json
[
  {
    "number": 1,
    "name": "Al-Fatihah",
    "englishName": "The Opening",
    "englishNameTranslation": "The Opening",
    "numberOfAyahs": 7,
    "revelationType": "Meccan"
  },
  ...
]
```

**Usage**: Populates the Surah dropdown on page load

### 2. Translation API
**Endpoint**: `https://quranapi.pages.dev/api/{surahNo}/{ayahNo}.json`

**Purpose**: Fetches translations for specific ayah

**Example**: `https://quranapi.pages.dev/api/3/4.json`

**Response Structure**:
```json
{
  "surahNo": 3,
  "surahName": "Ali 'Imran",
  "surahNameArabic": "آل عمران",
  "ayahNo": 4,
  "totalAyah": 200,
  "english": "English translation text...",
  "urdu": "اردو ترجمہ...",
  "arabic": "Arabic text..."
}
```

**Usage**: Displays English and Urdu translations after E'arab content

### 3. E'arab Content Source
**URL Pattern**: `https://surahquran.com/quran-search/e3rab-aya-{ayah}-sora-{surah}.html`

**Purpose**: Source for grammatical analysis content

**Example**: `https://surahquran.com/quran-search/e3rab-aya-4-sora-3.html`

**Access Method**: Fetched via CORS proxies (see Technical Architecture)

### 4. English word meanings

Nahw calls the Quran.com verse endpoint with `words=true&language=en&word_fields=text_uthmani`. The reader uses the returned Arabic word and English meaning together, skipping end-of-ayah markers. The panel offers a retry and a Quranic Arabic Corpus link if the service is unavailable.

The current static site uses the unauthenticated endpoint while it remains available. The supported Quran Foundation replacement requires server-side credentials. [Migration guide](https://api-docs.quran.com/docs/quickstart/migration/)

## Credits

- Surah list and translations: [quranapi.pages.dev](https://quranapi.pages.dev)
- Iʿrab: [surahquran.com](https://surahquran.com)
- Word-by-word meanings: [Quran.com](https://quran.com)
- Morphology: [Quranic Arabic Corpus](https://corpus.quran.com); syntactic roles: MASAQ (see `public/data/word-analysis-sources.md`)

## License

This project is open source and available for educational purposes.
