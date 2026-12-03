#!/usr/bin/env python3
"""Smoke-test the local authenticated extraction endpoints with synthetic fixtures."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import httpx

from config import settings
from app.schemas.transaction import TransactionCandidate
from scripts.run_extractor_dataset_live import _check_scenario


DATASET_DIR = Path(__file__).resolve().parent.parent / "tests" / "datasets" / "multimodal_extractor"
BASE_URL = "http://localhost:8080"


def main() -> int:
    if not settings.DASHBOARD_DEMO_USERNAME or not settings.DASHBOARD_DEMO_PASSWORD:
        raise SystemExit("Local dashboard demo login is not configured.")

    scenarios = json.loads((DATASET_DIR / "scenarios.json").read_text(encoding="utf-8"))["scenarios"]
    origin = f"{urlsplit(BASE_URL).scheme}://{urlsplit(BASE_URL).netloc}"
    results = []

    with httpx.Client(base_url=BASE_URL, timeout=120.0) as client:
        login = client.post(
            "/api/v1/auth/login",
            json={
                "username": settings.DASHBOARD_DEMO_USERNAME,
                "password": settings.DASHBOARD_DEMO_PASSWORD,
            },
            headers={"Origin": origin},
        )
        if login.status_code != 200:
            raise SystemExit(f"Local demo login failed with HTTP {login.status_code}.")

        session = login.json()
        merchant_id = session.get("merchant_id")
        csrf_token = session.get("csrf_token")
        if not merchant_id or not csrf_token:
            raise SystemExit("Local demo login did not return a merchant session and CSRF token.")

        headers = {"Origin": origin, "x-csrf-token": csrf_token}
        for scenario in scenarios:
            media_path = DATASET_DIR / scenario["media_path"] if scenario.get("media_path") else None
            try:
                if media_path is None:
                    response = client.post(
                        "/api/v1/extract/text",
                        json={
                            "merchant_id": merchant_id,
                            "raw_text": scenario["raw_text"],
                            "stage": False,
                        },
                        headers=headers,
                    )
                else:
                    response = client.post(
                        "/api/v1/extract/media",
                        data={"merchant_id": merchant_id, "stage": "false"},
                        files={
                            "file": (
                                media_path.name,
                                media_path.read_bytes(),
                                scenario["mime_type"],
                            )
                        },
                        headers=headers,
                    )

                if response.status_code != 200:
                    results.append({
                        "id": scenario["id"],
                        "passed": False,
                        "error": f"HTTP {response.status_code}",
                    })
                    continue

                payload: dict[str, Any] = response.json()
                candidates = payload.get("extraction", {}).get("transactions", [])
                failures = []
                if payload.get("staged_candidates"):
                    failures.append("stage=false returned staged candidates")
                if payload.get("input_metadata", {}).get("media_type") != {
                    "text": "text",
                    "audio": "voice",
                    "image": "image",
                    "pdf": "document",
                }[scenario["modality"]]:
                    failures.append("input media_type did not match the scenario modality")
                if not candidates:
                    failures.append("No transaction candidates returned")
                    actual = None
                else:
                    candidate = TransactionCandidate.model_validate(candidates[0])
                    actual, candidate_failures = _check_scenario(scenario, candidate)
                    failures.extend(candidate_failures)

                results.append({
                    "id": scenario["id"],
                    "passed": not failures,
                    "actual": actual,
                    "failures": failures,
                })
            except Exception as exc:
                results.append({
                    "id": scenario["id"],
                    "passed": False,
                    "error": type(exc).__name__,
                })

    total = len(results)
    passed = sum(result["passed"] for result in results)
    print(json.dumps({
        "base_url": BASE_URL,
        "total": total,
        "passed": passed,
        "failed": total - passed,
        "results": results,
    }, ensure_ascii=False, indent=2))
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
