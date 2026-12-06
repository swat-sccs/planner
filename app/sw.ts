/// <reference lib="webworker" />

import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { disableDevLogs, NetworkOnly, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

disableDevLogs();

/** Per-user responses that must not outlive a session in the shared Cache Storage (e.g. after signing out). */
const PRIVATE_PAGES = ["/myratings", "/admin"];
const isPrivate = (pathname: string) =>
  pathname.startsWith("/api/") ||
  PRIVATE_PAGES.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`)
  );

new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin && isPrivate(pathname),
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
}).addEventListeners();
