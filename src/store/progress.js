/*
 * Learner progress: lessons, quiz attempts, missed questions, drills, ayahs
 * studied and daily activity. Saved in the browser and, when accounts are
 * configured, synced to Supabase so it follows the learner between devices.
 */
import { reactive, computed, watch } from 'vue';

export const PASS_MARK = 0.8;
const KEY = 'bayanProgress';
const OWNER_KEY = 'bayanProgressOwner';

const config = {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    key: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
    google: import.meta.env.VITE_GOOGLE_SIGN_IN === 'true'
};
export const accountsEnabled = Boolean(config.url && config.key);
export const googleSignIn = config.google;

const blank = () => ({ lessons: {}, days: [], activity: {}, missed: {}, ayahs: {}, drills: {}, attempts: [] });

function normalise(data) {
    const state = { ...blank(), ...(data || {}) };
    // Older saves only recorded study days.
    for (const day of state.days) state.activity[day] ??= 1;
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
export const auth = reactive({ user: null, client: null, ready: false, syncing: false });

const today = () => new Date().toLocaleDateString('en-CA');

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
    for (const { index, right: correct } of answers) {
        const key = `${lessonId}#${index}`;
        if (correct) delete progress.missed[key];
        else progress.missed[key] = (progress.missed[key] || 0) + 1;
    }
    progress.attempts.unshift({ lesson: lessonId, score, at: new Date().toISOString() });
    progress.attempts.splice(200);
    logActivity(answers.length);
    return progress.lessons[lessonId];
}

export function recordReview(key, right) {
    if (right) delete progress.missed[key];
    else progress.missed[key] = (progress.missed[key] || 0) + 1;
    logActivity();
}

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
    return lessons * 50 + drills * 5 + Object.keys(progress.ayahs).length * 2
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
watch(progress, () => {
    save();
    if (auth.user) {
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
    for (const [day, value] of Object.entries(b.activity || {})) out.activity[day] = Math.max(out.activity[day] || 0, value);
    out.days = [...new Set([...out.days, ...(b.days || [])])].sort().slice(-730);
    for (const [key, value] of Object.entries(b.ayahs || {})) out.ayahs[key] = Math.max(out.ayahs[key] || 0, value);
    for (const [id, value] of Object.entries(b.drills || {})) {
        const ours = out.drills[id];
        out.drills[id] = !ours ? value : { right: Math.max(ours.right, value.right), wrong: Math.max(ours.wrong, value.wrong), last: ours.last };
    }
    out.missed = { ...b.missed, ...out.missed };
    out.attempts = [...out.attempts, ...(b.attempts || [])]
        .filter((item, index, all) => all.findIndex(other => other.at === item.at && other.lesson === item.lesson) === index)
        .sort((x, y) => y.at.localeCompare(x.at)).slice(0, 200);
    return out;
}

async function pull() {
    if (!auth.client || !auth.user) return;
    auth.syncing = true;
    try {
        const { data, error } = await auth.client.from('progress').select('data').eq('user_id', auth.user.id).maybeSingle();
        if (error) return;
        const remote = normalise(data?.data);
        let owner = null;
        try {
            owner = localStorage.getItem(OWNER_KEY);
            localStorage.setItem(OWNER_KEY, auth.user.id);
        } catch {
            // Sync still works for this visit.
        }
        // Guest progress joins the account; another learner's progress does not.
        const merged = owner && owner !== auth.user.id ? remote : merge(progress, remote);
        Object.assign(progress, merged);
        await push();
    } finally {
        auth.syncing = false;
    }
}

async function push() {
    if (!auth.client || !auth.user) return;
    await auth.client.from('progress').upsert({ user_id: auth.user.id, data: JSON.parse(JSON.stringify(progress)), updated_at: new Date().toISOString() });
}

export const authReady = (async () => {
    if (!accountsEnabled) return null;
    try {
        const { createClient } = await import('@supabase/supabase-js');
        const client = createClient(config.url, config.key);
        auth.client = client;
        const { data } = await client.auth.getSession();
        auth.user = data.session?.user || null;
        client.auth.onAuthStateChange((event, session) => {
            const previous = auth.user?.id;
            auth.user = session?.user || null;
            if (auth.user && auth.user.id !== previous) setTimeout(pull, 0);
        });
        if (auth.user) pull();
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
