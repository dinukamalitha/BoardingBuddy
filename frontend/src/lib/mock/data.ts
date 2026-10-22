import "server-only";
import type {
  Amenity,
  GenderPolicy,
  Listing,
  ModerationRecord,
  Photo,
  PhotoKind,
  Review,
  ReviewStatus,
  RoomType,
  University,
  UserProfile,
} from "@/lib/api/types";
import { distanceMetres } from "@/lib/geo";

/**
 * Seed data for mock mode. Lives on globalThis so the in-memory "database"
 * survives hot reloads and is shared by Server Components and the mock
 * route handler in the same Node process.
 */

import { MOCK_USERS } from "./accounts";
export { MOCK_USERS };

export interface UploadedBlob {
  contentType: string;
  bytes: ArrayBuffer;
}

export interface MockDb {
  users: Map<string, UserProfile>;
  universities: Map<string, University>;
  listings: Map<string, Listing>;
  reviews: Map<string, Review>;
  moderation: Map<string, ModerationRecord>;
  uploads: Map<string, UploadedBlob>;
  pendingPhotos: Map<string, { listingId: string; kind: PhotoKind; altText: string }>;
  idempotency: Map<string, { status: number; body: unknown }>;
}

// Deterministic PRNG so the seed looks the same on every boot.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function uuid(rand: () => number) {
  const hex = Array.from({ length: 32 }, () => Math.floor(rand() * 16).toString(16)).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${"89ab"[Math.floor(rand() * 4)]}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const UNIVERSITIES: Omit<University, "activeListingCount">[] = [
  { id: "0d3f8c2e-6a71-4b9e-9f1c-2a5d7e8b4c10", name: "University of Colombo", shortName: "UoC", city: "Colombo 03", location: { lat: 6.9022, lng: 79.8612 } },
  { id: "1e4a9d3f-7b82-4c0f-8a2d-3b6e8f9c5d21", name: "University of Moratuwa", shortName: "UoM", city: "Moratuwa", location: { lat: 6.7951, lng: 79.9009 } },
  { id: "2f5b0e4a-8c93-4d1a-9b3e-4c7f9a0d6e32", name: "University of Sri Jayewardenepura", shortName: "USJ", city: "Nugegoda", location: { lat: 6.8528, lng: 79.9036 } },
  { id: "3a6c1f5b-9d04-4e2b-8c4f-5d8a0b1e7f43", name: "University of Kelaniya", shortName: "UoK", city: "Kelaniya", location: { lat: 6.9736, lng: 79.9156 } },
  { id: "4b7d2a6c-0e15-4f3c-9d5a-6e9b1c2f8a54", name: "University of Peradeniya", shortName: "UoP", city: "Peradeniya", location: { lat: 7.2546, lng: 80.5966 } },
  { id: "5c8e3b7d-1f26-4a4d-8e6b-7f0c2d3a9b65", name: "SLIIT Malabe Campus", shortName: "SLIIT", city: "Malabe", location: { lat: 6.9147, lng: 79.9729 } },
];

const TITLE_PARTS: Record<RoomType, string[]> = {
  SINGLE: ["Quiet single room near the main gate", "Bright single room with a study desk", "Single room in a family home", "Furnished single room, garden view"],
  SHARED: ["Shared room for two, close to campus", "Twin room with attached bathroom", "Shared room in a calm lane"],
  ANNEX: ["Private annex with its own entrance", "Two-room annex near the bus stop", "Compact annex with kitchenette"],
  APARTMENT: ["Two-bedroom apartment for students", "Upstairs apartment with balcony", "Small apartment, walk to lectures"],
  HOSTEL_BED: ["Hostel bed with meals included", "Girls' hostel bed, CCTV and warden", "Boys' hostel bed near the faculty"],
};

const DESCRIPTIONS = [
  "Clean, well-lit room with a proper study desk and a fan. The owner lives downstairs and is quick to fix things. Quiet after 10pm, which helps during exams.",
  "Furnished room with fast Wi-Fi and hot water. Short, flat walk to the faculty along a lit road. Shared kitchen with a fridge and gas cooker.",
  "Safe lane with CCTV at the gate. Rent includes water and electricity up to a fair limit. Laundry area on the roof and space to park a bike.",
  "Spacious room that suits a student who wants privacy. Separate entrance, attached bathroom and a small wardrobe. Shops and a pharmacy two minutes away.",
];

const ROAD_NAMES = ["Reid Avenue", "Thurstan Road", "Galle Road", "Station Road", "Temple Lane", "Hospital Road", "Kandy Road", "Lake Drive", "Flower Road", "School Lane"];

const PHOTO_ALT: Record<PhotoKind, string> = {
  ROOM: "Bed by a window with a study desk",
  BATHROOM: "Tiled bathroom with a shower",
  KITCHEN_DINING: "Shared kitchen with a gas cooker and fridge",
  EXTERIOR: "Front of the building from the lane",
  OTHER: "Common area",
};

export function placeholderPhotoUrl(kind: PhotoKind, variant: number) {
  const slug = kind === "KITCHEN_DINING" ? "kitchen" : kind.toLowerCase();
  return `/mock/${slug}-${(variant % 3) + 1}.svg`;
}

function makePhotos(rand: () => number, variant: number): Photo[] {
  const kinds: PhotoKind[] = ["ROOM", "BATHROOM", "KITCHEN_DINING", "EXTERIOR"];
  return kinds.map((kind, position) => ({
    id: uuid(rand),
    kind,
    url: placeholderPhotoUrl(kind, variant + position),
    altText: PHOTO_ALT[kind],
    width: 1600,
    height: 1000,
    position,
    status: "READY",
  }));
}

const REVIEW_SAMPLES: { rating: number; title: string; text: string }[] = [
  { rating: 5, title: "Clean and close to class", text: "Eleven minute walk to the faculty. The owner fixed the Wi-Fi within a day and the room stays cool in the afternoon." },
  { rating: 4, title: "Good value", text: "Fair rent for the area and bills were never a surprise. Water pressure is weak in the mornings but otherwise no complaints." },
  { rating: 4, title: "Quiet for studying", text: "Very quiet lane, which made exam weeks much easier. The desk is a decent size and there's a reading lamp." },
  { rating: 3, title: "Okay, a bit noisy", text: "The room is fine and close to the bus stop, but traffic noise starts early. The landlord is friendly and responsive." },
  { rating: 5, title: "Felt safe", text: "CCTV at the gate and a lit road all the way to campus. My parents visited and were happy with how the place is run." },
  { rating: 2, title: "Needs maintenance", text: "The bathroom tap leaked for weeks before it was repaired. Location is good but the place needs some care." },
];

const STUDENT_NAMES = ["Nimali Perera", "Tharindu Jayasinghe", "Ishara Fernando", "Kavindu Rathnayake", "Dilini Wickramasinghe", "Sahan Gunawardena", "Hiruni Senanayake", "Ravindu de Silva"];

function seed(): MockDb {
  const rand = mulberry32(20261022);
  const db: MockDb = {
    users: new Map(),
    universities: new Map(),
    listings: new Map(),
    reviews: new Map(),
    moderation: new Map(),
    uploads: new Map(),
    pendingPhotos: new Map(),
    idempotency: new Map(),
  };

  const baseUser = { status: "ACTIVE" as const, createdAt: daysAgo(200), updatedAt: daysAgo(10), version: 1 };
  const users: UserProfile[] = [
    { ...baseUser, id: MOCK_USERS.student, role: "STUDENT", displayName: "Nimali Perera", email: "nimali@student.example", universityId: UNIVERSITIES[0].id },
    { ...baseUser, id: MOCK_USERS.student2, role: "STUDENT", displayName: "Tharindu Jayasinghe", email: "tharindu@student.example", universityId: UNIVERSITIES[1].id },
    { ...baseUser, id: MOCK_USERS.landlord, role: "LANDLORD", displayName: "Kasun Silva", email: "kasun@landlord.example", phone: "+94771234567" },
    { ...baseUser, id: MOCK_USERS.landlord2, role: "LANDLORD", displayName: "Malini Herath", email: "malini@landlord.example", phone: "+94712345678" },
    { ...baseUser, id: MOCK_USERS.admin, role: "ADMIN", displayName: "Admin Team", email: "admin@boardingbuddy.example" },
  ];
  users.forEach((u) => db.users.set(u.id, u));

  for (const u of UNIVERSITIES) db.universities.set(u.id, { ...u, activeListingCount: 0 });

  const roomTypes: RoomType[] = ["SINGLE", "SINGLE", "SHARED", "ANNEX", "APARTMENT", "HOSTEL_BED"];
  const genders: GenderPolicy[] = ["ANY", "ANY", "FEMALE_ONLY", "MALE_ONLY"];
  const amenityPool: Amenity[] = ["WIFI", "AIR_CONDITIONING", "ATTACHED_BATHROOM", "KITCHEN_ACCESS", "MEALS_INCLUDED", "LAUNDRY", "PARKING", "STUDY_DESK", "HOT_WATER", "CCTV", "FURNISHED"];

  let variant = 0;
  UNIVERSITIES.forEach((uni, uIdx) => {
    const count = uIdx === 0 ? 12 : uIdx === 4 ? 4 : 7;
    for (let i = 0; i < count; i++) {
      const roomType = roomTypes[Math.floor(rand() * roomTypes.length)];
      // Random point 150m–1.95km from the gate.
      const dist = 150 + rand() * 1800;
      const bearing = rand() * Math.PI * 2;
      const dLat = (dist * Math.cos(bearing)) / 111_320;
      const dLng = (dist * Math.sin(bearing)) / (111_320 * Math.cos((uni.location.lat * Math.PI) / 180));
      const location = { lat: +(uni.location.lat + dLat).toFixed(6), lng: +(uni.location.lng + dLng).toFixed(6) };
      const rentBase = { SINGLE: 18000, SHARED: 12000, ANNEX: 32000, APARTMENT: 55000, HOSTEL_BED: 9000 }[roomType];
      const rent = Math.round((rentBase * (0.8 + rand() * 0.6)) / 500) * 500;
      const amenities = amenityPool.filter(() => rand() > 0.55);
      if (!amenities.includes("WIFI") && rand() > 0.3) amenities.unshift("WIFI");
      const titles = TITLE_PARTS[roomType];
      const publishedDaysAgo = i === 0 ? 2 : i === 3 ? 5 : Math.floor(10 + rand() * 200);
      const landlordId = i % 3 === 0 ? MOCK_USERS.landlord : MOCK_USERS.landlord2;
      const available = new Date(Date.now() + Math.floor(rand() * 60 - 20) * 86_400_000);

      const listing: Listing = {
        id: uuid(rand),
        landlordId,
        title: titles[Math.floor(rand() * titles.length)],
        description: DESCRIPTIONS[Math.floor(rand() * DESCRIPTIONS.length)],
        roomType,
        genderPolicy: roomType === "HOSTEL_BED" ? (rand() > 0.5 ? "FEMALE_ONLY" : "MALE_ONLY") : genders[Math.floor(rand() * genders.length)],
        monthlyRent: { amount: rent * 100, currency: "LKR" },
        deposit: rand() > 0.3 ? { amount: rent * 200, currency: "LKR" } : undefined,
        billsIncluded: rand() > 0.5,
        capacity: roomType === "SHARED" ? 2 : roomType === "APARTMENT" ? 3 : 1,
        availableFrom: isoDate(available),
        amenities,
        location,
        addressLine: `${Math.floor(rand() * 200) + 1}/${Math.floor(rand() * 9) + 1} ${ROAD_NAMES[Math.floor(rand() * ROAD_NAMES.length)]}`,
        city: uni.city,
        photos: makePhotos(rand, variant++),
        status: "ACTIVE",
        nearbyUniversities: [],
        rating: { average: null, count: 0 },
        publishedAt: daysAgo(publishedDaysAgo),
        createdAt: daysAgo(publishedDaysAgo + 1),
        updatedAt: daysAgo(Math.min(publishedDaysAgo, 3)),
        version: 3,
      };
      db.listings.set(listing.id, listing);

      // Reviews: mostly approved, plus a few in other states for the admin queue.
      const reviewCount = Math.floor(rand() * 5);
      for (let r = 0; r < reviewCount; r++) {
        const sample = REVIEW_SAMPLES[Math.floor(rand() * REVIEW_SAMPLES.length)];
        const created = daysAgo(Math.floor(rand() * 150) + 1);
        const review: Review = {
          id: uuid(rand),
          listingId: listing.id,
          authorId: uuid(rand),
          authorDisplayName: STUDENT_NAMES[Math.floor(rand() * STUDENT_NAMES.length)],
          rating: sample.rating,
          title: sample.title,
          text: sample.text,
          stayedFrom: "2025-01-01",
          stayedTo: "2025-12-31",
          status: "APPROVED",
          createdAt: created,
          updatedAt: created,
          version: 1,
        };
        db.reviews.set(review.id, review);
        db.moderation.set(review.id, aiRecord(review, "APPROVED", "No policy issues found.", [], 0.96));
      }
    }
  });

  // A draft and an inactive listing for the landlord dashboard.
  const first = [...db.listings.values()].find((l) => l.landlordId === MOCK_USERS.landlord)!;
  const draft: Listing = {
    ...first,
    id: uuid(rand),
    title: "New annex, finishing touches this week",
    status: "DRAFT",
    photos: first.photos.slice(0, 2).map((p) => ({ ...p, id: uuid(rand) })),
    publishedAt: undefined,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    version: 1,
  };
  db.listings.set(draft.id, draft);
  const inactive: Listing = { ...first, id: uuid(rand), title: "Upstairs single room (let until March)", status: "INACTIVE", version: 5 };
  db.listings.set(inactive.id, inactive);

  // Flagged and pending reviews for moderation.
  const target = [...db.listings.values()].filter((l) => l.status === "ACTIVE");
  const problemReviews: { text: string; rating: number; status: ReviewStatus; reason: string; categories: string[]; confidence: number }[] = [
    { text: "This landlord is a total scam artist and his family are crooks, avoid at all costs or you'll regret it.", rating: 1, status: "FLAGGED", reason: "Personal attack on the landlord's family; possible defamation.", categories: ["HARASSMENT", "DEFAMATION"], confidence: 0.71 },
    { text: "Best place ever!!! Call 077 555 1234 for cheap rooms at my other property, much better deal.", rating: 5, status: "FLAGGED", reason: "Contains a phone number and promotes another property.", categories: ["SPAM", "PERSONAL_DATA"], confidence: 0.64 },
    { text: "Room was okay but I never actually stayed here, my friend told me the owner is strict about visitors.", rating: 2, status: "FLAGGED", reason: "Author says they did not stay at the property.", categories: ["NOT_FIRSTHAND"], confidence: 0.58 },
  ];
  problemReviews.forEach((p, i) => {
    const listing = target[i * 3];
    const created = daysAgo(i + 1);
    const review: Review = {
      id: uuid(rand),
      listingId: listing.id,
      authorId: i === 2 ? MOCK_USERS.student : uuid(rand),
      authorDisplayName: i === 2 ? "Nimali Perera" : STUDENT_NAMES[i + 2],
      rating: p.rating,
      text: p.text,
      status: p.status,
      statusMessage: "This review needs a closer look by our team.",
      createdAt: created,
      updatedAt: created,
      version: 1,
    };
    db.reviews.set(review.id, review);
    db.moderation.set(review.id, aiRecord(review, p.status, p.reason, p.categories, p.confidence));
  });

  // The demo student's own approved + pending reviews.
  const mine: Review = {
    id: uuid(rand),
    listingId: target[1].id,
    authorId: MOCK_USERS.student,
    authorDisplayName: "Nimali Perera",
    rating: 4,
    title: "Clean and close to class",
    text: "Eleven minute walk to the faculty. Water pressure is weak in the mornings but the owner fixed the Wi-Fi within a day.",
    status: "PENDING",
    statusMessage: "This review is being checked and will appear soon.",
    createdAt: daysAgo(0),
    updatedAt: daysAgo(0),
    version: 1,
  };
  db.reviews.set(mine.id, mine);

  recomputeAll(db);
  return db;
}

export function aiRecord(
  review: Review,
  status: ReviewStatus,
  reason: string,
  categories: string[],
  confidence: number,
): ModerationRecord {
  return {
    reviewId: review.id,
    listingId: review.listingId,
    reviewText: review.text,
    rating: review.rating,
    status,
    aiVerdict: {
      status,
      reason,
      categories,
      confidence,
      model: "mock-moderator-1",
      promptVersion: "v3",
      evaluatedAt: review.createdAt,
    },
    attempts: 1,
  };
}

export function nearbyFor(db: MockDb, location: { lat: number; lng: number }) {
  return [...db.universities.values()]
    .map((u) => ({ universityId: u.id, name: u.name, distanceM: Math.round(distanceMetres(location, u.location)) }))
    .filter((n) => n.distanceM <= 2000)
    .sort((a, b) => a.distanceM - b.distanceM);
}

export function recomputeRating(db: MockDb, listingId: string) {
  const listing = db.listings.get(listingId);
  if (!listing) return;
  const approved = [...db.reviews.values()].filter((r) => r.listingId === listingId && r.status === "APPROVED");
  const avg = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : null;
  listing.rating = { average: avg === null ? null : Math.round(avg * 10) / 10, count: approved.length };
}

export function recomputeAll(db: MockDb) {
  for (const l of db.listings.values()) {
    l.nearbyUniversities = nearbyFor(db, l.location);
    recomputeRating(db, l.id);
  }
  for (const u of db.universities.values()) {
    u.activeListingCount = [...db.listings.values()].filter(
      (l) => l.status === "ACTIVE" && distanceMetres(l.location, u.location) <= 2000,
    ).length;
  }
}

const g = globalThis as unknown as { __bbMockDb?: MockDb };
export function getDb(): MockDb {
  g.__bbMockDb ??= seed();
  return g.__bbMockDb;
}

export { uuid as mockUuidFrom };
export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
