import { z } from "zod";
import { AppError } from "./errors";

/**
 * Pure contract adapter for the exact Figma v11 SPA (figma-ui/).
 *
 * The SPA persists one `Data` document per account workspace and treats
 * `jobs` / `audit` as read-only projections of server state (see
 * figma-ui/src/app/store.tsx), so client-supplied jobs/audit are stripped
 * here and overlaid from background_jobs / platform_audit_logs on read
 * (src/lib/figma-workspace-state.ts). Everything else is validated and
 * bounded before it can reach Neon; unknown keys are dropped, never stored.
 */

export const FIGMA_AGENTS = ["Kito", "Echo", "Pico", "Moss", "Aster", "Tally"] as const;
export type FigmaAgent = (typeof FIGMA_AGENTS)[number];
export type FigmaSide = "Customers" | "Suppliers";
export type FigmaJobStatus = "pending" | "failed" | "completed";

export interface FigmaProfile {
  roles: string[];
  aim: string;
  confirmedAim?: boolean;
  example?: boolean;
  fields: Record<string, string>;
}
export interface FigmaMessage {
  agent?: FigmaAgent;
  text: string;
  side?: FigmaSide;
  action?: "review" | "memory" | "record" | "quote" | "both" | "blocked";
  draft?: string;
}
export interface FigmaChat {
  id: string;
  agent: FigmaAgent;
  messages: FigmaMessage[];
}
export interface FigmaWork {
  id: string;
  type: "Draft" | "Follow-up" | "Match" | "Task" | "Order" | "Quotation";
  agent: FigmaAgent;
  party: string;
  note: string;
  date: string;
  simulated: boolean;
  status: "Waiting" | "Approved" | "Rejected" | "Blocked";
  reason?: string;
  amount?: string;
  breakdown?: string;
  side?: FigmaSide;
}
export interface FigmaData {
  name: string;
  jobs?: { id: string; label: string; status: FigmaJobStatus }[];
  audit?: { date: string; action: string }[];
  profile?: FigmaProfile;
  chats: FigmaChat[];
  work: FigmaWork[];
  dismissed: string[];
  searched: FigmaSide[];
}

export function blankFigmaData(): FigmaData {
  return { name: "", chats: [], work: [], dismissed: [], searched: [] };
}

const agentSchema = z.enum(FIGMA_AGENTS);
const sideSchema = z.enum(["Customers", "Suppliers"]);
const idSchema = z.string().trim().min(1).max(128);

const profileSchema = z.object({
  roles: z.array(z.string().trim().min(1).max(80)).max(12),
  aim: z.string().max(500),
  confirmedAim: z.boolean().optional(),
  example: z.boolean().optional(),
  fields: z
    .record(
      z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/, "Invalid profile field name."),
      z.string().max(5000),
    )
    .refine((fields) => Object.keys(fields).length <= 40, "Too many profile fields."),
});

const messageSchema = z.object({
  agent: agentSchema.optional(),
  text: z.string().max(16000),
  side: sideSchema.optional(),
  action: z.enum(["review", "memory", "record", "quote", "both", "blocked"]).optional(),
  draft: z.string().max(16000).optional(),
});

const chatSchema = z.object({
  id: idSchema,
  agent: agentSchema,
  messages: z.array(messageSchema).max(500),
});

const workSchema = z.object({
  id: idSchema,
  type: z.enum(["Draft", "Follow-up", "Match", "Task", "Order", "Quotation"]),
  agent: agentSchema,
  party: z.string().max(500),
  note: z.string().max(16000),
  date: z.string().max(64),
  simulated: z.boolean(),
  status: z.enum(["Waiting", "Approved", "Rejected", "Blocked"]),
  reason: z.string().max(1000).optional(),
  amount: z.string().max(64).optional(),
  breakdown: z.string().max(2000).optional(),
  side: sideSchema.optional(),
});

/** Persistable subset of Data. jobs/audit are intentionally absent. */
const persistableSchema = z.object({
  name: z.string().max(80),
  profile: profileSchema.optional(),
  chats: z.array(chatSchema).max(500),
  work: z.array(workSchema).max(2000),
  dismissed: z.array(z.string().max(200)).max(2000),
  searched: z.array(sideSchema).max(2),
});

export type FigmaWorkspacePatch = Partial<Omit<FigmaData, "jobs" | "audit">>;

function validationError(error: z.ZodError, fallback: string): AppError {
  return new AppError(400, "VALIDATION_ERROR", error.issues[0]?.message ?? fallback, {
    details: error.issues.slice(0, 10).map((issue) => issue.message),
  });
}

/**
 * Validate a PATCH body: a partial Data document. Unknown keys and the
 * read-only jobs/audit projections are stripped by the schema; an empty
 * patch is a valid no-op.
 */
export function parseFigmaWorkspacePatch(raw: unknown): FigmaWorkspacePatch {
  const parsed = persistableSchema.partial().safeParse(raw);
  if (!parsed.success) throw validationError(parsed.error, "Invalid workspace data.");
  return parsed.data;
}

/** Normalise a stored document, filling defaults for absent fields. */
export function normalizeFigmaData(raw: unknown): FigmaData {
  const parsed = persistableSchema.partial().safeParse(raw ?? {});
  const stored = parsed.success ? parsed.data : {};
  return { ...blankFigmaData(), ...stored };
}

export function mergeFigmaData(current: FigmaData, patch: FigmaWorkspacePatch): FigmaData {
  const { jobs: _jobs, audit: _audit, ...persisted } = current;
  return { ...blankFigmaData(), ...persisted, ...patch };
}

/** Map background_jobs.status onto the SPA's three display states. */
export function mapFigmaJobStatus(status: string): FigmaJobStatus {
  if (status === "succeeded") return "completed";
  if (status === "failed" || status === "dead") return "failed";
  return "pending"; // queued, running, or anything not yet terminal
}

export function figmaJobLabel(jobType: string): string {
  if (jobType === "match_sweep") return "Match sweep";
  const label = jobType.replace(/[_-]+/g, " ").trim();
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : "Background job";
}

export function mapFigmaJob(job: { id: string; jobType: string; status: string }) {
  return { id: job.id, label: figmaJobLabel(job.jobType), status: mapFigmaJobStatus(job.status) };
}

const signupSchema = z.object({
  email: z.string().trim().email().max(160).transform((value) => value.toLowerCase()),
  // Length/strength policy stays with the existing register handler.
  password: z.string().min(1).max(128),
  name: z.string().trim().min(2).max(80),
  acceptedTerms: z.literal(true, { error: "You must accept the Terms." }),
  acceptedPrivacy: z.literal(true, { error: "You must accept the Privacy Policy." }),
});

/**
 * Translate the SPA signup payload into the existing register contract.
 * The SPA collects no business name, so the owner's name seeds the
 * workspace name; onboarding profile data lives in figma_workspace_state.
 */
export function parseFigmaSignup(raw: unknown) {
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) throw validationError(parsed.error, "Invalid signup details.");
  const { email, password, name } = parsed.data;
  return {
    fullName: name,
    email,
    password,
    businessName: name,
    termsAccepted: true as const,
    consentVersion: "v1.0-2026",
  };
}

const contactSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(160).transform((value) => value.toLowerCase()),
  message: z.string().trim().min(1).max(2000),
});

export function parseFigmaContact(raw: unknown) {
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) throw validationError(parsed.error, "Invalid contact details.");
  return parsed.data;
}
