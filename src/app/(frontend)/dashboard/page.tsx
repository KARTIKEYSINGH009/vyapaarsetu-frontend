import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb, purchases } from "@/db";
import { normalize } from "@/lib/business";
import type { Order } from "@/lib/procurement";
import { parseThreads } from "@/lib/chat-state";
import { sessionFromCookies } from "@/lib/app-auth";
import { loadZipState } from "@/lib/zip-state";
import Board from "../Board";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const ctx = await sessionFromCookies();
  if (!ctx) redirect("/login");
  const state = await loadZipState(ctx.activeWorkspace.id);
  const rows = await getDb().select().from(purchases)
    .where(eq(purchases.ownerUserId, ctx.user.id)).orderBy(desc(purchases.createdAt));
  return (
    <Board
      initialProfile={state.profile ? normalize(state.profile) : undefined}
      contact={ctx.user.email}
      remembered={parseThreads(state.threads) || undefined}
      name={ctx.user.fullName}
      initial={rows.map((r) => ({
        id: r.id, product: r.product, quantity: r.quantity, paise: r.paise,
        status: r.status as Order["status"], createdAt: r.createdAt.toISOString(),
        ledger: (r.ledger || undefined) as Order["ledger"],
      }))}
      revision={state.revision ?? null}
      notes={state.preferences || ""}
    />
  );
}
