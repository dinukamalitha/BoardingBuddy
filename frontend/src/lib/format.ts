import type { Amenity, GenderPolicy, Money, PhotoKind, RoomType } from "@/lib/api/types";

/**
 * Distances: metres under 1km, kilometres with one decimal above (brand guide).
 */
export function formatDistance(distanceM: number): string {
  if (distanceM < 1000) return `${Math.round(distanceM / 10) * 10}m`;
  return `${(distanceM / 1000).toFixed(1)}km`;
}

/** "850m · 11 min walk" */
export function formatWalk(distanceM: number, walkMinutes: number): string {
  return `${formatDistance(distanceM)} · ${walkMinutes} min walk`;
}

const moneyFormatters = new Map<string, Intl.NumberFormat>();

/** Money arrives as integer minor units; format without decimals for rent. */
export function formatMoney(money: Money, opts: { decimals?: boolean } = {}): string {
  const key = `${money.currency}-${opts.decimals}`;
  let f = moneyFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: money.currency,
      currencyDisplay: "code",
      minimumFractionDigits: opts.decimals ? 2 : 0,
      maximumFractionDigits: opts.decimals ? 2 : 0,
    });
    moneyFormatters.set(key, f);
  }
  // Intl puts a non-breaking space after the code; keep it for nicer wrapping.
  return f.format(money.amount / 100);
}

export const toMinor = (major: number) => Math.round(major * 100);
export const toMajor = (minor: number) => minor / 100;

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" });

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

export function formatMonth(iso: string): string {
  return monthFmt.format(new Date(iso));
}

export function formatRelative(iso: string, now = Date.now()): string {
  const diff = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(diff, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return formatDate(iso);
}

export const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  SINGLE: "Single room",
  SHARED: "Shared room",
  ANNEX: "Annex",
  APARTMENT: "Apartment",
  HOSTEL_BED: "Hostel bed",
};

export const GENDER_POLICY_LABEL: Record<GenderPolicy, string> = {
  ANY: "Any gender",
  MALE_ONLY: "Male only",
  FEMALE_ONLY: "Female only",
};

export const AMENITY_LABEL: Record<Amenity, string> = {
  WIFI: "Wi-Fi",
  AIR_CONDITIONING: "Air conditioning",
  ATTACHED_BATHROOM: "Attached bathroom",
  KITCHEN_ACCESS: "Kitchen access",
  MEALS_INCLUDED: "Meals included",
  LAUNDRY: "Laundry",
  PARKING: "Parking",
  STUDY_DESK: "Study desk",
  HOT_WATER: "Hot water",
  CCTV: "CCTV",
  FURNISHED: "Furnished",
};

export const PHOTO_KIND_LABEL: Record<PhotoKind, string> = {
  ROOM: "Room",
  BATHROOM: "Bathroom",
  KITCHEN_DINING: "Kitchen or dining",
  EXTERIOR: "Building exterior",
  OTHER: "Other",
};

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
