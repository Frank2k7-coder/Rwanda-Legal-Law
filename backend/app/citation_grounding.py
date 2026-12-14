"""
Citation fidelity — keep only Gazette sources the model actually used.

This cannot guarantee 95% legal correctness on unseen questions. It does
enforce that every remaining citation maps to retrieved Official Gazette
chunks, invented law numbers are stripped, and HIGH confidence is only
reported when citation fidelity is at least 0.95.
"""

from __future__ import annotations

import re
from typing import Dict, List, Tuple

SOURCE_TAG = re.compile(r"\[SOURCE\s*(\d+)\]", re.IGNORECASE)
LAW_NUMBER = re.compile(
    r"\b(?:Law|Loi|Itegeko)\s*N[°o]?\s*[\d/]+(?:\s*of\s*\d{4})?",
    re.IGNORECASE,
)
ARTICLE = re.compile(r"\b(?:Article|Art\.?)\s*\d+[A-Za-z]?\b", re.IGNORECASE)
STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "your", "you",
    "are", "was", "were", "have", "has", "not", "but", "any", "all",
    "legal", "law", "according", "source", "rwanda", "rwandan",
}


def _tokens(text: str) -> set:
    return {
        w for w in re.findall(r"[a-zA-ZÀ-ÿ']{4,}", (text or "").lower())
        if w not in STOPWORDS
    }


def _source_label(source: Dict) -> str:
    parts = [source.get("title") or "Legal Provision"]
    if source.get("article"):
        parts.append(source["article"])
    if source.get("year"):
        parts.append(f"({source['year']})")
    return ", ".join(parts[:2]) + (f" {parts[2]}" if len(parts) > 2 else "")


def detect_invented_law_numbers(text: str, sources: List[Dict]) -> List[str]:
    allowed = " ".join(
        f"{s.get('title','')} {s.get('article','')} {s.get('year','')}"
        for s in sources
    ).lower()
    invented = []
    for match in LAW_NUMBER.findall(text):
        compact = re.sub(r"\s+", " ", match).strip().lower()
        digits = re.sub(r"\D", "", match)
        if digits and digits not in re.sub(r"\D", "", allowed) and compact not in allowed:
            invented.append(match.strip())
    return invented


def lexical_support(answer: str, cited_sources: List[Dict]) -> float:
    if not cited_sources:
        return 0.0
    answer_tokens = _tokens(answer)
    if not answer_tokens:
        return 0.0
    scores = []
    for source in cited_sources:
        excerpt_tokens = _tokens(source.get("excerpt") or "")
        if not excerpt_tokens:
            scores.append(0.5)
            continue
        overlap = len(answer_tokens & excerpt_tokens) / max(len(excerpt_tokens), 1)
        scores.append(min(overlap * 8, 1.0))
    return round(sum(scores) / len(scores), 3)


def ground_answer(
    raw_response: str,
    sources: List[Dict],
) -> Tuple[str, List[Dict], Dict]:
    """
    Resolve [SOURCE n] tags, drop unused sources, penalize invented citations.

    Returns (resolved_text, cited_sources_only, grounding_report).
    """
    tags = [int(n) for n in SOURCE_TAG.findall(raw_response)]
    valid_idxs = [n for n in tags if 1 <= n <= len(sources)]
    invalid_count = len(tags) - len(valid_idxs)

    unresolved = 0

    def _replace(match: re.Match) -> str:
        nonlocal unresolved
        idx = int(match.group(1))
        if 1 <= idx <= len(sources):
            return f"**{_source_label(sources[idx - 1])}**"
        unresolved += 1
        return ""

    resolved = SOURCE_TAG.sub(_replace, raw_response)
    invented = detect_invented_law_numbers(resolved, sources)

    # Strip leftover invented law-number strings that were not retrieved.
    for bogus in invented:
        resolved = resolved.replace(bogus, "the retrieved Gazette provision")

    cited_unique = []
    seen = set()
    for idx in valid_idxs:
        key = sources[idx - 1].get("law_id") or sources[idx - 1].get("title") or str(idx)
        if key not in seen:
            seen.add(key)
            cited_unique.append(sources[idx - 1])

    citation_rate = len(valid_idxs) / max(len(tags), 1) if tags else 0.0
    support = lexical_support(resolved, cited_unique)
    invented_penalty = 0.0 if not invented else min(0.35, 0.12 * len(invented))
    unused_penalty = 0.08 if (sources and not cited_unique) else 0.0

    if not tags:
        # A legal memo with zero citations cannot be treated as Gazette-backed.
        fidelity = 0.35
    else:
        fidelity = max(
            0.0,
            min(
                1.0,
                citation_rate * 0.55
                + support * 0.35
                + (0.10 if invalid_count == 0 else 0.0)
                - invented_penalty
                - unused_penalty,
            ),
        )

    fidelity = round(fidelity, 3)
    band = "HIGH" if fidelity >= 0.95 else "MEDIUM" if fidelity >= 0.70 else "LOW"

    report = {
        "citation_fidelity": fidelity,
        "fidelity_band": band,
        "cited_count": len(cited_unique),
        "retrieved_count": len(sources),
        "unresolved_tags": unresolved + invalid_count,
        "invented_citations_removed": invented,
        "meets_95_target": fidelity >= 0.95,
        "issues": (
            ([] if tags else ["Answer contained no [SOURCE n] citations."])
            + ([f"Removed {len(invented)} unverified law number(s)."] if invented else [])
            + ([f"{invalid_count} citation tag(s) pointed at missing sources."] if invalid_count else [])
        ),
    }

    resolved = re.sub(r"[ \t]{2,}", " ", resolved)
    return resolved, cited_unique, report


def merge_confidence(retrieval_score: float, fidelity: float) -> Tuple[float, str]:
    """HIGH only when citation fidelity is at the 95% bar and retrieval agrees."""
    combined = round(retrieval_score * 0.35 + fidelity * 0.65, 3)
    if fidelity >= 0.95 and combined >= 0.85:
        band = "HIGH"
    elif combined >= 0.55 and fidelity >= 0.70:
        band = "MEDIUM"
    else:
        band = "LOW"
    return combined, band


STRICT_RETRY_ADDENDUM = """
RETRY — CITATION FIDELITY FAILED.
You previously wrote law numbers yourself or cited [SOURCE n] tags that do not exist.
Rewrite the memorandum. Every legal claim MUST use a [SOURCE n] tag from the retrieved list.
Do not write Law N°, article numbers, or years in raw text. If the provisions do not cover the question, say so and recommend a licensed advocate without inventing citations.
"""
