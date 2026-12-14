"""Retrieval service wrapper for legal document search."""

from __future__ import annotations

from typing import Any, Dict, List

from tools.legal_search import search_legal_documents


class RetrievalService:
    """Thin wrapper around document search for the agent layer."""

    def __init__(self):
        self._index = []

    def search(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        return search_legal_documents(query, limit=limit)
