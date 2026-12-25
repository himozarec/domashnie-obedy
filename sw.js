// Файлы берутся из памяти телефона, поэтому всё открывается сразу и без интернета.
// После любого изменения сайта номер надо увеличить: тогда телефон скачает новую версию.
const CACHE = 'obedy-2';
const FILES = ['./', 'index.html', 'style.css', 'render.js', 'app.js', 'manifest.json', ...['bg.jpg', 'paper.jpg', 'logo.webp', 'soup.png', 'meat.png', 'salad.png', 'icon-192.png', 'icon-512.png', 'Arimo.ttf', 'Chango.ttf', 'SourceSans3.ttf', 'Nunito.ttf'].map(f => 'assets/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
