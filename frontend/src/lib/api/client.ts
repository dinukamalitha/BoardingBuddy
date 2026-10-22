import { env, MOCK_API_PATH } from "@/lib/env";
import type { ProblemDetails } from "./types";

/**
 * Error thrown for any non-2xx gateway response. Carries the RFC 9457 Problem
 * Details body so the UI can show field errors and the stable `code`.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
    this.status = problem.status;
    this.problem = problem;
  }

  get code() {
    return this.problem.code;
  }

  /** Map of field → message, ready for react-hook-form's setError. */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.problem.errors ?? []).map((e) => [e.field, e.message]));
  }
}

export type QueryValue = string | number | boolean | undefined | null | readonly (string | number)[];

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** Keycloak access token; omitted for public endpoints. */
  token?: string;
  /** Resource version, sent as `If-Match` for optimistic locking. */
  version?: number;
  /** Sent on create endpoints so retries are safe. Generated when `true`. */
  idempotencyKey?: string | true;
  /** PATCH uses JSON Merge Patch by default. */
  contentType?: string;
  signal?: AbortSignal;
}

const isServer = typeof window === "undefined";

function baseUrl() {
  if (env.mock) return isServer ? "http://mock.local/api/v1" : MOCK_API_PATH;
  return env.apiBaseUrl.replace(/\/$/, "");
}

export function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(","));
    } else {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return `${baseUrl()}${path}${qs ? `?${qs}` : ""}`;
}

type Transport = (url: string, init: RequestInit) => Promise<Response>;

/**
 * In mock mode, Server Components call the mock in-process instead of over
 * HTTP. The server-only module `@/lib/mock/register` installs it, which keeps
 * the mock out of client bundles.
 */
async function transport(url: string, init: RequestInit): Promise<Response> {
  const serverMock = (globalThis as { __bbMockFetch?: Transport }).__bbMockFetch;
  if (env.mock && isServer && serverMock) return serverMock(url, init);
  return fetch(url, init);
}

async function toApiError(res: Response, url: string): Promise<ApiError> {
  let problem: ProblemDetails | undefined;
  try {
    problem = (await res.json()) as ProblemDetails;
  } catch {
    /* non-JSON error body */
  }
  return new ApiError({
    title: problem?.title ?? res.statusText ?? "Something went wrong",
    status: res.status,
    code: problem?.code ?? (res.status === 503 ? "SERVICE_UNAVAILABLE" : "UNKNOWN"),
    detail: problem?.detail,
    errors: problem?.errors,
    traceId: problem?.traceId,
    instance: problem?.instance ?? url,
  });
}

/**
 * Single entry point for every gateway call. Applies the API conventions:
 * bearer auth, JSON Merge Patch, If-Match versions, Idempotency-Key and
 * Problem Details errors.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body, token, version, idempotencyKey, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json, application/problem+json" };

  if (body !== undefined) {
    headers["Content-Type"] =
      options.contentType ?? (method === "PATCH" ? "application/merge-patch+json" : "application/json");
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  if (version !== undefined) headers["If-Match"] = `"${version}"`;
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey === true ? crypto.randomUUID() : idempotencyKey;
  }

  const url = buildUrl(path, query);
  let res: Response;
  try {
    res = await transport(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      cache: "no-store",
    });
  } catch (cause) {
    if ((cause as Error)?.name === "AbortError") throw cause;
    throw new ApiError({
      title: "Can't reach Boarding Buddy right now",
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      detail: "Check your connection and try again in a moment.",
      instance: url,
    });
  }

  if (!res.ok) throw await toApiError(res, url);
  if (res.status === 204 || res.headers.get("content-length") === "0") return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** User-facing copy for an error, in the brand voice (say what happens next). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "UNAUTHENTICATED":
        return "Your session has ended. Sign in again to continue.";
      case "FORBIDDEN":
        return "Your account can't do this. Switch accounts or contact support.";
      case "RATE_LIMITED":
        return "You're going a little fast. Wait a minute and try again.";
      case "SERVICE_UNAVAILABLE":
        return error.problem.detail ?? "This part of Boarding Buddy is busy. Try again in a minute.";
      case "PRECONDITION_FAILED":
        return "Someone else changed this since you opened it. Reload to see the latest version.";
      default:
        return error.problem.detail ?? error.problem.title;
    }
  }
  return "Something went wrong. Try again in a moment.";
}
