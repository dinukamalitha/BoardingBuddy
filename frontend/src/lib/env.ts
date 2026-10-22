/**
 * Public runtime configuration. Only NEXT_PUBLIC_* values are inlined into the
 * client bundle, so never put secrets here.
 */
export const env = {
  /** When true the app runs against the built-in mock API and a dev login. */
  mock: process.env.NEXT_PUBLIC_API_MOCK === "true",
  /** Spring Cloud Gateway base URL, e.g. http://localhost:8080/api/v1 */
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1",
  /** Optional. Without it the app draws a schematic map instead of Google Maps. */
  googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
  googleMapsMapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID",
} as const;

/** Path the browser uses to reach the mock API route handler. */
export const MOCK_API_PATH = "/api/mock/v1";
