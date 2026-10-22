import "server-only";
import { env } from "@/lib/env";
import { mockFetch } from "./handler";

/** Lets server-side apiRequest() reach the in-memory mock without HTTP. */
if (env.mock) {
  (globalThis as { __bbMockFetch?: typeof mockFetch }).__bbMockFetch = mockFetch;
}
