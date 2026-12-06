
const CACHE = "nova-shell-v4";

const SHELL = [

    "./",
    "./index.html",
    "./styles.css",

    "./app.js",
    "./api.js",
    "./config.js",
    "./store.js",
    "./ui.js",
    "./voice.js",

    "./manifest.webmanifest",

    "./icons/icon-192.png",
    "./icons/icon-512.png"

];


self.addEventListener("install", (e) => {

    e.waitUntil(

        caches.open(CACHE)

            .then((c) =>
                Promise.allSettled(
                    SHELL.map((u) => c.add(u))
                )
            )

            .then(() => self.skipWaiting())

    );

});


self.addEventListener("activate", (e) => {

    e.waitUntil(

        caches.keys()

            .then((keys) =>
                Promise.all(
                    keys
                        .filter((k) => k !== CACHE)
                        .map((k) => caches.delete(k))
                )
            )

            .then(() => self.clients.claim())

    );

});


self.addEventListener("fetch", (e) => {

    const url = new URL(e.request.url);

    // Never cache API calls or cross-origin requests

    if (
        e.request.method !== "GET" ||
        url.origin !== self.location.origin ||
        url.pathname.includes("/api/")
    ) return;


    e.respondWith(

        fetch(e.request)

            .then((res) => {

                if (res.ok) {

                    caches.open(CACHE).then((c) =>
                        c.put(e.request, res.clone())
                    );

                }

                return res;

            })

            .catch(() =>
                caches.match(e.request, {
                    ignoreSearch: true
                })
            )

    );

});


self.addEventListener("notificationclick", (e) => {

    e.notification.close();

    e.waitUntil(
        clients.openWindow("./#remindersSection")
    );

});
