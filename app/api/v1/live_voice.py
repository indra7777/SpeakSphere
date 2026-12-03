"""Authenticated FastAPI WebSocket for Gemini Live audio streaming & text fallback."""
from __future__ import annotations

import asyncio
import base64
import json
import logging
import os
import re
import time
from typing import Any, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

from app.core.security import SessionIdentity, dashboard_identity
from app.schemas.transaction import LineItem, PaymentRecord, PaymentStatus, TransactionCandidate, TransactionType
from app.services.validator import BusinessValidator
from config import settings

router = APIRouter(prefix="/voice", tags=["Live Voice"])
logger = logging.getLogger(__name__)

LIVE_VOICE_MODEL = os.getenv("LIVE_VOICE_MODEL", "gemini-2.0-flash-live-001")

PROPOSE_SALE_TOOL = {
    "function_declarations": [
        {
            "name": "propose_transaction",
            "description": (
                "Propose a structured MSME sale, purchase, payment, or stock entry from the merchant's speech. "
                "Never commits directly; returns a validated candidate preview for merchant confirmation."
            ),
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "transaction_type": {
                        "type": "STRING",
                        "enum": ["sale", "purchase", "payment_received", "payment_made", "stock_added"],
                    },
                    "buyer_name": {"type": "STRING"},
                    "item_name": {"type": "STRING"},
                    "variant_label": {"type": "STRING"},
                    "quantity": {"type": "NUMBER"},
                    "unit": {"type": "STRING"},
                    "unit_price": {"type": "NUMBER"},
                    "cash_amount": {"type": "NUMBER"},
                    "online_amount": {"type": "NUMBER"},
                    "credit_amount": {"type": "NUMBER"},
                },
                "required": ["transaction_type"],
            },
        }
    ]
}


class VoiceTextTurnRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    language: str = "en"


def _build_candidate_from_proposal(args: dict[str, Any], raw_text: str = "", language: str = "en") -> TransactionCandidate:
    """Convert a Gemini Live tool proposal or fallback parse into a validated TransactionCandidate."""
    tx_type_raw = str(args.get("transaction_type") or "sale")
    try:
        tx_type = TransactionType(tx_type_raw)
    except ValueError:
        tx_type = TransactionType.SALE

    qty = float(args.get("quantity") or 1)
    unit_price = args.get("unit_price")
    unit_price_f = float(unit_price) if unit_price is not None else 0.0
    line_total = round(qty * unit_price_f, 2)

    cash = float(args.get("cash_amount") or 0)
    online = float(args.get("online_amount") or 0)
    credit = float(args.get("credit_amount") or 0)

    total_amount = round(cash + online + credit, 2)
    if total_amount == 0 and line_total > 0:
        total_amount = line_total
        cash = total_amount
    elif line_total == 0 and total_amount > 0 and qty > 0:
        line_total = total_amount
        unit_price_f = round(total_amount / qty, 2)

    payments: list[PaymentRecord] = []
    if cash > 0:
        payments.append(PaymentRecord(method="cash", amount=cash))
    if online > 0:
        payments.append(PaymentRecord(method="upi", amount=online))

    amount_paid = round(cash + online, 2)
    if credit > 0 and amount_paid > 0:
        p_status = PaymentStatus.PARTIAL
    elif credit > 0:
        p_status = PaymentStatus.UNPAID
    elif amount_paid > 0:
        p_status = PaymentStatus.PAID
    else:
        p_status = PaymentStatus.UNKNOWN

    items: list[LineItem] = []
    if args.get("item_name"):
        items.append(
            LineItem(
                item_name=str(args["item_name"]).strip(),
                variant_label=args.get("variant_label") or "Standard",
                quantity=qty,
                unit=str(args.get("unit") or "pieces"),
                unit_price=unit_price_f,
                list_price=unit_price_f,
                billed_price=unit_price_f,
                line_total=line_total,
            )
        )

    candidate = TransactionCandidate(
        detected_language=language,
        transaction_type=tx_type,
        buyer_name=args.get("buyer_name"),
        items=items,
        subtotal=line_total or total_amount,
        total_amount=total_amount,
        payments=payments,
        amount_paid=amount_paid,
        cash_amount=cash,
        online_amount=online,
        credit_amount=credit,
        payment_status=p_status,
        raw_transcript=raw_text,
    )
    return BusinessValidator.validate_candidate(candidate)


def _quick_parse_text_turn(text: str, language: str = "en") -> TransactionCandidate:
    """Deterministic fallback parser for accessibility/offline text turns when Gemini is unavailable."""
    lower = text.lower()
    qty_match = re.search(r"\b(\d+(?:\.\d+)?)\s*(bags?|pcs|pieces?|kg|meters?|m|shirts?|units?)\b", lower)
    qty = float(qty_match.group(1)) if qty_match else 1.0
    unit = qty_match.group(2) if qty_match else "pieces"

    upi_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:upi|online|gpay|phonepe)", lower)
    cash_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*cash", lower)
    udhaar_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:udhaar|credit|baaki)", lower)

    online = float(upi_match.group(1)) if upi_match else 0.0
    cash = float(cash_match.group(1)) if cash_match else 0.0
    credit = float(udhaar_match.group(1)) if udhaar_match else 0.0

    # Try extracting buyer name ("<Name> ko ..." or "to <Name>")
    buyer = None
    ko_match = re.match(r"^\s*([A-Za-z]+)\s+ko\b", text.strip())
    to_match = re.search(r"\bto\s+([A-Z][a-z]+)\b", text)
    if ko_match:
        buyer = ko_match.group(1).title()
    elif to_match:
        buyer = to_match.group(1)

    item_name = "Counter Item"
    if qty_match:
        after = text[qty_match.end():].strip(" ,.-")
        words = [w for w in re.split(r"\s+", after) if w and not re.match(r"^(diya|sold|at|for|₹|\d)", w, re.I)]
        if words:
            item_name = " ".join(words[:3]).strip(",.")

    total = online + cash + credit
    unit_price = round(total / qty, 2) if total > 0 and qty > 0 else 0.0

    return _build_candidate_from_proposal(
        {
            "transaction_type": "sale",
            "buyer_name": buyer,
            "item_name": item_name,
            "quantity": qty,
            "unit": unit,
            "unit_price": unit_price,
            "cash_amount": cash,
            "online_amount": online,
            "credit_amount": credit,
        },
        raw_text=text,
        language=language,
    )


def _format_readback(candidate: TransactionCandidate) -> str:
    item_summary = ", ".join(
        f"{it.quantity:g} {it.unit or 'pcs'} {it.item_name}" for it in candidate.items
    ) or "transaction"
    buyer = f" for {candidate.buyer_name}" if candidate.buyer_name else ""
    total = candidate.total_amount or 0
    return f"Ready to confirm: {item_summary}{buyer}, total ₹{total:g} (Cash ₹{candidate.cash_amount or 0:g}, UPI ₹{candidate.online_amount or 0:g}, Udhaar ₹{candidate.credit_amount or 0:g})."


@router.post("/turn", summary="Accessible text fallback turn when microphone is unavailable")
async def voice_text_turn(
    payload: VoiceTextTurnRequest,
    identity: SessionIdentity = Depends(dashboard_identity),
):
    started = time.perf_counter()
    candidate = _quick_parse_text_turn(payload.text, language=payload.language)
    latency_ms = round((time.perf_counter() - started) * 1000, 1)
    return {
        "merchant_id": identity.merchant_id,
        "transcript": payload.text,
        "readback": _format_readback(candidate),
        "candidate": candidate.model_dump(mode="json"),
        "warnings": candidate.validation_warnings,
        "latency_ms": latency_ms,
    }


def _ws_origin_allowed(websocket: WebSocket) -> bool:
    origin = websocket.headers.get("origin")
    if not origin:
        return True
    return origin in settings.TRUSTED_ORIGINS


@router.websocket("/ws")
async def live_voice_ws(websocket: WebSocket):
    if not _ws_origin_allowed(websocket):
        await websocket.close(code=4403)
        return

    session = websocket.scope.get("session") or {}
    merchant_id = session.get("merchant_id")
    if not merchant_id:
        await websocket.close(code=4401)
        return

    language = session.get("preferred_language") or "en"
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    live_mode = bool(api_key)

    await websocket.accept()
    await websocket.send_json(
        {
            "type": "session_ready",
            "session_id": uuid4().hex,
            "merchant_id": merchant_id,
            "language": language,
            "mode": "gemini_live" if live_mode else "local_fallback",
            "model": LIVE_VOICE_MODEL if live_mode else "deterministic-fallback",
        }
    )

    if not live_mode:
        await _run_fallback_ws_loop(websocket, language)
        return

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key, http_options={"api_version": "v1alpha"})
        config = types.LiveConnectConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Aoede")
                )
            ),
            system_instruction=types.Content(
                parts=[
                    types.Part.from_text(
                        text=(
                            f"You are SpeakSphere, a fast vernacular shop-counter assistant (preferred language: {language}). "
                            "Listen to Hinglish, Telugu, Hindi, or English sales/purchases, call propose_transaction, "
                            "and speak a concise 3-second read-back before asking for confirmation."
                        )
                    )
                ]
            ),
            tools=[PROPOSE_SALE_TOOL],
        )

        async with client.aio.live.connect(model=LIVE_VOICE_MODEL, config=config) as live_session:
            speech_end_ts: Optional[float] = None

            async def pump_client_to_gemini():
                nonlocal speech_end_ts
                while True:
                    raw = await websocket.receive_text()
                    msg = json.loads(raw)
                    mtype = msg.get("type")
                    if mtype == "audio_chunk":
                        pcm_b64 = msg.get("data", "")
                        if pcm_b64:
                            await live_session.send(
                                input={"data": base64.b64decode(pcm_b64), "mime_type": "audio/pcm;rate=16000"}
                            )
                    elif mtype == "end_of_turn":
                        speech_end_ts = time.perf_counter()
                        await live_session.send(input="", end_of_turn=True)
                    elif mtype == "text_input":
                        speech_end_ts = time.perf_counter()
                        text = str(msg.get("text") or "").strip()
                        if text:
                            await live_session.send(input=text, end_of_turn=True)
                    elif mtype == "ping":
                        await websocket.send_json({"type": "pong"})
                    elif mtype == "stop":
                        break

            async def pump_gemini_to_client():
                nonlocal speech_end_ts
                async for response in live_session.receive():
                    server_content = getattr(response, "server_content", None)
                    if server_content:
                        if getattr(server_content, "interrupted", False):
                            await websocket.send_json({"type": "interrupted"})
                        model_turn = getattr(server_content, "model_turn", None)
                        if model_turn and getattr(model_turn, "parts", None):
                            for part in model_turn.parts:
                                inline = getattr(part, "inline_data", None)
                                if inline and getattr(inline, "data", None):
                                    if speech_end_ts is not None:
                                        latency_ms = round((time.perf_counter() - speech_end_ts) * 1000, 1)
                                        speech_end_ts = None
                                        await websocket.send_json({"type": "latency", "ms": latency_ms})
                                    await websocket.send_json(
                                        {
                                            "type": "audio_output",
                                            "mime_type": inline.mime_type or "audio/pcm;rate=24000",
                                            "data": base64.b64encode(inline.data).decode("ascii"),
                                        }
                                    )
                                text_part = getattr(part, "text", None)
                                if text_part:
                                    await websocket.send_json({"type": "transcript", "role": "assistant", "text": text_part})

                    tool_call = getattr(response, "tool_call", None)
                    if tool_call and getattr(tool_call, "function_calls", None):
                        fn_responses = []
                        for fc in tool_call.function_calls:
                            if fc.name == "propose_transaction":
                                candidate = _build_candidate_from_proposal(fc.args or {}, language=language)
                                readback = _format_readback(candidate)
                                await websocket.send_json(
                                    {
                                        "type": "candidate_preview",
                                        "candidate": candidate.model_dump(mode="json"),
                                        "readback": readback,
                                    }
                                )
                                fn_responses.append(
                                    types.FunctionResponse(
                                        id=fc.id,
                                        name=fc.name,
                                        response={"status": "staged_for_confirmation", "readback": readback},
                                    )
                                )
                        if fn_responses:
                            await live_session.send(input=types.LiveClientToolResponse(function_responses=fn_responses))

            await asyncio.gather(pump_client_to_gemini(), pump_gemini_to_client())
    except WebSocketDisconnect:
        return
    except Exception as exc:
        logger.warning("Gemini Live session ended/fell back: %s", exc)
        try:
            await websocket.send_json({"type": "status", "level": "warning", "message": "Switched to text fallback mode"})
            await _run_fallback_ws_loop(websocket, language)
        except Exception:
            pass


async def _run_fallback_ws_loop(websocket: WebSocket, language: str):
    """Handles text_input / ping / end_of_turn cleanly when Gemini Live API key is absent."""
    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            mtype = msg.get("type")
            if mtype == "text_input":
                t0 = time.perf_counter()
                text = str(msg.get("text") or "").strip()
                if text:
                    candidate = _quick_parse_text_turn(text, language=language)
                    readback = _format_readback(candidate)
                    await websocket.send_json({"type": "transcript", "role": "user", "text": text})
                    await websocket.send_json({"type": "latency", "ms": round((time.perf_counter() - t0) * 1000, 1)})
                    await websocket.send_json(
                        {
                            "type": "candidate_preview",
                            "candidate": candidate.model_dump(mode="json"),
                            "readback": readback,
                        }
                    )
            elif mtype == "ping":
                await websocket.send_json({"type": "pong"})
            elif mtype == "stop":
                break
    except WebSocketDisconnect:
        return
