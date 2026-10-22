"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { listingsApi, moderationApi, reviewsApi, searchApi, uploadListingPhoto, usersApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  AccountStatus,
  GeoPoint,
  Listing,
  ListingInput,
  ListingStatus,
  ModerationDecision,
  PageQuery,
  PhotoKind,
  ReviewInput,
  ReviewStatus,
  Role,
  SearchParams,
  UniversityInput,
  UserProfilePatch,
} from "@/lib/api/types";

/**
 * TanStack Query hooks for every screen. Components never call fetch directly:
 * they use these, so caching, invalidation and auth stay in one place.
 */

export function useAuth() {
  const { data, status } = useSession();
  return {
    status,
    isAuthenticated: status === "authenticated",
    token: data?.accessToken,
    user: data?.user,
    roles: data?.user?.roles ?? [],
  };
}

// ---------- Users ----------
export function useMe() {
  const { token, isAuthenticated } = useAuth();
  return useQuery({ queryKey: queryKeys.me, queryFn: () => usersApi.me(token), enabled: isAuthenticated });
}

export function useUpdateMe() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ patch, version }: { patch: UserProfilePatch; version: number }) => usersApi.updateMe(token, patch, version),
    onSuccess: (me) => qc.setQueryData(queryKeys.me, me),
  });
}

export function useDeactivateMe() {
  const { token } = useAuth();
  return useMutation({ mutationFn: () => usersApi.deactivateMe(token) });
}

export function useUsers(q: PageQuery & { role?: Role; status?: AccountStatus; q?: string }) {
  const { token, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.users(q),
    queryFn: () => usersApi.list(token, q),
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
  });
}

export function useSetUserActive() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, active }: { userId: string; active: boolean }) =>
      active ? usersApi.reactivate(token, userId) : usersApi.deactivate(token, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });
}

// ---------- Universities & search ----------
export function useUniversities() {
  return useQuery({ queryKey: queryKeys.universities, queryFn: () => searchApi.universities(), staleTime: 5 * 60_000 });
}

export function useSearch(params: SearchParams | null) {
  return useQuery({
    queryKey: queryKeys.search(params ?? ({} as SearchParams)),
    queryFn: ({ signal }) => searchApi.search(params!, signal),
    enabled: !!params?.universityId,
    placeholderData: keepPreviousData,
  });
}

export function useSaveUniversity() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, input }: { id?: string; input: UniversityInput }) =>
      id ? searchApi.updateUniversity(token, id, input) : searchApi.createUniversity(token, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.universities }),
  });
}

// ---------- Listings ----------
export function useListing(id: string | undefined, opts: { initialData?: Listing } = {}) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: queryKeys.listing(id ?? ""),
    queryFn: () => listingsApi.get(token, id!),
    enabled: !!id && status !== "loading",
    initialData: opts.initialData,
  });
}

export function useMyListings(q: PageQuery & { status?: ListingStatus } = {}) {
  const { token, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.myListings(q),
    queryFn: () => listingsApi.mine(token, q),
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
  });
}

function useListingCacheUpdater() {
  const qc = useQueryClient();
  return (listing: Listing) => {
    qc.setQueryData(queryKeys.listing(listing.id), listing);
    void qc.invalidateQueries({ queryKey: ["listings", "mine"] });
    void qc.invalidateQueries({ queryKey: ["search"] });
    void qc.invalidateQueries({ queryKey: queryKeys.universities });
  };
}

export function useCreateListing() {
  const { token } = useAuth();
  const update = useListingCacheUpdater();
  return useMutation({ meta: { silent: true }, mutationFn: (input: ListingInput) => listingsApi.create(token, input), onSuccess: update });
}

export function useUpdateListing(id: string) {
  const { token } = useAuth();
  const update = useListingCacheUpdater();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ patch, version }: { patch: Partial<ListingInput>; version: number }) => listingsApi.update(token, id, patch, version),
    onSuccess: update,
  });
}

export function usePublishListing() {
  const { token } = useAuth();
  const update = useListingCacheUpdater();
  return useMutation({ meta: { silent: true }, mutationFn: (id: string) => listingsApi.publish(token, id), onSuccess: update });
}

export function useDeactivateListing() {
  const { token } = useAuth();
  const update = useListingCacheUpdater();
  return useMutation({ mutationFn: (id: string) => listingsApi.deactivate(token, id), onSuccess: update });
}

export function useDeleteListing() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, version }: { id: string; version: number }) => listingsApi.remove(token, id, version),
    onSuccess: (_d, { id }) => {
      qc.removeQueries({ queryKey: queryKeys.listing(id) });
      void qc.invalidateQueries({ queryKey: ["listings", "mine"] });
    },
  });
}

export function useLocationCheck(location: GeoPoint | null) {
  const { token, isAuthenticated } = useAuth();
  const rounded = location ? { lat: +location.lat.toFixed(5), lng: +location.lng.toFixed(5) } : null;
  return useQuery({
    queryKey: ["location-check", rounded],
    queryFn: () => listingsApi.locationCheck(token, rounded!),
    enabled: isAuthenticated && !!rounded,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
}

// ---------- Photos ----------
export function usePhotoMutations(listingId: string) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: queryKeys.listing(listingId) });

  const upload = useMutation({
    meta: { silent: true },
    mutationFn: ({ file, kind, altText }: { file: File; kind: PhotoKind; altText: string }) =>
      uploadListingPhoto(token, listingId, file, { kind, altText }),
    onSettled: refresh,
  });
  const update = useMutation({
    mutationFn: ({ photoId, patch }: { photoId: string; patch: { kind?: PhotoKind; altText?: string } }) =>
      listingsApi.updatePhoto(token, listingId, photoId, patch),
    onSuccess: refresh,
  });
  const reorder = useMutation({
    mutationFn: (photoIds: string[]) => listingsApi.reorderPhotos(token, listingId, photoIds),
    onMutate: async (photoIds) => {
      // Optimistic reorder so arrows feel instant.
      await qc.cancelQueries({ queryKey: queryKeys.listing(listingId) });
      const prev = qc.getQueryData<Listing>(queryKeys.listing(listingId));
      if (prev) {
        const byId = new Map(prev.photos.map((p) => [p.id, p]));
        qc.setQueryData<Listing>(queryKeys.listing(listingId), {
          ...prev,
          photos: photoIds.map((id, position) => ({ ...byId.get(id)!, position })),
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(queryKeys.listing(listingId), ctx.prev),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (photoId: string) => listingsApi.deletePhoto(token, listingId, photoId),
    onSuccess: refresh,
  });
  return { upload, update, reorder, remove };
}

// ---------- Reviews ----------
export function useListingReviews(listingId: string, q: PageQuery = {}) {
  return useQuery({
    queryKey: queryKeys.listingReviews(listingId, q),
    queryFn: () => reviewsApi.forListing(listingId, q),
    placeholderData: keepPreviousData,
  });
}

export function useListingRating(listingId: string) {
  return useQuery({ queryKey: queryKeys.listingRating(listingId), queryFn: () => reviewsApi.rating(listingId) });
}

export function useMyReviews() {
  const { token, isAuthenticated, roles } = useAuth();
  return useQuery({
    queryKey: queryKeys.myReviews,
    queryFn: () => reviewsApi.mine(token, { size: 100 }),
    enabled: isAuthenticated && roles.includes("STUDENT"),
    // Pending reviews flip to live in the background; poll gently while any are pending.
    refetchInterval: (query) => (query.state.data?.items.some((r) => r.status === "PENDING") ? 5000 : false),
  });
}

export function useSubmitReview(listingId: string) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (input: ReviewInput) => reviewsApi.submit(token, listingId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reviews"] }),
  });
}

export function useUpdateReview() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, patch, version }: { id: string; patch: Partial<ReviewInput>; version: number }) =>
      reviewsApi.update(token, id, patch, version),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reviews"] }),
  });
}

export function useDeleteReview() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reviewsApi.remove(token, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["reviews"] });
      void qc.invalidateQueries({ queryKey: ["moderation"] });
    },
  });
}

export function useLandlordReviews(listingId: string) {
  const { token, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.landlordReviews(listingId),
    queryFn: () => reviewsApi.landlordView(token, listingId, { size: 100 }),
    enabled: isAuthenticated && !!listingId,
  });
}

// ---------- Moderation ----------
export function useModerationQueue(q: PageQuery = {}) {
  const { token, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.moderationQueue(q),
    queryFn: () => moderationApi.queue(token, q),
    enabled: isAuthenticated,
    refetchInterval: 15_000,
  });
}

export function useModerationRecords(q: PageQuery & { status?: ReviewStatus; listingId?: string; from?: string; to?: string }) {
  const { token, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.moderationRecords(q),
    queryFn: () => moderationApi.records(token, q),
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
  });
}

export function useModerationHealth() {
  const { token, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.moderationHealth,
    queryFn: () => moderationApi.health(token),
    enabled: isAuthenticated,
    refetchInterval: 10_000,
  });
}

export function useModerationActions() {
  const { token } = useAuth();
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["moderation"] });
    void qc.invalidateQueries({ queryKey: ["reviews"] });
  };
  const decide = useMutation({
    mutationFn: ({ reviewId, decision, note }: { reviewId: string; decision: ModerationDecision; note?: string }) =>
      moderationApi.decide(token, reviewId, decision, note),
    onSuccess: refresh,
  });
  const recheck = useMutation({ mutationFn: (reviewId: string) => moderationApi.recheck(token, reviewId), onSuccess: refresh });
  return { decide, recheck };
}
