import "server-only";
import "@/lib/mock/register";
import { cacheLife, cacheTag } from "next/cache";
import { listingsApi, searchApi } from "./endpoints";
import { ApiError } from "./client";
import type { Listing, University } from "./types";

/**
 * Cached public reads for Server Components. Only anonymous, public data goes
 * here (no tokens), so the result is safe to share across visitors and to
 * prerender into the static shell. Search's read model already lags writes by
 * a few seconds, so a one-minute revalidation matches the backend's promise.
 */

export async function getUniversities(): Promise<University[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("universities");
  try {
    return await searchApi.universities();
  } catch {
    // Gateway unreachable (e.g. at build time): the client fetches instead.
    return null;
  }
}

export type PublicListingResult = { listing: Listing } | { notFound: true } | { unavailable: true };

export async function getPublicListing(listingId: string): Promise<PublicListingResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`listing:${listingId}`);
  try {
    return { listing: await listingsApi.get(undefined, listingId) };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return { notFound: true };
    return { unavailable: true };
  }
}
