"""Dataset-driven test suite for SpeakSphere's Multimodal Bill & Voice Extractor."""

from __future__ import annotations

import json
import os
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from config import settings
from tests.auth_helpers import configure_demo, sign_in

DATASET_DIR = Path(__file__).resolve().parent / "datasets" / "multimodal_extractor"
MANIFEST_PATH = DATASET_DIR / "scenarios.json"


def load_scenarios() -> list[dict]:
    data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    return data["scenarios"]


def test_multimodal_dataset_manifest_and_files_exist():
    """Verify the dataset manifest and all referenced audio, image, and PDF assets exist and are non-empty."""
    assert MANIFEST_PATH.exists(), f"Missing dataset manifest: {MANIFEST_PATH}"
    scenarios = load_scenarios()
    assert len(scenarios) >= 14

    modalities = {s["modality"] for s in scenarios}
    assert {"text", "audio", "image", "pdf"}.issubset(modalities)

    for s in scenarios:
        if s["modality"] == "text":
            assert s.get("raw_text"), f"Scenario {s['id']} missing raw_text"
        else:
            media_file = DATASET_DIR / s["media_path"]
            assert media_file.exists(), f"Missing media file for {s['id']}: {media_file}"
            assert media_file.stat().st_size > 1000, f"Media file too small/empty: {media_file}"


@pytest.mark.skipif(
    os.getenv("RUN_LIVE_EXTRACTOR_DATASET") != "1",
    reason="Set RUN_LIVE_EXTRACTOR_DATASET=1 to run live Gemini + PostgreSQL extraction across all 14 scenarios",
)
@pytest.mark.parametrize("scenario", load_scenarios(), ids=lambda s: s["id"])
def test_live_multimodal_extractor_scenario(monkeypatch, scenario):
    """Run each scenario in the multimodal dataset against /api/v1/extract/text or /api/v1/extract/media."""
    merchant_id = getattr(settings, "DASHBOARD_DEMO_MERCHANT_ID", None) or "919999999999"
    stage_candidates = os.getenv("STAGE_DATASET_CANDIDATES") == "1"
    configure_demo(monkeypatch, merchant_id)

    with TestClient(app) as client:
        sign_in(client)
        msg_id = f"ds-{scenario['id']}-{uuid.uuid4().hex[:8]}"

        if scenario["modality"] == "text":
            resp = client.post(
                "/api/v1/extract/text",
                json={
                    "merchant_id": merchant_id,
                    "message_id": msg_id,
                    "merchant_business_name": "SpeakSphere Dataset Test Mart",
                    "raw_text": scenario["raw_text"],
                    "stage": stage_candidates,
                },
            )
        else:
            media_path = DATASET_DIR / scenario["media_path"]
            with media_path.open("rb") as fh:
                resp = client.post(
                    "/api/v1/extract/media",
                    data={
                        "merchant_id": merchant_id,
                        "message_id": msg_id,
                        "merchant_business_name": "SpeakSphere Dataset Test Mart",
                        "stage": "true" if stage_candidates else "false",
                    },
                    files={"file": (media_path.name, fh, scenario["mime_type"])},
                )

        assert resp.status_code == 200, f"{scenario['id']} failed: {resp.status_code} {resp.text}"
        body = resp.json()
        txns = body.get("extraction", {}).get("transactions", [])
        assert txns, f"{scenario['id']} returned no extracted transactions: {body}"
        txn = txns[0]
        exp = scenario["expected"]

        assert txn["transaction_type"] == exp["transaction_type"], (
            f"{scenario['id']}: expected type {exp['transaction_type']}, got {txn['transaction_type']}"
        )

        if "validation_status" in exp:
            assert txn["validation_status"] == exp["validation_status"], (
                f"{scenario['id']}: expected status {exp['validation_status']}, "
                f"got {txn['validation_status']} (issues={txn.get('validation_issues')})"
            )

        if "total_amount" in exp:
            effective_total = txn.get("total_amount")
            if effective_total is None and txn.get("payments"):
                effective_total = sum(float(p.get("amount", 0)) for p in txn["payments"])
            assert effective_total is not None, f"{scenario['id']}: total_amount and payments were both empty"
            assert abs(float(effective_total) - float(exp["total_amount"])) <= 0.01, (
                f"{scenario['id']}: expected total {exp['total_amount']}, got {effective_total}"
            )

        if "payment_status" in exp:
            assert txn["payment_status"] == exp["payment_status"], (
                f"{scenario['id']}: expected payment_status {exp['payment_status']}, got {txn['payment_status']}"
            )

        if "min_items" in exp:
            assert len(txn.get("items", [])) >= exp["min_items"], (
                f"{scenario['id']}: expected >= {exp['min_items']} items, got {len(txn.get('items', []))}"
            )

        if stage_candidates:
            staged = body.get("staged_candidates", [])
            if exp.get("should_stage"):
                assert len(staged) >= 1, f"{scenario['id']}: expected candidate to be staged"
            else:
                assert len(staged) == 0, f"{scenario['id']}: expected no staged candidate, got {staged}"
