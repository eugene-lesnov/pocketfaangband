// Existing installations may still open the old root scope while offline.
const scope = new URL(self.registration.scope);
const stable = new URL("stable/", scope);
const cachePrefix = `pocketfaangband:${encodeURIComponent(scope.href)}:`;

function isHome(url) {
    return url.origin === scope.origin && (url.pathname === scope.pathname ||
        url.pathname === `${scope.pathname}index.html`);
}

async function openHome(request) {
    try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok) return response;
    } catch {
        // The home-screen shortcut also needs to work before stable is downloaded.
    }

    const index = await caches.match(new URL("index.html", scope), { ignoreVary: true });
    if (!index) return Response.redirect(stable.href);
    if (new URL(request.url).searchParams.has("previous") ||
        !await caches.match(new URL("index.html", stable), { ignoreVary: true })) return index;

    // A failed stable download can leave a partial cache without an active worker.
    return new Response(`<!doctype html><meta charset="utf-8"><title>PocketFAangband</title>
        <a href="index.html?previous">Open the previous download</a>
        <script>
        const stable = new URL("stable/", location.href);
        navigator.serviceWorker.getRegistration(stable).then(registration =>
            location.replace(registration?.active && registration.scope === stable.href
                ? stable : "index.html?previous")).catch(() => location.replace("index.html?previous"));
        </script>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

self.addEventListener("message", (event) => {
    const { source, ports: [reply] } = event;
    if (event.data?.type !== "pocketfaangband-apply-update" || !reply || !source?.url ||
        !isHome(new URL(source.url))) return;
    event.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        if (windows.some(client => client.id !== source.id && isHome(new URL(client.url)))) {
            reply.postMessage("other-windows");
        } else {
            await self.skipWaiting();
        }
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || !request.url.startsWith(scope.href)) return;
    const url = new URL(request.url);
    if (request.mode === "navigate" && isHome(url)) {
        event.respondWith(openHome(request));
        return;
    }
    const path = url.pathname.slice(scope.pathname.length);
    if (path.startsWith("sources/")) {
        event.respondWith(Response.redirect(new URL(path, stable).href));
    } else if (path === "installed-package.json") {
        event.respondWith(caches.keys().then(names => {
            const name = names.find(name => name.startsWith(cachePrefix));
            return name ? Response.json({ version: name.slice(cachePrefix.length) }) : Response.error();
        }));
    } else if (path && !path.includes("/") && path !== "update.json") {
        event.respondWith(caches.match(new URL(path, scope), { ignoreVary: true })
            .then(cached => cached || fetch(request)));
    }
});
