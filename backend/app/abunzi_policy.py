"""Deterministic Abunzi routing policy for Rwanda Legal AI.

This module is a workflow safeguard, not a substitute for case-specific legal
review. It applies the RWF 3,000,000 threshold only to identified property /
succession and individual-contract disputes, and separately flags non-civil-
status family matters. It deliberately asks for clarification when the value
basis is uncertain.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

ABUNZI_THRESHOLD_RWF = 3_000_000

# Official source checked against the Ministry of Justice's copy of Law No.
# 37/2016, Article 10, Official Gazette No. 37bis of 12/09/2016. The Ministry's
# 2020 amendment changes Article 6 (composition/term), not Article 10.
ABUNZI_POLICY_SOURCES: List[Dict[str, str]] = [
    {
        "title": "Law No. 37/2016 of 08/09/2016 determining the organisation, jurisdiction, competence and functioning of an Abunzi Committee",
        "article": "Article 10",
        "year": "2016",
        "source": "Official Gazette No. 37bis of 12/09/2016 — Ministry of Justice copy",
        "excerpt": (
            "The Abunzi Committee at the Cell level has jurisdiction over civil matters relating to: "
            "(1) movable and immovable assets and succession thereto where their value does not exceed "
            "Frw 3,000,000; (2) breach of contracts between individuals where the value does not exceed "
            "Frw 3,000,000; and (3) family issues other than those requiring a decision on civil status."
        ),
        "category": "dispute",
        "law_id": "rw_law_37_2016_abunzi",
    },
    {
        "title": "Law No. 37/2016 of 08/09/2016 determining the organisation, jurisdiction, competence and functioning of an Abunzi Committee",
        "article": "Article 11",
        "year": "2016",
        "source": "Official Gazette No. 37bis of 12/09/2016 — Ministry of Justice copy",
        "excerpt": (
            "Article 11 sets territorial rules for the competent Abunzi Committee and provides that disputes "
            "involving the State, its organs, or associations and companies with legal personality, whether "
            "public or private, may not be referred to an Abunzi Committee. Confirm all exclusions and the "
            "current law against an authoritative legal source before relying on this routing recommendation."
        ),
        "category": "dispute",
        "law_id": "rw_law_37_2016_abunzi",
    },
]

_AMOUNT_PATTERNS: List[Tuple[re.Pattern[str], str]] = [
    # English and Kinyarwanda: "2 million RWF", "2.5 million", "2 miliyoni".
    (re.compile(r"\b(?P<n>\d+(?:[.,]\d+)?)\s*(?:million|miliyoni|m)\s*(?:rwf|frw|rwandan\s+francs?)?\b", re.I), "million"),
    (re.compile(r"\bmiliyoni\s*(?P<n>\d+(?:[.,]\d+)?)\b", re.I), "million"),
    # Explicit currency: "RWF 2,000,000", "2,000,000 RWF", "Frw 950000".
    (re.compile(r"\b(?:rwf|frw|rwandan\s+francs?)\s*(?P<n>\d[\d,\.\s]*\d|\d+)\b", re.I), "currency"),
    (re.compile(r"\b(?P<n>\d[\d,\.\s]*\d|\d+)\s*(?:rwf|frw|rwandan\s+francs?)\b", re.I), "currency"),
]

_ASSET_DISPUTE_TERMS = (
    "dispute", "conflict", "disagreement", "claim", "sold", "sale", "transfer",
    "boundary", "evict", "remove me", "ownership", "take my land", "land grab", "breach",
    "broken contract", "failed to pay", "non-payment", "owes me", "refused to pay",
    "inheritance", "succession", "heirs disagree", "siblings disagree", "refuses",
    "refused", "contest", "challenge", "ubutaka", "izungura", "umurage",
    "amakimbirane", "kutumvikana", "kwambura", "kugurisha", "amasezerano",
)
_CONTRACT_TERMS = (
    "contract", "agreement", "breach", "paid", "pay me", "owe me", "owed", "debt",
    "supplier", "lease", "rent", "refund", "amasezerano", "umwenda", "kwishyura",
    "kutubahiriza amasezerano",
)
_ASSET_VALUE_TERMS = (
    "worth", "valued at", "value of", "market value", "current value", "estimated value",
    "the value is", "agaciro", "ifite agaciro", "gifite agaciro", "igenagaciro",
)
_SALE_PRICE_TERMS = (
    "paid", "paying", "sold for", "sale price", "purchase price", "i bought for",
    "paid for the land", "bought the land for", "yagurishije kuri", "naguze kuri",
)
_EXCLUDED_PARTY_TERMS = (
    "government", "ministry", "district government", "public institution", "state organ",
    "against the state", "against government", "company ltd", "company limited", "limited company",
    " plc", "incorporated", "ngo", "association", "registered company", "company with legal personality",
    "company", "corporation", "cooperative", "legal entity", "organisation", "organization",
)
_CIVIL_STATUS_TERMS = (
    "civil status", "civil registry", "birth certificate", "birth registration",
    "marriage registration", "correct my birth record", "change my civil status",
    "irangamimerere", "icyemezo cy'amavuko", "kwandikisha ivuka",
)
_FAMILY_DISPUTE_TERMS = (
    "family dispute", "family conflict", "divorce", "custody", "maintenance", "child support",
    "family property division", "marital property division", "umuryango", "gutandukana", "indezo",
)


def _numeric_amount(raw: str) -> Optional[int]:
    text = raw.strip().replace(" ", "")
    if not text:
        return None
    # Treat punctuation as grouping separators for currency amounts.
    digits = re.sub(r"[,\.]", "", text)
    return int(digits) if digits.isdigit() else None


def _extract_amount_mentions(question: str) -> List[Tuple[int, int, int]]:
    """Return (start, end, amount) mentions while avoiding overlapping matches."""
    hits: List[Tuple[int, int, int]] = []
    for pattern, kind in _AMOUNT_PATTERNS:
        for match in pattern.finditer(question):
            raw = match.group("n")
            if kind == "million":
                try:
                    amount = int(round(float(raw.replace(",", ".")) * 1_000_000))
                except ValueError:
                    continue
            else:
                amount = _numeric_amount(raw)
                if amount is None:
                    continue
            hits.append((match.start(), match.end(), amount))

    hits.sort(key=lambda item: (item[0], -(item[1] - item[0])))
    unique_hits: List[Tuple[int, int, int]] = []
    for hit in hits:
        if any(hit[0] < old[1] and old[0] < hit[1] for old in unique_hits):
            continue
        unique_hits.append(hit)
    return unique_hits


def _amount_nearest_to_value_cue(question: str, mentions: List[Tuple[int, int, int]], cues: Tuple[str, ...]) -> Optional[int]:
    """Choose the amount clearly tied to a valuation/claim cue, not a nearby sale price."""
    q = question.lower()
    cue_positions = []
    for cue in cues:
        offset = 0
        while True:
            pos = q.find(cue, offset)
            if pos < 0:
                break
            cue_positions.append((pos, pos + len(cue)))
            offset = pos + len(cue)
    if not cue_positions or not mentions:
        return None

    distances = []
    for start, end, amount in mentions:
        midpoint = (start + end) // 2
        distance = min(0 if start <= cue_end and end >= cue_start else min(abs(midpoint - cue_start), abs(midpoint - cue_end))
                       for cue_start, cue_end in cue_positions)
        distances.append((distance, amount))
    distances.sort()
    best_distance, best_amount = distances[0]
    # Require a nearby cue and a clear winner; otherwise ask instead of guessing.
    close_values = {amount for distance, amount in distances if distance <= best_distance + 8}
    if best_distance <= 60 and close_values == {best_amount}:
        return best_amount
    return None


def _extract_amounts(question: str) -> List[int]:
    """Return distinct amounts mentioned in a question."""
    return list(dict.fromkeys(amount for _, _, amount in _extract_amount_mentions(question)))


def assess_abunzi_policy(question: str, category: str) -> Dict[str, Any]:
    """Return status ROUTE, CLARIFY, or NONE with the reason and value basis."""
    q = question.lower()
    cat = (category or "general").lower()

    # These are cautious keyword safeguards. A detected exclusion means the AI
    # must not auto-route on the monetary threshold alone.
    if any(term in q for term in _EXCLUDED_PARTY_TERMS):
        return {"status": "NONE", "basis": None, "amount_rwf": None,
                "reason": "A State or legal-entity party may be involved; do not auto-route.",
                "clarifying_question": None}

    dispute_signal = any(term in q for term in _ASSET_DISPUTE_TERMS)
    asset_words = ("land", "plot", "property", "estate", "inheritance", "succession",
                   "ubutaka", "izungura", "umurage", "ikibanza", "umutungo")
    asset_case = (cat in {"land", "succession"} or any(term in q for term in asset_words)) and dispute_signal
    contract_case = any(term in q for term in _CONTRACT_TERMS) and (
        dispute_signal or any(term in q for term in ("breach", "broken", "failed to pay", "non-payment", "owe me"))
    )

    # Family matters form a separate category under Article 10, without the
    # monetary limit. Avoid routing a land-sale issue here merely because the
    # citizen mentions a spouse or children.
    explicit_family_matter = any(term in q for term in _FAMILY_DISPUTE_TERMS)
    if explicit_family_matter and not asset_case and not contract_case:
        if any(term in q for term in _CIVIL_STATUS_TERMS):
            return {"status": "NONE", "basis": None, "amount_rwf": None,
                    "reason": "The question may concern civil status, which is outside this family-matter rule.",
                    "clarifying_question": None}
        return {"status": "ROUTE", "basis": "family", "amount_rwf": None,
                "reason": "Article 10 separately lists family issues except matters requiring a civil-status decision.",
                "clarifying_question": None}

    if not asset_case and not contract_case:
        return {"status": "NONE", "basis": None, "amount_rwf": None,
                "reason": "No qualifying Abunzi dispute pattern was confidently identified.",
                "clarifying_question": None}

    mentions = _extract_amount_mentions(question)
    amounts = list(dict.fromkeys(amount for _, _, amount in mentions))
    if len(amounts) > 1:
        if asset_case:
            amount = _amount_nearest_to_value_cue(question, mentions, _ASSET_VALUE_TERMS)
        else:
            contract_value_cues = (
                "value of the contract", "contract value", "contract was for", "contract worth",
                "amount in dispute", "amount owed", "amount claimed", "owes me", "umwenda",
            )
            amount = _amount_nearest_to_value_cue(question, mentions, contract_value_cues)
        if amount is None:
            question_text = (
                "To check whether the Abunzi monetary threshold applies, which amount is the value of the "
                "property/estate in dispute or the total value of the individual-to-individual contract? "
                "You mentioned more than one amount, so I should not guess which amount the law uses."
            )
            return {"status": "CLARIFY", "basis": "asset" if asset_case else "contract",
                    "amount_rwf": None, "reason": "More than one amount was found and the relevant value is unclear.",
                    "clarifying_question": question_text}
        amounts = [amount]

    if not amounts:
        if asset_case:
            detail = "the approximate current value of the land, property, or estate in dispute"
        else:
            detail = "the approximate value of the individual-to-individual contract or amount actually in dispute"
        return {"status": "CLARIFY", "basis": "asset" if asset_case else "contract",
                "amount_rwf": None, "reason": "The relevant value was not found.",
                "clarifying_question": (
                    f"To check whether the Abunzi threshold applies, what is {detail} in Rwandan francs? "
                    "Also, is the other party a private individual, rather than the State or a company/organisation?"
                )}

    amount = amounts[0]
    if asset_case:
        # Sale price/payment does not necessarily prove the current value of the
        # disputed asset, so ask when no property valuation wording is present.
        has_value_basis = any(term in q for term in _ASSET_VALUE_TERMS)
        sale_price_only = any(term in q for term in _SALE_PRICE_TERMS) and not has_value_basis
        if not has_value_basis or sale_price_only:
            return {"status": "CLARIFY", "basis": "asset", "amount_rwf": None,
                    "reason": "The stated sum may be a sale price rather than the value of the disputed asset.",
                    "clarifying_question": (
                        "Is the amount you mentioned the approximate current value of the land/property/estate itself, "
                        "or only the price someone paid or offered? The Abunzi threshold for property matters is based "
                        "on the value of the asset in dispute, so I should not treat a sale price as conclusive."
                    )}

    if amount <= ABUNZI_THRESHOLD_RWF:
        return {"status": "ROUTE", "basis": "asset" if asset_case else "contract",
                "amount_rwf": amount,
                "reason": "The identified asset/contract value is at or below Frw 3,000,000.",
                "clarifying_question": None}

    return {"status": "NONE", "basis": "asset" if asset_case else "contract",
            "amount_rwf": amount,
            "reason": "The identified value is above the Frw 3,000,000 monetary threshold; the threshold alone does not justify routing to Abunzi.",
            "clarifying_question": None}


def get_abunzi_policy_sources() -> List[Dict[str, str]]:
    """Return fresh source dicts so a caller can safely add metadata fields."""
    return [dict(source) for source in ABUNZI_POLICY_SOURCES]


def make_abunzi_guidance(language: str, assessment: Dict[str, Any], source10_index: int, source11_index: int) -> str:
    """Trusted procedural paragraph to append before citation grounding."""
    basis = assessment.get("basis")
    amount = assessment.get("amount_rwf")
    if language == "kinyarwanda":
        if basis == "family":
            message = (
                "### Inzira ikwiye: Komite y’Abunzi\n"
                "Amategeko ateganya ko ibibazo bimwe by’umuryango bishobora kureberwa na Komite y’Abunzi, "
                "uretse ibibazo bisaba icyemezo ku irangamimerere. Menyesha Komite y’Abunzi yo ku rwego rw’Akagari "
                "ifite ububasha ku kibazo cyawe kugira ngo yemeze niba iki kibazo cyakirwa. Iyi ni intambwe yo kugufasha "
                "kumenya aho uhera, si icyemezo cya nyuma ku bubasha bw’urwego."
            )
        else:
            amount_text = f"Agaciro wavuze ni {amount:,} Frw" if isinstance(amount, int) else "Agaciro kagaragajwe"
            message = (
                "### Inzira ikwiye: Kuganira n’Abunzi mbere yo kuregera urukiko\n"
                f"{amount_text}, bityo ikibazo gishobora kuba mu byiciro by’ibibazo Komite y’Abunzi yo ku rwego rw’Akagari ifitiye ububasha. "
                "Jya ku biro by’Akagari aho ikibazo giherereye, usabe ko bakubwira niba ikibazo cyawe kiri mu bubasha bw’Abunzi. "
                "Iyi ni inama ibanza; Abunzi cyangwa umunyamategeko wemewe agomba kwemeza ububasha hashingiwe ku makuru yose "
                "n’ibidasanzwe biteganywa n’itegeko."
            )
    elif language == "french":
        if basis == "family":
            message = (
                "### Orientation procédurale : Comité d’Abunzi\n"
                "La loi inclut certaines affaires familiales dans la compétence des Abunzi, sauf celles nécessitant une décision "
                "sur l’état civil. Contactez le comité d’Abunzi compétent au niveau de la Cellule pour confirmer si votre affaire "
                "peut être reçue. Il s’agit d’une orientation préliminaire, pas d’une décision définitive sur la compétence."
            )
        else:
            amount_text = f"La valeur indiquée est de {amount:,} Frw" if isinstance(amount, int) else "La valeur indiquée"
            message = (
                "### Orientation procédurale : vérifier la médiation d’Abunzi avant le tribunal\n"
                f"{amount_text}; l’affaire peut donc relever des catégories monétaires attribuées au comité d’Abunzi de la Cellule. "
                "Contactez le comité de la Cellule compétente pour confirmer la recevabilité avant de saisir le tribunal. "
                "Cette orientation est préliminaire; le comité ou un avocat rwandais qualifié doit confirmer les faits complets "
                "et les exceptions légales."
            )
    else:
        if basis == "family":
            message = (
                "### Procedural route: Abunzi Committee\n"
                "The law includes certain family matters within Abunzi competence, except matters requiring a civil-status decision. "
                "Contact the competent Cell-level Abunzi Committee to confirm whether this case can be accepted. This is a "
                "preliminary route recommendation, not a final determination of jurisdiction."
            )
        else:
            amount_text = f"The stated value is Frw {amount:,}" if isinstance(amount, int) else "The stated value"
            message = (
                "### Procedural route: check Abunzi mediation before filing in court\n"
                f"{amount_text}, so the dispute may fall within the monetary categories assigned to the Cell-level Abunzi Committee. "
                "Contact the competent Cell-level Abunzi Committee to confirm whether it can receive the matter before filing in court. "
                "This is a preliminary routing recommendation, not a final jurisdiction decision; the committee or a qualified Rwandan "
                "advocate should confirm the full facts and statutory exclusions."
            )
    return f"{message}\n\nLegal basis: [SOURCE {source10_index}] [SOURCE {source11_index}]"
