"""Search tools for legal documents and official gazette material."""

from __future__ import annotations

from typing import Any, Dict, List


def search_legal_documents(query: str, limit: int = 5) -> List[Dict[str, Any]]:
    """Return a lightweight set of candidate legal references.

    This is a placeholder implementation intended to be connected to the
    vector database or a more advanced retrieval service in production.
    """
    normalized = query.strip()
    if not normalized:
        return []

    return [
        {
            "title": "Land and Property Law",
            "article": "Article 12",
            "excerpt": "This legal document covers rights, registration, and land administration obligations.",
            "source": "Official Gazette",
            "category": "land",
        },
        {
            "title": "Succession and Inheritance Law",
            "article": "Article 27",
            "excerpt": "This legal document addresses inheritance rights and succession procedures.",
            "source": "Official Gazette",
            "category": "succession",
        },
    ][:limit]
