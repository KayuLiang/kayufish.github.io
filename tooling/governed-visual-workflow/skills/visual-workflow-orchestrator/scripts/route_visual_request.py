#!/usr/bin/env python3
"""Deterministically select the smallest delivery mode for a visual request."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

SCHEMA_VERSION = "visual-request-route-1.0.0"
OUTCOMES = {"frontend_change", "reference_first", "style_analysis", "static_visual", "unclear"}
EVIDENCE = {"explicit_constraints", "supplied_references", "existing_style", "approved_style_memory", "delegated_craft"}
BOOL_FIELDS = (
    "implementation_authorized", "target_exists", "functional_scope_known", "boundaries_known",
    "visual_direction_sufficient", "material_route_ambiguity", "full_governance_requested",
    "independent_assurance_required",
)


def result(route_name: str, next_skill: str | None, reasons: list[str], **extra: object) -> dict:
    payload = {
        "status": "NEXT_ACTION" if next_skill else "NEEDS_CLARIFICATION",
        "route": route_name,
        "next_skill": next_skill,
        "reason_codes": reasons,
    }
    payload.update(extra)
    return payload


def route(profile: dict) -> dict:
    errors: list[str] = []
    if profile.get("schema_version") != SCHEMA_VERSION:
        errors.append("UNSUPPORTED_SCHEMA_VERSION")
    if not isinstance(profile.get("request_id"), str) or not profile["request_id"].strip():
        errors.append("REQUEST_ID_REQUIRED")
    if profile.get("requested_outcome") not in OUTCOMES:
        errors.append("INVALID_REQUESTED_OUTCOME")
    for field in BOOL_FIELDS:
        if not isinstance(profile.get(field), bool):
            errors.append(f"{field.upper()}_MUST_BE_BOOLEAN")
    evidence = profile.get("direction_evidence")
    if not isinstance(evidence, list) or any(item not in EVIDENCE for item in evidence):
        errors.append("INVALID_DIRECTION_EVIDENCE")
    if errors:
        return {"status": "BLOCKED", "route": None, "next_skill": None, "reason_codes": errors}

    outcome = profile["requested_outcome"]
    if profile["material_route_ambiguity"] or outcome == "unclear":
        return result("clarify_once", None, ["DELIVERABLE_TYPE_AMBIGUOUS"], question="你希望我直接修改现有界面，还是先给你一版视觉参考再实现？")
    if outcome == "style_analysis":
        return result("analysis_only", "visual-intent-compiler", ["ANALYSIS_DELIVERABLE_REQUESTED"], skill_mode="analysis_only")
    if profile["full_governance_requested"] or profile["independent_assurance_required"]:
        reasons = []
        if profile["full_governance_requested"]:
            reasons.append("FULL_GOVERNANCE_REQUESTED")
        if profile["independent_assurance_required"]:
            reasons.append("INDEPENDENT_ASSURANCE_REQUIRED")
        return result("reference_then_implementation", "visual-intent-compiler", reasons, skill_mode="governed_reference_route")
    if outcome == "static_visual":
        if not profile["visual_direction_sufficient"]:
            return result("reference_then_implementation", "visual-intent-compiler", ["STATIC_VISUAL_DIRECTION_INSUFFICIENT"], skill_mode="governed_reference_route")
        return result("static_visual", "imagegen", ["FINAL_BITMAP_REQUESTED"], skill_mode="generate_final_artifact")
    if outcome == "reference_first":
        return result("reference_then_implementation", "visual-intent-compiler", ["REFERENCE_APPROVAL_REQUESTED"], skill_mode="governed_reference_route")

    if not profile["implementation_authorized"]:
        return result("clarify_once", None, ["IMPLEMENTATION_AUTHORITY_MISSING"], question="你希望我现在直接修改代码，还是只给出设计建议？")

    direct_requirements = {
        "target_exists": "TARGET_NOT_IDENTIFIED",
        "functional_scope_known": "FUNCTIONAL_SCOPE_INSUFFICIENT",
        "boundaries_known": "CHANGE_BOUNDARIES_INSUFFICIENT",
        "visual_direction_sufficient": "VISUAL_DIRECTION_INSUFFICIENT",
    }
    missing = [code for field, code in direct_requirements.items() if not profile[field]]
    if profile["visual_direction_sufficient"] and not evidence:
        missing.append("DIRECTION_EVIDENCE_MISSING")
    if missing:
        return result("reference_then_implementation", "visual-intent-compiler", missing, skill_mode="governed_reference_route")
    return result("direct_implementation", "frontend-design", ["DIRECT_ROUTE_SUFFICIENT"], skill_mode="direct_implementation")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("profile", type=Path)
    args = parser.parse_args()
    try:
        profile = json.loads(args.profile.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(json.dumps({"status": "BLOCKED", "reason_codes": ["PROFILE_READ_FAILED"], "detail": str(exc)}, ensure_ascii=False, indent=2))
        return 2
    routed = route(profile)
    print(json.dumps(routed, ensure_ascii=False, indent=2))
    return 0 if routed["status"] != "BLOCKED" else 2


if __name__ == "__main__":
    sys.exit(main())
