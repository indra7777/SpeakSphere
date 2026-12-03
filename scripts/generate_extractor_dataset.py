#!/usr/bin/env python3
"""Generate a comprehensive multimodal (text, audio WAV, receipt PNG, invoice PDF)
test dataset for SpeakSphere's Multimodal Bill & Voice Extractor.
"""

from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

DATASET_DIR = Path(__file__).resolve().parent.parent / "tests" / "datasets" / "multimodal_extractor"
AUDIO_DIR = DATASET_DIR / "audio"
IMAGE_DIR = DATASET_DIR / "images"
PDF_DIR = DATASET_DIR / "pdfs"


def ensure_dirs() -> None:
    for d in (DATASET_DIR, AUDIO_DIR, IMAGE_DIR, PDF_DIR):
        d.mkdir(parents=True, exist_ok=True)


def generate_wav(text: str, out_wav: Path, rate: int = 175) -> None:
    """Synthesize spoken English audio using macOS `say` and convert to 16kHz mono WAV."""
    with tempfile.NamedTemporaryFile(suffix=".aiff", delete=False) as tmp:
        aiff_path = Path(tmp.name)
    try:
        subprocess.run(["say", "-r", str(rate), "-o", str(aiff_path), text], check=True)
        subprocess.run(
            [
                "afconvert",
                "-f",
                "WAVE",
                "-d",
                "LEI16@16000",
                "-c",
                "1",
                str(aiff_path),
                str(out_wav),
            ],
            check=True,
        )
    finally:
        if aiff_path.exists():
            aiff_path.unlink()


def generate_receipt_image(
    out_png: Path,
    title: str,
    subtitle: str,
    meta_lines: list[str],
    rows: list[tuple[str, str, str, str]],
    footer_lines: list[str],
) -> None:
    """Render a crisp synthetic Indian MSME bill/challan PNG image."""
    width, height = 820, 620
    img = Image.new("RGB", (width, height), color=(252, 252, 250))
    draw = ImageDraw.Draw(img)

    try:
        font_lg = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 26)
        font_md = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 18)
        font_sm = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 15)
    except OSError:
        font_lg = ImageFont.load_default()
        font_md = ImageFont.load_default()
        font_sm = ImageFont.load_default()

    # Border
    draw.rectangle([20, 20, width - 20, height - 20], outline=(30, 41, 59), width=2)

    y = 42
    draw.text((44, y), title, fill=(15, 23, 42), font=font_lg)
    y += 34
    draw.text((44, y), subtitle, fill=(71, 85, 105), font=font_sm)
    y += 30
    draw.line([(40, y), (width - 40, y)], fill=(148, 163, 184), width=1)
    y += 16

    for line in meta_lines:
        draw.text((44, y), line, fill=(30, 41, 59), font=font_md)
        y += 26

    y += 12
    draw.line([(40, y), (width - 40, y)], fill=(30, 41, 59), width=2)
    y += 12

    # Table Header
    cols = [44, 340, 460, 620]
    headers = ["Item Description", "Qty", "Rate (INR)", "Amount (INR)"]
    for x, h in zip(cols, headers):
        draw.text((x, y), h, fill=(15, 23, 42), font=font_md)
    y += 28
    draw.line([(40, y), (width - 40, y)], fill=(148, 163, 184), width=1)
    y += 12

    for item, qty, rate, amt in rows:
        for x, val in zip(cols, (item, qty, rate, amt)):
            draw.text((x, y), val, fill=(30, 41, 59), font=font_md)
        y += 30

    y += 10
    draw.line([(40, y), (width - 40, y)], fill=(30, 41, 59), width=2)
    y += 18

    for fl in footer_lines:
        draw.text((44, y), fl, fill=(15, 23, 42), font=font_md)
        y += 28

    img.save(out_png)


def generate_invoice_pdf(out_pdf: Path) -> None:
    """Generate a structured multi-item supplier invoice PDF."""
    c = canvas.Canvas(str(out_pdf), pagesize=A4)
    w, h = A4
    y = h - 60

    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, y, "LAKSHMI WHOLESALE DISTRIBUTORS")
    y -= 20
    c.setFont("Helvetica", 10)
    c.drawString(50, y, "GSTIN: 36AABCL1234F1Z2 | Begum Bazar, Hyderabad")
    y -= 25
    c.line(50, y, w - 50, y)
    y -= 25

    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "TAX INVOICE / PURCHASE BILL")
    y -= 20
    c.setFont("Helvetica", 11)
    c.drawString(50, y, "Invoice No: LWD-2026-0842")
    c.drawString(340, y, "Date: 2026-12-03")
    y -= 18
    c.drawString(50, y, "Supplier: Lakshmi Wholesale Distributors")
    y -= 18
    c.drawString(50, y, "Buyer: Sri Balaji Kirana & General Store")
    y -= 25
    c.line(50, y, w - 50, y)
    y -= 20

    c.setFont("Helvetica-Bold", 11)
    c.drawString(50, y, "Item")
    c.drawString(270, y, "Qty")
    c.drawString(350, y, "Unit Price")
    c.drawString(460, y, "Line Total")
    y -= 12
    c.line(50, y, w - 50, y)
    y -= 20

    items = [
        ("Sona Masoori Rice (25kg Bag)", "10 bags", "1350.00", "13500.00"),
        ("Toor Dal Premium (1kg Pack)", "30 kg", "145.00", "4350.00"),
        ("Sunflower Cooking Oil (1L)", "24 litres", "130.00", "3120.00"),
    ]
    c.setFont("Helvetica", 11)
    for name, qty, price, total in items:
        c.drawString(50, y, name)
        c.drawString(270, y, qty)
        c.drawString(350, y, f"INR {price}")
        c.drawString(460, y, f"INR {total}")
        y -= 22

    y -= 10
    c.line(50, y, w - 50, y)
    y -= 24
    c.setFont("Helvetica-Bold", 12)
    c.drawString(330, y, "Grand Total: INR 20,970.00")
    y -= 20
    c.setFont("Helvetica", 11)
    c.drawString(330, y, "Paid (Bank Transfer): INR 15,000.00")
    y -= 18
    c.drawString(330, y, "Balance Udhaar Due: INR 5,970.00")
    c.save()


def main() -> None:
    ensure_dirs()

    # 1. Audio WAV files
    audio_sale = AUDIO_DIR / "english_sale.wav"
    generate_wav(
        "Sold 12 Cotton Shirts to Ramesh Traders at 450 rupees each. Total 5400 rupees paid by UPI.",
        audio_sale,
    )

    audio_purchase = AUDIO_DIR / "purchase_split.wav"
    generate_wav(
        "Purchased 25 bags of Cement from Balaji Hardware at 380 rupees per bag. Paid 5000 cash and 4500 balance udhaar.",
        audio_purchase,
    )

    audio_payment = AUDIO_DIR / "payment_received.wav"
    generate_wav(
        "Received 3000 rupees cash from Anitha Textiles against previous udhaar balance.",
        audio_payment,
    )

    # 2. Receipt / Bill PNG images
    img_kirana = IMAGE_DIR / "kirana_sale_bill.png"
    generate_receipt_image(
        out_png=img_kirana,
        title="SRI SAI KIRANA STORES",
        subtitle="Cash / UPI Retail Bill | Kukatpally, Hyderabad",
        meta_lines=[
            "Bill No: SSK-1094        Date: 2026-12-03",
            "Customer: Kiran Kumar",
        ],
        rows=[
            ("Tata Salt (1kg)", "10 pkt", "25.00", "250.00"),
            ("Aashirvaad Atta (5kg)", "4 bag", "280.00", "1120.00"),
            ("Amul Ghee (500ml)", "2 pcs", "320.00", "640.00"),
        ],
        footer_lines=[
            "Grand Total: INR 2010.00",
            "Payment Status: PAID via UPI (INR 2010.00)",
        ],
    )

    img_textile = IMAGE_DIR / "textile_purchase_challan.png"
    generate_receipt_image(
        out_png=img_textile,
        title="SURAT FABRICS WHOLESALE",
        subtitle="Supplier Delivery Challan | Ring Road, Surat",
        meta_lines=[
            "Challan No: SFW-5512     Date: 2026-12-03",
            "Supplier: Surat Fabrics Wholesale",
        ],
        rows=[
            ("Banarasi Silk Saree", "15 pcs", "1200.00", "18000.00"),
            ("Cotton Printed Kurta", "20 pcs", "450.00", "9000.00"),
        ],
        footer_lines=[
            "Total Bill Amount: INR 27000.00",
            "Paid Cash: INR 10000.00 | Credit Udhaar: INR 17000.00",
        ],
    )

    # 3. PDF Invoice
    pdf_invoice = PDF_DIR / "supplier_invoice.pdf"
    generate_invoice_pdf(pdf_invoice)

    # 4. Scenarios manifest
    scenarios = [
        {
            "id": "text_hinglish_split_sale",
            "modality": "text",
            "language": "Hinglish",
            "description": "Hinglish sale with cash + udhaar split payment",
            "raw_text": "Ramesh ko 20 Cotton Shirts 500 ke hisaab se becha. 6000 cash diya, 4000 udhaar.",
            "expected": {
                "transaction_type": "sale",
                "validation_status": "ACCEPTED",
                "total_amount": 10000.0,
                "payment_status": "partial",
                "should_stage": True,
            },
        },
        {
            "id": "text_hindi_purchase_stock",
            "modality": "text",
            "language": "Hindi",
            "description": "Hindi purchase from supplier paid via UPI",
            "raw_text": "गुप्ता ट्रेडर्स से 50 किलो बासमती चावल 80 रुपये प्रति किलो के रेट से खरीदा, 4000 UPI से दिया।",
            "expected": {
                "transaction_type": "purchase",
                "validation_status": "ACCEPTED",
                "total_amount": 4000.0,
                "payment_status": "paid",
                "should_stage": True,
            },
        },
        {
            "id": "text_telugu_udhaar_payment",
            "modality": "text",
            "language": "Telugu",
            "description": "Telugu payment received against previous udhaar",
            "raw_text": "సురేష్ నుండి పాత ఉధార్ బాకీ కి 2500 రూపాయలు క్యాష్ వచ్చింది.",
            "expected": {
                "transaction_type": "payment_received",
                "validation_status": "ACCEPTED",
                "total_amount": 2500.0,
                "should_stage": True,
            },
        },
        {
            "id": "text_english_multi_item_sale",
            "modality": "text",
            "language": "English",
            "description": "English multi-item sale paid via UPI",
            "raw_text": "Sold 10 Silk Sarees at 1500 each and 5 Cotton Kurtas at 600 each to Priya Boutique. Paid 18000 via UPI.",
            "expected": {
                "transaction_type": "sale",
                "validation_status": "ACCEPTED",
                "total_amount": 18000.0,
                "min_items": 2,
                "payment_status": "paid",
                "should_stage": True,
            },
        },
        {
            "id": "text_stock_added",
            "modality": "text",
            "language": "English",
            "description": "Direct godown stock addition",
            "raw_text": "Added 100 packets Tata Salt at 22 per packet to godown stock.",
            "expected": {
                "transaction_type": "stock_added",
                "validation_status": "ACCEPTED",
                "should_stage": True,
            },
        },
        {
            "id": "text_needs_clarification",
            "modality": "text",
            "language": "Hinglish",
            "description": "Incomplete sale missing unit price / total amount",
            "raw_text": "Raju ko 15 shirts becha.",
            "expected": {
                "transaction_type": "sale",
                "validation_status": "NEEDS_REVIEW",
                "should_stage": True,
            },
        },
        {
            "id": "text_query_non_posting",
            "modality": "text",
            "language": "Hinglish",
            "description": "Ledger balance query (should not stage candidate)",
            "raw_text": "Ramesh ka kitna udhaar baaki hai?",
            "expected": {
                "transaction_type": "query",
                "should_stage": False,
            },
        },
        {
            "id": "text_unknown_chitchat",
            "modality": "text",
            "language": "Hinglish",
            "description": "Non-business greeting (should not stage candidate)",
            "raw_text": "Namaste bhaiya, kaise ho?",
            "expected": {
                "transaction_type": "unknown",
                "should_stage": False,
            },
        },
        {
            "id": "audio_english_sale_wav",
            "modality": "audio",
            "language": "English",
            "description": "Voice note WAV: sale of 12 Cotton Shirts @ 450 paid via UPI",
            "media_path": "audio/english_sale.wav",
            "mime_type": "audio/wav",
            "expected": {
                "transaction_type": "sale",
                "validation_status": "ACCEPTED",
                "total_amount": 5400.0,
                "should_stage": True,
            },
        },
        {
            "id": "audio_purchase_split_wav",
            "modality": "audio",
            "language": "English",
            "description": "Voice note WAV: purchase of 25 Cement bags @ 380 with cash + udhaar",
            "media_path": "audio/purchase_split.wav",
            "mime_type": "audio/wav",
            "expected": {
                "transaction_type": "purchase",
                "validation_status": "ACCEPTED",
                "total_amount": 9500.0,
                "payment_status": "partial",
                "should_stage": True,
            },
        },
        {
            "id": "audio_payment_received_wav",
            "modality": "audio",
            "language": "English",
            "description": "Voice note WAV: cash recovery of 3000 from Anitha Textiles",
            "media_path": "audio/payment_received.wav",
            "mime_type": "audio/wav",
            "expected": {
                "transaction_type": "payment_received",
                "validation_status": "ACCEPTED",
                "total_amount": 3000.0,
                "should_stage": True,
            },
        },
        {
            "id": "image_kirana_sale_bill_png",
            "modality": "image",
            "language": "English",
            "description": "Receipt PNG: Sri Sai Kirana Stores 3-item retail bill (INR 2010 UPI)",
            "media_path": "images/kirana_sale_bill.png",
            "mime_type": "image/png",
            "expected": {
                "transaction_type": "sale",
                "validation_status": "ACCEPTED",
                "total_amount": 2010.0,
                "min_items": 3,
                "should_stage": True,
            },
        },
        {
            "id": "image_textile_purchase_challan_png",
            "modality": "image",
            "language": "English",
            "description": "Challan PNG: Surat Fabrics Wholesale purchase (INR 27000 partial cash/udhaar)",
            "media_path": "images/textile_purchase_challan.png",
            "mime_type": "image/png",
            "expected": {
                "transaction_type": "purchase",
                "validation_status": "ACCEPTED",
                "total_amount": 27000.0,
                "min_items": 2,
                "payment_status": "partial",
                "should_stage": True,
            },
        },
        {
            "id": "pdf_supplier_invoice",
            "modality": "pdf",
            "language": "English",
            "description": "Invoice PDF: Lakshmi Wholesale Distributors 3-item purchase (INR 20970 partial)",
            "media_path": "pdfs/supplier_invoice.pdf",
            "mime_type": "application/pdf",
            "expected": {
                "transaction_type": "purchase",
                "validation_status": "ACCEPTED",
                "total_amount": 20970.0,
                "min_items": 3,
                "payment_status": "partial",
                "should_stage": True,
            },
        },
    ]

    manifest_path = DATASET_DIR / "scenarios.json"
    manifest_path.write_text(json.dumps({"scenarios": scenarios}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Generated {len(scenarios)} multimodal scenarios at {DATASET_DIR}")


if __name__ == "__main__":
    main()
