import type { PageQuery, SearchParams } from "./types";

/** Centralised TanStack Query keys so invalidation stays consistent. */
export const queryKeys = {
  me: ["users", "me"] as const,
  users: (q: object = {}) => ["users", "list", q] as const,
  universities: ["universities"] as const,
  university: (id: string) => ["universities", id] as const,
  search: (params: SearchParams) => ["search", params] as const,
  listing: (id: string) => ["listings", id] as const,
  myListings: (q: object = {}) => ["listings", "mine", q] as const,
  listingReviews: (id: string, q: PageQuery = {}) => ["reviews", "listing", id, q] as const,
  listingRating: (id: string) => ["reviews", "rating", id] as const,
  landlordReviews: (id: string) => ["reviews", "landlord", id] as const,
  myReviews: ["reviews", "mine"] as const,
  moderationQueue: (q: PageQuery = {}) => ["moderation", "queue", q] as const,
  moderationRecords: (q: object = {}) => ["moderation", "records", q] as const,
  moderationRecord: (id: string) => ["moderation", "record", id] as const,
  moderationHealth: ["moderation", "health"] as const,
};
