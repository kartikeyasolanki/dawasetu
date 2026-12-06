/* DawaSetu offline cache: the whole app works with no network once opened. */
const CACHE = "dawasetu-v1796550161";
const ASSETS = [
"./css/app.css",
"./data/ds-data.js",
"./data/geo.js",
"./fonts/Inter-Bold.woff2",
"./fonts/Inter-Medium.woff2",
"./fonts/Inter-Regular.woff2",
"./fonts/Inter-SemiBold.woff2",
"./fonts/NotoDeva.woff2",
"./fonts/SpaceGrotesk.woff2",
"./hq/hq.css",
"./hq/hq.js",
"./hq/index.html",
"./icons/icon-180.png",
"./icons/icon-192.png",
"./icons/icon-32.png",
"./icons/icon-512.png",
"./icons/logo-mark-light.svg",
"./icons/logo-mark.svg",
"./index.html",
"./js/ask.js",
"./js/config.js",
"./js/core.js",
"./js/dashboard.js",
"./js/engine.js",
"./js/i18n.js",
"./js/login.js",
"./js/phase.js",
"./js/phone.js",
"./js/scenarios.js",
"./manifest.webmanifest",
"./public/app.css",
"./public/app.js",
"./public/data.js",
"./public/index.html",
"./public/partner.css",
"./public/partner.html",
"./public/partner.js",
"./public/shared.js",
"./public/showcase.html",
"./public/whatsapp.css",
"./public/whatsapp.html",
"./public/whatsapp.js",
"./showcase.html",
"./vendor/jsQR.js",
"./vendor/qrcode.js",
"./"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // chatbot calls go straight to the network
  // Network first, so updates show at once; the saved copy is used when offline or the network is very slow.
  e.respondWith(new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match("./"));
    const t = setTimeout(() => fromCache().then(hit => { if (hit && !done) { done = true; resolve(hit); } }), 4000);
    fetch(e.request, { cache: "no-cache" }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      if (!done) { done = true; clearTimeout(t); resolve(r); }
    }).catch(() => fromCache().then(hit => { if (!done) { done = true; clearTimeout(t); resolve(hit || Response.error()); } }));
  }));
});
