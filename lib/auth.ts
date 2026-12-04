import "server-only";
import { cache } from "react";
import { getServerSession, type NextAuthOptions } from "next-auth";
import KeycloakProvider from "next-auth/providers/keycloak";

const jwtClaims = (token = "") =>
  JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString() || "{}");

export const config = {
  providers: [
    KeycloakProvider({
      clientId: process.env.KEYCLOAK_ID ?? "",
      clientSecret: process.env.KEYCLOAK_SECRET ?? "",
      issuer: process.env.KEYCLOAK_ISSUER,
      // Admins get the "admin" role on the "planner" client in Keycloak.
      profile(profile, tokens) {
        const roles: string[] = jwtClaims(tokens.access_token).resource_access?.planner?.roles ?? [];

        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          role: roles.includes("admin") ? "admin" : "user",
        };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = token.role;
      return session;
    },
  },
} satisfies NextAuthOptions;

export const auth = cache(() => getServerSession(config));
