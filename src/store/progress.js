/*
 * Learner progress: lessons, quiz attempts, the review queue, drills, ayahs
 * studied and daily activity. Saved in the browser and, when accounts are
 * configured, synced to Supabase so it follows the learner between devices.
 */
import { reactive, computed, watch } from 'vue';

export const PASS_MARK = 0.8;
const KEY = 'bayanProgress';
const OWNER_KEY = 'bayanProgressOwner';
const SYNCED_KEY = 'bayanLastSync';

const config = {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    key: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
    google: import.meta.env.VITE_GOOGLE_SIGN_IN === 'true'
};
export const accountsEnabled = Boolean(config.url && config.key);
export const googleSignIn = config.google;

const today = () => new Date().toLocaleDateString('en-CA');
const addDays = (days, from = new Date()) => {
    const date = new Date(from);
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString('en-CA');
};

const blank = () => ({ lessons: {}, levels: {}, days: [], activity: {}, missed: {}, ayahs: {}, drills: {}, attempts: [] });

function normalise(data) {
    const state = { ...blank(), ...(data || {}) };
    // Older saves only recorded study days.
    for (const day of state.days) state.activity[day] ??= 1;
    // Older saves kept a miss count per question; those questions are due now.
    for (const [key, value] of Object.entries(state.missed)) {
        if (typeof value === 'number') state.missed[key] = { step: 0, due: today(), misses: value, seen: '' };
    }
    return state;
}

function load() {
    try {
        return normalise(JSON.parse(localStorage.getItem(KEY)));
    } catch {
        return blank();
    }
}

export const progress = reactive(load());
export const auth = reactive({ user: null, client: null, ready: false, syncing: false, recovering: false, returnTo: null, error: null });

// What the learner sees about cloud sync. status: idle, syncing, synced, pending (a change is waiting to go up),
// offline or error. syncedAt is the last time this browser and the account matched.
export const sync = reactive({ status: 'idle', syncedAt: readSyncedAt(), error: '' });

function readSyncedAt() {
    try {
        return localStorage.getItem(SYNCED_KEY) || '';
    } catch {
        return '';
    }
}

function logActivity(points = 1) {
    const day = today();
    progress.activity[day] = (progress.activity[day] || 0) + points;
    if (!progress.days.includes(day)) progress.days.push(day);
}

/* ---------- lessons and quizzes ---------- */

export function recordQuiz(lessonId, answers) {
    // answers: [{ index, right }]
    const right = answers.filter(answer => answer.right).length;
    const score = answers.length ? right / answers.length : 0;
    const previous = progress.lessons[lessonId] || {};
    progress.lessons[lessonId] = {
        done: Boolean(previous.done || score >= PASS_MARK),
        best: Math.max(previous.best || 0, score),
        tries: (previous.tries || 0) + 1,
        at: previous.at || (score >= PASS_MARK ? new Date().toISOString() : undefined),
        last: new Date().toISOString()
    };
    for (const { index, right: correct } of answers) schedule(`${lessonId}#${index}`, correct);
    progress.attempts.unshift({ lesson: lessonId, score, at: new Date().toISOString() });
    progress.attempts.splice(200);
    logActivity(answers.length);
    return progress.lessons[lessonId];
}

/* ---------- level checkpoints ---------- */

// progress.levels[levelId] = { passed, best, tries, at (first pass), last }. A pass is kept for good, like a completed lesson.
export function recordCheckpoint(levelId, answers) {
    const right = answers.filter(answer => answer.right).length;
    const score = answers.length ? right / answers.length : 0;
    const previous = progress.levels[levelId] || {};
    const now = new Date().toISOString();
    progress.levels[levelId] = {
        passed: Boolean(previous.passed || score >= PASS_MARK),
        best: Math.max(previous.best || 0, score),
        tries: (previous.tries || 0) + 1,
        at: previous.at || (score >= PASS_MARK ? now : undefined),
        last: now
    };
    // Missed questions join the review queue; a right answer leaves the schedule alone, as in a lesson check.
    for (const answer of answers) if (!answer.right) schedule(answer.ref, false);
    logActivity(answers.length);
    return progress.levels[levelId];
}
export const isMastered = id => Boolean(progress.levels[id]?.passed);

/* ---------- spaced review ---------- */

// Days until a question comes back after each correct review. A correct answer at the last step retires it.
export const REVIEW_DAYS = [1, 3, 7, 21];

// progress.missed[key] = { step, due, misses, seen }. Keys are quiz questions (`lesson#index`), spot drills (`role:id`, `spot:id`) or glossary terms (`term:tr@lesson`).
// A miss puts the question at step 0, due today. A correct answer moves a due question one step on; answering early changes nothing.
function schedule(key, right) {
    const entry = progress.missed[key];
    const seen = new Date().toISOString();
    if (!right) {
        progress.missed[key] = { step: 0, due: today(), misses: (entry?.misses || 0) + 1, seen };
        return;
    }
    if (!entry || entry.due > today()) return;
    if (entry.step >= REVIEW_DAYS.length) {
        delete progress.missed[key];
        return;
    }
    progress.missed[key] = { ...entry, step: entry.step + 1, due: addDays(REVIEW_DAYS[entry.step]), seen };
}

export function recordReview(key, right) {
    schedule(key, right);
    logActivity();
}

// What a correct answer to a due question does: the number of days until it returns, or 0 when it is retired.
export const nextGap = key => {
    const entry = progress.missed[key];
    if (!entry) return 0;
    return entry.step >= REVIEW_DAYS.length ? 0 : REVIEW_DAYS[entry.step];
};

export const review = computed(() => {
    const now = today();
    const entries = Object.entries(progress.missed);
    const due = entries.filter(([, entry]) => entry.due <= now).map(([key]) => key);
    const later = entries.filter(([, entry]) => entry.due > now).map(([, entry]) => entry.due).sort();
    return { due, later: later.length, next: later[0] || null, total: entries.length };
});

export function setLessonDone(lessonId, done) {
    if (done) {
        progress.lessons[lessonId] = { ...progress.lessons[lessonId], done: true, at: progress.lessons[lessonId]?.at || new Date().toISOString() };
        logActivity();
    } else if (progress.lessons[lessonId]) {
        progress.lessons[lessonId] = { ...progress.lessons[lessonId], done: false, at: undefined };
    }
}

export const isDone = id => Boolean(progress.lessons[id]?.done);

/* ---------- drills and ayahs ---------- */

export function recordDrill(id, right) {
    const entry = progress.drills[id] || { right: 0, wrong: 0 };
    progress.drills[id] = { ...entry, [right ? 'right' : 'wrong']: entry[right ? 'right' : 'wrong'] + 1, last: right };
    // Spot drills (Nahw roles, Balāghah devices) and glossary terms join the review queue; Sarf writing drills keep their own retry.
    if (id.includes(':')) schedule(id, right);
    logActivity();
}

export function recordAyah(surah, ayah) {
    const key = `${surah}:${ayah}`;
    if (!progress.ayahs[key]) logActivity();
    progress.ayahs[key] = Date.now();
    try {
        localStorage.setItem('lastSurah', surah);
        localStorage.setItem('lastAyah', ayah);
    } catch {
        // Resume still works through the URL.
    }
}

export function lastAyah() {
    const entries = Object.entries(progress.ayahs).sort((a, b) => b[1] - a[1]);
    return entries[0]?.[0].split(':').map(Number) || null;
}

/* ---------- derived numbers ---------- */

export const streak = computed(() => {
    const cursor = new Date();
    if (!progress.activity[cursor.toLocaleDateString('en-CA')]) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (progress.activity[cursor.toLocaleDateString('en-CA')]) {
        count++;
        cursor.setDate(cursor.getDate() - 1);
    }
    return count;
});

export const longestStreak = computed(() => {
    const days = Object.keys(progress.activity).sort();
    let best = 0;
    let run = 0;
    let previous;
    for (const day of days) {
        const date = new Date(day + 'T12:00:00');
        run = previous && (date - previous) / 86400000 === 1 ? run + 1 : 1;
        best = Math.max(best, run);
        previous = date;
    }
    return best;
});

export const xp = computed(() => {
    const lessons = Object.values(progress.lessons).filter(lesson => lesson.done).length;
    const drills = Object.values(progress.drills).reduce((sum, drill) => sum + drill.right, 0);
    const mastered = Object.values(progress.levels).filter(level => level.passed).length;
    return lessons * 50 + mastered * 100 + drills * 5 + Object.keys(progress.ayahs).length * 2
        + Object.values(progress.activity).reduce((sum, value) => sum + value, 0);
});

export function resetProgress() {
    Object.assign(progress, blank());
}

/* ---------- persistence and sync ---------- */

function save() {
    try {
        localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
        // Progress still applies to this visit.
    }
}

let pushTimer;
let applying = false;
watch(progress, () => {
    save();
    if (auth.user && !applying) {
        sync.status = 'pending';
        clearTimeout(pushTimer);
        pushTimer = setTimeout(push, 1000);
    }
}, { deep: true });

window.addEventListener('storage', event => {
    if (event.key === KEY) Object.assign(progress, load());
});

// Two devices combine without losing a completed lesson or a best score.
function merge(a, b) {
    const out = normalise(JSON.parse(JSON.stringify(a)));
    for (const [id, theirs] of Object.entries(b.lessons || {})) {
        const ours = out.lessons[id];
        out.lessons[id] = !ours ? theirs : {
            done: Boolean(ours.done || theirs.done),
            best: Math.max(ours.best || 0, theirs.best || 0),
            tries: Math.max(ours.tries || 0, theirs.tries || 0),
            at: [ours.at, theirs.at].filter(Boolean).sort()[0],
            last: [ours.last, theirs.last].filter(Boolean).sort().at(-1)
        };
    }
    for (const [id, theirs] of Object.entries(b.levels || {})) {
        const ours = out.levels[id];
        out.levels[id] = !ours ? theirs : {
            passed: Boolean(ours.passed || theirs.passed),
            best: Math.max(ours.best || 0, theirs.best || 0),
            tries: Math.max(ours.tries || 0, theirs.tries || 0),
            at: [ours.at, theirs.at].filter(Boolean).sort()[0],
            last: [ours.last, theirs.last].filter(Boolean).sort().at(-1)
        };
    }
    for (const [day, value] of Object.entries(b.activity || {})) out.activity[day] = Math.max(out.activity[day] || 0, value);
    out.days = [...new Set([...out.days, ...(b.days || [])])].sort().slice(-730);
    for (const [key, value] of Object.entries(b.ayahs || {})) out.ayahs[key] = Math.max(out.ayahs[key] || 0, value);
    for (const [id, value] of Object.entries(b.drills || {})) {
        const ours = out.drills[id];
        out.drills[id] = !ours ? value : { right: Math.max(ours.right, value.right), wrong: Math.max(ours.wrong, value.wrong), last: ours.last };
    }
    // The review entry answered most recently wins; a question retired on one device can return from the other.
    for (const [key, theirs] of Object.entries(normalise({ missed: b.missed || {} }).missed)) {
        const ours = out.missed[key];
        if (!ours || (theirs.seen || '') > (ours.seen || '')) out.missed[key] = theirs;
    }
    out.attempts = [...out.attempts, ...(b.attempts || [])]
        .filter((item, index, all) => all.findIndex(other => other.at === item.at && other.lesson === item.lesson) === index)
        .sort((x, y) => y.at.localeCompare(x.at)).slice(0, 200);
    return out;
}

function failed(error) {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const network = offline || /fetch|network|load failed/i.test(error?.message || '');
    sync.status = network ? 'offline' : 'error';
    sync.error = network ? '' : error?.message || 'Sync failed';
}

function synced() {
    sync.status = 'synced';
    sync.error = '';
    sync.syncedAt = new Date().toISOString();
    try {
        localStorage.setItem(SYNCED_KEY, sync.syncedAt);
    } catch {
        // Shown for this visit only.
    }
}

// Replace progress with merged data without queueing another upload for it.
function apply(data) {
    if (JSON.stringify(data) === JSON.stringify(progress)) return;
    applying = true;
    Object.assign(progress, data);
    save();
    setTimeout(() => { applying = false; }, 0);
}

// Fetch the account's copy, merge it with this browser's, and upload the result.
async function pull() {
    if (!auth.client || !auth.user) return;
    if (auth.syncing) return;
    auth.syncing = true;
    sync.status = 'syncing';
    clearTimeout(pushTimer);
    try {
        const { data, error } = await auth.client.from('progress').select('data').eq('user_id', auth.user.id).maybeSingle();
        if (error) return failed(error);
        const remote = normalise(data?.data);
        let owner = null;
        try {
            owner = localStorage.getItem(OWNER_KEY);
            localStorage.setItem(OWNER_KEY, auth.user.id);
        } catch {
            // Sync still works for this visit.
        }
        // Guest progress joins the account; another learner's progress does not.
        apply(owner && owner !== auth.user.id ? remote : merge(progress, remote));
        await upload();
    } catch (error) {
        failed(error);
    } finally {
        auth.syncing = false;
    }
}

async function upload() {
    const { error } = await auth.client.from('progress').upsert({ user_id: auth.user.id, data: JSON.parse(JSON.stringify(progress)), updated_at: new Date().toISOString() });
    if (error) failed(error);
    else synced();
}

async function push() {
    if (!auth.client || !auth.user) return;
    // A sync already running uploads the latest progress when it finishes.
    if (auth.syncing) {
        pushTimer = setTimeout(push, 1000);
        return;
    }
    sync.status = 'syncing';
    try {
        await upload();
    } catch (error) {
        failed(error);
    }
}

export const syncNow = () => pull();

// Deletes the learner's account and the progress stored with it (supabase/schema.sql, delete_account), then clears this browser.
export async function deleteAccount() {
    if (!auth.client || !auth.user) return;
    clearTimeout(pushTimer);
    const { error } = await auth.client.rpc('delete_account');
    if (error) {
        // PGRST202: the function is not installed. Any other error (permission, network) is shown as it is.
        throw new Error(error.code === 'PGRST202'
            ? 'Account deletion is not set up on the server yet. Email the address on the Privacy page and it will be done for you.'
            : error.message);
    }
    // The server session went with the account, so only this browser's copy needs clearing.
    await auth.client.auth.signOut({ scope: 'local' }).catch(() => {});
    signedIn(null);
    clearTimeout(pushTimer);
    resetProgress();
    for (const key of [OWNER_KEY, SYNCED_KEY]) {
        try {
            localStorage.removeItem(key);
        } catch {
            // Nothing stored to remove.
        }
    }
    sync.syncedAt = '';
}

// Pick up changes made on other devices when the learner comes back to this tab or reconnects.
let lastFocusSync = 0;
function resync() {
    if (!auth.user || document.visibilityState === 'hidden') return;
    if (Date.now() - lastFocusSync < 30000 && !['offline', 'error'].includes(sync.status)) return;
    lastFocusSync = Date.now();
    pull();
}
if (typeof window !== 'undefined') {
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('online', () => { lastFocusSync = 0; resync(); });
    window.addEventListener('offline', () => { if (auth.user) sync.status = 'offline'; });
}

/* ---------- backup file ---------- */

export function exportProgress() {
    const file = { app: 'bayan', version: 1, exported: new Date().toISOString(), progress: JSON.parse(JSON.stringify(progress)) };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `bayan-progress-${today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Adds a backup to the current progress; nothing already done is lost. Returns the number of completed lessons gained.
export async function importProgress(file) {
    let parsed;
    try {
        parsed = JSON.parse(await file.text());
    } catch {
        throw new Error('That file is not a Bayān progress backup.');
    }
    const data = parsed?.app === 'bayan' ? parsed.progress : null;
    if (!data || typeof data !== 'object' || typeof data.lessons !== 'object') throw new Error('That file is not a Bayān progress backup.');
    const before = Object.values(progress.lessons).filter(lesson => lesson.done).length;
    Object.assign(progress, merge(progress, normalise(data)));
    return Object.values(progress.lessons).filter(lesson => lesson.done).length - before;
}

// Sign-in links (Google, email confirmation, password reset) come back to the site root with ?code=, which the
// PKCE flow exchanges for a session. The app's own #/ routes would hide tokens put in the fragment, so the
// page to return to is kept in sessionStorage instead and reopened once the code is used.
const RETURN_KEY = 'bayanAuthReturn';
export function authRedirect(route = '/account') {
    try {
        sessionStorage.setItem(RETURN_KEY, route);
    } catch {
        // The learner lands on the home page instead.
    }
    return location.origin + location.pathname;
}

// Read before the client starts: Supabase removes ?code= from the address while it signs in.
const returning = typeof location !== 'undefined'
    && ['code', 'error', 'error_description'].some(name => new URLSearchParams(location.search).has(name));

function finishRedirect() {
    if (!returning) return;
    const params = new URLSearchParams(location.search);
    const problem = params.get('error_description');
    if (problem) auth.error = problem.replace(/\+/g, ' ');
    for (const name of ['code', 'error', 'error_code', 'error_description']) params.delete(name);
    const query = params.toString();
    history.replaceState(history.state, '', location.pathname + (query ? `?${query}` : '') + location.hash);
    let route = null;
    try {
        route = sessionStorage.getItem(RETURN_KEY);
        sessionStorage.removeItem(RETURN_KEY);
    } catch {
        // Stay on the current page.
    }
    auth.returnTo = route || '/account';
}

let pulledFor = null;
function signedIn(user) {
    auth.user = user || null;
    if (auth.user && auth.user.id !== pulledFor) {
        pulledFor = auth.user.id;
        lastFocusSync = Date.now();
        setTimeout(pull, 0);
    }
    if (!auth.user) {
        pulledFor = null;
        sync.status = 'idle';
    }
}

export const authReady = (async () => {
    if (!accountsEnabled) return null;
    try {
        const { createClient } = await import('@supabase/supabase-js');
        const client = createClient(config.url, config.key, { auth: { flowType: 'pkce' } });
        auth.client = client;
        // Listen before the first getSession, so the events from using a ?code= (such as PASSWORD_RECOVERY) are heard.
        client.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY') auth.recovering = true;
            signedIn(session?.user);
        });
        const { data, error } = await client.auth.getSession();
        if (error) auth.error = error.message;
        signedIn(data.session?.user);
        finishRedirect();
        return client;
    } catch {
        return null;
    } finally {
        auth.ready = true;
    }
})();

export const displayName = computed(() => {
    const user = auth.user;
    return user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';
});
