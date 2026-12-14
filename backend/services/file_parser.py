"""
services/file_parser.py — Rwanda Legal AI · Document Parser
============================================================
Extracts plain-text content from uploaded files so the AI
can reason over them alongside the Official Gazette.

Supported formats:
  .pdf    — pdfplumber (table-aware, layout-preserving)
  .docx   — python-docx  (paragraphs + tables)
  .doc    — fallback text extraction
  .csv    — pandas (smart delimiter detection)
  .xlsx   — openpyxl (all sheets)
  .xls    — pandas
  .txt    — UTF-8 / latin-1 / chardet fallback
  .md     — treated as plain text

Usage:
  from services.file_parser import parse_uploaded_file, ParsedFile

  result = parse_uploaded_file(file_bytes, filename)
  # result.text       → the extracted plain text
  # result.summary    → one-line summary (rows × cols for tables, page count for PDFs)
  # result.file_type  → "pdf" | "docx" | "csv" | "xlsx" | "text"
  # result.error      → None on success, message string on failure
"""

from __future__ import annotations

import io
import csv
import traceback
from dataclasses import dataclass, field
from typing import Optional

MAX_TEXT_CHARS = 24_000   # ~6k tokens — enough context, not too long for 8B LLM


@dataclass
class ParsedFile:
    text:      str
    summary:   str
    file_type: str
    error:     Optional[str] = None
    truncated: bool = False


# ─────────────────────────────────────────────────────────────
# ROUTER
# ─────────────────────────────────────────────────────────────

def parse_uploaded_file(file_bytes: bytes, filename: str) -> ParsedFile:
    """
    Main entry point. Returns a ParsedFile regardless of whether
    parsing succeeded — error field is set on failure.
    """
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    try:
        if ext == "pdf":
            return _parse_pdf(file_bytes, filename)
        elif ext == "docx":
            return _parse_docx(file_bytes, filename)
        elif ext == "csv":
            return _parse_csv(file_bytes, filename)
        elif ext in ("xlsx", "xls"):
            return _parse_excel(file_bytes, filename, ext)
        elif ext in ("txt", "md"):
            return _parse_text(file_bytes, filename)
        else:
            return ParsedFile(
                text="", summary="", file_type=ext,
                error=f"Unsupported file type: .{ext}. Supported: PDF, DOCX, CSV, XLSX, TXT, MD",
            )
    except Exception as exc:
        traceback.print_exc()
        return ParsedFile(
            text="", summary="", file_type=ext,
            error=f"Could not parse '{filename}': {str(exc)}",
        )


# ─────────────────────────────────────────────────────────────
# PDF
# ─────────────────────────────────────────────────────────────

def _parse_pdf(file_bytes: bytes, filename: str) -> ParsedFile:
    import pdfplumber

    pages_text: list[str] = []
    total_pages = 0

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        total_pages = len(pdf.pages)
        for page in pdf.pages:
            # Extract text — pdfplumber handles columns + tables better than pypdf
            page_text = page.extract_text(x_tolerance=2, y_tolerance=3) or ""

            # Also extract any tables on this page
            tables = page.extract_tables()
            if tables:
                for table in tables:
                    for row in table:
                        clean_row = [str(c or "").strip() for c in row]
                        page_text += "\n" + " | ".join(clean_row)

            if page_text.strip():
                pages_text.append(page_text.strip())

    full_text = "\n\n".join(pages_text)
    truncated = len(full_text) > MAX_TEXT_CHARS
    if truncated:
        full_text = full_text[:MAX_TEXT_CHARS]

    return ParsedFile(
        text      = full_text,
        summary   = f"PDF document · {total_pages} page{'s' if total_pages != 1 else ''} · {filename}",
        file_type = "pdf",
        truncated = truncated,
    )


# ─────────────────────────────────────────────────────────────
# DOCX
# ─────────────────────────────────────────────────────────────

def _parse_docx(file_bytes: bytes, filename: str) -> ParsedFile:
    from docx import Document as DocxDocument

    doc = DocxDocument(io.BytesIO(file_bytes))
    parts: list[str] = []

    # Paragraphs
    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text.strip())

    # Tables
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells]
            if any(cells):
                parts.append(" | ".join(cells))

    full_text = "\n".join(parts)
    truncated = len(full_text) > MAX_TEXT_CHARS
    if truncated:
        full_text = full_text[:MAX_TEXT_CHARS]

    word_count = len(full_text.split())
    return ParsedFile(
        text      = full_text,
        summary   = f"Word document · ~{word_count:,} words · {filename}",
        file_type = "docx",
        truncated = truncated,
    )


# ─────────────────────────────────────────────────────────────
# CSV
# ─────────────────────────────────────────────────────────────

def _parse_csv(file_bytes: bytes, filename: str) -> ParsedFile:
    import pandas as pd
    import chardet

    # Detect encoding first
    detected = chardet.detect(file_bytes)
    encoding = detected.get("encoding") or "utf-8"

    try:
        # Try pandas with sniff — handles comma, semicolon, tab
        df = pd.read_csv(
            io.BytesIO(file_bytes),
            encoding   = encoding,
            sep        = None,       # auto-detect separator
            engine     = "python",
            on_bad_lines = "skip",
        )
    except Exception:
        # Last resort: manual csv
        text_content = file_bytes.decode(encoding, errors="replace")
        return ParsedFile(
            text      = text_content[:MAX_TEXT_CHARS],
            summary   = f"CSV file · {filename}",
            file_type = "csv",
            truncated = len(text_content) > MAX_TEXT_CHARS,
        )

    rows, cols = df.shape
    # Convert to readable table text
    # Header
    lines = ["Columns: " + " | ".join(str(c) for c in df.columns)]
    lines.append("─" * 60)
    # All rows (capped)
    for _, row in df.iterrows():
        lines.append(" | ".join(str(v) for v in row.values))

    full_text = "\n".join(lines)
    truncated = len(full_text) > MAX_TEXT_CHARS
    if truncated:
        full_text = full_text[:MAX_TEXT_CHARS]

    return ParsedFile(
        text      = full_text,
        summary   = f"CSV file · {rows:,} rows × {cols} columns · {filename}",
        file_type = "csv",
        truncated = truncated,
    )


# ─────────────────────────────────────────────────────────────
# EXCEL
# ─────────────────────────────────────────────────────────────

def _parse_excel(file_bytes: bytes, filename: str, ext: str) -> ParsedFile:
    import pandas as pd

    engine = "openpyxl" if ext == "xlsx" else "xlrd"
    xl = pd.ExcelFile(io.BytesIO(file_bytes), engine=engine)

    all_parts: list[str] = []
    total_rows = 0

    for sheet_name in xl.sheet_names:
        df = xl.parse(sheet_name)
        rows, cols = df.shape
        total_rows += rows

        all_parts.append(f"=== Sheet: {sheet_name} ({rows} rows × {cols} columns) ===")
        all_parts.append("Columns: " + " | ".join(str(c) for c in df.columns))

        for _, row in df.iterrows():
            all_parts.append(" | ".join(str(v) for v in row.values))

    full_text = "\n".join(all_parts)
    truncated = len(full_text) > MAX_TEXT_CHARS
    if truncated:
        full_text = full_text[:MAX_TEXT_CHARS]

    sheets_label = f"{len(xl.sheet_names)} sheet{'s' if len(xl.sheet_names) != 1 else ''}"
    return ParsedFile(
        text      = full_text,
        summary   = f"Excel workbook · {sheets_label} · {total_rows:,} total rows · {filename}",
        file_type = "xlsx",
        truncated = truncated,
    )


# ─────────────────────────────────────────────────────────────
# PLAIN TEXT / MARKDOWN
# ─────────────────────────────────────────────────────────────

def _parse_text(file_bytes: bytes, filename: str) -> ParsedFile:
    import chardet

    detected = chardet.detect(file_bytes)
    encoding = detected.get("encoding") or "utf-8"

    text = file_bytes.decode(encoding, errors="replace")
    truncated = len(text) > MAX_TEXT_CHARS
    if truncated:
        text = text[:MAX_TEXT_CHARS]

    word_count = len(text.split())
    ext = filename.rsplit(".", 1)[-1].lower()
    file_type = "markdown" if ext == "md" else "text"

    return ParsedFile(
        text      = text,
        summary   = f"{'Markdown' if file_type == 'markdown' else 'Text'} file · ~{word_count:,} words · {filename}",
        file_type = file_type,
        truncated = truncated,
    )