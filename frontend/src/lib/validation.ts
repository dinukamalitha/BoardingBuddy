import { z } from "zod";
import { AMENITIES, GENDER_POLICIES, PHOTO_KINDS, ROOM_TYPES } from "@/lib/api/types";

/**
 * Field rules from the API reference ("Core resources"). Shared by the forms
 * (react-hook-form + zodResolver) and the mock API so both agree on limits.
 * Messages follow the brand voice: say what to do, plainly.
 */

export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const moneySchema = z.object({
  amount: z.number().int().min(0),
  currency: z.string().length(3).default("LKR"),
});

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/, "Use the international format, e.g. +94771234567");

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

// ---------- Listing ----------
export const listingInputSchema = z.object({
  title: z.string().trim().min(10, "Use at least 10 characters").max(100, "Keep it under 100 characters"),
  description: z
    .string()
    .trim()
    .min(30, "Tell students a little more (at least 30 characters)")
    .max(4000, "Keep it under 4000 characters"),
  roomType: z.enum(ROOM_TYPES),
  genderPolicy: z.enum(GENDER_POLICIES).default("ANY"),
  monthlyRent: moneySchema.refine((m) => m.amount > 0, { message: "Rent must be more than 0", path: ["amount"] }),
  deposit: moneySchema.optional(),
  billsIncluded: z.boolean().default(false),
  capacity: z.number().int().min(1, "At least 1 bed").max(20, "20 beds at most"),
  availableFrom: isoDate,
  amenities: z.array(z.enum(AMENITIES)).optional(),
  location: geoPointSchema,
  addressLine: z.string().trim().min(5, "Add the street address").max(200),
  city: z.string().trim().min(2, "Add the city or area"),
});

/** The landlord form works in rupees; the API in minor units. */
export const listingFormSchema = z.object({
  title: listingInputSchema.shape.title,
  description: listingInputSchema.shape.description,
  roomType: z.enum(ROOM_TYPES, { message: "Choose a room type" }),
  genderPolicy: z.enum(GENDER_POLICIES),
  monthlyRent: z.number({ message: "Enter the monthly rent" }).positive("Rent must be more than 0"),
  deposit: z.number().min(0).optional(),
  billsIncluded: z.boolean(),
  capacity: z.number({ message: "Enter the number of beds" }).int().min(1, "At least 1 bed").max(20, "20 beds at most"),
  availableFrom: isoDate,
  amenities: z.array(z.enum(AMENITIES)),
  location: geoPointSchema.nullable().refine((v) => v !== null, "Drop a pin on the map"),
  addressLine: listingInputSchema.shape.addressLine,
  city: listingInputSchema.shape.city,
});
export type ListingFormValues = z.input<typeof listingFormSchema>;

export const photoMetaSchema = z.object({
  kind: z.enum(PHOTO_KINDS),
  altText: z.string().trim().min(5, "Describe the photo in at least 5 characters").max(200),
});

export const PHOTO_LIMITS = {
  maxBytes: 10 * 1024 * 1024,
  maxCount: 15,
  minToPublish: 4,
  types: ["image/jpeg", "image/png", "image/webp"],
} as const;

// ---------- Review ----------
export const reviewInputSchema = z
  .object({
    rating: z.number().int().min(1, "Choose a star rating").max(5),
    title: z.string().trim().max(100, "Keep the title under 100 characters").optional(),
    text: z
      .string()
      .trim()
      .min(20, "Share a bit more (at least 20 characters)")
      .max(2000, "Keep it under 2000 characters"),
    stayedFrom: isoDate.optional(),
    stayedTo: isoDate.optional(),
  })
  .refine((r) => !r.stayedFrom || !r.stayedTo || r.stayedTo >= r.stayedFrom, {
    message: "The end date can't be before the start date",
    path: ["stayedTo"],
  });
export type ReviewFormValues = z.input<typeof reviewInputSchema>;

// ---------- Profile ----------
export const profileFormSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters").max(60, "Keep it under 60 characters"),
  phone: z.union([phoneSchema, z.literal("")]).optional(),
  universityId: z.string().optional(),
});
export type ProfileFormValues = z.input<typeof profileFormSchema>;

// ---------- University ----------
export const universityInputSchema = z.object({
  name: z.string().trim().min(3, "Add the university's full name").max(120),
  shortName: z.string().trim().max(20).optional(),
  city: z.string().trim().min(2, "Add the city"),
  location: geoPointSchema,
});
export type UniversityFormValues = z.input<typeof universityInputSchema>;

/** Turn zod issues into the API's Problem Details `errors` list. */
export function zodToFieldErrors(error: z.ZodError) {
  return error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
}
