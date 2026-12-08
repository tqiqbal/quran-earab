/* Offline support: fresh from the network when online, last saved copy when not. */
const CACHE = 'bayan-v2';
const SHELL = [
    './', 'index.html', 'learn.html', 'nahw.html', 'sarf-learn.html', 'account.html', 'about.html',
    'style.css', 'script.js', 'config.js', 'app.js', 'learn.js', 'home.js', 'account.js', 'home-resume.js',
    'sarf-course.js', 'sarf-drills.js', 'word-analysis.js', 'word-meanings.js', 'surah.json',
    'course/curriculum.json', 'course/level-1.json', 'course/level-2.json', 'course/level-3.json', 'course/level-4.json', 'course/level-6.json',
    'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', event => {
    // One missing file must not block offline support for the rest.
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
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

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
