import { sql } from "drizzle-orm";
import { getDb } from "./index";
import { seedDatabase } from "./seed";

/**
 * Safe auto-initialisation for production (Vercel + Neon).
 *
 * The DATABASE_URL secret lives only in Vercel env vars, so `db:push` /
 * `db:seed` cannot be run against production from a laptop. Instead, the
 * first API call on a fresh Neon database creates the schema and seeds the
 * simulated demo network, then every later call is a memoised no-op.
 *
 * Safety properties:
 * - CREATE TABLE / CREATE UNIQUE INDEX IF NOT EXISTS only: never drops,
 *   truncates or alters existing data. No destructive endpoint exists.
 * - DDL mirrors src/db/schema.ts exactly (same tables, columns, defaults,
 *   foreign keys and the unique indexes the seed upserts rely on), so a
 *   database prepared here and one prepared via `npm run db:push` match.
 * - Seed is the existing idempotent, simulated-labelled seed; re-running it
 *   upserts on slug / unique indexes and never duplicates guard/audit rows.
 * - Batch 1 auth tables (users/workspaces/sessions/audit/rate limits) are
 *   created the same idempotent way, including the append-only audit
 *   trigger, so no manual psql migration is needed in production.
 * - Auto-init never creates orders. The approval gate (POST /api/approve)
 *   remains the only path that creates an order row.
 * - No secrets in code: the connection string comes from DATABASE_URL only.
 */

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS suppliers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    region text NOT NULL,
    simulated boolean NOT NULL DEFAULT true,
    consent_status text NOT NULL DEFAULT 'simulated_opt_in',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS founders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    display_name text NOT NULL,
    region text NOT NULL,
    language text NOT NULL DEFAULT 'hi',
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS intents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    founder_id uuid NOT NULL REFERENCES founders(id),
    item text NOT NULL,
    quantity integer NOT NULL,
    ceiling_paise integer NOT NULL,
    deadline_label text NOT NULL,
    transcript text NOT NULL,
    status text NOT NULL DEFAULT 'open',
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS quotes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id uuid NOT NULL REFERENCES suppliers(id),
    item text NOT NULL,
    base_paise integer NOT NULL,
    freight_paise integer NOT NULL,
    gst_paise integer NOT NULL,
    landed_paise integer NOT NULL,
    claimed_landed_paise integer,
    freight_disclosed_upfront boolean NOT NULL DEFAULT true,
    min_quantity integer NOT NULL DEFAULT 1,
    pooled_only boolean NOT NULL DEFAULT false,
    delivery_label text NOT NULL,
    payment_terms text NOT NULL,
    trap_flag text,
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS pool_members (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    founder_id uuid NOT NULL REFERENCES founders(id),
    intent_id uuid REFERENCES intents(id),
    item text NOT NULL,
    quantity integer NOT NULL,
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    intent_id uuid NOT NULL REFERENCES intents(id),
    quote_id uuid NOT NULL REFERENCES quotes(id),
    founder_id uuid NOT NULL REFERENCES founders(id),
    quantity integer NOT NULL,
    landed_paise integer NOT NULL,
    total_paise integer NOT NULL,
    saving_paise integer NOT NULL,
    status text NOT NULL DEFAULT 'simulated_created',
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS guard_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    type text NOT NULL,
    supplier_id uuid REFERENCES suppliers(id),
    detail text NOT NULL,
    blocked boolean NOT NULL DEFAULT true,
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS browser_proofs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id uuid NOT NULL REFERENCES suppliers(id),
    page_label text NOT NULL,
    source_label text NOT NULL,
    extracted jsonb NOT NULL,
    read_only boolean NOT NULL DEFAULT true,
    simulated boolean NOT NULL DEFAULT true,
    captured_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS audit_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event text NOT NULL,
    actor text NOT NULL,
    detail text NOT NULL,
    metadata jsonb,
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS negotiation_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id uuid NOT NULL DEFAULT gen_random_uuid(),
    intent_id uuid REFERENCES intents(id),
    supplier_slug text NOT NULL,
    round integer NOT NULL,
    speaker text NOT NULL,
    message text NOT NULL,
    offer_base_paise integer,
    offer_freight_paise integer,
    offer_gst_paise integer,
    offer_claimed_landed_paise integer,
    offer_min_quantity integer,
    landed_paise integer,
    guard_blocked boolean NOT NULL DEFAULT false,
    provider text NOT NULL,
    simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id text PRIMARY KEY,
    owner_user_id text NOT NULL,
    workspace_id text NOT NULL,
    product text NOT NULL,
    quantity integer NOT NULL,
    paise integer NOT NULL,
    status text NOT NULL DEFAULT 'Review',
    ledger jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE purchases ADD COLUMN IF NOT EXISTS ledger jsonb`,
  `CREATE INDEX IF NOT EXISTS purchases_owner_created_idx ON purchases (owner_user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS negotiation_messages_run_idx ON negotiation_messages (run_id)`,
  `CREATE INDEX IF NOT EXISTS negotiation_messages_created_idx ON negotiation_messages (created_at)`,
  // Unique indexes the seed/procurement upserts conflict-target. Slug uniques
  // are also declared inline above (matching schema.ts `.unique()`); these
  // named indexes guarantee the upsert targets exist even if a table was
  // created earlier by another path.
  `CREATE UNIQUE INDEX IF NOT EXISTS suppliers_slug_uq ON suppliers (slug)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS founders_slug_uq ON founders (slug)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS quotes_supplier_item_uq ON quotes (supplier_id, item)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pool_members_founder_item_uq ON pool_members (founder_id, item)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_intent_uq ON orders (intent_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS browser_proofs_supplier_page_uq ON browser_proofs (supplier_id, page_label)`,
];

const AUTH_DDL: string[] = [
  "CREATE TABLE IF NOT EXISTS \"users\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"email\" text NOT NULL,\n  \"password_hash\" text NOT NULL,\n  \"full_name\" text NOT NULL,\n  \"phone\" text,\n  \"preferred_locale\" text NOT NULL DEFAULT 'en' CHECK (\"preferred_locale\" IN ('en')),\n  \"is_platform_admin\" boolean NOT NULL DEFAULT false,\n  \"email_verified_at\" timestamptz,\n  \"disabled_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT now(),\n  \"updated_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"users_email_uidx\" ON \"users\" (\"email\")",
  "CREATE TABLE IF NOT EXISTS \"workspaces\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"name\" text NOT NULL,\n  \"slug\" text NOT NULL,\n  \"business_type\" text NOT NULL DEFAULT 'micro_brand',\n  \"gstin\" text,\n  \"city\" text,\n  \"pincode\" text,\n  \"default_ceiling_paise\" integer NOT NULL DEFAULT 1500 CHECK (\"default_ceiling_paise\" > 0),\n  \"monthly_ai_budget_paise\" integer NOT NULL DEFAULT 50000 CHECK (\"monthly_ai_budget_paise\" >= 0),\n  \"is_demo_workspace\" boolean NOT NULL DEFAULT false,\n  \"created_at\" timestamptz NOT NULL DEFAULT now(),\n  \"updated_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"workspaces_slug_uidx\" ON \"workspaces\" (\"slug\")",
  "CREATE TABLE IF NOT EXISTS \"workspace_members\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"workspace_id\" text NOT NULL REFERENCES \"workspaces\"(\"id\") ON DELETE cascade,\n  \"user_id\" text NOT NULL REFERENCES \"users\"(\"id\") ON DELETE cascade,\n  \"role\" text NOT NULL DEFAULT 'buyer' CHECK (\"role\" IN ('owner', 'approver', 'buyer', 'viewer')),\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"workspace_members_ws_user_uidx\" ON \"workspace_members\" (\"workspace_id\", \"user_id\")",
  "CREATE INDEX IF NOT EXISTS \"workspace_members_user_idx\" ON \"workspace_members\" (\"user_id\")",
  "CREATE TABLE IF NOT EXISTS \"workspace_invites\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"workspace_id\" text NOT NULL REFERENCES \"workspaces\"(\"id\") ON DELETE cascade,\n  \"email\" text NOT NULL,\n  \"role\" text NOT NULL DEFAULT 'buyer' CHECK (\"role\" IN ('approver', 'buyer', 'viewer')),\n  \"token_hash\" text NOT NULL,\n  \"invited_by_user_id\" text NOT NULL REFERENCES \"users\"(\"id\") ON DELETE cascade,\n  \"expires_at\" timestamptz NOT NULL,\n  \"accepted_at\" timestamptz,\n  \"revoked_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"workspace_invites_token_hash_uidx\" ON \"workspace_invites\" (\"token_hash\")",
  "CREATE INDEX IF NOT EXISTS \"workspace_invites_ws_email_idx\" ON \"workspace_invites\" (\"workspace_id\", \"email\")",
  "CREATE TABLE IF NOT EXISTS \"sessions\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"user_id\" text NOT NULL REFERENCES \"users\"(\"id\") ON DELETE cascade,\n  \"active_workspace_id\" text REFERENCES \"workspaces\"(\"id\") ON DELETE set null,\n  \"token_hash\" text NOT NULL,\n  \"ip_hash\" text NOT NULL,\n  \"user_agent\" text NOT NULL DEFAULT '',\n  \"expires_at\" timestamptz NOT NULL,\n  \"revoked_at\" timestamptz,\n  \"last_seen_at\" timestamptz NOT NULL DEFAULT now(),\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"sessions_token_hash_uidx\" ON \"sessions\" (\"token_hash\")",
  "CREATE INDEX IF NOT EXISTS \"sessions_user_idx\" ON \"sessions\" (\"user_id\")",
  "CREATE INDEX IF NOT EXISTS \"sessions_expires_idx\" ON \"sessions\" (\"expires_at\")",
  "CREATE TABLE IF NOT EXISTS \"email_verification_tokens\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"user_id\" text NOT NULL REFERENCES \"users\"(\"id\") ON DELETE cascade,\n  \"email\" text NOT NULL,\n  \"token_hash\" text NOT NULL,\n  \"expires_at\" timestamptz NOT NULL,\n  \"used_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"email_verify_token_hash_uidx\" ON \"email_verification_tokens\" (\"token_hash\")",
  "CREATE INDEX IF NOT EXISTS \"email_verify_user_idx\" ON \"email_verification_tokens\" (\"user_id\")",
  "CREATE TABLE IF NOT EXISTS \"password_reset_tokens\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"user_id\" text NOT NULL REFERENCES \"users\"(\"id\") ON DELETE cascade,\n  \"token_hash\" text NOT NULL,\n  \"ip_hash\" text NOT NULL,\n  \"expires_at\" timestamptz NOT NULL,\n  \"used_at\" timestamptz,\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE UNIQUE INDEX IF NOT EXISTS \"password_reset_token_hash_uidx\" ON \"password_reset_tokens\" (\"token_hash\")",
  "CREATE INDEX IF NOT EXISTS \"password_reset_user_idx\" ON \"password_reset_tokens\" (\"user_id\")",
  "CREATE TABLE IF NOT EXISTS \"consent_records\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"user_id\" text NOT NULL REFERENCES \"users\"(\"id\") ON DELETE cascade,\n  \"workspace_id\" text REFERENCES \"workspaces\"(\"id\") ON DELETE set null,\n  \"purpose\" text NOT NULL,\n  \"version\" text NOT NULL,\n  \"granted\" boolean NOT NULL,\n  \"locale\" text NOT NULL DEFAULT 'en',\n  \"ip_hash\" text NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE INDEX IF NOT EXISTS \"consent_records_user_purpose_idx\" ON \"consent_records\" (\"user_id\", \"purpose\")",
  "CREATE TABLE IF NOT EXISTS \"rate_limits\" (\n  \"bucket_key\" text NOT NULL,\n  \"window_start\" timestamptz NOT NULL,\n  \"count\" integer NOT NULL DEFAULT 1,\n  \"expires_at\" timestamptz NOT NULL,\n  PRIMARY KEY (\"bucket_key\", \"window_start\")\n)",
  "CREATE INDEX IF NOT EXISTS \"rate_limits_expires_idx\" ON \"rate_limits\" (\"expires_at\")",
  "CREATE TABLE IF NOT EXISTS \"platform_audit_logs\" (\n  \"id\" text PRIMARY KEY NOT NULL,\n  \"workspace_id\" text,\n  \"actor_user_id\" text,\n  \"actor_type\" text NOT NULL,\n  \"actor_label\" text NOT NULL,\n  \"action\" text NOT NULL,\n  \"severity\" text NOT NULL DEFAULT 'info',\n  \"entity_type\" text NOT NULL,\n  \"entity_id\" text NOT NULL,\n  \"request_id\" text NOT NULL,\n  \"ip_hash\" text,\n  \"payload\" jsonb NOT NULL,\n  \"prev_hash\" text,\n  \"integrity_hash\" text NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE INDEX IF NOT EXISTS \"platform_audit_ws_created_idx\" ON \"platform_audit_logs\" (\"workspace_id\", \"created_at\")",
  "CREATE INDEX IF NOT EXISTS \"platform_audit_action_idx\" ON \"platform_audit_logs\" (\"action\")",
  "CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()\nRETURNS trigger AS $$\nBEGIN\n  RAISE EXCEPTION 'platform_audit_logs is strictly append-only (% blocked)', TG_OP;\nEND;\n$$ LANGUAGE plpgsql",
  "CREATE OR REPLACE TRIGGER trg_platform_audit_logs_immutable\nBEFORE UPDATE OR DELETE ON \"platform_audit_logs\"\nFOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation()"
];

const AGENT_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS agent_business_stories (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade, story_text text NOT NULL,
    language text NOT NULL DEFAULT 'hi', extraction_provider text NOT NULL DEFAULT 'deterministic',
    status text NOT NULL DEFAULT 'proposed', created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS agent_stories_ws_created_idx ON agent_business_stories (workspace_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS agent_memory_proposals (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    story_id text NOT NULL REFERENCES agent_business_stories(id) ON DELETE cascade,
    field text NOT NULL, label text NOT NULL, value jsonb NOT NULL, display_value text NOT NULL,
    source text NOT NULL DEFAULT 'deterministic', status text NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz)`,
  `CREATE INDEX IF NOT EXISTS agent_proposals_story_idx ON agent_memory_proposals (story_id)`,
  `CREATE INDEX IF NOT EXISTS agent_proposals_ws_idx ON agent_memory_proposals (workspace_id)`,
  `CREATE TABLE IF NOT EXISTS agent_runs (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
    story_id text NOT NULL REFERENCES agent_business_stories(id) ON DELETE cascade,
    status text NOT NULL DEFAULT 'awaiting_approval', quantity integer NOT NULL,
    ceiling_paise integer NOT NULL, best_supplier text NOT NULL, best_landed_paise integer NOT NULL,
    saving_paise integer NOT NULL, pool_founders integer NOT NULL, pool_units integer NOT NULL,
    quotes jsonb NOT NULL, trace jsonb NOT NULL, hindi_summary text NOT NULL,
    simulated boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS agent_runs_ws_created_idx ON agent_runs (workspace_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS agent_approvals (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    run_id text NOT NULL REFERENCES agent_runs(id) ON DELETE cascade,
    status text NOT NULL DEFAULT 'pending',
    decided_by_user_id text REFERENCES users(id) ON DELETE set null, decided_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS agent_approvals_run_uq ON agent_approvals (run_id)`,
  `CREATE INDEX IF NOT EXISTS agent_approvals_ws_idx ON agent_approvals (workspace_id)`,
  `CREATE TABLE IF NOT EXISTS agent_purchase_orders (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    approval_id text NOT NULL REFERENCES agent_approvals(id) ON DELETE cascade,
    run_id text NOT NULL REFERENCES agent_runs(id) ON DELETE cascade,
    po_number text NOT NULL, supplier_name text NOT NULL, item_label text NOT NULL,
    quantity integer NOT NULL, landed_paise integer NOT NULL, total_paise integer NOT NULL,
    saving_paise integer NOT NULL, status text NOT NULL DEFAULT 'issued_simulated',
    simulated boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS agent_po_approval_uq ON agent_purchase_orders (approval_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS agent_po_number_uq ON agent_purchase_orders (po_number)`,
  `CREATE TABLE IF NOT EXISTS agent_growth_records (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    approval_id text NOT NULL REFERENCES agent_approvals(id) ON DELETE cascade,
    run_id text NOT NULL REFERENCES agent_runs(id) ON DELETE cascade,
    saving_paise integer NOT NULL, stock_out_avoided boolean NOT NULL DEFAULT true,
    record_label text NOT NULL, simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS agent_growth_approval_uq ON agent_growth_records (approval_id)`,
  `CREATE TABLE IF NOT EXISTS agent_supplier_drafts (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    approval_id text REFERENCES agent_approvals(id) ON DELETE set null,
    run_id text REFERENCES agent_runs(id) ON DELETE set null,
    supplier_name text NOT NULL, channel text NOT NULL DEFAULT 'whatsapp',
    purpose text NOT NULL, language text NOT NULL DEFAULT 'hi', subject text,
    body_text text NOT NULL, status text NOT NULL DEFAULT 'draft_awaiting_approval',
    auto_sent boolean NOT NULL DEFAULT false, simulated boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS agent_drafts_ws_created_idx ON agent_supplier_drafts (workspace_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS agent_stock_items (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    item_sku text NOT NULL, item_name text NOT NULL, on_hand_qty integer NOT NULL,
    reorder_at_qty integer NOT NULL, daily_burn_qty integer NOT NULL,
    simulated boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS agent_stock_ws_sku_uq ON agent_stock_items (workspace_id, item_sku)`,
  `CREATE TABLE IF NOT EXISTS agent_workspace_chats (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
    title text NOT NULL DEFAULT 'New chat', agent_index integer NOT NULL DEFAULT 2,
    pinned boolean NOT NULL DEFAULT false, turns jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS agent_chats_ws_updated_idx ON agent_workspace_chats (workspace_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS listings_needs (
    id text PRIMARY KEY, workspace_id text REFERENCES workspaces(id) ON DELETE cascade,
    user_id text REFERENCES users(id) ON DELETE set null, owner_name text NOT NULL,
    title text NOT NULL, category text NOT NULL, description text NOT NULL DEFAULT '',
    keywords jsonb NOT NULL DEFAULT '[]'::jsonb, quantity integer, min_quantity integer,
    unit text NOT NULL DEFAULT 'unit', unit_paise integer, location text NOT NULL DEFAULT '',
    remote boolean NOT NULL DEFAULT false, language text NOT NULL DEFAULT 'en',
    status text NOT NULL DEFAULT 'open', simulated boolean NOT NULL DEFAULT false,
    source_label text NOT NULL DEFAULT 'owner', created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (quantity IS NULL OR quantity > 0), CHECK (min_quantity IS NULL OR min_quantity > 0),
    CHECK (unit_paise IS NULL OR unit_paise >= 0))`,
  `CREATE INDEX IF NOT EXISTS listings_needs_ws_idx ON listings_needs (workspace_id)`,
  `CREATE INDEX IF NOT EXISTS listings_needs_status_idx ON listings_needs (status)`,
  `CREATE TABLE IF NOT EXISTS listings_offers (
    id text PRIMARY KEY, workspace_id text REFERENCES workspaces(id) ON DELETE cascade,
    user_id text REFERENCES users(id) ON DELETE set null, owner_name text NOT NULL,
    title text NOT NULL, category text NOT NULL, description text NOT NULL DEFAULT '',
    keywords jsonb NOT NULL DEFAULT '[]'::jsonb, quantity integer, min_quantity integer,
    unit text NOT NULL DEFAULT 'unit', unit_paise integer, base_paise integer,
    freight_paise integer, gst_paise integer, claimed_landed_paise integer,
    freight_disclosed_upfront boolean NOT NULL DEFAULT true, pooled_only boolean NOT NULL DEFAULT false,
    location text NOT NULL DEFAULT '', remote boolean NOT NULL DEFAULT false,
    language text NOT NULL DEFAULT 'en', status text NOT NULL DEFAULT 'open',
    simulated boolean NOT NULL DEFAULT false, source_label text NOT NULL DEFAULT 'owner',
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (quantity IS NULL OR quantity > 0), CHECK (min_quantity IS NULL OR min_quantity > 0),
    CHECK (unit_paise IS NULL OR unit_paise >= 0))`,
  `CREATE INDEX IF NOT EXISTS listings_offers_ws_idx ON listings_offers (workspace_id)`,
  `CREATE INDEX IF NOT EXISTS listings_offers_status_idx ON listings_offers (status)`,
  `CREATE TABLE IF NOT EXISTS bridge_matches (
    id text PRIMARY KEY, need_listing_id text NOT NULL REFERENCES listings_needs(id) ON DELETE cascade,
    offer_listing_id text NOT NULL REFERENCES listings_offers(id) ON DELETE cascade,
    score integer NOT NULL, reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
    supplier_view text NOT NULL, customer_view text NOT NULL,
    status text NOT NULL DEFAULT 'suggested', simulated boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS bridge_matches_need_offer_uq ON bridge_matches (need_listing_id, offer_listing_id)`,
  `CREATE INDEX IF NOT EXISTS bridge_matches_need_idx ON bridge_matches (need_listing_id)`,
  `CREATE INDEX IF NOT EXISTS bridge_matches_offer_idx ON bridge_matches (offer_listing_id)`,
  `CREATE TABLE IF NOT EXISTS background_jobs (
    id text PRIMARY KEY, workspace_id text REFERENCES workspaces(id) ON DELETE cascade,
    job_type text NOT NULL, idempotency_key text NOT NULL, payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    status text NOT NULL DEFAULT 'queued', attempts integer NOT NULL DEFAULT 0,
    max_attempts integer NOT NULL DEFAULT 3, run_after timestamptz NOT NULL DEFAULT now(),
    last_error text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (attempts >= 0), CHECK (max_attempts > 0))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS background_jobs_idem_uq ON background_jobs (idempotency_key)`,
  `CREATE INDEX IF NOT EXISTS background_jobs_ws_status_idx ON background_jobs (workspace_id, status, run_after)`,
];

// Exact Figma v11 SPA adapter tables (additive; mirrors schema.agent.ts).
const FIGMA_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS figma_workspace_state (
    workspace_id text PRIMARY KEY REFERENCES workspaces(id) ON DELETE cascade,
    data jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_by_user_id text REFERENCES users(id) ON DELETE set null,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS contact_messages (
    id text PRIMARY KEY, name text NOT NULL, email text NOT NULL,
    message text NOT NULL, ip_hash text, status text NOT NULL DEFAULT 'new',
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS contact_messages_created_idx ON contact_messages (created_at)`,
  `CREATE INDEX IF NOT EXISTS contact_messages_email_created_idx ON contact_messages (email, created_at)`,
];

const INTEGRATION_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS integration_browser_jobs (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade, provider text NOT NULL DEFAULT 'obscura',
    task text NOT NULL, requested_url text NOT NULL, final_url text, title text,
    evidence jsonb NOT NULL DEFAULT '{}'::jsonb, status text NOT NULL DEFAULT 'queued',
    approved_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS integration_browser_ws_idx ON integration_browser_jobs (workspace_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS integration_email_drafts (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade, recipient text NOT NULL,
    subject text NOT NULL, body text NOT NULL, status text NOT NULL DEFAULT 'draft_awaiting_approval',
    provider text, provider_message_id text, approved_at timestamptz, sent_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS integration_email_drafts_ws_idx ON integration_email_drafts (workspace_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS integration_email_messages (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    provider text NOT NULL DEFAULT 'gmail', provider_message_id text NOT NULL, thread_id text,
    sender text NOT NULL DEFAULT '', recipient text NOT NULL DEFAULT '', subject text NOT NULL DEFAULT '',
    snippet text NOT NULL DEFAULT '', body text NOT NULL DEFAULT '', received_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS integration_email_messages_uq ON integration_email_messages (workspace_id, provider, provider_message_id)`,
  `CREATE TABLE IF NOT EXISTS integration_message_drafts (
    id text PRIMARY KEY, workspace_id text NOT NULL REFERENCES workspaces(id) ON DELETE cascade,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade, channel text NOT NULL DEFAULT 'whatsapp',
    recipient text NOT NULL DEFAULT '', body text NOT NULL, status text NOT NULL DEFAULT 'draft_owner_send',
    created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS integration_message_drafts_ws_idx ON integration_message_drafts (workspace_id, created_at)`,
];

let initialised: Promise<void> | null = null;

async function initialiseOnce(): Promise<void> {
  const db = getDb();
  // Fast path: production schema already exists, so one probe replaces
  // ~70 DDL statements + seed on every cold serverless instance.
  try {
    const probe: any = await db.execute(
      sql`select to_regclass('public.agent_workspace_chats') as chats, to_regclass('public.users') as users, to_regclass('public.suppliers') as suppliers, to_regclass('public.listings_needs') as needs, to_regclass('public.listings_offers') as offers, to_regclass('public.bridge_matches') as matches, to_regclass('public.background_jobs') as jobs, to_regclass('public.figma_workspace_state') as figma_state, to_regclass('public.contact_messages') as contact_messages, to_regclass('public.integration_browser_jobs') as integration_browser, to_regclass('public.integration_email_drafts') as integration_email`,
    );
    const row = Array.isArray(probe) ? probe[0] : probe?.rows?.[0];
    if (row?.chats && row?.users && row?.suppliers && row?.needs && row?.offers && row?.matches && row?.jobs && row?.figma_state && row?.contact_messages && row?.integration_browser && row?.integration_email) return;
  } catch { /* fall through to full idempotent init */ }
  for (const statement of [...DDL, ...AUTH_DDL, ...AGENT_DDL, ...FIGMA_DDL, ...INTEGRATION_DDL]) {
    await db.execute(sql.raw(statement));
  }
  await seedDatabase(db);
}

/**
 * Memoised: concurrent calls in one server instance share one promise, and
 * later calls return immediately. If initialisation fails (e.g. two cold
 * serverless instances race the first DDL), the memo is cleared and the next
 * call retries — every step is idempotent, so retrying is safe.
 */
export function ensureInitialised(): Promise<void> {
  if (!initialised) {
    initialised = (async () => {
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await initialiseOnce();
          return;
        } catch (err) {
          lastError = err;
          if (attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
          }
        }
      }
      throw lastError;
    })().catch((err) => {
      initialised = null;
      throw err;
    });
  }
  return initialised;
}
