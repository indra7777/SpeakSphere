# SpeakSphere Data Model & Schema Registry

This document tracks every PostgreSQL table, view, trigger, RLS policy, and application/API schema across SpeakSphere (v1 baseline + `20261203_speaksphere_v2_identity_variants.sql`).

## 1. Entity Relationship Overview

```mermaid
erDiagram
    merchants ||--o{ parties : owns
    merchants ||--o{ products : owns
    products ||--o{ product_variants : has
    merchants ||--o{ workflow_messages : receives
    workflow_messages ||--o{ transaction_candidates : produces
    transaction_candidates ||--o{ candidate_reviews : audited_by
    transaction_candidates ||--o| confirmations : decided_by
    confirmations ||--o| transactions : commits
    parties ||--o{ transactions : party
    transactions ||--o{ transaction_items : contains
    product_variants ||--o{ transaction_items : billed_as
    transactions ||--o{ payments : settled_by
    transactions ||--o{ party_balance_movements : adjusts
    transactions ||--o{ inventory_movements : moves_stock
    product_variants ||--o{ inventory_movements : tracks
    transactions ||--o{ journal_entries : posts
    journal_entries ||--o{ journal_lines : balances
    transactions ||--o| invoices : snapshots
    invoices ||--o{ invoice_artifacts : renders
    transactions ||--o{ committed_event_outbox : emits
```

---

## 2. PostgreSQL Tables by Domain

### A. Identity & Onboarding
| Table | Purpose | Primary Key | Key Columns & Constraints | RLS Policy | v2 Status |
| --- | --- | --- | --- | --- | --- |
| `merchants` | Tenant root & owner identity | `id (uuid)` | `google_sub` (unique partial idx), `phone_e164` (nullable, unique), `owner_email`, `is_approved`, `preferred_language`, `script_preference`, `stock_policy` (`BLOCK_NEGATIVE` \| `WARN_ALLOW`), `is_demo_sandbox` | `merchant_scope`, `merchant_google_sub_lookup`, `merchant_phone_lookup` | **Updated** (`google_sub` primary, `phone_e164` optional) |
| `merchant_onboarding_sessions` | Legacy WhatsApp onboarding state (30-day expiry) | `sender_phone (text)` | `session_state (jsonb)`, `step`, `revision`, `expires_at`, `lease_token` | `onboarding_phone_scope` | Legacy / Retained for migration |
| `merchant_onboarding_events` | Legacy WhatsApp onboarding idempotency | `(sender_phone, external_message_id)` | `message_type`, `interactive_id`, `processing_status` | `onboarding_phone_scope` | Legacy / Retained for migration |

### B. Catalog, Parties & Variants
| Table | Purpose | Primary Key | Key Columns & Constraints | RLS Policy | v2 Status |
| --- | --- | --- | --- | --- | --- |
| `parties` | Customers & suppliers (`udhaar` / payable) | `id (uuid)` | `merchant_id`, `display_name`, `party_type` (`CUSTOMER` \| `SUPPLIER` \| `BOTH` \| `OTHER`), `phone_e164`, `aliases (text[])`, `credit_limit` | `merchant_scope` | Active |
| `products` | Master product catalog | `id (uuid)` | `merchant_id`, `sku_code` (unique/merchant), `product_name`, `aliases (text[])`, `unit`, `default_unit_price`, `reorder_level`, `is_active` | `merchant_scope` | Active |
| `product_variants` | Variant-level SKUs, pricing & cost | `id (uuid)` | `merchant_id`, `product_id`, `variant_code` (unique/merchant), `variant_label` (unique per product), `aliases (text[])`, `unit`, `list_price`, `cost_price`, `is_default`, `is_active` | `merchant_scope` | **New in v2** |

### C. Workflow, Staging & Confirmation
| Table | Purpose | Primary Key | Key Columns & Constraints | RLS Policy | v2 Status |
| --- | --- | --- | --- | --- | --- |
| `workflow_messages` | Inbound message/voice/UI audit & idempotency | `id (uuid)` | `merchant_id`, `sender_phone` (nullable), `sender_actor_id` (not null), `source_channel` (`WHATSAPP` \| `DASHBOARD` \| `LIVE_VOICE` \| `ADMIN` \| `DEMO_SANDBOX`), `external_message_id` | `merchant_scope` | **Updated** (`sender_actor_id`, `LIVE_VOICE`, `DEMO_SANDBOX`) |
| `transaction_candidates` | Staged Schema 1.1 extraction snapshots | `id (uuid)` | `merchant_id`, `source_message_id`, `extracted_snapshot (jsonb)`, `snapshot_sha256` (generated), `revision`, `validation_status` (generated), `posting_status`, `reviewed_by_actor_id`, `expires_at` | `merchant_scope` | **Updated** (`reviewed_by_actor_id`) |
| `candidate_reviews` | Immutable audit trail of candidate edits | `id (uuid)` | `merchant_id`, `candidate_id`, `from_revision`, `to_revision`, `previous_snapshot`, `corrected_snapshot`, `reviewed_by_actor_id`, `review_note` | `merchant_scope` | **Updated** (`reviewed_by_actor_id`, immutable) |
| `conversations` | Active multi-turn clarification state | `merchant_id (uuid)` | `sender_phone` (nullable), `active_candidate_id`, `candidate_revision`, `missing_fields (jsonb)`, `detected_language`, `script_preference` | `merchant_scope` | **Updated** (`sender_phone` nullable) |
| `confirmations` | Terminal 1-tap `CONFIRM` / `CANCEL` record | `id (uuid)` | `merchant_id`, `candidate_id` (unique), `source_message_id`, `request_id` (unique), `action`, `actor_phone` (nullable), `actor_id` (not null), `candidate_revision`, `expected_snapshot_sha256` | `merchant_scope` | **Updated** (`actor_id`, immutable) |

### D. ACID Financial Ledger & Inventory (Append-Only)
| Table | Purpose | Primary Key | Key Columns & Constraints | RLS Policy | v2 Status |
| --- | --- | --- | --- | --- | --- |
| `transactions` | Committed transaction header | `id (uuid)` | `merchant_id`, `candidate_id` (unique), `confirmation_id` (unique), `intent`, `party_id`, `business_date`, `subtotal`, `tax_amount`, `discount_amount`, `total_amount` (generated), `amount_paid`, `credit_amount`, `payment_status`, `reversal_of_id` | `merchant_scope` | Active (immutable) |
| `transaction_items` | Line items for committed sales/purchases | `id (uuid)` | `merchant_id`, `transaction_id`, `product_id`, `variant_id`, `item_description`, `quantity`, `unit`, `unit_price`, `list_price`, `billed_price`, `line_total` (generated) | `merchant_scope` | **Updated** (`variant_id`, `list_price`, `billed_price`, immutable) |
| `payments` | Cash/UPI/Bank payment legs (never credit) | `id (uuid)` | `merchant_id`, `transaction_id`, `party_id`, `direction` (`RECEIVED` \| `PAID`), `method`, `amount`, `currency` | `merchant_scope` | Active (immutable) |
| `party_balance_movements` | Append-only receivable/payable deltas | `id (uuid)` | `merchant_id`, `transaction_id`, `party_id`, `balance_type` (`RECEIVABLE` \| `PAYABLE`), `amount_delta` | `merchant_scope` | Active (immutable) |
| `inventory_movements` | Append-only stock deltas (allows negative under `WARN_ALLOW`) | `id (uuid)` | `merchant_id`, `transaction_id`, `product_id`, `variant_id`, `movement_type`, `quantity_delta` (unique per tx+product+variant) | `merchant_scope` | **Updated** (`variant_id`, multi-variant tx index, immutable) |
| `journal_entries` | Double-entry journal header | `id (uuid)` | `merchant_id`, `transaction_id` (unique), `description` | `merchant_scope` | Active (immutable) |
| `journal_lines` | Balanced debit/credit lines | `id (uuid)` | `merchant_id`, `journal_entry_id`, `account_code`, `account_name`, `debit`, `credit` | `merchant_scope` | Active (immutable) |

### E. Invoices, Artifacts, Idempotency & Outbox
| Table | Purpose | Primary Key | Key Columns & Constraints | RLS Policy | v2 Status |
| --- | --- | --- | --- | --- | --- |
| `invoices` | Frozen sale invoice snapshot | `id (uuid)` | `merchant_id`, `transaction_id` (unique), `invoice_number` (unique/merchant), `merchant_snapshot`, `buyer_snapshot`, `items_snapshot`, `invoice_kind` (`BASIC` \| `TAX`), totals | `merchant_scope` | Active (immutable) |
| `invoice_artifacts` | Async PDF rendering status & storage key | `id (uuid)` | `merchant_id`, `invoice_id`, `template_version`, `generation_status` (`PENDING` \| `GENERATING` \| `GENERATED` \| `FAILED`), `storage_key`, `sha256_hash` | `merchant_scope` | Active |
| `idempotency_keys` | Cached API commit responses | `(merchant_id, operation, request_id)` | `request_hash`, `response_data (jsonb)` | `merchant_scope` | Active |
| `committed_event_outbox` | Durable event queue for Pub/Sub / PDF workers | `id (uuid)` | `merchant_id`, `transaction_id`, `event_type`, `payload (jsonb)`, `status` (`PENDING` \| `PUBLISHED` \| `FAILED`), `attempt_count` | `merchant_scope` | **New in v2** |

---

## 3. PostgreSQL Views (`security_invoker = true`)

| View | Source Tables | Purpose |
| --- | --- | --- |
| `inventory_balances` | `products` + `inventory_movements` | Product-level `quantity_on_hand` derived from immutable movements |
| `variant_inventory_balances` | `product_variants` + `products` + `inventory_movements` | **New in v2:** Variant-level `quantity_on_hand`, `list_price`, `cost_price` (supports negative stock) |
| `party_balances` | `parties` + `party_balance_movements` | Derived `udhaar_balance` (receivable) and `payable_balance` per party |

---

## 4. Database Guard Triggers

| Trigger / Function | Table(s) | Enforced Invariant |
| --- | --- | --- |
| `candidate_guard` / `guard_candidate()` | `transaction_candidates` | Protects original extraction, enforces revision increments + `reviewed_by_actor_id` + review note, blocks terminal edits |
| `confirmation_guard` / `guard_confirmation()` | `confirmations` | Verifies approved merchant, matching `actor_id`, exact `revision` & `snapshot_sha256`, and `PENDING_CONFIRMATION` state |
| `candidate_decision_check` / `confirmation_decision_check` | `transaction_candidates`, `confirmations` | Deferred constraint ensuring `CONFIRM` posts exactly 1 transaction and `CANCEL` posts 0 |
| `transaction_insert_guard` / `guard_transaction_insert()` | `transactions` | Ensures intent and amounts match the confirmed candidate snapshot |
| `component_insert_guard` / `guard_component_insert()` | `transaction_items`, `payments`, `party_balance_movements`, `inventory_movements`, `journal_entries`, `journal_lines` | Child rows can only be inserted in the same SQL transaction (`pg_current_xact_id()`) as their parent `transactions` row |
| `posting_totals_check` / `check_posting_totals()` | `transactions` | Deferred check verifying payment legs == `amount_paid`, item totals == `subtotal`, and `SUM(debit) == SUM(credit)` |
| `invoice_guard` / `guard_invoice()` | `invoices` | Ensures invoice totals match the committed `SALE_INVOICE` transaction |
| `immutable_rows` / `reject_financial_mutation()` | All 10 committed/audit tables | Blocks `UPDATE` and `DELETE`; corrections require a linked `REVERSAL` transaction |

---

## 5. Application & AI Contract Schemas

| Schema File | Key Models / Contracts | Purpose |
| --- | --- | --- |
| [app/schemas/transaction.py](file:///Users/jamamacbook/Documents/clandexis/SpeakSphere/app/schemas/transaction.py) | `TransactionCandidate` (Schema `1.1`), `LineItem` (+ `variant_id`, `variant_label`, `list_price`, `billed_price`, `stock_warning`), `PaymentRecord`, `ExtractionResponse`, `ProcessedInputPayload` (+ `actor_id`, `source_channel`) | Deterministic validation boundary between Gemini proposals and PostgreSQL posting |
| [app/schemas/speech.py](file:///Users/jamamacbook/Documents/clandexis/SpeakSphere/app/schemas/speech.py) | `TextToSpeechRequest`, `TextToSpeechResponse`, `ClarificationPayload` | Speech synthesis & clarification contracts |
| [models/extraction_schema.json](file:///Users/jamamacbook/Documents/clandexis/SpeakSphere/models/extraction_schema.json) | `SpeakSphereExtractionPayload` (JSON Schema Draft-07) | Structured extraction schema for Gemini multimodal input |
| [models/canonical.py](file:///Users/jamamacbook/Documents/clandexis/SpeakSphere/models/canonical.py) | `InboundMessage`, `OutboundMessage`, `ChannelType`, `MessageType` | Legacy omnichannel message normalization contract |
