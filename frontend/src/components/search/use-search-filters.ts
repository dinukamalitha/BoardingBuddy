"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AMENITIES, GENDER_POLICIES, ROOM_TYPES, type Amenity, type GenderPolicy, type RoomType, type SearchParams, type SearchSort } from "@/lib/api/types";
import { toMinor } from "@/lib/format";

export interface SearchFilters {
  universityId?: string;
  sort: SearchSort;
  roomType: RoomType[];
  genderPolicy?: GenderPolicy;
  amenities: Amenity[];
  /** Rupees in the URL (readable); converted to minor units for the API. */
  minRent?: number;
  maxRent?: number;
  minRating?: number;
  availableBy?: string;
  page: number;
}

const SORTS: SearchSort[] = ["distance,asc", "rent,asc", "rent,desc", "rating,desc", "publishedAt,desc"];
const list = <T extends string>(v: string | null, allowed: readonly T[]) =>
  (v?.split(",").filter((x): x is T => (allowed as readonly string[]).includes(x)) ?? []) as T[];
const num = (v: string | null) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

/** Filters live in the URL so results are shareable and survive refresh. */
export function useSearchFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: SearchFilters = React.useMemo(
    () => ({
      universityId: params.get("universityId") ?? undefined,
      sort: (SORTS.find((s) => s === params.get("sort")) ?? "distance,asc") as SearchSort,
      roomType: list(params.get("roomType"), ROOM_TYPES),
      genderPolicy: GENDER_POLICIES.find((g) => g === params.get("genderPolicy")),
      amenities: list(params.get("amenities"), AMENITIES),
      minRent: num(params.get("minRent")),
      maxRent: num(params.get("maxRent")),
      minRating: num(params.get("minRating")),
      availableBy: params.get("availableBy") ?? undefined,
      page: num(params.get("page")) ?? 0,
    }),
    [params],
  );

  const setFilters = React.useCallback(
    (patch: Partial<SearchFilters>, { resetPage = true } = {}) => {
      const next = { ...filters, ...patch, ...(resetPage && !("page" in patch) ? { page: 0 } : {}) };
      const qs = new URLSearchParams();
      if (next.universityId) qs.set("universityId", next.universityId);
      if (next.sort !== "distance,asc") qs.set("sort", next.sort);
      if (next.roomType.length) qs.set("roomType", next.roomType.join(","));
      if (next.genderPolicy && next.genderPolicy !== "ANY") qs.set("genderPolicy", next.genderPolicy);
      if (next.amenities.length) qs.set("amenities", next.amenities.join(","));
      if (next.minRent) qs.set("minRent", String(next.minRent));
      if (next.maxRent) qs.set("maxRent", String(next.maxRent));
      if (next.minRating) qs.set("minRating", String(next.minRating));
      if (next.availableBy) qs.set("availableBy", next.availableBy);
      if (next.page) qs.set("page", String(next.page));
      router.replace(`${pathname}?${qs.toString()}`, { scroll: false });
    },
    [filters, pathname, router],
  );

  const activeCount =
    (filters.roomType.length ? 1 : 0) +
    (filters.genderPolicy && filters.genderPolicy !== "ANY" ? 1 : 0) +
    (filters.amenities.length ? 1 : 0) +
    (filters.minRent || filters.maxRent ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    (filters.availableBy ? 1 : 0);

  const apiParams: SearchParams | null = filters.universityId
    ? {
        universityId: filters.universityId,
        sort: filters.sort,
        roomType: filters.roomType.length ? filters.roomType : undefined,
        genderPolicy: filters.genderPolicy,
        amenities: filters.amenities.length ? filters.amenities : undefined,
        minRent: filters.minRent ? toMinor(filters.minRent) : undefined,
        maxRent: filters.maxRent ? toMinor(filters.maxRent) : undefined,
        minRating: filters.minRating,
        availableBy: filters.availableBy,
        page: filters.page,
        size: 12,
      }
    : null;

  const clearFilters = () =>
    setFilters({ roomType: [], genderPolicy: undefined, amenities: [], minRent: undefined, maxRent: undefined, minRating: undefined, availableBy: undefined });

  return { filters, setFilters, clearFilters, activeCount, apiParams };
}
