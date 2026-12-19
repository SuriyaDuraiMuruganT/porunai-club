/**
 * Base URL of the REST API.
 *
 * The API is served by this same Next.js app under /api, so by default it is the
 * site's own address. Set NEXT_PUBLIC_API_URL only to point at a separate API server.
 */
function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  // Server-side rendering and builds call the API in-process over HTTP.
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (host) return `https://${host}`;
  return `http://localhost:${process.env.PORT || 3000}`;
}

export const API_BASE_URL = resolveApiBase();

const SESSION_KEY = "porunai_staff_session";

export interface StaffProfile {
  id: number;
  staff_code: string;
  full_name: string;
  username: string;
  role: string;
  status: string;
  permissions_json: Record<string, boolean>;
}

export interface StaffSession {
  token: string;
  user: StaffProfile;
}

export function getStaffSession(): StaffSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StaffSession) : null;
  } catch {
    return null;
  }
}

export function setStaffSession(session: StaffSession): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStaffSession(): void {
  if (typeof window !== "undefined") window.localStorage.removeItem(SESSION_KEY);
}

/** True only when the URL points at exactly our API origin (not a look-alike host). */
function isApiUrl(url: string): boolean {
  try {
    return new URL(url, window.location.href).origin === new URL(API_BASE_URL).origin;
  } catch {
    return false;
  }
}

/**
 * fetch() that adds the signed-in staff member's token to requests sent to our own API.
 * Other URLs, and requests that already set Authorization, are passed through untouched.
 */
export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const session = isApiUrl(url) ? getStaffSession() : null;
  if (!session) return fetch(input, init);
  const headers = new Headers(init.headers);
  if (!headers.has("Authorization")) headers.set("Authorization", `Bearer ${session.token}`);
  return fetch(input, { ...init, headers });
}
