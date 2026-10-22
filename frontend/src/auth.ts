import "server-only";
import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import KeycloakProvider from "next-auth/providers/keycloak";
import CredentialsProvider from "next-auth/providers/credentials";
import { env } from "@/lib/env";
import { decodeJwtPayload, rolesFromClaims } from "@/lib/auth/roles";
import type { Role } from "@/lib/api/types";

/**
 * Auth.js (next-auth v4) configuration.
 *
 * Real mode: OIDC Authorization Code + PKCE against the Keycloak realm
 * `boarding-buddy`. Google sign-in is a Keycloak identity provider, so the app
 * only ever sees one flow. Tokens live in the encrypted session cookie and the
 * access token (5 min) is refreshed with the refresh token (30 min sliding).
 *
 * Mock mode: a "demo account" credentials provider issues `mock.<userId>`
 * tokens that the built-in mock API understands.
 */

const issuer = process.env.KEYCLOAK_ISSUER ?? "http://localhost:8180/realms/boarding-buddy";

async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    const res = await fetch(`${issuer}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: process.env.KEYCLOAK_CLIENT_ID ?? "boarding-buddy-web",
        client_secret: process.env.KEYCLOAK_CLIENT_SECRET ?? "",
        refresh_token: token.refreshToken ?? "",
      }),
      cache: "no-store",
    });
    const data = (await res.json()) as {
      access_token: string;
      expires_in: number;
      refresh_token?: string;
      id_token?: string;
    };
    if (!res.ok) throw data;
    return {
      ...token,
      accessToken: data.access_token,
      expiresAt: Math.floor(Date.now() / 1000) + data.expires_in,
      refreshToken: data.refresh_token ?? token.refreshToken,
      idToken: data.id_token ?? token.idToken,
      roles: rolesFromClaims(decodeJwtPayload(data.access_token)),
      error: undefined,
    };
  } catch {
    return { ...token, error: "RefreshTokenError" };
  }
}

const providers: NextAuthOptions["providers"] = env.mock
  ? [
      CredentialsProvider({
        id: "demo",
        name: "Demo account",
        credentials: { userId: { label: "User id", type: "text" } },
        async authorize(credentials) {
          const { getDb } = await import("@/lib/mock/data");
          const user = credentials?.userId ? getDb().users.get(credentials.userId) : undefined;
          if (!user || user.status !== "ACTIVE") return null;
          return {
            id: user.id,
            name: user.displayName,
            email: user.email,
            roles: [user.role],
            accessToken: `mock.${user.id}`,
          };
        },
      }),
    ]
  : [
      KeycloakProvider({
        clientId: process.env.KEYCLOAK_CLIENT_ID ?? "boarding-buddy-web",
        clientSecret: process.env.KEYCLOAK_CLIENT_SECRET ?? "",
        issuer,
        checks: ["pkce", "state"],
        authorization: { params: { scope: "openid profile email" } },
      }),
    ];

export const authOptions: NextAuthOptions = {
  providers,
  secret: process.env.NEXTAUTH_SECRET ?? (env.mock ? "boarding-buddy-mock-mode-secret-not-for-production" : undefined),
  session: { strategy: "jwt", maxAge: 30 * 60 },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async jwt({ token, user, account }) {
      // First sign-in
      if (account && user) {
        if (account.provider === "demo") {
          return {
            ...token,
            userId: user.id,
            roles: user.roles,
            accessToken: user.accessToken,
            expiresAt: Math.floor(Date.now() / 1000) + 30 * 60,
          };
        }
        const claims = decodeJwtPayload<{ sub: string; realm_access?: { roles?: string[] } }>(account.access_token ?? "");
        return {
          ...token,
          userId: claims?.sub ?? user.id,
          roles: rolesFromClaims(claims) as Role[],
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
          idToken: account.id_token,
          expiresAt: account.expires_at,
        };
      }
      // Still valid (30s skew)
      if (!token.expiresAt || Date.now() / 1000 < token.expiresAt - 30) return token;
      if (env.mock) return token;
      return refreshAccessToken(token);
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.error = token.error;
      session.user = { ...session.user, id: token.userId ?? token.sub ?? "", roles: token.roles ?? [] };
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      // End the Keycloak SSO session too, so "Sign out" really signs out.
      if (env.mock || !token?.idToken) return;
      const url = new URL(`${issuer}/protocol/openid-connect/logout`);
      url.searchParams.set("id_token_hint", token.idToken);
      await fetch(url, { cache: "no-store" }).catch(() => undefined);
    },
  },
};
