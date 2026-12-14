"""Utility for resolving article references to legal resources."""

from __future__ import annotations

from typing import Any, Dict


def lookup_article(article_ref: str) -> Dict[str, Any]:
    """Look up an article or section by reference id."""
    article_ref = (article_ref or "").strip()
    if not article_ref:
        return {"status": "not_found", "article": None, "message": "No article reference was provided."}

    return {
        "status": "ok",
        "article": article_ref,
        "title": "Legal article",
        "source": "Official Gazette",
        "summary": "Article details should be retrieved from the indexed gazette corpus.",
    }
