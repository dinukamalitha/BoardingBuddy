/**
 * Shared API types, mirroring "Shared data types and enums" and "Core resources"
 * in the Boarding Buddy API Reference. Keep these in sync with the gateway's
 * OpenAPI spec at /api/v1/docs.
 */

// ---------- Scalars ----------
export type Uuid = string;
/** ISO 8601 UTC, e.g. 2026-10-22T08:15:00Z */
export type Instant = string;
/** YYYY-MM-DD */
export type LocalDate = string;

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Integer minor units plus ISO 4217 currency. Never floats. */
export interface Money {
  amount: number;
  currency: string;
}

// ---------- Enums ----------
export const ROLES = ["STUDENT", "LANDLORD", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export type AccountStatus = "ACTIVE" | "DEACTIVATED";
export type ListingStatus = "DRAFT" | "ACTIVE" | "INACTIVE";

export const ROOM_TYPES = ["SINGLE", "SHARED", "ANNEX", "APARTMENT", "HOSTEL_BED"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const GENDER_POLICIES = ["ANY", "MALE_ONLY", "FEMALE_ONLY"] as const;
export type GenderPolicy = (typeof GENDER_POLICIES)[number];

export const AMENITIES = [
  "WIFI",
  "AIR_CONDITIONING",
  "ATTACHED_BATHROOM",
  "KITCHEN_ACCESS",
  "MEALS_INCLUDED",
  "LAUNDRY",
  "PARKING",
  "STUDY_DESK",
  "HOT_WATER",
  "CCTV",
  "FURNISHED",
] as const;
export type Amenity = (typeof AMENITIES)[number];

export const PHOTO_KINDS = ["ROOM", "BATHROOM", "KITCHEN_DINING", "EXTERIOR", "OTHER"] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];
export type PhotoStatus = "UPLOADING" | "READY" | "FAILED";

export type ReviewStatus = "PENDING" | "APPROVED" | "FLAGGED" | "REJECTED";
export type ModerationDecision = "APPROVE" | "REJECT";

// ---------- Pagination ----------
export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
  sort?: string;
}

// ---------- Errors (RFC 9457 Problem Details) ----------
export type ProblemCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "DUPLICATE_REVIEW"
  | "INVALID_STATE"
  | "PHOTO_LIMIT_REACHED"
  | "PRECONDITION_FAILED"
  | "PAYLOAD_TOO_LARGE"
  | "VALIDATION_FAILED"
  | "OUTSIDE_SERVICE_AREA"
  | "PHOTOS_REQUIRED"
  | "PROFILE_INCOMPLETE"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | (string & {});

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  code: ProblemCode;
  detail?: string;
  instance?: string;
  traceId?: string;
  errors?: { field: string; message: string }[];
}

// ---------- Users ----------
export interface UserProfile {
  id: Uuid;
  role: Role;
  displayName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  universityId?: Uuid;
  status: AccountStatus;
  createdAt: Instant;
  updatedAt: Instant;
  version: number;
}

export interface PublicUserProfile {
  id: Uuid;
  displayName: string;
  avatarUrl?: string;
  role: Role;
  memberSince: LocalDate;
  verified?: boolean;
}

export type UserProfilePatch = Partial<Pick<UserProfile, "displayName" | "phone" | "avatarUrl" | "universityId">>;

// ---------- Listings ----------
export interface Photo {
  id: Uuid;
  kind: PhotoKind;
  url: string;
  altText: string;
  width: number;
  height: number;
  position: number;
  status: PhotoStatus;
}

export interface NearbyUniversity {
  universityId: Uuid;
  name: string;
  distanceM: number;
}

export interface RatingAggregate {
  average: number | null;
  count: number;
}

export interface Listing {
  id: Uuid;
  landlordId: Uuid;
  title: string;
  description: string;
  roomType: RoomType;
  genderPolicy: GenderPolicy;
  monthlyRent: Money;
  deposit?: Money;
  billsIncluded: boolean;
  capacity: number;
  availableFrom: LocalDate;
  amenities?: Amenity[];
  location: GeoPoint;
  addressLine: string;
  city: string;
  photos: Photo[];
  status: ListingStatus;
  nearbyUniversities: NearbyUniversity[];
  rating: RatingAggregate;
  publishedAt?: Instant;
  createdAt: Instant;
  updatedAt: Instant;
  version: number;
}

export type ListingInput = Pick<
  Listing,
  | "title"
  | "description"
  | "roomType"
  | "genderPolicy"
  | "monthlyRent"
  | "billsIncluded"
  | "capacity"
  | "availableFrom"
  | "location"
  | "addressLine"
  | "city"
> &
  Partial<Pick<Listing, "deposit" | "amenities">>;

export interface LocationCheck {
  withinServiceArea: boolean;
  nearbyUniversities: NearbyUniversity[];
}

export interface PhotoUploadRequest {
  kind: PhotoKind;
  contentType: string;
  sizeBytes: number;
  altText: string;
}

export interface PhotoUploadTicket {
  photoId: Uuid;
  uploadUrl: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresAt: Instant;
}

// ---------- Universities & search ----------
export interface University {
  id: Uuid;
  name: string;
  shortName?: string;
  city: string;
  location: GeoPoint;
  activeListingCount: number;
}

export type UniversityInput = Pick<University, "name" | "city" | "location"> & Partial<Pick<University, "shortName">>;

export interface SearchItem {
  listingId: Uuid;
  title: string;
  coverPhoto: { url: string; altText: string };
  monthlyRent: Money;
  roomType: RoomType;
  genderPolicy: GenderPolicy;
  location: GeoPoint;
  distanceM: number;
  walkMinutes: number;
  rating: RatingAggregate;
  landlordVerified: boolean;
  isNew: boolean;
}

export interface SearchResults extends Page<SearchItem> {
  university: Pick<University, "id" | "name" | "location">;
  radiusM: number;
}

export type SearchSort = "distance,asc" | "rent,asc" | "rent,desc" | "rating,desc" | "publishedAt,desc";

export interface SearchParams {
  universityId: Uuid;
  radiusM?: number;
  minRent?: number;
  maxRent?: number;
  roomType?: RoomType[];
  genderPolicy?: GenderPolicy;
  amenities?: Amenity[];
  minRating?: number;
  availableBy?: LocalDate;
  sort?: SearchSort;
  bbox?: string;
  page?: number;
  size?: number;
}

// ---------- Reviews ----------
export interface Review {
  id: Uuid;
  listingId: Uuid;
  authorId: Uuid;
  authorDisplayName: string;
  rating: number;
  title?: string;
  text: string;
  stayedFrom?: LocalDate;
  stayedTo?: LocalDate;
  status: ReviewStatus;
  statusMessage?: string;
  createdAt: Instant;
  updatedAt: Instant;
  version: number;
}

export type ReviewInput = Pick<Review, "rating" | "text"> & Partial<Pick<Review, "title" | "stayedFrom" | "stayedTo">>;

export interface RatingSummary {
  listingId: Uuid;
  average: number | null;
  count: number;
  breakdown: Record<"1" | "2" | "3" | "4" | "5", number>;
}

export interface LandlordReviewView {
  reviewId: Uuid;
  rating: number;
  status: ReviewStatus;
  createdAt: Instant;
  text?: string;
}

// ---------- Moderation ----------
export interface AiVerdict {
  status: ReviewStatus;
  reason: string;
  categories: string[];
  confidence: number;
  model: string;
  promptVersion: string;
  evaluatedAt: Instant;
}

export interface HumanDecision {
  decision: ModerationDecision;
  note?: string;
  decidedBy: Uuid;
  decidedAt: Instant;
}

export interface ModerationRecord {
  reviewId: Uuid;
  listingId: Uuid;
  reviewText: string;
  rating: number;
  status: ReviewStatus;
  aiVerdict: AiVerdict;
  humanDecision?: HumanDecision;
  attempts: number;
}

export interface ModerationHealth {
  circuitState: "CLOSED" | "OPEN" | "HALF_OPEN";
  consumerLag: number;
  pendingCount: number;
  deadLetterCount: number;
}
