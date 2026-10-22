import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import type { Role } from "@/lib/api/types";

/**
 * Route guard. The gateway enforces roles on every API call; this only keeps
 * people out of screens they can't use and sends them to sign in first.
 */
const RULES: { prefix: string; roles?: Role[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/landlord", roles: ["LANDLORD", "ADMIN"] },
  { prefix: "/my-reviews", roles: ["STUDENT"] },
  { prefix: "/account" },
];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rule = RULES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return NextResponse.next();

  const secret =
    process.env.NEXTAUTH_SECRET ??
    (process.env.NEXT_PUBLIC_API_MOCK === "true" ? "boarding-buddy-mock-mode-secret-not-for-production" : undefined);
  const token = await getToken({ req: request, secret });

  if (!token || token.error) {
    const url = new URL("/signin", request.url);
    url.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (rule.roles && !rule.roles.some((r) => token.roles?.includes(r))) {
    return NextResponse.rewrite(new URL("/forbidden", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/landlord/:path*", "/my-reviews/:path*", "/account/:path*"],
};
