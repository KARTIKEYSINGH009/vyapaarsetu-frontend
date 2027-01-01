// Frontend contract for the existing Next app. Authentication uses server-set
// session cookies. No database credentials, hashes or access tokens in the UI.
import type { Data } from "./store";
const apiRoot = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export async function request(path: string, payload?: object, method = payload ? "POST" : "GET") {
  let response: Response;
  try {
    response = await fetch(`${apiRoot}/${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: {
        Accept: "application/json",
        ...(payload ? { "Content-Type": "application/json" } : {}),
      },
      body: payload ? JSON.stringify(payload) : undefined,
    });
  } catch {
    throw new ApiError(0, "Could not reach the service. Check your connection and retry.");
  }
  const status = response.status;
  const json = response.headers.get("content-type")?.includes("application/json");
  const body = json ? await response.json().catch(() => null) : null;
  if (status === 429) {
    const seconds = Number(response.headers.get("Retry-After"));
    throw new ApiError(
      429,
      `Too many attempts. Try again ${seconds > 0 ? `in ${seconds} seconds` : "later"}.`,
    );
  }
  if (status === 401 || status === 403)
    throw new ApiError(
      status,
      path === "auth/login"
        ? "Check your email and password."
        : "Your session expired. Please log in again.",
    );
  if (status === 409)
    throw new ApiError(
      status,
      path === "auth/signup"
        ? "That email is already registered. Try logging in."
        : "Your workspace has changed. Reload before trying again.",
    );
  if (status === 404 || status === 405 || (!json && response.ok && status !== 204))
    throw new ApiError(404, "This service isn’t connected here. You can still try the guest demo.");
  if (
    !response.ok ||
    body?.success === false ||
    body?.ok === false ||
    body?.error ||
    (!body && status !== 204)
  )
    throw new ApiError(
      status,
      status === 400 || status === 422
        ? "Check your details and try again."
        : "The service could not confirm your request. Please retry.",
    );
  return body;
}
export async function accountSession() {
  const response = await request("auth/session");
  if (!response?.user?.email) throw new ApiError(401, "No active session. Please log in again.");
  const data: Partial<Data> =
    response.workspace === null
      ? {}
      : (response.workspace ?? (await request("workspace"))?.workspace);
  if (!data || typeof data !== "object")
    throw new ApiError(502, "Your workspace could not be loaded. Please retry.");
  return { email: String(response.user.email), data };
}
