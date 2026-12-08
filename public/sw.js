/* Offline support: network first, falling back to the last saved copy. */
const CACHE = 'bayan-v15';
const LEVELS = 27;
const SHELL = ['./', 'index.html', 'surah.json', 'course/curriculum.json', 'course/drills.json', 'course/balaghah-drills.json', 'course/nahw-drills.json', 'course/irab-drills.json', 'course/glossary.json',
    ...Array.from({ length: LEVELS }, (_, i) => `course/level-${i + 1}.json`), 'manifest.webmanifest', 'icons/icon.svg'];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE)
        .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
        .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);
    // Same-origin files, plus Quran.com word meanings so studied ayahs work offline.
    const cacheable = url.origin === location.origin || url.hostname === 'api.quran.com';
    if (request.method !== 'GET' || !cacheable) return;

    event.respondWith(fetch(request).then(response => {
        if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
    }).catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
        return cached || Response.error();
    }));
});
