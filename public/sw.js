/* Offline support: network first, falling back to the last saved copy. */
const CACHE = 'bayan-v7';
const SHELL = ['./', 'index.html', 'surah.json', 'course/curriculum.json', 'course/drills.json', 'course/glossary.json',
    'course/level-1.json', 'course/level-2.json', 'course/level-3.json', 'course/level-4.json',
    'course/level-5.json', 'course/level-6.json', 'course/level-7.json', 'course/level-8.json', 'course/level-9.json',
    'course/level-10.json', 'course/level-11.json', 'course/level-12.json', 'course/level-13.json',
    'course/level-14.json', 'course/level-15.json', 'course/level-16.json', 'course/level-17.json',
    'course/level-18.json', 'course/level-19.json', 'course/level-20.json',
    'manifest.webmanifest', 'icons/icon.svg'];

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
