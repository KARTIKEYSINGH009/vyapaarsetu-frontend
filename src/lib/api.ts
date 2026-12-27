/**
 * Backend API client.
 *
 * NEXT_PUBLIC_API_URL points at the VyapaarSetu backend origin
 * (for example https://api.vyapaarsetu.example or a Vercel backend URL).
 * When it is unset, calls stay same-origin ("/api/..."), which keeps the
 * old monolith behaviour working during migration.
 *
 * credentials: "include" is required so the backend session cookie is
 * sent on cross-origin calls. See README "Auth cookies across origins".
 */
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(apiUrl(path), { credentials: "include", ...init });
}
