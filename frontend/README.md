# Boarding Buddy · Frontend

Next.js 16 (App Router, Cache Components, Partial Prefetching) + Tailwind CSS v4 + shadcn/ui (Radix) frontend for Boarding Buddy, built to the **Brand and Marketing Guide** and the **API Reference**.

## Quick start

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_MOCK=true runs without the backend
npm install
npm run dev                  # http://localhost:3000
```

In **mock mode** an in-memory gateway (`src/lib/mock`) implements every endpoint in the API reference: Problem Details errors, ETag/If-Match, Idempotency-Key, merge patches, the 2km rule, presigned photo uploads and the async AI review pipeline (reviews flip from *Being checked* to live or flagged after ~4s). Sign in with a demo **Student**, **Landlord** or **Admin** account.

For the real stack set `NEXT_PUBLIC_API_MOCK=false`, point `NEXT_PUBLIC_API_BASE_URL` at the Spring Cloud Gateway and fill in the Keycloak variables.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript strict |
| Styling | Tailwind CSS v4 with brand tokens in `src/app/globals.css` (light + `.dark`) |
| Components | shadcn/ui on `radix-ui`, Lucide icons (1.5px stroke), `cmdk`, `sonner` |
| Fonts | `next/font/google`: Plus Jakarta Sans (headings), Inter (UI), JetBrains Mono (admin IDs) |
| Data | TanStack Query (`src/hooks/use-api.ts`) over a typed client (`src/lib/api`) |
| Forms | react-hook-form + zod; schemas in `src/lib/validation.ts` shared with the mock |
| Auth | Auth.js (next-auth v4) Keycloak provider, PKCE, refresh-token rotation; `src/proxy.ts` guards routes by role |
| Maps | `@vis.gl/react-google-maps` when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set, otherwise a brand schematic map |

## Structure

```
src/
  app/(site)/          pages: landing, search, listings/[id], signin, account, my-reviews,
                       landlord/(listings/new, listings/[id]), admin/(records, universities, users)
  app/api/             auth route, mock gateway + mock upload storage
  components/ui/       shadcn/ui primitives (button, dialog, select, form, …)
  components/brand|listing|map|search|reviews|landlord|admin|landing|layout|shared
  hooks/use-api.ts     every query and mutation, with cache invalidation
  lib/api/             types (mirror the API reference), client, endpoints, query keys, cached server reads
  lib/validation.ts    field rules from the API reference
  proxy.ts             role-based route guard (Next 16's renamed middleware)
```

## Brand rules baked in

- One amber element per screen (`Button variant="amber"` only for the hero "Find rooms").
- Listing cards always lead with photo, price, distance, rating, verification.
- Distances in metres under 1km, km with one decimal above (`formatDistance`).
- Status never by colour alone: every badge pairs an icon and a word.
- 44px touch targets, visible `ring` focus, `prefers-reduced-motion` respected, map has a list equivalent.

## Scripts

`npm run dev` · `npm run build` · `npm run start` · `npm run lint`
