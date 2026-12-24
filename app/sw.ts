/// <reference lib="webworker" />

import { defaultCache, PAGES_CACHE_NAME } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { disableDevLogs, NetworkOnly, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

disableDevLogs();

/**
 * Pages and API responses must not outlive a session in the shared Cache Storage (e.g. after signing out).
 * Every page counts: the root layout puts the student's name and email in all of them.
 */
const isPrivate = (request: Request, pathname: string) =>
  pathname.startsWith("/api/") ||
  request.mode === "navigate" ||
  request.headers.get("RSC") === "1";

// Earlier versions stored pages in these caches.
self.addEventListener("activate", (event) =>
  event.waitUntil(
    Promise.all(
      ["apis", "others", ...Object.values(PAGES_CACHE_NAME)].map((name) =>
        caches.delete(name)
      )
    )
  )
);

new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ request, sameOrigin, url: { pathname } }) =>
        sameOrigin && isPrivate(request, pathname),
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
}).addEventListeners();
