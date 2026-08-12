#!/usr/bin/env python3

from route_visual_request import SCHEMA_VERSION, route


def profile(**updates):
    value = {
        "schema_version": SCHEMA_VERSION,
        "request_id": "test-request",
        "requested_outcome": "frontend_change",
        "implementation_authorized": True,
        "target_exists": True,
        "functional_scope_known": True,
        "boundaries_known": True,
        "visual_direction_sufficient": True,
        "direction_evidence": ["explicit_constraints", "supplied_references"],
        "material_route_ambiguity": False,
        "full_governance_requested": False,
        "independent_assurance_required": False,
    }
    value.update(updates)
    return value


def expect(expected, **updates):
    actual = route(profile(**updates))
    assert actual["route"] == expected, actual
    return actual


def main():
    assert expect("direct_implementation")["next_skill"] == "frontend-design"
    assert expect("analysis_only", requested_outcome="style_analysis")["skill_mode"] == "analysis_only"
    assert expect("static_visual", requested_outcome="static_visual")["next_skill"] == "imagegen"
    assert expect("reference_then_implementation", requested_outcome="static_visual", visual_direction_sufficient=False)["reason_codes"] == ["STATIC_VISUAL_DIRECTION_INSUFFICIENT"]
    assert expect("reference_then_implementation", requested_outcome="static_visual", full_governance_requested=True)["reason_codes"] == ["FULL_GOVERNANCE_REQUESTED"]
    assert expect("reference_then_implementation", requested_outcome="reference_first")["next_skill"] == "visual-intent-compiler"
    assert expect("reference_then_implementation", visual_direction_sufficient=False)["reason_codes"] == ["VISUAL_DIRECTION_INSUFFICIENT"]
    assert expect("reference_then_implementation", independent_assurance_required=True)["reason_codes"] == ["INDEPENDENT_ASSURANCE_REQUIRED"]
    assert expect("clarify_once", material_route_ambiguity=True)["status"] == "NEEDS_CLARIFICATION"
    assert expect("clarify_once", implementation_authorized=False)["status"] == "NEEDS_CLARIFICATION"
    assert expect("reference_then_implementation", direction_evidence=[])["reason_codes"] == ["DIRECTION_EVIDENCE_MISSING"]
    invalid = route(profile(schema_version="wrong"))
    assert invalid["status"] == "BLOCKED"
    print("12 request-routing tests passed")


if __name__ == "__main__":
    main()
