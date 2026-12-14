"""Legal agent orchestration layer.

This module acts as a thin orchestration layer that coordinates retrieval,
article lookup, and answer synthesis for legal questions.
"""

from __future__ import annotations

from typing import Any, Dict, List

from tools.legal_search import search_legal_documents
from tools.article_lookup import lookup_article
from tools.citation_validator import validate_citation


class LegalAgent:
    """Simple legal reasoning agent built on retrieval + validation."""

    def __init__(self, llm_client: Any | None = None):
        self.llm_client = llm_client

    def answer(self, question: str, context: str | None = None) -> Dict[str, Any]:
        documents = search_legal_documents(question)
        article_hits = []

        for doc in documents[:5]:
            article_hint = doc.get("article") or doc.get("title") or "General legal reference"
            article_hits.append({
                "article": article_hint,
                "title": doc.get("title", "Legal document"),
                "excerpt": doc.get("excerpt", ""),
                "source": doc.get("source", ""),
            })

        validated = []
        for item in article_hits:
            validated.append(validate_citation(item))

        if context:
            answer_context = context
        else:
            answer_context = "\n\n".join(
                item.get("excerpt", "") for item in article_hits if item.get("excerpt")
            )

        response = {
            "question": question,
            "answer": "Based on the available legal sources, the query requires a review of the relevant legal articles and official gazette references.",
            "sources": article_hits,
            "validated_sources": validated,
            "retrieved_context": answer_context,
        }

        if self.llm_client is not None:
            try:
                response["answer"] = self.llm_client.invoke(question, answer_context)
            except Exception:
                pass

        return response

    def fetch_article(self, article_ref: str) -> Dict[str, Any]:
        return lookup_article(article_ref)
