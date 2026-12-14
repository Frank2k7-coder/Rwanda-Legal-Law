"""Semantic lawyer matching through Supabase pgvector using local embeddings."""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

# Import local embeddings engine from vector_store
from services.vector_store import embeddings

logger = logging.getLogger(__name__)
load_dotenv()


def generate_embedding(text: str) -> List[float]:
    """
    Generate a 768-dim vector using local multilingual-e5-base.
    Appends 'query: ' prefix required for E5 search models.
    """
    if not text.strip():
        return []

    try:
        # Multilingual-E5 models require 'query: ' prefix for queries
        formatted_query = f"query: {text.strip()}"
        vector = embeddings.embed_query(formatted_query)
        return vector
    except Exception:
        logger.exception("Could not generate lawyer-match embedding.")
        return []


def _get_supabase_client() -> Any:
    """Create a Supabase client from backend credentials."""
    url = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
    key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_KEY")
        or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    )
    if not url or not key:
        logger.error("Supabase URL/key is not configured; cannot match lawyers.")
        return None

    try:
        from supabase import create_client

        return create_client(url, key)
    except Exception:
        logger.exception("Could not initialize the Supabase lawyer-match client.")
        return None


def _format_lawyer(row: Dict[str, Any]) -> Dict[str, Any]:
    score = row.get("match_score", row.get("similarity", 0.0)) or 0.0
    try:
        numeric_score = float(score)
    except (TypeError, ValueError):
        numeric_score = 0.0

    percentage = numeric_score * 100 if numeric_score <= 1 else numeric_score
    experience_years = row.get(
        "experience_years",
        row.get("years_experience", row.get("years_of_experience", 0)),
    )

    return {
        "id": row.get("id"),
        "name": row.get("name") or row.get("full_name") or "",
        "rba_number": row.get("rba_number") or "",
        "district": row.get("district") or "",
        "phone": row.get("phone") or row.get("whatsapp") or "",
        "specialties": row.get("specialties") or [],
        "experience_years": experience_years or 0,
        "years_experience": experience_years or 0,
        "rating": row.get("rating") or 0.0,
        "total_cases": row.get("total_cases") or 0,
        "match_score": numeric_score,
        "match_reasons": [f"Semantic Match Score: {percentage:.0f}%"],
    }


def find_matching_lawyers_semantic(
    case_description: str,
    district: Optional[str] = None,
    top_k: int = 3,
) -> List[Dict[str, Any]]:
    """Find lawyers whose CV embeddings match a case description."""
    if not case_description.strip() or top_k <= 0:
        return []

    query_embedding = generate_embedding(case_description)
    if not query_embedding:
        return []

    supabase = _get_supabase_client()
    if supabase is None:
        return []

    try:
        response = supabase.rpc(
            "match_lawyers_by_cv",
            {
                "query_embedding": query_embedding,
                "match_threshold": 0.25,
                "match_count": top_k,
                "filter_district": district,
            },
        ).execute()
        return [_format_lawyer(row) for row in (response.data or [])]
    except Exception:
        logger.exception("Supabase semantic lawyer matching failed.")
        return []