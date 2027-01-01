import { z } from "zod";
import { AppError } from "./errors";

const ServerEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters long"),
  APP_URL: z.string().url().optional(),
  VERCEL_URL: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  ADMIN_EMAILS: z.string().default(""),
  IP_HASH_SALT: z.string().optional(),
  // Comma-separated frontend origins allowed to call this API cross-origin.
  CORS_ORIGINS: z.string().default(""),
  // "lax" (default, same-site) or "none" (frontend on a different site;
  // requires HTTPS). See README "Auth cookies across origins".
  SESSION_COOKIE_SAMESITE: z.enum(["lax", "none"]).default("lax"),
  // Optional shared parent domain, e.g. ".vyapaarsetu.example", so a
  // frontend on www and API on api subdomains share the session cookie.
  SESSION_COOKIE_DOMAIN: z.string().optional(),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema> & {
  resolvedAppUrl: string;
  adminEmailSet: Set<string>;
  corsOriginSet: Set<string>;
};

export const DEFAULT_CORS_ORIGINS = [
  "https://vyapaarsetu-ai.vercel.app",
  "https://vyapaarsetu-app.vercel.app",
  "https://vyapaarsetu-team.vercel.app",
  "https://getvyapaarsetu.vercel.app",
  "http://localhost:3000",
  "http://localhost:3001",
];

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = ServerEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new AppError(
      503,
      "SERVICE_UNAVAILABLE",
      `Server is not configured correctly (${issues}). ` +
        "Set SESSION_SECRET (at least 32 characters) and DATABASE_URL in the deployment environment, then redeploy."
    );
  }

  const data = parsed.data;
  const resolvedAppUrl =
    data.APP_URL?.replace(/\/+$/, "") ??
    (data.VERCEL_URL
      ? `https://${data.VERCEL_URL.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`
      : "http://localhost:3000");

  const adminEmailSet = new Set(
    data.ADMIN_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );

  const corsOriginSet = new Set([
    ...DEFAULT_CORS_ORIGINS,
    ...data.CORS_ORIGINS.split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean),
  ]);

  cachedEnv = { ...data, resolvedAppUrl, adminEmailSet, corsOriginSet };
  return cachedEnv;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}
