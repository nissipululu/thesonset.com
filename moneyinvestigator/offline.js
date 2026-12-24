const HERE = new URL("./", location), ours = async () => (await caches.keys()).filter(k => k.startsWith("money-investigator-"));
async function page(q) {
  const net = fetch(q); let r = await Promise.race([net.catch(() => 0), new Promise(y => setTimeout(y, 5000))]);
  if (!r) { r = await caches.match(HERE.href); if (r) return r; r = await net }
  if (r.status === 404) { for (const k of await ours()) await caches.delete(k); await registration.unregister() }
  return r.status >= 500 && await caches.match(HERE.href) || r;
}
addEventListener("install", () => skipWaiting());
addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || u.origin !== HERE.origin || !u.pathname.startsWith(HERE.pathname)) return;
  e.respondWith(q.mode === "navigate" || u.pathname === HERE.pathname ? page(q) : caches.match(q).then(r => r || fetch(q)));
});
