import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { mockFetch } from "@/lib/mock/handler";

/**
 * Mock Spring Cloud Gateway for local development (NEXT_PUBLIC_API_MOCK=true).
 * Disabled entirely otherwise.
 */
async function handle(request: Request) {
  if (!env.mock) notFound();
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.text();
  return mockFetch(request.url, { method: request.method, headers: request.headers, body });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
