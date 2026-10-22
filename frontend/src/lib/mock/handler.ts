import "server-only";
import type {
  Listing,
  ModerationRecord,
  Photo,
  ProblemDetails,
  Review,
  ReviewStatus,
  SearchItem,
  University,
  UserProfile,
} from "@/lib/api/types";
import { distanceMetres, walkMinutes } from "@/lib/geo";
import { formatDistance } from "@/lib/format";
import {
  listingInputSchema,
  phoneSchema,
  photoMetaSchema,
  PHOTO_LIMITS,
  reviewInputSchema,
  universityInputSchema,
  zodToFieldErrors,
} from "@/lib/validation";
import { aiRecord, getDb, MOCK_USERS, nearbyFor, newId, nowIso, recomputeAll, recomputeRating, type MockDb } from "./data";

/**
 * In-memory implementation of the Boarding Buddy gateway, faithful to the API
 * reference: Problem Details errors, ETag/If-Match, Idempotency-Key, merge
 * patches, pagination, the 2km rule and the async AI review pipeline.
 * Used only when NEXT_PUBLIC_API_MOCK=true.
 */

const VERIFIED_LANDLORDS = new Set<string>([MOCK_USERS.landlord]);
const SEVEN_DAYS = 7 * 86_400_000;

class HttpError extends Error {
  constructor(public problem: ProblemDetails) {
    super(problem.title);
  }
}

function fail(status: number, code: string, title: string, detail?: string, errors?: ProblemDetails["errors"]): never {
  throw new HttpError({ type: `https://api.boardingbuddy.lk/problems/${code.toLowerCase()}`, title, status, code, detail, errors });
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "X-Request-Id": newId(), ...headers },
  });

const etag = (version: number) => ({ ETag: `"${version}"` });

interface Ctx {
  db: MockDb;
  method: string;
  url: URL;
  segments: string[];
  headers: Headers;
  body: unknown;
  user?: UserProfile;
}

function requireUser(ctx: Ctx, ...roles: UserProfile["role"][]): UserProfile {
  if (!ctx.user) fail(401, "UNAUTHENTICATED", "Sign in to continue");
  if (ctx.user.status !== "ACTIVE") fail(401, "UNAUTHENTICATED", "This account is deactivated");
  if (roles.length && !roles.includes(ctx.user.role)) fail(403, "FORBIDDEN", "Your account can't do this");
  return ctx.user;
}

function checkIfMatch(ctx: Ctx, version: number) {
  const ifMatch = ctx.headers.get("if-match");
  if (ifMatch && ifMatch.replace(/"/g, "") !== String(version)) {
    fail(412, "PRECONDITION_FAILED", "This changed since you opened it", "Reload to see the latest version.");
  }
}

function paginate<T>(items: T[], url: URL) {
  const page = Math.max(0, Number(url.searchParams.get("page") ?? 0));
  const size = Math.min(100, Math.max(1, Number(url.searchParams.get("size") ?? 20)));
  return {
    items: items.slice(page * size, page * size + size),
    page,
    size,
    totalItems: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / size)),
  };
}

function sortBy<T>(items: T[], sort: string | null, fields: Record<string, (t: T) => number | string>, fallback: string) {
  const [field, dir = "asc"] = (sort ?? fallback).split(",");
  const get = fields[field] ?? fields[fallback.split(",")[0]];
  const mul = dir === "desc" ? -1 : 1;
  return [...items].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    return x < y ? -mul : x > y ? mul : 0;
  });
}

function stripUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as T;
}

function validate<T>(schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: import("zod").ZodError } }, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success) {
    const errors = zodToFieldErrors(r.error);
    fail(422, "VALIDATION_FAILED", "Some fields need fixing", `${errors[0].field} ${errors[0].message.toLowerCase()}`, errors);
  }
  return r.data;
}

// ---------- AI moderation simulation ----------
const ABUSE = /\b(scam|crook|idiot|stupid|liar|thief|hate)\b/i;
const PHONE = /(\+?\d[\d\s-]{8,}\d)/;

function scheduleModeration(db: MockDb, reviewId: string) {
  setTimeout(() => {
    const review = db.reviews.get(reviewId);
    if (!review || review.status !== "PENDING") return;
    let status: ReviewStatus = "APPROVED";
    let reason = "No policy issues found.";
    let categories: string[] = [];
    let confidence = 0.95;
    if (ABUSE.test(review.text)) {
      status = "FLAGGED";
      reason = "Possible personal attack or abusive language.";
      categories = ["HARASSMENT"];
      confidence = 0.68;
    } else if (PHONE.test(review.text)) {
      status = "FLAGGED";
      reason = "Contains a phone number or contact details.";
      categories = ["PERSONAL_DATA"];
      confidence = 0.62;
    }
    review.status = status;
    review.statusMessage = statusMessageFor(status);
    review.updatedAt = nowIso();
    const record = aiRecord(review, status, reason, categories, confidence);
    record.aiVerdict.evaluatedAt = nowIso();
    record.attempts = (db.moderation.get(reviewId)?.attempts ?? 0) + 1;
    db.moderation.set(reviewId, record);
    recomputeRating(db, review.listingId);
  }, 4000);
}

function statusMessageFor(status: ReviewStatus): string | undefined {
  switch (status) {
    case "PENDING":
      return "This review is being checked and will appear soon.";
    case "FLAGGED":
      return "This review needs a closer look by our team.";
    case "REJECTED":
      return "This review can't be shown because it doesn't meet our review guidelines.";
    default:
      return undefined;
  }
}

/** Authors see their own status message; everyone else gets the public shape. */
function publicReview(r: Review, viewer?: UserProfile): Review {
  const isAuthorOrAdmin = viewer && (viewer.id === r.authorId || viewer.role === "ADMIN");
  return stripUndefined({ ...r, statusMessage: isAuthorOrAdmin ? r.statusMessage : undefined });
}

// ---------- Users ----------
function users(ctx: Ctx): Response {
  const { db, method, segments, url } = ctx;
  if (segments[1] === "me") {
    const me = requireUser(ctx);
    if (method === "GET") return json(me, 200, etag(me.version));
    if (method === "PATCH") {
      checkIfMatch(ctx, me.version);
      const patch = (ctx.body ?? {}) as Record<string, unknown>;
      for (const k of ["role", "email", "status", "id"]) {
        if (k in patch) fail(422, "VALIDATION_FAILED", "Some fields need fixing", `${k} can't be changed here`, [{ field: k, message: "is read only" }]);
      }
      const errors: { field: string; message: string }[] = [];
      if ("displayName" in patch) {
        const n = String(patch.displayName ?? "").trim();
        if (n.length < 2 || n.length > 60) errors.push({ field: "displayName", message: "must be 2–60 characters" });
        else me.displayName = n;
      }
      if ("phone" in patch) {
        if (patch.phone === null || patch.phone === "") me.phone = undefined;
        else if (!phoneSchema.safeParse(patch.phone).success) errors.push({ field: "phone", message: "must be in E.164 format" });
        else me.phone = String(patch.phone);
      }
      if ("avatarUrl" in patch) me.avatarUrl = (patch.avatarUrl as string) || undefined;
      if ("universityId" in patch) {
        if (me.role !== "STUDENT") errors.push({ field: "universityId", message: "is for students only" });
        else if (patch.universityId === null || patch.universityId === "") me.universityId = undefined;
        else if (!db.universities.has(String(patch.universityId))) errors.push({ field: "universityId", message: "university not found" });
        else me.universityId = String(patch.universityId);
      }
      if (errors.length) fail(422, "VALIDATION_FAILED", "Some fields need fixing", `${errors[0].field} ${errors[0].message}`, errors);
      me.version += 1;
      me.updatedAt = nowIso();
      return json(stripUndefined(me), 200, etag(me.version));
    }
    if (method === "DELETE") {
      me.status = "DEACTIVATED";
      me.version += 1;
      for (const l of db.listings.values()) if (l.landlordId === me.id && l.status === "ACTIVE") l.status = "INACTIVE";
      recomputeAll(db);
      return json(undefined, 204);
    }
  }

  if (segments.length === 1 && method === "GET") {
    requireUser(ctx, "ADMIN");
    const role = url.searchParams.get("role");
    const status = url.searchParams.get("status");
    const q = url.searchParams.get("q")?.toLowerCase();
    let list = [...db.users.values()];
    if (role) list = list.filter((u) => u.role === role);
    if (status) list = list.filter((u) => u.status === status);
    if (q) list = list.filter((u) => u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    return json(paginate(sortBy(list, url.searchParams.get("sort"), { createdAt: (u) => u.createdAt, displayName: (u) => u.displayName }, "displayName,asc"), url));
  }

  const target = db.users.get(segments[1]);
  if (!target) fail(404, "NOT_FOUND", "We couldn't find that person");
  if (segments[2] === "deactivate" || segments[2] === "reactivate") {
    requireUser(ctx, "ADMIN");
    target.status = segments[2] === "deactivate" ? "DEACTIVATED" : "ACTIVE";
    target.version += 1;
    if (target.status === "DEACTIVATED") {
      for (const l of db.listings.values()) if (l.landlordId === target.id && l.status === "ACTIVE") l.status = "INACTIVE";
      recomputeAll(db);
    }
    return json(undefined, 204);
  }
  if (method === "GET") {
    requireUser(ctx);
    return json(
      stripUndefined({
        id: target.id,
        displayName: target.displayName,
        avatarUrl: target.avatarUrl,
        role: target.role,
        memberSince: target.createdAt.slice(0, 10),
        verified: target.role === "LANDLORD" ? VERIFIED_LANDLORDS.has(target.id) : undefined,
      }),
    );
  }
  fail(405, "BAD_REQUEST", "Method not allowed");
}

// ---------- Listings ----------
function ownedListing(ctx: Ctx, id: string, { allowAdmin = false } = {}): Listing {
  const user = requireUser(ctx);
  const listing = ctx.db.listings.get(id);
  if (!listing) fail(404, "NOT_FOUND", "We couldn't find that room");
  const isOwner = listing.landlordId === user.id;
  if (!isOwner && !(allowAdmin && user.role === "ADMIN")) fail(403, "FORBIDDEN", "Only the landlord can change this listing");
  return listing;
}

function touch(listing: Listing) {
  listing.version += 1;
  listing.updatedAt = nowIso();
}

function listingResponse(listing: Listing, status = 200) {
  return json(stripUndefined({ ...listing, photos: [...listing.photos].sort((a, b) => a.position - b.position) }), status, etag(listing.version));
}

function listings(ctx: Ctx): Response {
  const { db, method, segments, url } = ctx;

  // POST /listings
  if (segments.length === 1 && method === "POST") {
    const user = requireUser(ctx, "LANDLORD");
    const input = validate(listingInputSchema, ctx.body);
    const now = nowIso();
    const listing: Listing = stripUndefined({
      ...input,
      id: newId(),
      landlordId: user.id,
      photos: [],
      status: "DRAFT",
      nearbyUniversities: [],
      rating: { average: null, count: 0 },
      createdAt: now,
      updatedAt: now,
      version: 1,
    }) as Listing;
    db.listings.set(listing.id, listing);
    return json(listing, 201, { ...etag(1), Location: `/api/v1/listings/${listing.id}` });
  }

  if (segments[1] === "mine" && method === "GET") {
    const user = requireUser(ctx, "LANDLORD", "ADMIN");
    const status = url.searchParams.get("status");
    let list = [...db.listings.values()].filter((l) => l.landlordId === user.id);
    if (status) list = list.filter((l) => l.status === status);
    return json(paginate(sortBy(list, url.searchParams.get("sort"), { updatedAt: (l) => l.updatedAt, title: (l) => l.title }, "updatedAt,desc"), url));
  }

  if (segments[1] === "location-check" && method === "POST") {
    requireUser(ctx, "LANDLORD", "ADMIN");
    const loc = (ctx.body as { location?: { lat: number; lng: number } })?.location;
    if (!loc || typeof loc.lat !== "number") fail(400, "BAD_REQUEST", "Send a location with lat and lng");
    const nearby = nearbyFor(db, loc);
    return json({ withinServiceArea: nearby.length > 0, nearbyUniversities: nearby });
  }

  const id = segments[1];

  // Reviews nested under listings (gateway routes these to the Review service)
  if (segments[2] === "reviews" || segments[2] === "rating") return listingReviews(ctx, id);

  if (segments.length === 2) {
    if (method === "GET") {
      const listing = db.listings.get(id);
      if (!listing) fail(404, "NOT_FOUND", "We couldn't find that room");
      const canSeeAny = ctx.user && (ctx.user.id === listing.landlordId || ctx.user.role === "ADMIN");
      if (listing.status !== "ACTIVE" && !canSeeAny) fail(404, "NOT_FOUND", "This room isn't listed right now");
      return listingResponse(listing);
    }
    if (method === "PATCH") {
      const listing = ownedListing(ctx, id);
      checkIfMatch(ctx, listing.version);
      const merged = { ...listing, ...(ctx.body as object) };
      const input = validate(listingInputSchema, merged);
      Object.assign(listing, input);
      if (!(ctx.body as Record<string, unknown>)?.deposit && "deposit" in (ctx.body as object)) listing.deposit = undefined;
      touch(listing);
      if (listing.status === "ACTIVE") {
        listing.nearbyUniversities = nearbyFor(db, listing.location);
        recomputeAll(db);
      }
      return listingResponse(listing);
    }
    if (method === "DELETE") {
      const listing = ownedListing(ctx, id, { allowAdmin: true });
      checkIfMatch(ctx, listing.version);
      if (listing.status !== "DRAFT") fail(409, "INVALID_STATE", "Only drafts can be deleted", "Deactivate the listing instead.");
      db.listings.delete(id);
      return json(undefined, 204);
    }
  }

  if (segments[2] === "publish" && method === "POST") {
    const listing = ownedListing(ctx, id);
    const owner = db.users.get(listing.landlordId)!;
    if (listing.status === "ACTIVE") fail(409, "INVALID_STATE", "This room is already live");
    if (!owner.phone) fail(422, "PROFILE_INCOMPLETE", "Add your phone number first", "Students need a way to reach you. Add a phone number to your profile, then publish.");
    const ready = listing.photos.filter((p) => p.status === "READY" && p.altText.length >= 5);
    if (ready.length < PHOTO_LIMITS.minToPublish)
      fail(422, "PHOTOS_REQUIRED", "Add a few more photos", `Add at least ${PHOTO_LIMITS.minToPublish} photos: room, bathroom, kitchen or dining area, and the building outside. You have ${ready.length}.`);
    const nearby = nearbyFor(db, listing.location);
    if (!nearby.length) {
      const nearest = Math.min(...[...db.universities.values()].map((u) => distanceMetres(listing.location, u.location)));
      fail(422, "OUTSIDE_SERVICE_AREA", "This room is too far from campus", `This room is ${formatDistance(nearest)} from the nearest university. Listings must be within 2km so students can walk to class.`);
    }
    listing.status = "ACTIVE";
    listing.nearbyUniversities = nearby;
    listing.publishedAt ??= nowIso();
    touch(listing);
    recomputeAll(db);
    return listingResponse(listing);
  }

  if (segments[2] === "deactivate" && method === "POST") {
    const listing = ownedListing(ctx, id, { allowAdmin: true });
    if (listing.status !== "ACTIVE") fail(409, "INVALID_STATE", "This room isn't live");
    listing.status = "INACTIVE";
    touch(listing);
    recomputeAll(db);
    return listingResponse(listing);
  }

  if (segments[2] === "photos") return photos(ctx, ownedListing(ctx, id));

  fail(404, "NOT_FOUND", "No such endpoint");
}

function photos(ctx: Ctx, listing: Listing): Response {
  const { db, method, segments } = ctx;
  const photoId = segments[3];

  if (!photoId && method === "POST") {
    const body = (ctx.body ?? {}) as { kind?: string; contentType?: string; sizeBytes?: number; altText?: string };
    const meta = validate(photoMetaSchema, body);
    if (!PHOTO_LIMITS.types.includes(body.contentType as never)) fail(415, "UNSUPPORTED_MEDIA_TYPE", "Use a JPEG, PNG or WebP photo");
    if ((body.sizeBytes ?? 0) > PHOTO_LIMITS.maxBytes) fail(413, "PAYLOAD_TOO_LARGE", "This photo is over 10 MB", "Resize it or pick a smaller one.");
    if (listing.photos.length >= PHOTO_LIMITS.maxCount) fail(409, "PHOTO_LIMIT_REACHED", "You've reached 15 photos", "Remove one to add another.");
    const id = newId();
    db.pendingPhotos.set(id, { listingId: listing.id, ...meta });
    listing.photos.push({ id, kind: meta.kind, altText: meta.altText, url: "", width: 0, height: 0, position: listing.photos.length, status: "UPLOADING" });
    return json(
      {
        photoId: id,
        uploadUrl: `/api/mock/uploads/${id}`,
        method: "PUT",
        headers: { "Content-Type": body.contentType },
        expiresAt: new Date(Date.now() + 10 * 60_000).toISOString().replace(/\.\d{3}Z$/, "Z"),
      },
      201,
    );
  }

  if (photoId === "order" && method === "PUT") {
    const ids = (ctx.body as { photoIds?: string[] })?.photoIds ?? [];
    if (ids.length !== listing.photos.length || !ids.every((id) => listing.photos.some((p) => p.id === id)))
      fail(422, "VALIDATION_FAILED", "Send every photo id once");
    ids.forEach((id, position) => {
      listing.photos.find((p) => p.id === id)!.position = position;
    });
    touch(listing);
    return json([...listing.photos].sort((a, b) => a.position - b.position));
  }

  const photo = listing.photos.find((p) => p.id === photoId);
  if (!photo) fail(404, "NOT_FOUND", "We couldn't find that photo");

  if (segments[4] === "complete" && method === "POST") {
    const blob = db.uploads.get(photo.id);
    if (!blob) fail(422, "VALIDATION_FAILED", "The upload didn't arrive", "Try uploading the photo again.");
    Object.assign(photo, { url: `/api/mock/uploads/${photo.id}`, width: 1600, height: 1000, status: "READY" } satisfies Partial<Photo>);
    db.pendingPhotos.delete(photo.id);
    touch(listing);
    return json(photo);
  }
  if (method === "PATCH") {
    const patch = (ctx.body ?? {}) as { kind?: string; altText?: string };
    const meta = validate(photoMetaSchema, { kind: patch.kind ?? photo.kind, altText: patch.altText ?? photo.altText });
    Object.assign(photo, meta);
    touch(listing);
    return json(photo);
  }
  if (method === "DELETE") {
    listing.photos = listing.photos.filter((p) => p.id !== photo.id).sort((a, b) => a.position - b.position).map((p, position) => ({ ...p, position }));
    db.uploads.delete(photo.id);
    touch(listing);
    return json(undefined, 204);
  }
  fail(404, "NOT_FOUND", "No such endpoint");
}

// ---------- Reviews ----------
function listingReviews(ctx: Ctx, listingId: string): Response {
  const { db, method, segments, url } = ctx;
  const listing = db.listings.get(listingId);
  if (!listing) fail(404, "NOT_FOUND", "We couldn't find that room");
  const all = [...db.reviews.values()].filter((r) => r.listingId === listingId);

  if (segments[2] === "rating") {
    const approved = all.filter((r) => r.status === "APPROVED");
    const breakdown = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } as Record<"1" | "2" | "3" | "4" | "5", number>;
    approved.forEach((r) => (breakdown[String(r.rating) as "1"] += 1));
    return json({ listingId, average: listing.rating.average, count: approved.length, breakdown });
  }

  if (segments[3] === "moderation") {
    const user = requireUser(ctx, "LANDLORD", "ADMIN");
    if (user.role !== "ADMIN" && listing.landlordId !== user.id) fail(403, "FORBIDDEN", "Only the landlord can see this");
    const views = sortBy(all, "createdAt,desc", { createdAt: (r) => r.createdAt }, "createdAt,desc").map((r) =>
      stripUndefined({ reviewId: r.id, rating: r.rating, status: r.status, createdAt: r.createdAt, text: r.status === "APPROVED" ? r.text : undefined }),
    );
    return json(paginate(views, url));
  }

  if (method === "GET") {
    const approved = all.filter((r) => r.status === "APPROVED");
    const sorted = sortBy(approved, url.searchParams.get("sort"), { createdAt: (r) => r.createdAt, rating: (r) => r.rating }, "createdAt,desc");
    return json(paginate(sorted.map((r) => publicReview(r)), url));
  }

  if (method === "POST") {
    const user = requireUser(ctx, "STUDENT");
    if (listing.status !== "ACTIVE") fail(404, "NOT_FOUND", "This room isn't listed right now");
    const key = ctx.headers.get("idempotency-key");
    if (key && db.idempotency.has(key)) {
      const saved = db.idempotency.get(key)!;
      return json(saved.body, saved.status);
    }
    if (all.some((r) => r.authorId === user.id)) fail(409, "DUPLICATE_REVIEW", "You've already reviewed this room", "Edit your existing review from My reviews instead.");
    const recent = [...db.reviews.values()].filter((r) => r.authorId === user.id && Date.now() - new Date(r.createdAt).getTime() < 3_600_000);
    if (recent.length >= 5) fail(429, "RATE_LIMITED", "That's a lot of reviews in one hour", "Wait a little and try again.");
    const input = validate(reviewInputSchema, ctx.body);
    const now = nowIso();
    const review: Review = stripUndefined({
      ...input,
      title: input.title || undefined,
      id: newId(),
      listingId,
      authorId: user.id,
      authorDisplayName: user.displayName,
      status: "PENDING" as const,
      statusMessage: statusMessageFor("PENDING"),
      createdAt: now,
      updatedAt: now,
      version: 1,
    });
    db.reviews.set(review.id, review);
    scheduleModeration(db, review.id);
    if (key) db.idempotency.set(key, { status: 202, body: review });
    return json(review, 202);
  }
  fail(405, "BAD_REQUEST", "Method not allowed");
}

function reviews(ctx: Ctx): Response {
  const { db, method, segments, url } = ctx;
  if (segments[1] === "mine") {
    const user = requireUser(ctx, "STUDENT");
    const mine = [...db.reviews.values()].filter((r) => r.authorId === user.id);
    return json(paginate(sortBy(mine, "createdAt,desc", { createdAt: (r) => r.createdAt }, "createdAt,desc").map((r) => publicReview(r, user)), url));
  }
  const review = db.reviews.get(segments[1]);
  if (!review) fail(404, "NOT_FOUND", "We couldn't find that review");
  const isAuthor = ctx.user?.id === review.authorId;
  const isAdmin = ctx.user?.role === "ADMIN";

  if (method === "GET") {
    if (review.status !== "APPROVED" && !isAuthor && !isAdmin) fail(404, "NOT_FOUND", "We couldn't find that review");
    return json(publicReview(review, ctx.user), 200, etag(review.version));
  }
  if (method === "PATCH") {
    requireUser(ctx);
    if (!isAuthor) fail(403, "FORBIDDEN", "Only the author can edit this review");
    checkIfMatch(ctx, review.version);
    const input = validate(reviewInputSchema, { ...review, ...(ctx.body as object) });
    Object.assign(review, input, { status: "PENDING", statusMessage: statusMessageFor("PENDING"), updatedAt: nowIso(), version: review.version + 1 });
    db.moderation.delete(review.id);
    recomputeRating(db, review.listingId);
    scheduleModeration(db, review.id);
    return json(publicReview(review, ctx.user), 202, etag(review.version));
  }
  if (method === "DELETE") {
    requireUser(ctx);
    if (!isAuthor && !isAdmin) fail(403, "FORBIDDEN", "Only the author can delete this review");
    db.reviews.delete(review.id);
    db.moderation.delete(review.id);
    recomputeRating(db, review.listingId);
    return json(undefined, 204);
  }
  fail(405, "BAD_REQUEST", "Method not allowed");
}

// ---------- Search & universities ----------
function search(ctx: Ctx): Response {
  const { db, url } = ctx;
  const p = url.searchParams;
  const university = db.universities.get(p.get("universityId") ?? "");
  if (!university) fail(404, "NOT_FOUND", "We don't cover that university yet");
  const radiusM = Math.min(2000, Math.max(100, Number(p.get("radiusM") ?? 2000)));
  const list = (key: string) => p.get(key)?.split(",").filter(Boolean) ?? [];
  const roomTypes = list("roomType");
  const amenities = list("amenities");
  const minRent = p.get("minRent") ? Number(p.get("minRent")) : undefined;
  const maxRent = p.get("maxRent") ? Number(p.get("maxRent")) : undefined;
  const minRating = p.get("minRating") ? Number(p.get("minRating")) : undefined;
  const gender = p.get("genderPolicy");
  const availableBy = p.get("availableBy");
  const bbox = p.get("bbox")?.split(",").map(Number);

  let items: (SearchItem & { publishedAt: string })[] = [];
  for (const l of db.listings.values()) {
    if (l.status !== "ACTIVE") continue;
    const d = Math.round(distanceMetres(l.location, university.location));
    if (d > radiusM) continue;
    if (roomTypes.length && !roomTypes.includes(l.roomType)) continue;
    if (minRent !== undefined && l.monthlyRent.amount < minRent) continue;
    if (maxRent !== undefined && l.monthlyRent.amount > maxRent) continue;
    if (gender && gender !== "ANY" && l.genderPolicy !== "ANY" && l.genderPolicy !== gender) continue;
    if (amenities.length && !amenities.every((a) => l.amenities?.includes(a as never))) continue;
    if (minRating !== undefined && (l.rating.average ?? 0) < minRating) continue;
    if (availableBy && l.availableFrom > availableBy) continue;
    if (bbox?.length === 4 && !(l.location.lng >= bbox[0] && l.location.lat >= bbox[1] && l.location.lng <= bbox[2] && l.location.lat <= bbox[3])) continue;
    const cover = [...l.photos].sort((a, b) => a.position - b.position)[0];
    items.push({
      listingId: l.id,
      title: l.title,
      coverPhoto: { url: cover?.url ?? "", altText: cover?.altText ?? `${l.title}` },
      monthlyRent: l.monthlyRent,
      roomType: l.roomType,
      genderPolicy: l.genderPolicy,
      location: l.location,
      distanceM: d,
      walkMinutes: walkMinutes(d),
      rating: l.rating,
      landlordVerified: VERIFIED_LANDLORDS.has(l.landlordId),
      isNew: !!l.publishedAt && Date.now() - new Date(l.publishedAt).getTime() < SEVEN_DAYS,
      publishedAt: l.publishedAt ?? l.createdAt,
    });
  }
  items = sortBy(
    items,
    p.get("sort"),
    { distance: (i) => i.distanceM, rent: (i) => i.monthlyRent.amount, rating: (i) => i.rating.average ?? 0, publishedAt: (i) => i.publishedAt },
    "distance,asc",
  );
  const page = paginate(
    items.map((i) => {
      const rest: Partial<typeof i> = { ...i };
      delete rest.publishedAt;
      return rest as SearchItem;
    }),
    url,
  );
  return json({ university: { id: university.id, name: university.name, location: university.location }, radiusM, ...page });
}

function universities(ctx: Ctx): Response {
  const { db, method, segments } = ctx;
  if (segments.length === 1 && method === "GET") {
    return json([...db.universities.values()].sort((a, b) => a.name.localeCompare(b.name)).map(stripUndefined));
  }
  if (segments.length === 1 && method === "POST") {
    requireUser(ctx, "ADMIN");
    const input = validate(universityInputSchema, ctx.body);
    const uni: University = stripUndefined({ ...input, shortName: input.shortName || undefined, id: newId(), activeListingCount: 0 });
    db.universities.set(uni.id, uni);
    recomputeAll(db);
    return json(uni, 201, { Location: `/api/v1/universities/${uni.id}` });
  }
  const uni = db.universities.get(segments[1]);
  if (!uni) fail(404, "NOT_FOUND", "We don't cover that university yet");
  if (method === "GET") return json(uni);
  if (method === "PATCH") {
    requireUser(ctx, "ADMIN");
    const input = validate(universityInputSchema, { ...uni, ...(ctx.body as object) });
    Object.assign(uni, input, { shortName: input.shortName || undefined });
    recomputeAll(db);
    return json(stripUndefined(uni));
  }
  fail(405, "BAD_REQUEST", "Method not allowed");
}

// ---------- Moderation (admin) ----------
function moderation(ctx: Ctx): Response {
  const { db, method, segments, url } = ctx;
  requireUser(ctx, "ADMIN");
  const sub = segments[2];
  const withReviewStatus = (m: ModerationRecord): ModerationRecord => {
    const review = db.reviews.get(m.reviewId);
    return stripUndefined({ ...m, status: review?.status ?? m.status });
  };

  if (sub === "health") {
    const pending = [...db.reviews.values()].filter((r) => r.status === "PENDING").length;
    return json({ circuitState: "CLOSED", consumerLag: pending, pendingCount: pending, deadLetterCount: 0 });
  }
  if (sub === "queue") {
    const flagged = [...db.moderation.values()].map(withReviewStatus).filter((m) => m.status === "FLAGGED");
    return json(paginate(sortBy(flagged, "evaluatedAt,asc", { evaluatedAt: (m) => m.aiVerdict.evaluatedAt }, "evaluatedAt,asc"), url));
  }
  if (sub === "records" && !segments[3]) {
    const p = url.searchParams;
    let recs = [...db.moderation.values()].map(withReviewStatus);
    if (p.get("status")) recs = recs.filter((m) => m.status === p.get("status"));
    if (p.get("listingId")) recs = recs.filter((m) => m.listingId === p.get("listingId"));
    if (p.get("from")) recs = recs.filter((m) => m.aiVerdict.evaluatedAt >= p.get("from")!);
    if (p.get("to")) recs = recs.filter((m) => m.aiVerdict.evaluatedAt <= `${p.get("to")}T23:59:59Z`);
    if (p.get("decidedBy")) recs = recs.filter((m) => m.humanDecision?.decidedBy === p.get("decidedBy"));
    return json(paginate(sortBy(recs, "evaluatedAt,desc", { evaluatedAt: (m) => m.humanDecision?.decidedAt ?? m.aiVerdict.evaluatedAt }, "evaluatedAt,desc"), url));
  }
  if (sub === "records" && segments[3]) {
    const record = db.moderation.get(segments[3]);
    if (!record) fail(404, "NOT_FOUND", "No moderation record for that review");
    const review = db.reviews.get(record.reviewId);
    if (!segments[4] && method === "GET") return json(withReviewStatus(record));
    if (segments[4] === "decision" && method === "POST") {
      if (review?.status !== "FLAGGED") fail(409, "INVALID_STATE", "Only flagged reviews need a decision");
      const { decision, note } = (ctx.body ?? {}) as { decision?: "APPROVE" | "REJECT"; note?: string };
      if (decision !== "APPROVE" && decision !== "REJECT") fail(422, "VALIDATION_FAILED", "Choose approve or reject", undefined, [{ field: "decision", message: "must be APPROVE or REJECT" }]);
      record.humanDecision = stripUndefined({ decision, note: note?.trim() || undefined, decidedBy: ctx.user!.id, decidedAt: nowIso() });
      review.status = decision === "APPROVE" ? "APPROVED" : "REJECTED";
      review.statusMessage = statusMessageFor(review.status);
      review.updatedAt = nowIso();
      record.status = review.status;
      recomputeRating(db, review.listingId);
      return json(withReviewStatus(record));
    }
    if (segments[4] === "recheck" && method === "POST") {
      if (!review) fail(404, "NOT_FOUND", "The review no longer exists");
      review.status = "PENDING";
      review.statusMessage = statusMessageFor("PENDING");
      recomputeRating(db, review.listingId);
      scheduleModeration(db, review.id);
      return json(undefined, 202);
    }
  }
  fail(404, "NOT_FOUND", "No such endpoint");
}

// ---------- Entry point ----------
function route(ctx: Ctx): Response {
  switch (ctx.segments[0]) {
    case "users":
      return users(ctx);
    case "listings":
      return listings(ctx);
    case "reviews":
      return reviews(ctx);
    case "search":
      return search(ctx);
    case "universities":
      return universities(ctx);
    case "admin":
      if (ctx.segments[1] === "moderation") return moderation(ctx);
  }
  fail(404, "NOT_FOUND", "No such endpoint");
}

/** fetch()-compatible entry used by the mock route handler and by Server Components. */
export async function mockFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const url = new URL(input, "http://mock.local");
  const path = url.pathname.replace(/^.*\/v1\/?/, "");
  const headers = new Headers(init.headers);
  const token = headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const db = getDb();
  const user = token?.startsWith("mock.") ? db.users.get(token.slice(5)) : undefined;

  let body: unknown;
  if (typeof init.body === "string" && init.body) {
    try {
      body = JSON.parse(init.body);
    } catch {
      return json({ title: "Malformed JSON", status: 400, code: "BAD_REQUEST" }, 400);
    }
  }

  // Small, realistic latency so loading states are visible.
  await new Promise((r) => setTimeout(r, 120 + Math.random() * 180));

  try {
    if (token && !user) fail(401, "UNAUTHENTICATED", "Your session has ended", "Sign in again to continue.");
    return route({ db, method: (init.method ?? "GET").toUpperCase(), url, segments: path.split("/").filter(Boolean), headers, body, user });
  } catch (err) {
    if (err instanceof HttpError) {
      return new Response(
        JSON.stringify({ ...err.problem, instance: `/api/v1/${path}`, traceId: newId().replace(/-/g, "") }),
        { status: err.problem.status, headers: { "Content-Type": "application/problem+json" } },
      );
    }
    console.error("[mock api]", err);
    return json({ title: "Something went wrong", status: 500, code: "INTERNAL" }, 500);
  }
}
