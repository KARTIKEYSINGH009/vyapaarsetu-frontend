import { desc, eq, sql } from "drizzle-orm";
import { backgroundJobs, figmaWorkspaceState, getDb, platformAuditLogs } from "@/db";
import {
  blankFigmaData,
  mapFigmaJob,
  normalizeFigmaData,
  type FigmaData,
  type FigmaWorkspacePatch,
} from "./figma-adapter";

/**
 * Persistence for the exact Figma v11 SPA's per-workspace Data document.
 * Callers must already have resolved the active workspace from the session
 * (requireWorkspaceContext); every query here is scoped to that workspace.
 * jobs/audit are read-only projections overlaid on read, never persisted
 * from the client.
 */

async function withProjections(workspaceId: string, data: FigmaData): Promise<FigmaData> {
  const db = getDb();
  const [jobs, audit] = await Promise.all([
    db
      .select({ id: backgroundJobs.id, jobType: backgroundJobs.jobType, status: backgroundJobs.status })
      .from(backgroundJobs)
      .where(eq(backgroundJobs.workspaceId, workspaceId))
      .orderBy(desc(backgroundJobs.createdAt))
      .limit(25),
    db
      .select({ createdAt: platformAuditLogs.createdAt, action: platformAuditLogs.action })
      .from(platformAuditLogs)
      .where(eq(platformAuditLogs.workspaceId, workspaceId))
      .orderBy(desc(platformAuditLogs.createdAt))
      .limit(50),
  ]);
  return {
    ...data,
    jobs: jobs.map(mapFigmaJob),
    audit: audit.map((row) => ({ date: row.createdAt.toISOString(), action: row.action })),
  };
}

/** Stored Data for the workspace, or null when the SPA has never saved. */
export async function loadFigmaWorkspace(workspaceId: string): Promise<FigmaData | null> {
  const [row] = await getDb()
    .select({ data: figmaWorkspaceState.data })
    .from(figmaWorkspaceState)
    .where(eq(figmaWorkspaceState.workspaceId, workspaceId))
    .limit(1);
  if (!row) return null;
  return withProjections(workspaceId, normalizeFigmaData(row.data));
}

/** Stored Data, or the blank document (with projections) when unsaved. */
export async function loadFigmaWorkspaceOrBlank(workspaceId: string): Promise<FigmaData> {
  return (await loadFigmaWorkspace(workspaceId)) ?? withProjections(workspaceId, blankFigmaData());
}

/**
 * Atomically merge a validated partial patch into the stored document in
 * one statement (top-level jsonb merge = Partial<Data> semantics), so
 * concurrent PATCHes cannot lose each other's fields. An empty patch
 * still materialises the row, matching a first save from onboarding.
 */
export async function saveFigmaWorkspacePatch(
  workspaceId: string,
  userId: string,
  patch: FigmaWorkspacePatch,
): Promise<FigmaData> {
  const blank = JSON.stringify(blankFigmaData());
  const patchJson = JSON.stringify(patch);
  const rows: any = await getDb().execute(sql`
    INSERT INTO figma_workspace_state (workspace_id, data, updated_by_user_id)
    VALUES (${workspaceId}, ${blank}::jsonb || ${patchJson}::jsonb, ${userId})
    ON CONFLICT (workspace_id) DO UPDATE SET
      data = figma_workspace_state.data || ${patchJson}::jsonb,
      updated_by_user_id = EXCLUDED.updated_by_user_id,
      updated_at = now()
    RETURNING data
  `);
  const row = Array.isArray(rows) ? rows[0] : rows?.rows?.[0];
  return withProjections(workspaceId, normalizeFigmaData(row?.data));
}
