import { apiRequest } from "./client";
import type {
  LandlordReviewView,
  Listing,
  ListingInput,
  ListingStatus,
  LocationCheck,
  ModerationDecision,
  ModerationHealth,
  ModerationRecord,
  Page,
  PageQuery,
  Photo,
  PhotoKind,
  PhotoUploadRequest,
  PhotoUploadTicket,
  PublicUserProfile,
  RatingSummary,
  Review,
  ReviewInput,
  ReviewStatus,
  Role,
  SearchParams,
  SearchResults,
  University,
  UniversityInput,
  UserProfile,
  UserProfilePatch,
  AccountStatus,
  GeoPoint,
} from "./types";

/**
 * Typed wrappers for every gateway endpoint, grouped by owning service
 * (see "Authentication and authorization" in the API reference).
 * Each takes an optional access token; public endpoints work without one.
 */

type Token = string | undefined;

// ---------- User service: /users ----------
export const usersApi = {
  me: (token: Token) => apiRequest<UserProfile>("/users/me", { token }),
  updateMe: (token: Token, patch: UserProfilePatch, version: number) =>
    apiRequest<UserProfile>("/users/me", { method: "PATCH", token, body: patch, version }),
  deactivateMe: (token: Token) => apiRequest<void>("/users/me", { method: "DELETE", token }),
  get: (token: Token, userId: string) => apiRequest<PublicUserProfile>(`/users/${userId}`, { token }),
  list: (token: Token, q: PageQuery & { role?: Role; status?: AccountStatus; q?: string } = {}) =>
    apiRequest<Page<UserProfile>>("/users", { token, query: { ...q } }),
  deactivate: (token: Token, userId: string) =>
    apiRequest<void>(`/users/${userId}/deactivate`, { method: "POST", token }),
  reactivate: (token: Token, userId: string) =>
    apiRequest<void>(`/users/${userId}/reactivate`, { method: "POST", token }),
};

// ---------- Listing service: /listings ----------
export const listingsApi = {
  get: (token: Token, listingId: string) => apiRequest<Listing>(`/listings/${listingId}`, { token }),
  mine: (token: Token, q: PageQuery & { status?: ListingStatus } = {}) =>
    apiRequest<Page<Listing>>("/listings/mine", { token, query: { ...q } }),
  create: (token: Token, input: ListingInput) =>
    apiRequest<Listing>("/listings", { method: "POST", token, body: input, idempotencyKey: true }),
  update: (token: Token, listingId: string, patch: Partial<ListingInput>, version: number) =>
    apiRequest<Listing>(`/listings/${listingId}`, { method: "PATCH", token, body: patch, version }),
  remove: (token: Token, listingId: string, version: number) =>
    apiRequest<void>(`/listings/${listingId}`, { method: "DELETE", token, version }),
  publish: (token: Token, listingId: string) =>
    apiRequest<Listing>(`/listings/${listingId}/publish`, { method: "POST", token }),
  deactivate: (token: Token, listingId: string) =>
    apiRequest<Listing>(`/listings/${listingId}/deactivate`, { method: "POST", token }),
  locationCheck: (token: Token, location: GeoPoint) =>
    apiRequest<LocationCheck>("/listings/location-check", { method: "POST", token, body: { location } }),

  // Photos (presigned upload; bytes never touch the backend)
  requestPhotoUpload: (token: Token, listingId: string, req: PhotoUploadRequest) =>
    apiRequest<PhotoUploadTicket>(`/listings/${listingId}/photos`, {
      method: "POST",
      token,
      body: req,
      idempotencyKey: true,
    }),
  completePhoto: (token: Token, listingId: string, photoId: string) =>
    apiRequest<Photo>(`/listings/${listingId}/photos/${photoId}/complete`, { method: "POST", token }),
  updatePhoto: (token: Token, listingId: string, photoId: string, patch: { kind?: PhotoKind; altText?: string }) =>
    apiRequest<Photo>(`/listings/${listingId}/photos/${photoId}`, { method: "PATCH", token, body: patch }),
  reorderPhotos: (token: Token, listingId: string, photoIds: string[]) =>
    apiRequest<Photo[]>(`/listings/${listingId}/photos/order`, { method: "PUT", token, body: { photoIds } }),
  deletePhoto: (token: Token, listingId: string, photoId: string) =>
    apiRequest<void>(`/listings/${listingId}/photos/${photoId}`, { method: "DELETE", token }),
};

/**
 * Full presigned upload: ticket → PUT bytes to storage → complete.
 */
export async function uploadListingPhoto(
  token: Token,
  listingId: string,
  file: File,
  meta: { kind: PhotoKind; altText: string },
): Promise<Photo> {
  const ticket = await listingsApi.requestPhotoUpload(token, listingId, {
    kind: meta.kind,
    altText: meta.altText,
    contentType: file.type,
    sizeBytes: file.size,
  });
  const put = await fetch(ticket.uploadUrl, { method: ticket.method, headers: ticket.headers, body: file });
  if (!put.ok) throw new Error("The photo didn't finish uploading. Try again.");
  return listingsApi.completePhoto(token, listingId, ticket.photoId);
}

// ---------- Search service: /search, /universities ----------
export const searchApi = {
  search: (params: SearchParams, signal?: AbortSignal) =>
    apiRequest<SearchResults>("/search", { query: { ...params }, signal }),
  universities: () => apiRequest<University[]>("/universities"),
  university: (universityId: string) => apiRequest<University>(`/universities/${universityId}`),
  createUniversity: (token: Token, input: UniversityInput) =>
    apiRequest<University>("/universities", { method: "POST", token, body: input, idempotencyKey: true }),
  updateUniversity: (token: Token, universityId: string, patch: Partial<UniversityInput>) =>
    apiRequest<University>(`/universities/${universityId}`, { method: "PATCH", token, body: patch }),
};

// ---------- Review service ----------
export const reviewsApi = {
  forListing: (listingId: string, q: PageQuery = {}) =>
    apiRequest<Page<Review>>(`/listings/${listingId}/reviews`, { query: { ...q } }),
  rating: (listingId: string) => apiRequest<RatingSummary>(`/listings/${listingId}/rating`),
  submit: (token: Token, listingId: string, input: ReviewInput) =>
    apiRequest<Review>(`/listings/${listingId}/reviews`, {
      method: "POST",
      token,
      body: input,
      idempotencyKey: true,
    }),
  get: (token: Token, reviewId: string) => apiRequest<Review>(`/reviews/${reviewId}`, { token }),
  mine: (token: Token, q: PageQuery = {}) => apiRequest<Page<Review>>("/reviews/mine", { token, query: { ...q } }),
  update: (token: Token, reviewId: string, patch: Partial<ReviewInput>, version: number) =>
    apiRequest<Review>(`/reviews/${reviewId}`, { method: "PATCH", token, body: patch, version }),
  remove: (token: Token, reviewId: string) => apiRequest<void>(`/reviews/${reviewId}`, { method: "DELETE", token }),
  landlordView: (token: Token, listingId: string, q: PageQuery = {}) =>
    apiRequest<Page<LandlordReviewView>>(`/listings/${listingId}/reviews/moderation`, { token, query: { ...q } }),
};

// ---------- Moderation service (ADMIN) ----------
export const moderationApi = {
  queue: (token: Token, q: PageQuery = {}) =>
    apiRequest<Page<ModerationRecord>>("/admin/moderation/queue", { token, query: { ...q } }),
  records: (
    token: Token,
    q: PageQuery & { status?: ReviewStatus; listingId?: string; from?: string; to?: string; decidedBy?: string } = {},
  ) => apiRequest<Page<ModerationRecord>>("/admin/moderation/records", { token, query: { ...q } }),
  record: (token: Token, reviewId: string) =>
    apiRequest<ModerationRecord>(`/admin/moderation/records/${reviewId}`, { token }),
  decide: (token: Token, reviewId: string, decision: ModerationDecision, note?: string) =>
    apiRequest<ModerationRecord>(`/admin/moderation/records/${reviewId}/decision`, {
      method: "POST",
      token,
      body: { decision, note },
    }),
  recheck: (token: Token, reviewId: string) =>
    apiRequest<void>(`/admin/moderation/records/${reviewId}/recheck`, { method: "POST", token }),
  health: (token: Token) => apiRequest<ModerationHealth>("/admin/moderation/health", { token }),
};
