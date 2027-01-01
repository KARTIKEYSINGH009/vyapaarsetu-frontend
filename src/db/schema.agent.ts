import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { users, workspaces } from "./schema.auth";

export const agentBusinessStories = pgTable("agent_business_stories", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  storyText: text("story_text").notNull(),
  language: text("language").notNull().default("hi"),
  extractionProvider: text("extraction_provider").notNull().default("deterministic"),
  status: text("status").notNull().default("proposed"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("agent_stories_ws_created_idx").on(t.workspaceId, t.createdAt)]);

export const agentMemoryProposals = pgTable("agent_memory_proposals", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  storyId: text("story_id").notNull().references(() => agentBusinessStories.id, { onDelete: "cascade" }),
  field: text("field").notNull(),
  label: text("label").notNull(),
  value: jsonb("value").$type<unknown>().notNull(),
  displayValue: text("display_value").notNull(),
  source: text("source").notNull().default("deterministic"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
}, (t) => [index("agent_proposals_story_idx").on(t.storyId), index("agent_proposals_ws_idx").on(t.workspaceId)]);

export const agentRuns = pgTable("agent_runs", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  storyId: text("story_id").notNull().references(() => agentBusinessStories.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("awaiting_approval"),
  quantity: integer("quantity").notNull(),
  ceilingPaise: integer("ceiling_paise").notNull(),
  bestSupplier: text("best_supplier").notNull(),
  bestLandedPaise: integer("best_landed_paise").notNull(),
  savingPaise: integer("saving_paise").notNull(),
  poolFounders: integer("pool_founders").notNull(),
  poolUnits: integer("pool_units").notNull(),
  quotes: jsonb("quotes").$type<unknown>().notNull(),
  trace: jsonb("trace").$type<unknown>().notNull(),
  hindiSummary: text("hindi_summary").notNull(),
  simulated: boolean("simulated").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("agent_runs_ws_created_idx").on(t.workspaceId, t.createdAt)]);

export const agentApprovals = pgTable("agent_approvals", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  runId: text("run_id").notNull().references(() => agentRuns.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  decidedByUserId: text("decided_by_user_id").references(() => users.id, { onDelete: "set null" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("agent_approvals_run_uq").on(t.runId), index("agent_approvals_ws_idx").on(t.workspaceId)]);

export const agentPurchaseOrders = pgTable("agent_purchase_orders", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  approvalId: text("approval_id").notNull().references(() => agentApprovals.id, { onDelete: "cascade" }),
  runId: text("run_id").notNull().references(() => agentRuns.id, { onDelete: "cascade" }),
  poNumber: text("po_number").notNull(),
  supplierName: text("supplier_name").notNull(),
  itemLabel: text("item_label").notNull(),
  quantity: integer("quantity").notNull(),
  landedPaise: integer("landed_paise").notNull(),
  totalPaise: integer("total_paise").notNull(),
  savingPaise: integer("saving_paise").notNull(),
  status: text("status").notNull().default("issued_simulated"),
  simulated: boolean("simulated").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("agent_po_approval_uq").on(t.approvalId), uniqueIndex("agent_po_number_uq").on(t.poNumber)]);

export const agentGrowthRecords = pgTable("agent_growth_records", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  approvalId: text("approval_id").notNull().references(() => agentApprovals.id, { onDelete: "cascade" }),
  runId: text("run_id").notNull().references(() => agentRuns.id, { onDelete: "cascade" }),
  savingPaise: integer("saving_paise").notNull(),
  stockOutAvoided: boolean("stock_out_avoided").notNull().default(true),
  recordLabel: text("record_label").notNull(),
  simulated: boolean("simulated").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("agent_growth_approval_uq").on(t.approvalId)]);

export const agentSupplierDrafts = pgTable("agent_supplier_drafts", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  approvalId: text("approval_id").references(() => agentApprovals.id, { onDelete: "set null" }),
  runId: text("run_id").references(() => agentRuns.id, { onDelete: "set null" }),
  supplierName: text("supplier_name").notNull(),
  channel: text("channel").notNull().default("whatsapp"),
  purpose: text("purpose").notNull(),
  language: text("language").notNull().default("hi"),
  subject: text("subject"),
  bodyText: text("body_text").notNull(),
  status: text("status").notNull().default("draft_awaiting_approval"),
  autoSent: boolean("auto_sent").notNull().default(false),
  simulated: boolean("simulated").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("agent_drafts_ws_created_idx").on(t.workspaceId, t.createdAt)]);

export const agentStockItems = pgTable("agent_stock_items", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  itemSku: text("item_sku").notNull(),
  itemName: text("item_name").notNull(),
  onHandQty: integer("on_hand_qty").notNull(),
  reorderAtQty: integer("reorder_at_qty").notNull(),
  dailyBurnQty: integer("daily_burn_qty").notNull(),
  simulated: boolean("simulated").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("agent_stock_ws_sku_uq").on(t.workspaceId, t.itemSku)]);

/** Chat-first workspace threads. Bounded history idea adapted from Dhyey
 *  Patel's VyapaarSetu repo chat-state validation. */
export const agentWorkspaceChats = pgTable("agent_workspace_chats", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull().default("New chat"),
  agentIndex: integer("agent_index").notNull().default(2),
  pinned: boolean("pinned").notNull().default(false),
  turns: jsonb("turns").$type<{ q: string; a: string; i: number }[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("agent_chats_ws_updated_idx").on(t.workspaceId, t.updatedAt)]);

/**
 * Two-sided Business Bridge. Needs and offers are separate listings so any
 * business can be demand, supply, or both. Seeded rows have workspaceId null
 * and simulated=true; real rows are workspace-owned. Money is integer paise
 * and nullable when the owner has not stated a price yet.
 */
export const listingsNeeds = pgTable("listings_needs", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  ownerName: text("owner_name").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  keywords: jsonb("keywords").$type<string[]>().notNull().default([]),
  quantity: integer("quantity"),
  minQuantity: integer("min_quantity"),
  unit: text("unit").notNull().default("unit"),
  unitPaise: integer("unit_paise"),
  location: text("location").notNull().default(""),
  remote: boolean("remote").notNull().default(false),
  language: text("language").notNull().default("en"),
  status: text("status").notNull().default("open"),
  simulated: boolean("simulated").notNull().default(false),
  sourceLabel: text("source_label").notNull().default("owner"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("listings_needs_ws_idx").on(t.workspaceId), index("listings_needs_status_idx").on(t.status)]);

export const listingsOffers = pgTable("listings_offers", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  ownerName: text("owner_name").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  keywords: jsonb("keywords").$type<string[]>().notNull().default([]),
  quantity: integer("quantity"),
  minQuantity: integer("min_quantity"),
  unit: text("unit").notNull().default("unit"),
  unitPaise: integer("unit_paise"),
  basePaise: integer("base_paise"),
  freightPaise: integer("freight_paise"),
  gstPaise: integer("gst_paise"),
  claimedLandedPaise: integer("claimed_landed_paise"),
  freightDisclosedUpfront: boolean("freight_disclosed_upfront").notNull().default(true),
  pooledOnly: boolean("pooled_only").notNull().default(false),
  location: text("location").notNull().default(""),
  remote: boolean("remote").notNull().default(false),
  language: text("language").notNull().default("en"),
  status: text("status").notNull().default("open"),
  simulated: boolean("simulated").notNull().default(false),
  sourceLabel: text("source_label").notNull().default("owner"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("listings_offers_ws_idx").on(t.workspaceId), index("listings_offers_status_idx").on(t.status)]);

export const bridgeMatches = pgTable("bridge_matches", {
  id: text("id").primaryKey(),
  needListingId: text("need_listing_id").notNull().references(() => listingsNeeds.id, { onDelete: "cascade" }),
  offerListingId: text("offer_listing_id").notNull().references(() => listingsOffers.id, { onDelete: "cascade" }),
  score: integer("score").notNull(),
  reasons: jsonb("reasons").$type<string[]>().notNull().default([]),
  supplierView: text("supplier_view").notNull(),
  customerView: text("customer_view").notNull(),
  status: text("status").notNull().default("suggested"),
  simulated: boolean("simulated").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("bridge_matches_need_offer_uq").on(t.needListingId, t.offerListingId),
  index("bridge_matches_need_idx").on(t.needListingId),
  index("bridge_matches_offer_idx").on(t.offerListingId),
]);

/**
 * Exact Figma v11 SPA adapter state: one persisted Data document per
 * workspace (jobs/audit are overlaid from background_jobs /
 * platform_audit_logs on read, never stored from the client), plus the
 * public contact form inbox. Additive only; created idempotently by
 * src/db/init.ts alongside the tables above.
 */
export const figmaWorkspaceState = pgTable("figma_workspace_state", {
  workspaceId: text("workspace_id").primaryKey().references(() => workspaces.id, { onDelete: "cascade" }),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  updatedByUserId: text("updated_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const contactMessages = pgTable("contact_messages", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  ipHash: text("ip_hash"),
  status: text("status").notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("contact_messages_created_idx").on(t.createdAt),
  index("contact_messages_email_created_idx").on(t.email, t.createdAt),
]);

export const backgroundJobs = pgTable("background_jobs", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  jobType: text("job_type").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  status: text("status").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  runAfter: timestamp("run_after", { withTimezone: true }).defaultNow().notNull(),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("background_jobs_idem_uq").on(t.idempotencyKey),
  index("background_jobs_ws_status_idx").on(t.workspaceId, t.status, t.runAfter),
]);
