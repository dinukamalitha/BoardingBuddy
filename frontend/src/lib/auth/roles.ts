import type { Role } from "@/lib/api/types";
import { ROLES } from "@/lib/api/types";

/** Keycloak puts realm roles in realm_access.roles; keep only ours. */
export function rolesFromClaims(claims: { realm_access?: { roles?: string[] } } | undefined): Role[] {
  const raw = claims?.realm_access?.roles ?? [];
  return raw.map((r) => r.replace(/^ROLE_/, "").toUpperCase()).filter((r): r is Role => (ROLES as readonly string[]).includes(r));
}

/** Highest-privilege role decides which home and navigation a user sees. */
export function primaryRole(roles: readonly Role[] | undefined): Role | undefined {
  if (!roles?.length) return undefined;
  if (roles.includes("ADMIN")) return "ADMIN";
  if (roles.includes("LANDLORD")) return "LANDLORD";
  return "STUDENT";
}

export function hasRole(roles: readonly Role[] | undefined, ...wanted: Role[]) {
  return !!roles?.some((r) => wanted.includes(r));
}

/** Where to send a user after sign-in when no callbackUrl was given. */
export function homeFor(role: Role | undefined) {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "LANDLORD":
      return "/landlord";
    default:
      return "/";
  }
}

/** Decode a JWT payload without verifying it (the gateway verifies). */
export function decodeJwtPayload<T = Record<string, unknown>>(token: string): T | undefined {
  try {
    const part = token.split(".")[1];
    const json = Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return JSON.parse(json) as T;
  } catch {
    return undefined;
  }
}
