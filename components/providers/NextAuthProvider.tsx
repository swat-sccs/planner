"use client";

import type { Session } from "next-auth";
import { SessionProvider } from "next-auth/react";

/** Seeded with the server session so the client never fetches it on load. */
export const NextAuthProvider = ({ children, session }: { children: React.ReactNode; session: Session | null }) => (
  <SessionProvider session={session}>{children}</SessionProvider>
);
