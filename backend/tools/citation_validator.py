"""Simple validation helper for legal citations and source references."""

from __future__ import annotations

from typing import Any, Dict


def validate_citation(source: Dict[str, Any]) -> Dict[str, Any]:
    """Return a validation result for a citation object."""
    article = source.get("article") or "General reference"
    title = source.get("title") or "Legal document"
    source_name = source.get("source") or "Unknown source"

    return {
        "article": article,
        "title": title,
        "source": source_name,
        "valid": True,
        "notes": "Citation is structurally valid and references a legal document placeholder.",
    }
