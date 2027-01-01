import { eq, sql } from "drizzle-orm";
import { figmaWorkspaceState, getDb } from "@/db";

/** Invisible persistence for exact zip UI profile/chat state. */
export interface ZipState {
  profile?: Record<string, string>;
  threads?: unknown;
  preferences?: string;
  revision?: string | null;
}
export async function loadZipState(workspaceId: string): Promise<ZipState> {
  const [row] = await getDb().select({ data: figmaWorkspaceState.data }).from(figmaWorkspaceState)
    .where(eq(figmaWorkspaceState.workspaceId, workspaceId)).limit(1);
  const d = (row?.data ?? {}) as Record<string, unknown>;
  return {
    profile: d.zipProfile as ZipState["profile"],
    threads: d.zipThreads,
    preferences: typeof d.zipPreferences === "string" ? d.zipPreferences : "",
    revision: typeof d.zipRevision === "string" ? d.zipRevision : null,
  };
}
export async function saveZipState(workspaceId: string, userId: string, patch: Record<string, unknown>) {
  const patchJson = JSON.stringify(patch);
  await getDb().execute(sql`
    INSERT INTO figma_workspace_state (workspace_id, data, updated_by_user_id)
    VALUES (${workspaceId}, ${patchJson}::jsonb, ${userId})
    ON CONFLICT (workspace_id) DO UPDATE SET
      data = figma_workspace_state.data || ${patchJson}::jsonb,
      updated_by_user_id = EXCLUDED.updated_by_user_id, updated_at = now()`);
}
