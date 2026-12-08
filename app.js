/* Shared learner state: course progress, optional account sync, offline support. */
window.Bayan = (() => {
    const PROGRESS_KEY = 'bayanProgress';
    const OWNER_KEY = 'bayanProgressOwner';
    const PASS_MARK = 0.8;
    const config = window.BAYAN_CONFIG || {};
    const configured = Boolean(config.supabaseUrl && config.supabaseAnonKey);
    const listeners = new Set();
    let client = null;
    let user = null;
    let pushTimer;

    const normalise = state => ({ lessons: state?.lessons || {}, days: state?.days || [] });
    const today = () => new Date().toLocaleDateString('en-CA');

    function read() {
        try {
            return normalise(JSON.parse(localStorage.getItem(PROGRESS_KEY)));
        } catch {
            return normalise();
        }
    }

    function write(state, sync = true) {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
        } catch {
            // Progress still applies to this page view.
        }
        emit();
        if (sync && user) {
            clearTimeout(pushTimer);
            pushTimer = setTimeout(push, 800);
        }
    }

    function emit() {
        listeners.forEach(listener => listener());
    }

    // Combining two devices never loses a completed lesson or a best score.
    function merge(a, b) {
        const lessons = { ...a.lessons };
        for (const [id, theirs] of Object.entries(b.lessons)) {
            const ours = lessons[id];
            lessons[id] = ours ? {
                done: Boolean(ours.done || theirs.done),
                best: Math.max(ours.best || 0, theirs.best || 0),
                at: [ours.at, theirs.at].filter(Boolean).sort()[0]
            } : theirs;
        }
        return { lessons, days: [...new Set([...a.days, ...b.days])].sort().slice(-400) };
    }

    function touchDay(state) {
        if (!state.days.includes(today())) state.days.push(today());
    }

    function record(id, score) {
        const state = read();
        const previous = state.lessons[id] || {};
        state.lessons[id] = {
            done: Boolean(previous.done || score >= PASS_MARK),
            best: Math.max(previous.best || 0, score),
            at: previous.at || new Date().toISOString()
        };
        touchDay(state);
        write(state);
        return state.lessons[id];
    }

    function setDone(id, done) {
        const state = read();
        if (done) {
            state.lessons[id] = { ...state.lessons[id], done: true, at: state.lessons[id]?.at || new Date().toISOString() };
            touchDay(state);
        } else {
            delete state.lessons[id];
        }
        write(state);
    }

    function streak() {
        const days = new Set(read().days);
        const cursor = new Date();
        if (!days.has(cursor.toLocaleDateString('en-CA'))) cursor.setDate(cursor.getDate() - 1);
        let count = 0;
        while (days.has(cursor.toLocaleDateString('en-CA'))) {
            count++;
            cursor.setDate(cursor.getDate() - 1);
        }
        return count;
    }

    function owner() {
        try {
            return localStorage.getItem(OWNER_KEY);
        } catch {
            return null;
        }
    }

    async function pull() {
        if (!client || !user) return;
        const { data, error } = await client.from('progress').select('data').eq('user_id', user.id).maybeSingle();
        if (error) return;
        const remote = normalise(data?.data);
        // Guest progress joins the account. Another learner's progress does not.
        const previousOwner = owner();
        const merged = previousOwner && previousOwner !== user.id ? remote : merge(read(), remote);
        try {
            localStorage.setItem(OWNER_KEY, user.id);
        } catch {
            // Sync still works for this visit.
        }
        write(merged, false);
        if (JSON.stringify(merged) !== JSON.stringify(remote)) push();
    }

    async function push() {
        if (!client || !user) return;
        await client.from('progress').upsert({ user_id: user.id, data: read(), updated_at: new Date().toISOString() });
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });
    }

    const ready = (async () => {
        if (!configured) return null;
        await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
        client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
        const { data } = await client.auth.getSession();
        user = data.session?.user || null;
        client.auth.onAuthStateChange((event, session) => {
            const previous = user?.id;
            user = session?.user || null;
            emit();
            if (user && user.id !== previous) setTimeout(pull, 0);
        });
        emit();
        if (user) pull();
        return client;
    })().catch(() => null);

    const displayName = () => user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';

    document.addEventListener('DOMContentLoaded', () => {
        const links = document.querySelector('.nav-links');
        if (!links) return;
        const link = document.createElement('a');
        link.href = 'account.html';
        link.className = 'nav-item nav-account';
        if (location.pathname.endsWith('account.html')) link.setAttribute('aria-current', 'page');
        const label = () => {
            link.textContent = user ? displayName() : configured ? 'Sign in' : 'Account';
        };
        label();
        listeners.add(label);
        links.append(link);
    });

    window.addEventListener('storage', event => {
        if (event.key === PROGRESS_KEY || event.key === null) emit();
    });

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
        window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }

    return {
        PASS_MARK,
        configured,
        googleSignIn: Boolean(config.googleSignIn),
        ready,
        progress: read,
        record,
        setDone,
        streak,
        displayName,
        get user() { return user; },
        onChange(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        }
    };
})();
