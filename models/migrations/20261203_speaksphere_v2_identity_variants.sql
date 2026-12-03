-- SpeakSphere v2 Migration: Google Identity, Product Variants, Negative Stock,
-- Channel-Neutral Actors, and Committed-Event Outbox.
-- Target: PostgreSQL 16/17+.
-- Apply with: psql -v ON_ERROR_STOP=1 -f 20261203_speaksphere_v2_identity_variants.sql

BEGIN;

-- ============================================================================
-- 1. Merchant Identity: Google sub primary, phone_e164 optional
-- ============================================================================
ALTER TABLE merchants
    ADD COLUMN IF NOT EXISTS google_sub text,
    ADD COLUMN IF NOT EXISTS is_demo_sandbox boolean NOT NULL DEFAULT false;

ALTER TABLE merchants
    ALTER COLUMN phone_e164 DROP NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'merchants_google_sub_nonempty'
    ) THEN
        ALTER TABLE merchants
            ADD CONSTRAINT merchants_google_sub_nonempty
            CHECK (google_sub IS NULL OR btrim(google_sub) <> '');
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS merchants_google_sub_uidx
    ON merchants (google_sub)
    WHERE google_sub IS NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = current_schema()
          AND tablename = 'merchants'
          AND policyname = 'merchant_google_sub_lookup'
    ) THEN
        CREATE POLICY merchant_google_sub_lookup ON merchants FOR SELECT USING (
            is_approved AND google_sub = nullif(current_setting('app.google_sub_lookup', true), '')
        );
    END IF;
END $$;

COMMENT ON COLUMN merchants.google_sub IS 'Stable Google OAuth subject claim; primary login identity.';

-- ============================================================================
-- 2. Channel-Neutral Workflow & Confirmation Actors
-- ============================================================================
ALTER TABLE workflow_messages
    DROP CONSTRAINT IF EXISTS workflow_messages_merchant_id_sender_phone_fkey,
    DROP CONSTRAINT IF EXISTS workflow_messages_source_channel_check;

ALTER TABLE workflow_messages
    ALTER COLUMN sender_phone DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS sender_actor_id text;

UPDATE workflow_messages
SET sender_actor_id = COALESCE(sender_actor_id, sender_phone, 'legacy')
WHERE sender_actor_id IS NULL;

ALTER TABLE workflow_messages
    ALTER COLUMN sender_actor_id SET NOT NULL;

ALTER TABLE workflow_messages
    ADD CONSTRAINT workflow_messages_source_channel_check
    CHECK (source_channel IN ('WHATSAPP', 'DASHBOARD', 'LIVE_VOICE', 'ADMIN', 'DEMO_SANDBOX'));

ALTER TABLE transaction_candidates
    DROP CONSTRAINT IF EXISTS transaction_candidates_merchant_id_reviewed_by_phone_fkey;

ALTER TABLE transaction_candidates
    ADD COLUMN IF NOT EXISTS reviewed_by_actor_id text;

ALTER TABLE candidate_reviews
    DROP CONSTRAINT IF EXISTS candidate_reviews_merchant_id_reviewed_by_phone_fkey;

ALTER TABLE candidate_reviews
    ALTER COLUMN reviewed_by_phone DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS reviewed_by_actor_id text;

UPDATE candidate_reviews
SET reviewed_by_actor_id = COALESCE(reviewed_by_actor_id, reviewed_by_phone, 'legacy')
WHERE reviewed_by_actor_id IS NULL;

ALTER TABLE candidate_reviews
    ALTER COLUMN reviewed_by_actor_id SET NOT NULL;

ALTER TABLE conversations
    DROP CONSTRAINT IF EXISTS conversations_merchant_id_sender_phone_fkey;

ALTER TABLE conversations
    ALTER COLUMN sender_phone DROP NOT NULL;

ALTER TABLE confirmations
    DROP CONSTRAINT IF EXISTS confirmations_merchant_id_actor_phone_fkey;

ALTER TABLE confirmations
    ALTER COLUMN actor_phone DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS actor_id text;

UPDATE confirmations
SET actor_id = COALESCE(actor_id, actor_phone, 'legacy')
WHERE actor_id IS NULL;

ALTER TABLE confirmations
    ALTER COLUMN actor_id SET NOT NULL;

-- Update candidate and confirmation guard triggers for channel-neutral actors
CREATE OR REPLACE FUNCTION guard_candidate() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    actor text;
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Candidate evidence cannot be deleted';
    END IF;
    IF TG_OP = 'INSERT' THEN
        NEW.original_extraction := NEW.extracted_snapshot;
        NEW.originally_needs_review := NEW.posting_status = 'NEEDS_REVIEW'
            OR NEW.extracted_snapshot->>'validation_status' <> 'ACCEPTED';
        NEW.review_resolved := false;
        IF NEW.posting_status NOT IN ('NEEDS_REVIEW', 'PENDING_CONFIRMATION', 'REJECTED') THEN
            RAISE EXCEPTION 'A candidate cannot be inserted in a terminal state';
        END IF;
        RETURN NEW;
    END IF;
    IF OLD.posting_status IN ('POSTED', 'REJECTED', 'CANCELLED', 'EXPIRED') THEN
        RAISE EXCEPTION 'Terminal candidates are immutable';
    END IF;
    IF (NEW.merchant_id, NEW.id, NEW.source_message_id, NEW.candidate_index, NEW.original_extraction,
        NEW.originally_needs_review, NEW.created_at, NEW.expires_at) IS DISTINCT FROM
       (OLD.merchant_id, OLD.id, OLD.source_message_id, OLD.candidate_index, OLD.original_extraction,
        OLD.originally_needs_review, OLD.created_at, OLD.expires_at) THEN
        RAISE EXCEPTION 'Candidate ownership, source, original extraction and expiry are immutable';
    END IF;
    IF NEW.extracted_snapshot IS DISTINCT FROM OLD.extracted_snapshot THEN
        actor := COALESCE(NULLIF(btrim(NEW.reviewed_by_actor_id), ''), NULLIF(btrim(NEW.reviewed_by_phone), ''));
        IF NEW.revision <> OLD.revision + 1 OR actor IS NULL
           OR coalesce(btrim(NEW.latest_review_note), '') = '' OR OLD.expires_at <= statement_timestamp() THEN
            RAISE EXCEPTION 'Review requires next revision, authorized actor, note and unexpired candidate';
        END IF;
        NEW.reviewed_by_actor_id := actor;
        INSERT INTO candidate_reviews(
            merchant_id, candidate_id, from_revision, to_revision,
            previous_snapshot, corrected_snapshot, reviewed_by_phone, reviewed_by_actor_id, review_note
        )
        VALUES(
            OLD.merchant_id, OLD.id, OLD.revision, NEW.revision, OLD.extracted_snapshot,
            NEW.extracted_snapshot, NEW.reviewed_by_phone, actor, NEW.latest_review_note
        );
        NEW.review_resolved := NEW.extracted_snapshot->>'validation_status' = 'ACCEPTED'
            AND NOT coalesce((NEW.extracted_snapshot->>'needs_clarification')::boolean, true)
            AND NOT coalesce((NEW.extracted_snapshot->>'requires_review')::boolean, true)
            AND NEW.extracted_snapshot->'missing_fields' = '[]'::jsonb;
    ELSIF NEW.revision <> OLD.revision OR NEW.review_resolved IS DISTINCT FROM OLD.review_resolved THEN
        RAISE EXCEPTION 'Review resolution requires an audited snapshot revision';
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION guard_confirmation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    c transaction_candidates;
    src_actor text;
    req_actor text;
BEGIN
    SELECT * INTO STRICT c FROM transaction_candidates
        WHERE merchant_id = NEW.merchant_id AND id = NEW.candidate_id FOR UPDATE;
    IF NOT EXISTS (SELECT 1 FROM merchants WHERE id = NEW.merchant_id AND is_approved) THEN
        RAISE EXCEPTION 'Merchant is not approved';
    END IF;

    req_actor := COALESCE(NULLIF(btrim(NEW.actor_id), ''), NULLIF(btrim(NEW.actor_phone), ''));
    SELECT COALESCE(NULLIF(btrim(sender_actor_id), ''), NULLIF(btrim(sender_phone), ''))
        INTO STRICT src_actor
        FROM workflow_messages
        WHERE merchant_id = NEW.merchant_id AND id = NEW.source_message_id;

    IF req_actor IS NULL OR src_actor IS DISTINCT FROM req_actor
       OR c.revision <> NEW.candidate_revision
       OR c.snapshot_sha256 <> NEW.expected_snapshot_sha256
       OR c.expires_at <= statement_timestamp()
       OR c.posting_status NOT IN ('NEEDS_REVIEW', 'PENDING_CONFIRMATION') THEN
        RAISE EXCEPTION 'Unauthorized, stale, expired or terminal confirmation';
    END IF;

    NEW.actor_id := req_actor;

    IF NEW.action = 'CONFIRM' AND (c.posting_status <> 'PENDING_CONFIRMATION'
       OR c.validation_status <> 'ACCEPTED'
       OR c.extracted_snapshot->>'transaction_type' IN ('query', 'unknown')
       OR coalesce((c.extracted_snapshot->>'needs_clarification')::boolean, true)
       OR coalesce((c.extracted_snapshot->>'requires_review')::boolean, true)
       OR c.extracted_snapshot->'missing_fields' <> '[]'::jsonb
       OR (c.originally_needs_review AND NOT c.review_resolved)) THEN
        RAISE EXCEPTION 'Candidate still requires deterministic validation or review';
    END IF;
    RETURN NEW;
END $$;

-- ============================================================================
-- 3. Product Variants & Variant-Level Stock / Line Items
-- ============================================================================
CREATE TABLE IF NOT EXISTS product_variants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id uuid NOT NULL REFERENCES merchants(id),
    product_id uuid NOT NULL,
    variant_code text NOT NULL CHECK (btrim(variant_code) <> ''),
    variant_label text NOT NULL CHECK (btrim(variant_label) <> ''),
    aliases text[] NOT NULL DEFAULT '{}',
    unit text NOT NULL CHECK (btrim(unit) <> ''),
    list_price numeric(18,2) CHECK (list_price >= 0),
    cost_price numeric(18,2) CHECK (cost_price >= 0),
    reorder_level numeric(18,3) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    is_default boolean NOT NULL DEFAULT false,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (merchant_id, product_id) REFERENCES products(merchant_id, id),
    UNIQUE (merchant_id, id),
    UNIQUE (merchant_id, variant_code),
    UNIQUE (merchant_id, product_id, variant_label)
);

CREATE INDEX IF NOT EXISTS product_variants_aliases_idx
    ON product_variants USING gin(aliases);
CREATE INDEX IF NOT EXISTS product_variants_product_idx
    ON product_variants(merchant_id, product_id);

-- Backfill one default variant per existing product that has no variants yet.
INSERT INTO product_variants (
    merchant_id, product_id, variant_code, variant_label, aliases, unit, list_price, reorder_level, is_default, is_active
)
SELECT
    p.merchant_id,
    p.id,
    p.sku_code || '-DEFAULT',
    'Standard',
    p.aliases,
    p.unit,
    p.default_unit_price,
    p.reorder_level,
    true,
    p.is_active
FROM products p
WHERE NOT EXISTS (
    SELECT 1 FROM product_variants pv
    WHERE pv.merchant_id = p.merchant_id AND pv.product_id = p.id
);

ALTER TABLE transaction_items
    ADD COLUMN IF NOT EXISTS variant_id uuid,
    ADD COLUMN IF NOT EXISTS list_price numeric(18,2) CHECK (list_price IS NULL OR list_price >= 0),
    ADD COLUMN IF NOT EXISTS billed_price numeric(18,2) CHECK (billed_price IS NULL OR billed_price >= 0);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'transaction_items_variant_fk'
    ) THEN
        ALTER TABLE transaction_items
            ADD CONSTRAINT transaction_items_variant_fk
            FOREIGN KEY (merchant_id, variant_id)
            REFERENCES product_variants(merchant_id, id);
    END IF;
END $$;

ALTER TABLE inventory_movements
    ADD COLUMN IF NOT EXISTS variant_id uuid;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'inventory_movements_variant_fk'
    ) THEN
        ALTER TABLE inventory_movements
            ADD CONSTRAINT inventory_movements_variant_fk
            FOREIGN KEY (merchant_id, variant_id)
            REFERENCES product_variants(merchant_id, id);
    END IF;
END $$;

-- Allow multiple variants of the same product in a single transaction
ALTER TABLE inventory_movements
    DROP CONSTRAINT IF EXISTS inventory_movements_merchant_id_transaction_id_product_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS inventory_movements_tx_product_variant_uidx
    ON inventory_movements (
        merchant_id,
        transaction_id,
        product_id,
        COALESCE(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
    );

CREATE INDEX IF NOT EXISTS inventory_variant_idx
    ON inventory_movements(merchant_id, variant_id);

CREATE OR REPLACE VIEW variant_inventory_balances WITH (security_invoker = true) AS
SELECT
    pv.merchant_id,
    pv.product_id,
    pv.id AS variant_id,
    p.product_name,
    pv.variant_label,
    pv.unit,
    pv.list_price,
    pv.cost_price,
    COALESCE(SUM(m.quantity_delta), 0)::numeric(18,3) AS quantity_on_hand
FROM product_variants pv
JOIN products p ON p.merchant_id = pv.merchant_id AND p.id = pv.product_id
LEFT JOIN inventory_movements m
    ON m.merchant_id = pv.merchant_id
    AND (m.variant_id = pv.id OR (m.variant_id IS NULL AND m.product_id = pv.product_id AND pv.is_default))
GROUP BY pv.merchant_id, pv.product_id, pv.id, p.product_name, pv.variant_label, pv.unit, pv.list_price, pv.cost_price;

-- ============================================================================
-- 4. Durable Committed-Event Outbox (for async PDF / Pub/Sub workers)
-- ============================================================================
CREATE TABLE IF NOT EXISTS committed_event_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id uuid NOT NULL REFERENCES merchants(id),
    transaction_id uuid NOT NULL,
    event_type text NOT NULL CHECK (btrim(event_type) <> ''),
    payload jsonb NOT NULL DEFAULT '{}',
    status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PUBLISHED', 'FAILED')),
    attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    last_error text,
    created_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,
    FOREIGN KEY (merchant_id, transaction_id) REFERENCES transactions(merchant_id, id),
    UNIQUE (merchant_id, transaction_id, event_type)
);

CREATE INDEX IF NOT EXISTS outbox_pending_idx
    ON committed_event_outbox(status, created_at);

-- ============================================================================
-- 5. RLS for New Tables
-- ============================================================================
DO $$
DECLARE
    tab text;
BEGIN
    FOREACH tab IN ARRAY ARRAY['product_variants', 'committed_event_outbox'] LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tab);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tab);
        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = current_schema()
              AND tablename = tab
              AND policyname = 'merchant_scope'
        ) THEN
            EXECUTE format(
                'CREATE POLICY merchant_scope ON %I USING (merchant_id = nullif(current_setting(''app.merchant_id'', true), '''')::uuid AND EXISTS (SELECT 1 FROM merchants m WHERE m.id = merchant_id AND m.is_approved)) WITH CHECK (merchant_id = nullif(current_setting(''app.merchant_id'', true), '''')::uuid AND EXISTS (SELECT 1 FROM merchants m WHERE m.id = merchant_id AND m.is_approved))',
                tab
            );
        END IF;
    END LOOP;
END $$;

COMMIT;
