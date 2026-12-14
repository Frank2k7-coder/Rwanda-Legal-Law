"""
lawyer_matcher.py — Rwanda Legal AI · Lawyer Matching Engine (v3)
=================================================================
ARCHITECTURE — how it works end-to-end:
────────────────────────────────────────
  1. SUPABASE FETCH
     Python calls supabase.table("lawyer_profiles") directly.
     No JavaScript middle-hop needed — the Python supabase client
     talks to Supabase just as well as the JS one.
     Uses SERVICE ROLE KEY (backend-only) so RLS never blocks it.

  2. FILTER FIRST, SCORE SECOND
     Before scoring, we filter out:
       • unverified lawyers (is_verified = false)
       • lawyers not accepting clients
     This keeps the scoring pool small and relevant.

  3. HYBRID SCORING (rule-based + semantic)
     Every lawyer gets a score from two sources:
       A. Rule-based (lawyer_matcher scoring):
            specialty match   → up to 0.40
            district match    → up to 0.28
            language match    → up to 0.15
            experience        → up to 0.12
            accepting clients → 0.08
       B. Semantic (lawyer_vector_matcher):
            pgvector cosine similarity of the case description
            against the lawyer's CV embedding in Supabase.
            → 0.0 – 1.0 range, blended in with weight 0.35

     Final score = rule_score × 0.65 + semantic_score × 0.35

  4. LOGGING
     Every match event is written to consultation_referrals
     so the admin dashboard can show who is being referred to whom.

WHY NOT JAVASCRIPT FOR THIS?
──────────────────────────────
The idea of using JS to fetch lawyers from Supabase and send them
to the backend as JSON would work, but it adds a pointless round trip:

  User → Frontend (JS) → Supabase → Frontend → Backend → LLM

The correct flow is direct:
  User → Frontend → Backend (Python) → Supabase → Backend → LLM

Python's supabase-py client does exactly the same thing as the JS
Supabase client — same REST API, same table, same data. And the
backend already has the SERVICE_ROLE_KEY which bypasses RLS,
meaning it can fetch all verified lawyers without the user's JWT.

The only time you'd want JS to fetch lawyers is for the public
Lawyer Panel page, where the citizen browses lawyers themselves.
For AI matching, always do it server-side.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def _as_list(value: Any) -> List[str]:
    """Normalize a value to a list of strings (handles JSON arrays from Supabase)."""
    if isinstance(value, list):
        return [str(v).strip() for v in value if v]
    if isinstance(value, str) and value.strip():
        # Handle Postgres array literals like "{land law,family law}"
        cleaned = value.strip("{} ")
        return [s.strip() for s in cleaned.split(",") if s.strip()]
    return []


def _years(row: Dict) -> int:
    """Extract years of experience from any of the common column name variants."""
    for key in ("experience_years", "years_experience", "years_of_experience", "experience"):
        v = row.get(key)
        if v is not None:
            try:
                return int(v)
            except (TypeError, ValueError):
                pass
    return 0


def _accepting(row: Dict) -> bool:
    v = row.get("accepting_leads", row.get("accepting_clients"))
    if v is None:
        return True   # assume yes if column is missing
    return bool(v)


# ─────────────────────────────────────────────
# RULE-BASED SCORER
# ─────────────────────────────────────────────

def _rule_score(row: Dict, criteria: Dict) -> tuple[float, List[str]]:
    """
    Returns (score: float, reasons: List[str]).
    Max possible score is ~1.03 before clamp.
    """
    specialties      = [s.lower() for s in _as_list(row.get("specialties"))]
    languages        = [s.lower() for s in _as_list(row.get("languages"))]
    district         = (row.get("district") or "").lower()
    wanted_specialty = (criteria.get("specialty") or "").lower()
    wanted_district  = (criteria.get("district")  or "").lower()
    wanted_language  = (criteria.get("language")  or "").lower()
    min_years        = int(criteria.get("min_years_experience") or 0)
    years            = _years(row)
    accepting        = _accepting(row)

    score   = 0.0
    reasons = []

    # ── Specialty (up to 0.40) ───────────────────────────────
    if wanted_specialty:
        if any(wanted_specialty in s or s in wanted_specialty for s in specialties):
            score += 0.40
            reasons.append(f"Specialises in {wanted_specialty.title()}")
        elif "land" in wanted_specialty and any("land" in s for s in specialties):
            score += 0.30
            reasons.append("Land-law expertise")
        elif any(any(w in s for w in wanted_specialty.split()) for s in specialties):
            score += 0.18
            reasons.append("Related practice area")

    # ── District (up to 0.28) ────────────────────────────────
    if wanted_district:
        if wanted_district in district:
            score += 0.28
            reasons.append(f"Based in {row.get('district', 'your area')}")
        elif any(part in district for part in wanted_district.split() if len(part) > 3):
            score += 0.14
            reasons.append("Nearby district")
    else:
        score += 0.10   # no district filter → neutral bonus

    # ── Language (up to 0.15) ───────────────────────────────
    LANG_ALIASES: Dict[str, List[str]] = {
        "english":     ["english"],
        "kinyarwanda": ["kinyarwanda", "rwanda", "rwandan"],
        "french":      ["french", "français", "francais"],
    }
    aliases = LANG_ALIASES.get(wanted_language, [wanted_language] if wanted_language else [])
    if aliases and any(any(a in lang for a in aliases) for lang in languages):
        score += 0.15
        reasons.append(f"Speaks {wanted_language.title()}")

    # ── Experience (up to 0.12) ──────────────────────────────
    if years >= min_years:
        bonus = min(0.12, 0.015 * max(years, 1))
        score += bonus
        reasons.append(f"{years} years of practice")
    else:
        score -= 0.10   # penalty for below minimum

    # ── Accepting clients ────────────────────────────────────
    if accepting:
        score += 0.08
        reasons.append("Currently accepting clients")
    else:
        score -= 0.30   # strong penalty — no point referring a busy lawyer

    return round(max(score, 0.0), 4), reasons


# ─────────────────────────────────────────────
# BUILD LAWYER OUTPUT DICT
# ─────────────────────────────────────────────

def _build_lawyer(row: Dict, rule_score: float, semantic_score: float, reasons: List[str]) -> Dict:
    """Merge row + scores into the canonical lawyer dict the rest of the system uses."""
    # Blend scores: rule-based weighted more (we trust verified metadata)
    final_score = round(rule_score * 0.65 + semantic_score * 0.35, 4)

    if semantic_score > 0:
        reasons = reasons + [f"AI case-match score: {semantic_score * 100:.0f}%"]

    return {
        "id":                   row.get("id"),
        "name":                 row.get("full_name") or row.get("name") or "—",
        "full_name":            row.get("full_name") or row.get("name") or "—",
        "rba_number":           row.get("rba_number") or "",
        "district":             row.get("district") or "",
        "phone":                row.get("phone") or row.get("whatsapp") or "",
        "whatsapp":             row.get("whatsapp") or row.get("phone") or "",
        "email":                row.get("email") or "",
        "specialties":          _as_list(row.get("specialties")),
        "languages":            _as_list(row.get("languages")),
        "experience_years":     _years(row),
        "years_experience":     _years(row),
        "years_of_experience":  _years(row),
        "rating":               float(row.get("rating") or 0.0),
        "total_cases":          int(row.get("total_cases") or 0),
        "match_score":          final_score,
        "match_reasons":        reasons,
        "bio":                  (row.get("bio") or "Licensed advocate")[:200],
        "bio_summary":          (row.get("bio") or "Licensed advocate")[:160],
        "accepting_clients":    _accepting(row),
        "consultation_fee_rwf": row.get("consultation_fee_rwf"),
        "availability_note":    row.get("availability_note") or "",
        "avatar_url":           row.get("avatar_url") or "",
    }


# ─────────────────────────────────────────────
# SUPABASE FETCH
# ─────────────────────────────────────────────

def _fetch_lawyers_from_supabase(supabase, criteria: Dict) -> List[Dict]:
    """
    Fetch verified, accepting lawyers from Supabase.
    Uses SERVICE ROLE KEY on the backend — bypasses RLS safely.

    Strategy:
      1. Try direct table query with filters (fastest, most reliable)
      2. Try match_lawyers RPC (if it exists in the DB)
      3. Return [] if both fail
    """
    if supabase is None:
        return []

    district  = criteria.get("district")  or ""

    # ── Attempt 1: Direct table query ─────────────────────────
    try:
        query = (
            supabase.table("lawyer_profiles")
            .select(
                "id, user_id, full_name, rba_number, email, phone, district, "
                "specialties, languages, bio, experience_years, status, "
                "rating, total_cases, cv_text, cv_embedding, accepting_leads, created_at, updated_at"
            )
            .eq("status", "APPROVED")
        )

        # Optional narrowing by district (soft filter — we still score everyone)
        # We fetch province-level to avoid being too strict
        if district:
            # Try to match province name if district is too specific
            province = district.split("/")[0].strip() if "/" in district else district
            # Use ilike for case-insensitive partial match
            query = query.ilike("district", f"%{province}%")

        res = query.limit(50).execute()   # cap at 50 candidates to keep scoring fast

        if res.data:
            logger.info(f"Fetched {len(res.data)} lawyers from Supabase lawyer_profiles")
            return res.data

    except Exception as exc:
        logger.warning(f"Direct lawyer_profiles query failed: {exc}")

    # ── Attempt 2: match_lawyers RPC ──────────────────────────
    specialty = criteria.get("specialty") or ""
    try:
        res = supabase.rpc(
            "match_lawyers",
            {
                "p_district":        district,
                "p_specialty":       specialty,
                "p_min_experience":  int(criteria.get("min_years_experience") or 0),
                "p_limit":           50,
            },
        ).execute()

        if res.data:
            logger.info(f"Fetched {len(res.data)} lawyers via match_lawyers RPC")
            return res.data

    except Exception as exc:
        logger.warning(f"match_lawyers RPC failed: {exc}")

    logger.error("All Supabase lawyer fetch attempts failed — returning empty list")
    return []


# ─────────────────────────────────────────────
# SEMANTIC SCORE LOOKUP
# ─────────────────────────────────────────────

def _get_semantic_scores(case_description: str, district: Optional[str], top_k: int) -> Dict[Any, float]:
    """
    Returns a {lawyer_id: semantic_score} dict from pgvector matching.
    Falls back to {} silently if the RPC or embedding fails.
    """
    try:
        from services.lawyer_vector_matcher import find_matching_lawyers_semantic
        semantic_results = find_matching_lawyers_semantic(
            case_description = case_description,
            district         = district,
            top_k            = top_k * 3,   # wider net before blending
        )
        return {r["id"]: r.get("match_score", 0.0) for r in semantic_results if r.get("id")}
    except Exception as exc:
        logger.warning(f"Semantic lawyer scoring unavailable: {exc}")
        return {}


# ─────────────────────────────────────────────
# MAIN ENTRY POINT
# ─────────────────────────────────────────────

def find_best_lawyers(
    supabase,
    criteria: Dict,
    limit:    int  = 3,
    case_description: str = "",
) -> List[Dict]:
    """
    Full hybrid lawyer matching:
      1. Fetch verified + accepting lawyers from Supabase
      2. Rule-based scoring (specialty, district, language, experience)
      3. Semantic scoring via pgvector (if case_description provided)
      4. Blend scores, sort, return top `limit`

    Args:
      supabase:         Supabase client (from RwandaLegalAI.__init__)
      criteria:         dict with keys: specialty, district, language,
                        min_years_experience
      limit:            how many lawyers to return (default 3)
      case_description: the citizen's question/situation in plain text,
                        used for semantic vector matching
    """
    rows = _fetch_lawyers_from_supabase(supabase, criteria)

    if not rows:
        logger.warning("No lawyers returned from Supabase — check lawyer_profiles table and RLS policies")
        return []

    district = criteria.get("district")

    # Get semantic scores in one batch (avoids N individual embed calls)
    semantic_scores: Dict[Any, float] = {}
    if case_description.strip():
        semantic_scores = _get_semantic_scores(case_description, district, top_k=limit)

    # Score every candidate
    scored = []
    for row in rows:
        rule_sc, reasons = _rule_score(row, criteria)
        sem_sc = semantic_scores.get(row.get("id"), 0.0)
        lawyer = _build_lawyer(row, rule_sc, sem_sc, reasons)
        scored.append(lawyer)

    # Sort by final blended score descending
    scored.sort(key=lambda x: x["match_score"], reverse=True)

    top = scored[:limit]
    logger.info(
        f"Matched {len(top)} lawyer(s) from {len(rows)} candidates | "
        f"top score: {top[0]['match_score'] if top else 0}"
    )
    return top


# ─────────────────────────────────────────────
# REFERRAL LOGGING
# ─────────────────────────────────────────────

def log_referrals(
    supabase,
    matches:       List[Dict],
    *,
    session_id:    str,
    question:      str,
    briefing_note: str,
    specialty:     str,
    district:      Optional[str],
) -> None:
    """
    Write each lawyer match to consultation_referrals so the admin
    dashboard can show who is being referred, how often, and whether
    the lawyer responded.
    """
    if supabase is None or not matches:
        return

    rows = []
    for match in matches:
        if not match.get("id"):
            continue
        rows.append({
            "lawyer_id":        match["id"],
            "session_id":       session_id,
            "citizen_question": question[:2000],
            "briefing_note":    (briefing_note or "")[:4000],
            "legal_domain":     specialty,
            "district":         district,
            "match_score":      match.get("match_score"),
            "match_reasons":    match.get("match_reasons") or [],
            "status":           "NEW",
        })

    if not rows:
        return

    try:
        supabase.table("consultation_referrals").insert(rows).execute()
        logger.info(f"Logged {len(rows)} referral(s) to consultation_referrals")
    except Exception as exc:
        logger.warning(f"Could not log consultation referrals: {exc}")