/* Service worker for Siddhirganj Badminton Tournament live Web Push alerts. */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function safeTargetUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return "/";
  try {
    const resolved = new URL(rawUrl, self.location.origin);
    if (resolved.origin !== self.location.origin) return "/";
    return resolved.pathname + resolved.search + resolved.hash;
  } catch {
    return "/";
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      try {
        data = { body: event.data.text() };
      } catch {
        data = {};
      }
    }
  }

  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title.trim()
      : "SBT 2026 · লাইভ আপডেট";
  const body = typeof data.body === "string" ? data.body : "";
  const url = safeTargetUrl(data.url);
  const tag =
    typeof data.tag === "string" && data.tag.trim() ? data.tag.trim() : "sbt-live";
  const icon =
    typeof data.icon === "string" && data.icon.startsWith("/")
      ? data.icon
      : "/icon.svg";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge: "/icon.svg",
      tag,
      renotify: true,
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = safeTargetUrl(event.notification?.data?.url);

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          try {
            const clientOrigin = new URL(client.url).origin;
            if (clientOrigin === self.location.origin && "focus" in client) {
              return client.navigate(targetUrl).then((navigated) => {
                if (navigated && "focus" in navigated) return navigated.focus();
                return client.focus();
              });
            }
          } catch {
            /* ignore client URL errors */
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
