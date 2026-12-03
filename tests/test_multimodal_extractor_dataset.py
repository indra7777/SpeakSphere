import json
from decimal import Decimal
from io import BytesIO
from pathlib import Path
import wave
from types import SimpleNamespace

import pytest
from google.genai import types
from PIL import Image

from app.pipeline import PipelineService
from app.services.input_processor import InputProcessor
from app.services.interpreter import InterpreterService
from app.services.validator import BusinessValidator
from app.utils.media import detect_mime_type_from_bytes


DATASET_DIR = Path(__file__).parent / "datasets" / "multimodal_extractor"
SCENARIOS = json.loads((DATASET_DIR / "scenarios.json").read_text(encoding="utf-8"))["scenarios"]


def _candidate_for_scenario(scenario):
    expected = scenario["expected"]
    transaction_type = expected["transaction_type"]
    total = expected.get("total_amount")
    item_count = (
        expected.get("min_items", 1)
        if transaction_type in {"sale", "purchase", "stock_added", "stock_adjustment"}
        else 0
    )

    items = []
    for index in range(item_count):
        item = {
            "item_name": f"Dataset item {index + 1}",
            "quantity": 1,
            "unit": "pieces",
        }
        if total is not None:
            line_total = (Decimal(str(total)) / item_count).quantize(Decimal("0.01"))
            if index == item_count - 1:
                line_total = Decimal(str(total)) - sum(
                    (Decimal(str(item["line_total"])) for item in items),
                    Decimal("0"),
                )
            item.update(unit_price=float(line_total), line_total=float(line_total))
        items.append(item)

    candidate = {
        "schema_version": "1.1",
        "transaction_type": transaction_type,
        "items": items,
        "needs_clarification": expected.get(
            "needs_clarification",
            expected.get("validation_status") == "NEEDS_REVIEW",
        ),
    }
    if "payment_status" in expected:
        candidate["payment_status"] = expected["payment_status"]

    if total is not None:
        candidate["total_amount"] = total
        if transaction_type in {"sale", "purchase", "payment_received", "payment_made"}:
            paid = total / 2 if expected.get("payment_status") == "partial" else total
            candidate["payments"] = [{"method": "cash", "amount": paid}]
            candidate["amount_paid"] = paid
            if expected.get("payment_status") == "partial":
                candidate["credit_amount"] = total - paid

    return candidate


def _pipeline_for_scenario(scenario, captured_calls):
    candidate = _candidate_for_scenario(scenario)

    class FakeModels:
        def generate_content(self, *, model, contents, config):
            captured_calls.append({"model": model, "contents": contents, "config": config})
            return SimpleNamespace(text=json.dumps({"transactions": [candidate]}))

    pipeline = PipelineService.__new__(PipelineService)
    pipeline.input_processor = InputProcessor()
    pipeline.validator = BusinessValidator()
    interpreter = InterpreterService.__new__(InterpreterService)
    interpreter.model_name = "test-model"
    interpreter.demo = False
    interpreter.client = SimpleNamespace(models=FakeModels())
    pipeline.interpreter = interpreter
    return pipeline


@pytest.mark.parametrize("scenario", SCENARIOS, ids=lambda scenario: scenario["id"])
def test_dataset_scenario_runs_through_pipeline(scenario):
    captured_calls = []
    pipeline = _pipeline_for_scenario(scenario, captured_calls)
    modality = scenario["modality"]
    raw_text = scenario.get("raw_text")
    media_path = DATASET_DIR / scenario["media_path"] if "media_path" in scenario else None

    result = pipeline.process_and_interpret(
        merchant_id="dataset-test-merchant",
        raw_text=raw_text,
        media_path=media_path,
        mime_type=None,
        deduplicate=False,
    )

    assert len(captured_calls) == 1
    prompt = next(item for item in captured_calls[0]["contents"] if isinstance(item, str))
    if raw_text:
        assert raw_text in prompt
    assert result.input_metadata.media_type == {
        "text": "text",
        "audio": "voice",
        "image": "image",
        "pdf": "document",
    }[modality]
    assert len(result.extraction.transactions) == 1

    candidate = result.extraction.transactions[0]
    expected = scenario["expected"]
    assert candidate.transaction_type.value == expected["transaction_type"]
    if "validation_status" in expected:
        assert candidate.validation_status == expected["validation_status"]
    if "total_amount" in expected:
        assert candidate.total_amount == pytest.approx(expected["total_amount"])
    if "payment_status" in expected:
        assert candidate.payment_status.value == expected["payment_status"]
    if "min_items" in expected:
        assert len(candidate.items) >= expected["min_items"]
    if "needs_clarification" in expected:
        assert candidate.needs_clarification is expected["needs_clarification"]
    if expected.get("validation_status") == "NEEDS_REVIEW":
        assert candidate.needs_clarification

    parts = [
        item for item in captured_calls[0]["contents"] if isinstance(item, types.Part)
    ]
    if media_path is None:
        assert parts == []
    else:
        assert len(parts) == 1
        assert parts[0].inline_data.data == media_path.read_bytes()
        assert parts[0].inline_data.mime_type == scenario["mime_type"]


def test_dataset_media_files_match_declared_mime_types_and_are_readable():
    seen_modalities = set()
    for scenario in SCENARIOS:
        seen_modalities.add(scenario["modality"])
        if "media_path" not in scenario:
            continue

        media_path = DATASET_DIR / scenario["media_path"]
        media_bytes = media_path.read_bytes()
        assert detect_mime_type_from_bytes(media_bytes) == scenario["mime_type"]

        if scenario["modality"] == "audio":
            with wave.open(BytesIO(media_bytes), "rb") as audio:
                assert audio.getnchannels() == 1
                assert audio.getsampwidth() == 2
                assert audio.getframerate() == 16000
                assert audio.getnframes() > 0
        elif scenario["modality"] == "image":
            with Image.open(BytesIO(media_bytes)) as image:
                image.verify()
        else:
            assert media_bytes.startswith(b"%PDF-")
            assert media_bytes.rstrip().endswith(b"%%EOF")

    assert seen_modalities == {"text", "audio", "image", "pdf"}


def test_scenario_ids_are_unique_and_statuses_match_validator_contract():
    ids = [scenario["id"] for scenario in SCENARIOS]
    assert len(ids) == len(set(ids))
    for scenario in SCENARIOS:
        status = scenario["expected"].get("validation_status")
        assert status in {None, "ACCEPTED", "REJECTED", "NEEDS_REVIEW"}
