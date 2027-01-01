// Hors ligne : la page est cherchée sur le réseau d'abord (mises à jour), sinon prise dans le cache.
const C = "officina-v12";
const BASE = ["./dev/src/data.js?v=12", "./dev/src/data2.js?v=12", "./dev/src/data3.js?v=12", "./dev/src/data4.js?v=12", "./dev/src/data5.js?v=12", "./dev/src/data6.js?v=12", "./dev/src/data7.js?v=12", "./dev/src/data8.js?v=12", "./dev/src/data9.js?v=12", "./dev/src/data10.js?v=12", "./dev/src/data11.js?v=12", "./dev/src/data12.js?v=12", "./dev/src/data13.js?v=12", "./dev/src/data14.js?v=12", "./dev/src/data15.js?v=12", "./dev/src/data16.js?v=12", "./dev/src/data18.js?v=12", "./dev/src/data19.js?v=12", "./dev/src/data20.js?v=12", "./dev/src/data21.js?v=12", "./dev/src/data22.js?v=12", "./dev/src/ed-ordonnances.js?v=12", "./dev/src/data17.js?v=12", "./dev/src/core.js?v=12", "./dev/src/entrainement.js?v=12", "./dev/src/medicaments-cours.js?v=12", "./dev/src/medicaments-identites.js?v=12", "./dev/src/medicaments-fiches.js?v=12", "./dev/src/medicaments-classes.js?v=12", "./dev/src/medicaments-exercices.js?v=12", "./dev/src/medicaments-ph5.js?v=12", "./dev/src/vigilances.js?v=12", "./dev/src/revisions.js?v=12", "./dev/src/freppel.js?v=12", "./dev/src/planning.js?v=12", "./dev/src/commentaires.js?v=12", "./dev/src/ui.js?v=12", "./dev/src/styles.css?v=12"].concat(["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./neuropsy-ph3.js", "./neuropsy-ph3.css", "./assets/ph3/antidepresseurs.webp",
  "./assets/ph3/antipsychotiques.webp", "./assets/ph3/antiparkinsoniens.webp"]);
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(BASE.map(path=>new Request(new URL(path,self.registration.scope),{cache:"reload"})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("officina-v") && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.href.startsWith(self.registration.scope)) {
    e.respondWith(fetch(r,r.mode==="navigate"?{cache:"no-cache"}:{}).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r,r.mode==="navigate"?{cache:"no-cache"}:{}).then((res) => { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)); return res; })));
  }
});
