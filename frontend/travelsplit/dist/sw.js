const CACHE = 'travelsplit-margo-local-journey-panels';
const BUILD_ASSETS = [];
const ASSETS=['assets/font-0.ttf','assets/font-1.ttf','assets/font-2.ttf','assets/font-3.ttf','assets/font-4.ttf','assets/font-5.ttf','assets/font-6.ttf','assets/font-7.ttf','assets/font-8.ttf','assets/font-9.ttf','./','index.html','styles.css','store.js','app.js','atlas.js','atlas.css','collaboration.js','collaboration.css','nature.css','motion.css','motion.js','assets/living-botanical.png','assets/forest-canopy.jpg','vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css','world.geojson','favicon.svg','manifest.webmanifest','assets/icon-192.png','assets/icon-512.png','assets/mountains.jpg','assets/forest.jpg','assets/italy.jpg','assets/japan.jpg'];
const files = [...ASSETS, 'integration.js', ...BUILD_ASSETS];
const staticPaths = new Set(files.map(file => new URL(file, self.registration.scope).pathname));
const index = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(key => key.startsWith('travelsplit-') && key !== CACHE).map(key => caches.delete(key))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) return;

    // Account, session, notification and event responses must come from the server.
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
    if (request.mode === 'navigate') {
        event.respondWith(fetch(request).catch(() => caches.match(index)));
        return;
    }
    if (staticPaths.has(url.pathname)) {
        event.respondWith(caches.match(url.origin + url.pathname).then(cached => cached || fetch(request)));
    }
});
