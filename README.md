# SpeakSphere

**SpeakSphere — Voice-First AI Munimji for Indian MSMEs.**  
SpeakSphere turns vernacular voice notes and raw shop text (English, Hinglish, Hindi, Telugu) into structured ledger entries, party *udhaar* balances, stock updates, and PDF bills using Gemini multimodal extraction, deterministic validation, and atomic PostgreSQL posting.

## Key Features

- **Landing, Google Sign-In & MSME Onboarding**: Public landing page served at `/`, Google OAuth 2.0 sign-in (`/api/v1/auth/google`), and one-step shop onboarding (`/api/v1/auth/onboard`) capturing shop name, category, city, optional GSTIN, and preferred language.
- **4-Language Interface (`i18n`)**: Live switching across **English**, **Hinglish**, **Hindi (हिन्दी)**, and **Telugu (తెలుగు)** from the top-bar Settings modal.
- **System / Light / Dark Theme**: Configurable appearance (`System` default, `Light`, `Dark`) built with Tailwind CSS and `@ui-sdk/react` / `@ui-sdk/core`.
- **Dashboard Workspace (6 Modules)**:
  - **Overview (`Dukaan Overview`)**: Business pulse KPIs, counterparty *udhaar* summary, stock alerts, and pending review queue.
  - **Galla Counter (`Live Counter`)**: Quick voice/text entry with immediate extraction and *Pakka Karo (Commit)* flow.
  - **Bill & Voice Scan (`Extractor`)**: Drag-and-drop or file-picker audio upload (MP3, WAV, M4A, OGG, WEBM) plus vernacular text extraction via Gemini.
  - **Kacha Parcha (`Candidates`)**: Review, clarify, and confirm staged transaction candidates before ledger posting.
  - **Khata Bahi (`Transactions`)**: Committed ledger history with itemized GST/payment details and PDF invoice download.
  - **Godown Stock (`Inventory`)**: Real-time stock tracking, SKU management, and low-stock indicators.
- **Atomic PostgreSQL Ledger & RLS**: Tenant-isolated PostgreSQL 17+ backend (`app.merchant_id` Row-Level Security) with idempotent candidate confirmation and basic PDF invoice rendering (`pdf_service`).

## Local Setup

Use Python 3.11+, Node.js 20+, and PostgreSQL 17+. Work from the repository root, create an isolated database with [models/postgres_schema.sql](models/postgres_schema.sql) (see [docs/POSTGRES_MIGRATION.md](docs/POSTGRES_MIGRATION.md)), and configure `.env` using [.env.example](.env.example).

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
(cd dashboard && npm ci && npm run build)
```

### Running Locally

1. **Start the FastAPI backend** (serves API `/api/v1/*`, `/health`, and built frontend at `/`):
   ```bash
   .venv/bin/uvicorn app.main:app --host localhost --port 8080
   ```
   Open `http://localhost:8080/` (note: `/dashboard` redirects to `/`).

2. **Optional — Vite dev server** (hot-reload frontend on port `5173`, proxying `/api` to `localhost:8080`):
   ```bash
   cd dashboard && npm run dev
   ```
   Open `http://localhost:5173/`.

## Transaction Path

```mermaid
flowchart LR
    Input[Voice audio or vernacular text] --> Extract[Gemini multimodal proposal]
    Extract --> Validate[Deterministic Stage 4 validation]
    Validate --> Candidate[Persisted Kacha Parcha candidate]
    Candidate --> Review[Merchant review and confirmation]
    Review --> Commit[Atomic PostgreSQL posting]
    Commit --> Inventory[Stock & Khata Bahi update]
    Commit --> PDF[PDF bill generation]
```

Missing facts trigger clarification on the same candidate. Only `COMMITTED` transactions mutate ledger balances and inventory; repeating confirmation returns the recorded result idempotently.

## Code Map

| Location | Responsibility |
| --- | --- |
| [app/main.py](app/main.py) | FastAPI entry point, `/health`, `/api/v1` router, root `/` static mount |
| [app/core/security.py](app/core/security.py) | Google OAuth, `/onboard`, `/session`, and PostgreSQL RLS tenant context |
| [app/api/v1](app/api/v1) | Dashboard, extraction, confirmation, inventory, and invoice routes |
| [app/pipeline.py](app/pipeline.py) | Multimodal input, Gemini extraction, and deterministic validation |
| [app/services](app/services) | Confirmation, atomic posting, ledger adapters, speech, and identity |
| [models](models) | Candidate schemas and PostgreSQL schema |
| [inventory](inventory) & [parties](parties) | Inventory and counterparty *udhaar* domain services |
| [pdf_service](pdf_service) | PDF invoice rendering and artifact storage |
| [dashboard](dashboard) | React 19 + Vite + Tailwind + `@ui-sdk/react` merchant web app |
| [tests](tests) | Application, SQL, and integration tests |

See the [documentation index](docs/README.md) for setup, API contracts, testing, and deployment notes.
