import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/api/types";

declare module "next-auth" {
  interface Session {
    /** Keycloak access token (5 min), sent to the gateway as a Bearer token. */
    accessToken?: string;
    error?: "RefreshTokenError";
    user: {
      id: string;
      roles: Role[];
    } & DefaultSession["user"];
  }

  interface User {
    roles?: Role[];
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    roles?: Role[];
    accessToken?: string;
    refreshToken?: string;
    idToken?: string;
    /** Epoch seconds when the access token expires. */
    expiresAt?: number;
    error?: "RefreshTokenError";
  }
}
