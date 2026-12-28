/* Renowize field app — offline shell cache + push (v22)
   v10: network-first — with signal the app always loads the latest version (no more "close and reopen twice"
   after an update); the cached copy is only used offline or if the network takes more than 4 seconds. */
const CACHE = "rnw-v57";
const SHELL = ["/", "/index.html", "/app.js", "/signoff.js", "/advisory.js", "/viewer.js", "/auth.js", "/finance.js", "/ai.js", "/wiz-voice.js", "/hours.js", "/profit.js", "/van.js", "/writewiz.js", "/todo.js", "/receipts.js", "/markup.js", "/matbill.js", "/fines.js", "/leads.js", "/marketing.js", "/navy.js", "/logo-white.png", "/filenames.js", "/look.js", "/reportpdf.js", "/html2canvas.min.js", "/jspdf.umd.min.js", "/theme.css", "/desktop.css", "/pdf-lib.min.js", "/i18n.js", "/manifest.json", "/icon-192.png", "/icon-512.png", "/icon-64.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(e.request, { cache: "no-cache" }).then((res) => {
      if (res && res.ok) cache.put(e.request, res.clone());
      return res;
    });
    // try the network first; fall back to the saved copy when offline or very slow
    const slow = new Promise((resolve) => setTimeout(resolve, 4000));
    try {
      const res = await Promise.race([net, slow.then(() => cache.match(e.request, { ignoreSearch: true }).then((h) => h || net))]);
      return res || (await cache.match(e.request, { ignoreSearch: true })) || net;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "Renowize", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Renowize", {
    body: d.body || "",
    tag: d.tag || undefined,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: { url: d.url || "/" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
      return clients.openWindow(url);
    })
  );
});
