# Security and API access

The deployment entry point is `webhook_service.main:app`. It serves the dashboard and extraction API. `app.main:app` also initializes the selected confirmation adapter.

## Configuration

| Variable | Requirement |
| --- | --- |
| `DASHBOARD_SESSION_SECRET` | At least 32 characters; consistent across instances |
| `DASHBOARD_DEMO_USERNAME` | Restricted login name; default `demo` |
| `DASHBOARD_DEMO_PASSWORD` | At least 16 characters |
| `DASHBOARD_DEMO_MERCHANT_ID` | Existing merchant assigned to this login; UUID for PostgreSQL |
| `TRUSTED_ORIGINS` | Exact comma-separated browser origins; include the dashboard origin |
| `ENVIRONMENT` | `production` enables Secure session cookies |

Missing/short dashboard credentials disable login. The prepared local launcher creates protected session credentials automatically. Production credentials are supplied through deployment secret management.

## Route access

| Route | Access |
| --- | --- |
| `GET /health`, `/dashboard/` | Public health metadata and static assets |
| `POST /api/v1/auth/login` | Configured restricted credentials |
| `GET /api/v1/auth/session` | Verified signed session |
| `/api/v1/dashboard/*` | Verified session; mutations require CSRF |
| `/api/v1/extract/*`, dashboard speech endpoints | Verified session; mutations require CSRF |

The current application has no `/api/v1/process-inbound` route.

## Session and merchant isolation

Login issues an HttpOnly, SameSite=Strict, one-hour signed session. Production cookies also use Secure. The server assigns the configured merchant to the session. Request `merchant_id` and `confirmed_by` values serve compatibility checks and cannot grant access.

Dashboard/extraction mutations require `X-CSRF-Token` matching the session and reject untrusted browser origins. CORS accepts configured origins. Static frontend assets contain no server credentials.

PostgreSQL connects under the resolved merchant UUID and applies row-level security. The application's runtime login should have ordinary data permissions, with schema/DDL privileges reserved for administration.

## Session API example

Run against your local or authorized deployment. The password is prompted interactively:

```python
import getpass
import httpx

base = "http://127.0.0.1:8180"
with httpx.Client(base_url=base) as client:
    response = client.post("/api/v1/auth/login", json={
        "username": "demo",
        "password": getpass.getpass("Demo password: "),
    })
    response.raise_for_status()
    client.headers["X-CSRF-Token"] = response.json()["csrf_token"]
    summary = client.get("/api/v1/dashboard/summary")
    summary.raise_for_status()
    print(summary.json())
```

## Secret handling

Application logs redact credential-bearing details. Provider failures use safe error messages. Build exclusions cover environment files, private keys, credentials, virtual environments, and generated local artifacts.

Keep actual tokens and passwords in ignored runtime files or secret management. The runtime reads `.env` through Python dotenv loading; files with hyphenated alias names should be loaded by the application.

## Verified coverage

[TESTING.md](TESTING.md) records session tampering, CSRF, CORS, wrong-merchant access, and response redaction checks. Production authentication, cloud database access, and signed document delivery still need verification on the release revision.
