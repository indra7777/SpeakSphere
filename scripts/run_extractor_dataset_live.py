#!/usr/bin/env python3
"""Run the synthetic extractor dataset against the configured live Gemini model."""

from __future__ import annotations

import json
import os
from decimal import Decimal
from pathlib import Path
from typing import Any

from app.pipeline import PipelineService


DATASET_DIR = Path(__file__).resolve().parent.parent / "tests" / "datasets" / "multimodal_extractor"


def _check_scenario(scenario: dict[str, Any], candidate: Any) -> tuple[dict[str, Any], list[str]]:
    expected = scenario["expected"]
    actual = {
        "transaction_type": candidate.transaction_type.value,
        "validation_status": candidate.validation_status,
        "total_amount": candidate.total_amount,
        "amount_paid": candidate.amount_paid,
        "payment_status": candidate.payment_status.value,
        "item_count": len(candidate.items),
        "needs_clarification": candidate.needs_clarification,
        "detected_language": candidate.detected_language,
    }
    failures = []

    for field in ("transaction_type", "validation_status", "payment_status", "needs_clarification"):
        if field in expected and actual[field] != expected[field]:
            failures.append(f"{field}: expected {expected[field]!r}, got {actual[field]!r}")

    if "total_amount" in expected:
        amount = actual["total_amount"]
        if amount is None or abs(Decimal(str(amount)) - Decimal(str(expected["total_amount"]))) > Decimal("0.01"):
            failures.append(f"total_amount: expected {expected['total_amount']}, got {amount}")

    if "min_items" in expected and actual["item_count"] < expected["min_items"]:
        failures.append(f"item_count: expected at least {expected['min_items']}, got {actual['item_count']}")

    return actual, failures


def main() -> int:
    scenarios = json.loads((DATASET_DIR / "scenarios.json").read_text(encoding="utf-8"))["scenarios"]
    pipeline = PipelineService()
    results = []

    for scenario in scenarios:
        media_path = DATASET_DIR / scenario["media_path"] if scenario.get("media_path") else None
        try:
            result = pipeline.process_and_interpret(
                merchant_id=f"synthetic-live-{scenario['id']}",
                raw_text=scenario.get("raw_text"),
                media_path=media_path,
                mime_type=None,
                deduplicate=False,
            )
            if not result.extraction.transactions:
                results.append({
                    "id": scenario["id"],
                    "passed": False,
                    "error": "No transaction candidates returned",
                })
                continue

            actual, failures = _check_scenario(scenario, result.extraction.transactions[0])
            results.append({
                "id": scenario["id"],
                "passed": not failures,
                "actual": actual,
                "failures": failures,
            })
        except Exception as exc:
            message = str(exc)
            key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
            if key:
                message = message.replace(key, "[REDACTED]")
            results.append({
                "id": scenario["id"],
                "passed": False,
                "error": f"{type(exc).__name__}: {message}",
            })

    total = len(results)
    passed = sum(result["passed"] for result in results)
    print(json.dumps({
        "primary_model": pipeline.interpreter.model_name,
        "fallback_model": os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite"),
        "total": total,
        "passed": passed,
        "failed": total - passed,
        "results": results,
    }, ensure_ascii=False, indent=2))
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
