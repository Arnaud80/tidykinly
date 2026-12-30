// Tidykinly Web Push service worker.
// Receives push events sent by the notification dispatch (server/notification-dispatch.mjs)
// and shows a local notification. No tracking, no analytics, no third-party requests.
// Clicking a notification focuses an existing Tidykinly window or opens a new one
// on the in-app deep link carried by the payload (same-origin only).
// The fetch listener below intentionally does not call respondWith: requests keep
// their default network behavior, and its presence satisfies the service-worker
// criterion for PWA installability (manifest + service worker + HTTPS).

self.addEventListener("fetch", () => {});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" && data.title ? data.title : "Tidykinly";
  const options = {
    body: typeof data.body === "string" ? data.body : "",
    icon: "/apple-touch-icon.png",
    badge: "/favicon-32.png",
    tag: typeof data.tag === "string" ? data.tag : "tidykinly-notification",
    data: { url: typeof data.url === "string" ? data.url : "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data && typeof event.notification.data.url === "string"
    ? event.notification.data.url
    : "/";
  let target;
  try {
    target = new URL(raw, self.location.origin);
  } catch {
    return;
  }
  // Never navigate to a foreign origin carried by a payload.
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin)) {
          client.navigate(target.href);
          return client.focus();
        }
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
