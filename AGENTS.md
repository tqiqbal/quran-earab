# Bayān Study

Bayān is a static Quranic Arabic learning site for Nahw (grammar and Iʿrab) and Sarf (morphology). Run `git status --short` before editing and preserve existing changes. The project domain is `baynastudy.com`.

## Where to work

- `index.html` is Home, with a link to resume the last ayah. The main menu contains Home, Learn, Nahw, Sarf, and an account link. About and Haadi are in the footer.
- `learn.html` is the course path and lesson player (`learn.js`), driven by `course/curriculum.json` and `course/level-N.json`. `app.js` holds learner progress (`window.Bayan`), optional Supabase sync configured in `config.js`, and service worker registration. `account.html` handles sign-in. See README for the lesson format and account setup.
- `nahw.html` contains the ayah picker, word-by-word English, and Iʿrab. `word-meanings.js` fetches the English glosses. `word-analysis.js` renders the root, Sarf form, and grammatical role from the local annotation indexes under `data/`.
- `sarf-learn.html` contains eight lessons and Quranic examples. `sarf-course.js` manages lesson navigation and resume. `sarf-drills.js` saves rounds, draft answers, and missed questions by topic or lesson in the browser.
- `style.css` is shared across the site. Verify layout and interactions at desktop and phone widths.
- See `data/word-analysis-sources.md` for annotation provenance and `scraper/build_word_analysis.py` for how the indexes are built.

## Preview

From the repository root, run `python3 -m http.server 8766 --bind 127.0.0.1` and open `http://127.0.0.1:8766/`. Browser-saved study state is scoped to the preview origin.

## Browser regression checks

- The launch browser checks used 1440 × 900 px desktop and 390 × 844 px mobile viewports. Arabic search, Arabic-Indic ayah references, word navigation, Sarf drill entry, and drill resume were exercised on the mobile viewport. Nahw search and ayah entry also passed with a native Arabic keyboard on a physical phone.
- For the latest Nahw fixes, open `/nahw.html?surah=2&ayah=186&word=2#word-meanings-title` and confirm that **سَأَلَكَ** opens with root **س أ ل**. Simulate a failed first request for `surah.json`, then confirm **Retry** restores the picker and honors the original ayah link.
- For the Nahw–Sarf round trip, open `/sarf-learn.html#practice/weak-verbs`, expand Al-Fātiḥah 1:5, and use **Open word in Ayah Study**. The details for **نَسْتَعِينُ** should link back to **Weak verbs**.
