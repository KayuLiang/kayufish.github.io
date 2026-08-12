#!/usr/bin/env python3
"""Adversarial tests for the Visual Product Contract 4.0.0 integrity validator."""

from __future__ import annotations

import copy
import unittest

from validate_contract_integrity import (
    IntegrityValidator,
    approval_presentation_payload,
    canonical_digest,
    evidence_set_digest,
    reference_subject_payload,
    resolve_json_pointer,
    visual_contract_payload,
)


def digest(label: str) -> str:
    return canonical_digest({"fixture": label})


def pending_gate() -> dict:
    return {
        "status": "PENDING",
        "actor": None,
        "checked_at": None,
        "evidence_ids": [],
        "blocking_issue_ids": [],
        "decision_id": None,
        "audit_run_id": None,
        "review_record_id": None,
        "subject_version": None,
        "evidence_set_digest": None,
        "notes": None,
    }


def p0_rule(rule_id: str) -> dict:
    return {
        "id": rule_id,
        "priority": "p0",
        "strength": "hard",
        "effect": "block",
        "waiver": "never",
    }


def base_bundle() -> dict:
    return {
        "schema_version": "4.0.0",
        "sources": [
            {
                "id": "src-user",
                "authority": "user",
                "content_digest": digest("user-source"),
            }
        ],
        "constraint_stack": {
            "p0_invariants": [
                p0_rule("P0-TRUTH"),
                p0_rule("P0-ESSENTIAL-ACCESS"),
                p0_rule("P0-RIGHTS"),
                p0_rule("P0-PRODUCT-INTEGRITY"),
            ],
            "p1_project_mandates": [],
            "p2_approved_contract": [],
            "p3_reference_evidence": [],
            "p4_advisory_heuristics": [],
            "active_conflicts": [],
        },
        "intent_contract": None,
        "style_memory": None,
        "visual_contract": None,
        "implementation_contract": None,
        "workflow_gates": {
            gate_id: pending_gate()
            for gate_id in [
                "intent_sufficiency",
                "reference_review_a",
                "user_reference_approval",
                "implementation_review_b",
                "user_final_approval",
            ]
        },
        "review_history": [],
        "gate_history": [],
        "audit_runs": [],
        "approval_presentations": [],
    }


def add_reference_pass(bundle: dict) -> dict:
    prompt = {
        "id": "prompt-v1",
        "kind": "prompt",
        "content_digest": digest("prompt-v1"),
        "source": "generator",
    }
    candidate = {
        "id": "candidate-v1",
        "kind": "image",
        "content_digest": digest("candidate-v1"),
        "source": "generator",
    }
    run_id = "audit-ref-v1"
    review_id = "review-ref-v1"
    decision_id = "decision-ref-v1"
    evidence_pairs = [
        {"evidence_id": candidate["id"], "content_digest": candidate["content_digest"]}
    ]
    evidence_digest = evidence_set_digest(evidence_pairs)
    visual_spec = {
        "contract_version": "visual-v1",
        "acceptance_contract": {"reference_images": []},
    }
    freeze = {
        "status": "frozen",
        "audit_run_id": run_id,
        "governance_profile": "standard",
        "subject_version": "visual-v1",
        "contract_version": "visual-v1",
        "style_memory_version": "style-v1",
        "contract_payload_digest": canonical_digest(visual_contract_payload({"visual_contract": visual_spec})),
        "prompt_artifacts": [
            {"evidence_id": prompt["id"], "content_digest": prompt["content_digest"]}
        ],
        "candidate_artifacts": evidence_pairs,
        "audit_evidence_ids": [candidate["id"]],
        "evidence_set_digest": evidence_digest,
        "frozen_at": "2026-08-10T00:00:10Z",
        "audit_cycle": 0,
        "supersedes_subject_version": None,
        "correction_origin_review_id": None,
        "correction_issue_ids": [],
    }
    freeze["subject_digest"] = canonical_digest(reference_subject_payload(freeze))
    binding = {
        "subject_type": "visual_reference",
        "subject_version": "visual-v1",
        "contract_version": "visual-v1",
        "audit_run_id": run_id,
        "evidence_set_digest": evidence_digest,
        "artifacts": evidence_pairs,
    }
    coverage = [
        {
            "id": "coverage-image",
            "viewport_id": None,
            "state_id": None,
            "required_evidence_kinds": ["image"],
        }
    ]
    audit = {
        "id": run_id,
        "gate_id": "reference_review_a",
        "governance_profile": "standard",
        "mode": "embedded",
        "status": "decided",
        "subject_binding": binding,
        "started_at": "2026-08-10T00:00:00Z",
        "completed_at": "2026-08-10T00:01:00Z",
        "frozen_subject_digest": freeze["subject_digest"],
        "evidence_ids": [candidate["id"]],
        "evidence_set_digest": evidence_digest,
        "required_coverage": coverage,
        "review_record_id": review_id,
        "supersedes_audit_run_id": None,
        "correction_origin_review_id": None,
        "correction_issue_ids": [],
        "origin_issue_dispositions": [],
    }
    review = {
        "id": review_id,
        "reviewer_kind": "reference_reviewer_a",
        "reviewer_actor": "visual-reference-generator:embedded-gate-a",
        "audit_run_id": run_id,
        "subject_binding": copy.deepcopy(binding),
        "evidence_ids": [candidate["id"]],
        "issues": [],
        "result": "PASS",
        "supersedes_review_id": None,
        "correction_issue_ids": [],
    }
    decision = {
        "gate_id": "reference_review_a",
        "decision_id": decision_id,
        "audit_run_id": run_id,
        "review_record_id": review_id,
        "subject_version": "visual-v1",
        "status": "PASS",
        "actor": "visual-reference-generator:embedded-gate-a",
        "checked_at": "2026-08-10T00:01:00Z",
        "evidence_ids": [candidate["id"]],
        "evidence_set_digest": evidence_digest,
        "blocking_issue_ids": [],
        "notes": None,
    }
    bundle["style_memory"] = {"version": "style-v1"}
    bundle["visual_contract"] = {
        **visual_spec,
        "generation_evidence": {
            "prompt": prompt,
            "candidate_images": [candidate],
            "review_freeze": freeze,
        },
    }
    bundle["audit_runs"].append(audit)
    bundle["review_history"].append(review)
    bundle["gate_history"].append(decision)
    bundle["workflow_gates"]["reference_review_a"] = {
        key: decision[key]
        for key in [
            "status",
            "actor",
            "checked_at",
            "evidence_ids",
            "blocking_issue_ids",
            "decision_id",
            "audit_run_id",
            "review_record_id",
            "subject_version",
            "evidence_set_digest",
            "notes",
        ]
    }
    return bundle


def add_reference_presentation(bundle: dict) -> dict:
    bundle["lifecycle"] = {"stage": "reference_review"}
    bundle["intent_contract"] = {
        "delivery": {"completion_route": {"value": "frontend_implementation", "status": "confirmed", "locked": True}},
        "governance_profile": {"value": "standard", "status": "confirmed", "locked": True},
        "governance_minimum_profile": {"value": "standard", "status": "confirmed", "locked": True},
        "governance_factors": ["standard_default"],
    }
    facets = [
        "product_job",
        "visual_identity",
        "composition",
        "typography",
        "color",
        "imagery_material",
        "intervention_depth",
        "acceptance_rules",
    ]
    snapshot = []
    for facet_id in facets:
        pointer = "/visual_contract/contract_version"
        found, value = resolve_json_pointer(bundle, pointer)
        assert found
        snapshot.append(
            {
                "facet_id": facet_id,
                "label": facet_id.replace("_", " "),
                "source_paths": [pointer],
                "source_digest": canonical_digest([{"path": pointer, "value": value}]),
                "display_summary": f"Current {facet_id}",
                "approval_relevance": "binding",
            }
        )
    upstream = bundle["gate_history"][0]
    presentation = {
        "id": "approval-presentation-ref-v1",
        "gate_id": "user_reference_approval",
        "subject_type": "visual_reference",
        "subject_version": "visual-v1",
        "contract_version": "visual-v1",
        "governance_profile": "standard",
        "presented_at": "2026-08-10T00:02:00Z",
        "presentation_locator": "conversation://approval/ref-v1",
        "upstream_gate": {
            "gate_id": "reference_review_a",
            "decision_id": upstream["decision_id"],
            "audit_run_id": upstream["audit_run_id"],
            "review_record_id": upstream["review_record_id"],
            "result": upstream["status"],
            "evidence_set_digest": upstream["evidence_set_digest"],
        },
        "scope_snapshot": snapshot,
        "version_delta": {
            "baseline_presentation_id": None,
            "baseline_subject_version": None,
            "change_reason": "First reference approval presentation",
            "changed_items": [],
            "unchanged_binding_facet_ids": [],
        },
        "evidence_artifacts": copy.deepcopy(bundle["audit_runs"][0]["subject_binding"]["artifacts"]),
        "carried_notes": [],
        "known_limits": ["Static reference does not prove interaction"],
        "approval_effect": {
            "includes": ["Exact visual reference"],
            "excludes": ["Final frontend acceptance"],
            "unlocks": ["Frontend execution"],
            "on_approve": "The exact reference becomes the frontend target",
            "on_request_changes": "The reference returns to its owning stage",
        },
        "confirmation_token": "REF-ABC123",
        "decision_options": ["approve", "approve_with_notes", "request_changes_or_reject"],
        "decision_prompt": "Approve visual-v1 using REF-ABC123?",
    }
    presentation["presentation_digest"] = canonical_digest(approval_presentation_payload(presentation))
    bundle["approval_presentations"].append(presentation)
    return bundle


def add_user_reference_approval(bundle: dict, response: str = "Approve REF-ABC123") -> dict:
    presentation = bundle["approval_presentations"][-1]
    user_source = {
        "id": "user-reference-decision-v1",
        "kind": "user_statement",
        "authority": "user",
        "content_digest": digest(response),
        "observations": [response],
    }
    bundle["sources"].append(user_source)
    candidate = bundle["visual_contract"]["generation_evidence"]["candidate_images"][0]
    artifacts = [
        {"evidence_id": candidate["id"], "content_digest": candidate["content_digest"]},
        {"evidence_id": user_source["id"], "content_digest": user_source["content_digest"]},
    ]
    set_digest = evidence_set_digest(artifacts)
    audit_id = "audit-user-reference-v1"
    review_id = "user-reference-review-v1"
    decision_id = "decision-user-reference-v1"
    binding = {
        "subject_type": "user_reference_decision",
        "subject_version": "visual-v1",
        "contract_version": "visual-v1",
        "audit_run_id": audit_id,
        "evidence_set_digest": set_digest,
        "artifacts": copy.deepcopy(artifacts),
    }
    audit = {
        "id": audit_id,
        "gate_id": "user_reference_approval",
        "governance_profile": "standard",
        "mode": "user_decision",
        "status": "decided",
        "subject_binding": copy.deepcopy(binding),
        "started_at": "2026-08-10T00:03:00Z",
        "completed_at": "2026-08-10T00:03:01Z",
        "frozen_subject_digest": None,
        "evidence_ids": [candidate["id"], user_source["id"]],
        "evidence_set_digest": set_digest,
        "required_coverage": [],
        "review_record_id": review_id,
        "supersedes_audit_run_id": None,
        "correction_origin_review_id": None,
        "correction_issue_ids": [],
        "origin_issue_dispositions": [],
        "approval_presentation_id": presentation["id"],
        "approval_presentation_digest": presentation["presentation_digest"],
    }
    review = {
        "id": review_id,
        "reviewer_kind": "user_review",
        "reviewer_actor": "visual-reference-approval:user-decision",
        "audit_run_id": audit_id,
        "contract_version": "visual-v1",
        "subject_binding": copy.deepcopy(binding),
        "result": "PASS",
        "checked_at": "2026-08-10T00:03:01Z",
        "evidence_ids": [candidate["id"], user_source["id"]],
        "issues": [],
        "optional_improvements": [],
        "supersedes_review_id": None,
        "correction_issue_ids": [],
        "approval_presentation_id": presentation["id"],
        "approval_presentation_digest": presentation["presentation_digest"],
    }
    decision = {
        "decision_id": decision_id,
        "gate_id": "user_reference_approval",
        "audit_run_id": audit_id,
        "review_record_id": review_id,
        "subject_version": "visual-v1",
        "status": "PASS",
        "actor": "visual-reference-approval:user-decision",
        "checked_at": "2026-08-10T00:03:01Z",
        "evidence_ids": [candidate["id"], user_source["id"]],
        "blocking_issue_ids": [],
        "evidence_set_digest": set_digest,
        "notes": "Approved through the exact decision card",
        "approval_presentation_id": presentation["id"],
        "approval_presentation_digest": presentation["presentation_digest"],
    }
    bundle["audit_runs"].append(audit)
    bundle["review_history"].append(review)
    bundle["gate_history"].append(decision)
    bundle["workflow_gates"]["user_reference_approval"] = {
        key: decision[key]
        for key in [
            "status",
            "actor",
            "checked_at",
            "evidence_ids",
            "blocking_issue_ids",
            "decision_id",
            "audit_run_id",
            "review_record_id",
            "subject_version",
            "evidence_set_digest",
            "notes",
            "approval_presentation_id",
            "approval_presentation_digest",
        ]
    }
    bundle["lifecycle"] = {"stage": "reference_approved"}
    return bundle


def error_codes(bundle: dict, stage: str | None = None) -> set[str]:
    return {e["code"] for e in IntegrityValidator(bundle, required_stage=stage).validate()["errors"]}


def transfer_loss_bundle() -> dict:
    bundle = base_bundle()
    bundle["lifecycle"] = {"stage": "implementation_review"}
    bundle["constraint_stack"]["p2_approved_contract"].append(
        {
            "id": "P2-TYPOGRAPHY",
            "priority": "p2",
            "authority_source_id": "src-user",
            "approved_in_contract_version": "visual-v1",
        }
    )
    bundle["visual_contract"] = {"contract_version": "visual-v1", "typography": {"display_role": "Editorial display"}}
    executor_evidence = {
        "id": "executor-transfer-shot",
        "kind": "screenshot",
        "content_digest": digest("executor-transfer-shot"),
        "source": "browser",
    }
    reviewer_evidence = {
        "id": "reviewer-transfer-shot",
        "kind": "screenshot",
        "content_digest": digest("reviewer-transfer-shot"),
        "source": "reviewer",
        "audit_run_id": "audit-b-v1",
        "subject_version": "implementation-v1",
        "captured_at": "2026-08-10T01:01:00Z",
        "locator": "qa/reviewer-transfer-shot.png",
        "viewport_id": "desktop",
        "state_id": "default",
    }
    bundle["implementation_contract"] = {
        "contract_version": "implementation-v1",
        "transfer_fidelity_profile": {
            "value": "standard",
            "minimum": "standard",
            "factors": ["custom_font_metrics"],
            "locked": True,
        },
        "transfer_loss_policy": {
            "semantic_loss_allowed": False,
            "identity_loss_allowed": False,
            "undeclared_loss_fails_gate": True,
            "budget_exceedance_action": "correction_or_reapproval",
            "assessment_profile_id": "web-runtime-core-v1",
            "assessment_method": "Walk every contract-to-code mapping domain",
            "assessed_by": "visual-frontend-executor",
            "assessed_at": "2026-08-10T00:30:00Z",
        },
        "transfer_loss_register": [
            {
                "id": "TL-display-font",
                "category": "typography",
                "loss_kind": "substitution",
                "cause": "font_availability",
                "source_rule_ids": ["P2-TYPOGRAPHY"],
                "source_paths": ["/visual_contract/typography"],
                "expected_difference": "Small display-font metric drift",
                "invariants_to_preserve": ["Display hierarchy", "Approved line breaks"],
                "measurement": {
                    "method": "Normalized cap-height and line-break drift",
                    "precision": "direct_measurement",
                    "maximum_acceptable_score": 0.2,
                },
                "compensation_strategy": "Use a licensed metric-compatible face and tune size/leading",
                "implementation_owner": "type tokens",
                "planned_evidence_kinds": ["screenshot"],
                "required_coverage_ids": [],
                "status": "verified_within_budget",
                "observed_score": 0.1,
                "evidence_ids": [executor_evidence["id"]],
                "affects_semantics": False,
                "affects_identity": False,
                "requires_deviation": False,
                "deviation_id": None,
                "residual_risk": "Subpixel rasterization varies by platform",
            }
        ],
        "evidence_manifest": [executor_evidence, reviewer_evidence],
        "allowed_deviations": [],
    }
    return bundle


def transfer_loss_codes(bundle: dict) -> set[str]:
    validator = IntegrityValidator(bundle)
    validator.index_sources_rules_and_decisions()
    validator.index_evidence()
    validator.index_audit_records()
    validator.validate_transfer_losses()
    return {error["code"] for error in validator.errors}


def add_transfer_loss_gate_result(bundle: dict, *, result: str = "confirmed_within_budget", evidence_id: str = "reviewer-transfer-shot", score: float | None = 0.12) -> dict:
    bundle["review_history"].append(
        {
            "id": "review-b-v1",
            "reviewer_kind": "frontend_reviewer_b",
            "audit_run_id": "audit-b-v1",
            "evidence_ids": ["reviewer-transfer-shot"],
            "transfer_loss_results": [
                {
                    "loss_id": "TL-display-font",
                    "result": result,
                    "reviewer_observed_score": score,
                    "evidence_ids": [evidence_id],
                    "notes": "Independent font-metric and screenshot comparison",
                }
            ],
        }
    )
    bundle["workflow_gates"]["implementation_review_b"].update(
        {"status": "PASS", "review_record_id": "review-b-v1"}
    )
    return bundle


class IntegrityValidatorTests(unittest.TestCase):
    def test_empty_pending_bundle_is_semantically_valid(self) -> None:
        self.assertFalse(error_codes(base_bundle()))

    def test_transfer_loss_entry_is_valid_when_measured_and_bound(self) -> None:
        self.assertFalse(transfer_loss_codes(transfer_loss_bundle()))

    def test_transfer_loss_policy_proves_all_domain_assessment(self) -> None:
        bundle = transfer_loss_bundle()
        bundle["implementation_contract"]["transfer_loss_policy"]["assessment_profile_id"] = "unknown-profile"
        self.assertIn("TRANSFER_LOSS_ASSESSMENT", transfer_loss_codes(bundle))

    def test_transfer_fidelity_floor_is_derived_from_factors(self) -> None:
        bundle = transfer_loss_bundle()
        profile = bundle["implementation_contract"]["transfer_fidelity_profile"]
        profile.update(
            {"value": "compact", "minimum": "compact", "factors": ["custom_font_metrics"]}
        )
        codes = transfer_loss_codes(bundle)
        self.assertIn("TRANSFER_FIDELITY_FLOOR", codes)
        self.assertIn("TRANSFER_FIDELITY_DOWNGRADE", codes)

    def test_compact_escalates_after_three_material_losses(self) -> None:
        bundle = transfer_loss_bundle()
        bundle["implementation_contract"]["transfer_fidelity_profile"].update(
            {"value": "compact", "minimum": "compact", "factors": ["compact_default"]}
        )
        register = bundle["implementation_contract"]["transfer_loss_register"]
        original = register[0]
        for index in range(2, 5):
            clone = copy.deepcopy(original)
            clone["id"] = f"TL-display-font-{index}"
            register.append(clone)
        self.assertIn("TRANSFER_FIDELITY_ESCALATION", transfer_loss_codes(bundle))

    def test_forensic_requires_nonordinal_measurement_and_coverage(self) -> None:
        bundle = transfer_loss_bundle()
        profile = bundle["implementation_contract"]["transfer_fidelity_profile"]
        profile.update(
            {
                "value": "forensic",
                "minimum": "forensic",
                "factors": ["identity_critical_fidelity"],
            }
        )
        entry = bundle["implementation_contract"]["transfer_loss_register"][0]
        entry["measurement"]["precision"] = "ordinal_proxy"
        self.assertIn("TRANSFER_FIDELITY_FORENSIC", transfer_loss_codes(bundle))

    def test_forensic_result_evidence_must_cover_each_bound_cell(self) -> None:
        bundle = transfer_loss_bundle()
        profile = bundle["implementation_contract"]["transfer_fidelity_profile"]
        profile.update(
            {
                "value": "forensic",
                "minimum": "forensic",
                "factors": ["identity_critical_fidelity"],
            }
        )
        bundle["implementation_contract"]["review_freeze"] = {
            "required_coverage": [
                {
                    "id": "coverage-desktop-default",
                    "viewport_id": "desktop",
                    "state_id": "default",
                    "required_evidence_kinds": ["screenshot"],
                }
            ]
        }
        entry = bundle["implementation_contract"]["transfer_loss_register"][0]
        entry["required_coverage_ids"] = ["coverage-desktop-default"]
        bundle = add_transfer_loss_gate_result(bundle)
        self.assertFalse(transfer_loss_codes(bundle))
        reviewer_artifact = bundle["implementation_contract"]["evidence_manifest"][1]
        reviewer_artifact["state_id"] = "hover"
        self.assertIn("TRANSFER_LOSS_REVIEW_COVERAGE", transfer_loss_codes(bundle))

    def test_all_six_governance_and_fidelity_combinations_are_independent(self) -> None:
        for governance in ["standard", "strict"]:
            for fidelity, minimum, factors in [
                ("compact", "compact", ["compact_default"]),
                ("standard", "standard", ["custom_font_metrics"]),
                ("forensic", "forensic", ["identity_critical_fidelity"]),
            ]:
                with self.subTest(governance=governance, fidelity=fidelity):
                    bundle = transfer_loss_bundle()
                    bundle["intent_contract"] = {
                        "governance_profile": {"value": governance}
                    }
                    profile = bundle["implementation_contract"]["transfer_fidelity_profile"]
                    profile.update({"value": fidelity, "minimum": minimum, "factors": factors})
                    if fidelity in {"compact", "forensic"}:
                        bundle["implementation_contract"]["transfer_loss_register"] = []
                    self.assertFalse(transfer_loss_codes(bundle))

    def test_regulated_reproduction_couples_forensic_to_strict_governance(self) -> None:
        bundle = transfer_loss_bundle()
        bundle["intent_contract"] = {"governance_profile": {"value": "standard"}}
        bundle["implementation_contract"]["transfer_fidelity_profile"].update(
            {
                "value": "forensic",
                "minimum": "forensic",
                "factors": ["regulated_reproduction"],
            }
        )
        bundle["implementation_contract"]["transfer_loss_register"] = []
        self.assertIn("TRANSFER_GOVERNANCE_COUPLING", transfer_loss_codes(bundle))

    def test_frozen_transfer_loss_cannot_remain_planned(self) -> None:
        bundle = transfer_loss_bundle()
        entry = bundle["implementation_contract"]["transfer_loss_register"][0]
        entry["status"] = "planned"
        entry["observed_score"] = None
        entry["evidence_ids"] = []
        self.assertIn("TRANSFER_LOSS_UNRESOLVED", transfer_loss_codes(bundle))

    def test_semantic_or_identity_loss_cannot_pass_inside_budget(self) -> None:
        bundle = transfer_loss_bundle()
        bundle["implementation_contract"]["transfer_loss_register"][0]["affects_identity"] = True
        self.assertIn("TRANSFER_LOSS_INVARIANT", transfer_loss_codes(bundle))

    def test_transfer_loss_cannot_bind_a_missing_rule_or_self_path(self) -> None:
        bundle = transfer_loss_bundle()
        entry = bundle["implementation_contract"]["transfer_loss_register"][0]
        entry["source_rule_ids"] = ["P2-MISSING"]
        entry["source_paths"] = ["/implementation_contract/transfer_loss_register/0"]
        codes = transfer_loss_codes(bundle)
        self.assertIn("TRANSFER_LOSS_RULE", codes)
        self.assertIn("TRANSFER_LOSS_PATH", codes)

    def test_transfer_loss_does_not_authorize_an_unapproved_deviation(self) -> None:
        bundle = transfer_loss_bundle()
        entry = bundle["implementation_contract"]["transfer_loss_register"][0]
        entry["requires_deviation"] = True
        entry["deviation_id"] = "deviation-missing"
        self.assertIn("TRANSFER_LOSS_DEVIATION", transfer_loss_codes(bundle))

    def test_transfer_loss_status_must_match_its_budget(self) -> None:
        bundle = transfer_loss_bundle()
        entry = bundle["implementation_contract"]["transfer_loss_register"][0]
        entry["observed_score"] = 0.4
        self.assertIn("TRANSFER_LOSS_BUDGET", transfer_loss_codes(bundle))

    def test_gate_b_must_review_every_transfer_loss_with_reviewer_evidence(self) -> None:
        bundle = add_transfer_loss_gate_result(transfer_loss_bundle())
        self.assertFalse(transfer_loss_codes(bundle))
        bundle["review_history"][0]["transfer_loss_results"] = []
        self.assertIn("TRANSFER_LOSS_REVIEW", transfer_loss_codes(bundle))

    def test_executor_evidence_cannot_stand_in_for_transfer_loss_review(self) -> None:
        bundle = add_transfer_loss_gate_result(
            transfer_loss_bundle(), evidence_id="executor-transfer-shot"
        )
        bundle["review_history"][0]["evidence_ids"].append("executor-transfer-shot")
        self.assertIn("TRANSFER_LOSS_REVIEW_EVIDENCE", transfer_loss_codes(bundle))

    def test_passing_gate_rejects_nonpassing_transfer_loss_result(self) -> None:
        bundle = add_transfer_loss_gate_result(
            transfer_loss_bundle(), result="exceeds_budget", score=0.4
        )
        self.assertIn("TRANSFER_LOSS_GATE_RESULT", transfer_loss_codes(bundle))

    def test_active_stage_requires_confirmed_locked_completion_route(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "intent_ready"}
        self.assertIn("COMPLETION_ROUTE", error_codes(bundle))

    def test_frontend_stage_rejects_static_completion_route(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "implementing"}
        bundle["intent_contract"] = {
            "delivery": {
                "completion_route": {
                    "value": "static_artifact",
                    "status": "confirmed",
                    "locked": True,
                }
            }
        }
        self.assertIn("COMPLETION_ROUTE_STAGE", error_codes(bundle))

    def test_lite_is_rejected_for_frontend_route(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "intent_ready"}
        bundle["intent_contract"] = {
            "delivery": {"completion_route": {"value": "frontend_implementation", "status": "confirmed", "locked": True}},
            "governance_profile": {"value": "lite", "status": "confirmed", "locked": True},
            "governance_minimum_profile": {"value": "standard", "status": "confirmed", "locked": True},
            "governance_factors": ["standard_default"],
        }
        self.assertIn("GOVERNANCE_DOWNGRADE", error_codes(bundle))

    def test_lite_low_risk_static_profile_is_valid(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "intent_ready"}
        bundle["intent_contract"] = {
            "delivery": {"completion_route": {"value": "static_artifact", "status": "confirmed", "locked": True}},
            "governance_profile": {"value": "lite", "status": "confirmed", "locked": True},
            "governance_minimum_profile": {"value": "lite", "status": "confirmed", "locked": True},
            "governance_factors": ["low_risk_static"],
        }
        self.assertFalse({code for code in error_codes(bundle) if code.startswith("GOVERNANCE_")})

    def test_standard_frontend_profile_is_valid(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "intent_ready"}
        bundle["intent_contract"] = {
            "delivery": {"completion_route": {"value": "frontend_implementation", "status": "confirmed", "locked": True}},
            "governance_profile": {"value": "standard", "status": "confirmed", "locked": True},
            "governance_minimum_profile": {"value": "standard", "status": "confirmed", "locked": True},
            "governance_factors": ["standard_default", "interactive_behavior"],
        }
        self.assertFalse({code for code in error_codes(bundle) if code.startswith("GOVERNANCE_")})

    def test_strict_trigger_requires_strict_floor(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "intent_ready"}
        bundle["intent_contract"] = {
            "delivery": {"completion_route": {"value": "static_artifact", "status": "confirmed", "locked": True}},
            "governance_profile": {"value": "standard", "status": "confirmed", "locked": True},
            "governance_minimum_profile": {"value": "standard", "status": "confirmed", "locked": True},
            "governance_factors": ["independent_audit_requested"],
        }
        codes = error_codes(bundle)
        self.assertIn("GOVERNANCE_FLOOR", codes)
        self.assertIn("GOVERNANCE_DOWNGRADE", codes)

    def test_strict_gate_rejects_embedded_audit_mode(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["audit_runs"][0]["governance_profile"] = "strict"
        self.assertIn("GOVERNANCE_AUDIT_MODE", error_codes(bundle))

    def test_current_gate_cannot_be_reused_after_profile_escalation(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["lifecycle"] = {"stage": "reference_review"}
        bundle["intent_contract"] = {
            "delivery": {"completion_route": {"value": "static_artifact", "status": "confirmed", "locked": True}},
            "governance_profile": {"value": "strict", "status": "confirmed", "locked": True},
            "governance_minimum_profile": {"value": "strict", "status": "confirmed", "locked": True},
            "governance_factors": ["independent_audit_requested"],
        }
        self.assertIn("STALE_GOVERNANCE_PROFILE", error_codes(bundle))

    def test_revised_profile_requires_resolvable_authority(self) -> None:
        bundle = base_bundle()
        bundle["lifecycle"] = {"stage": "intent_ready"}
        bundle["intent_contract"] = {
            "delivery": {"completion_route": {"value": "static_artifact", "status": "confirmed", "locked": True}},
            "governance_profile": {
                "value": "standard",
                "status": "confirmed",
                "locked": True,
                "decision_version": 2,
                "authority_source_id": "missing-source",
            },
            "governance_minimum_profile": {"value": "lite", "status": "confirmed", "locked": True},
            "governance_factors": ["low_risk_static"],
        }
        self.assertIn("GOVERNANCE_REVISION_AUTHORITY", error_codes(bundle))

    def test_current_reference_pass_is_valid(self) -> None:
        self.assertFalse(error_codes(add_reference_pass(base_bundle())))

    def test_current_reference_approval_presentation_is_valid(self) -> None:
        bundle = add_reference_presentation(add_reference_pass(base_bundle()))
        self.assertFalse(error_codes(bundle, "user_reference_approval"))

    def test_approval_stage_requires_a_current_decision_card(self) -> None:
        bundle = add_reference_pass(base_bundle())
        self.assertIn("APPROVAL_PRESENTATION_REQUIRED", error_codes(bundle, "user_reference_approval"))

    def test_final_approval_stage_requires_a_current_decision_card(self) -> None:
        bundle = base_bundle()
        bundle["implementation_contract"] = {"contract_version": "implementation-v1"}
        self.assertIn("APPROVAL_PRESENTATION_REQUIRED", error_codes(bundle, "user_final_approval"))

    def test_approval_presentation_digest_is_recomputed(self) -> None:
        bundle = add_reference_presentation(add_reference_pass(base_bundle()))
        bundle["approval_presentations"][0]["decision_prompt"] = "Silently changed prompt"
        self.assertIn("APPROVAL_PRESENTATION_DIGEST", error_codes(bundle))

    def test_approval_facet_source_digest_is_recomputed(self) -> None:
        bundle = add_reference_presentation(add_reference_pass(base_bundle()))
        bundle["approval_presentations"][0]["scope_snapshot"][0]["source_digest"] = digest("forged-facet")
        bundle["approval_presentations"][0]["presentation_digest"] = canonical_digest(
            approval_presentation_payload(bundle["approval_presentations"][0])
        )
        self.assertIn("APPROVAL_FACET_DIGEST", error_codes(bundle))

    def test_approval_delta_must_use_immediately_previous_card(self) -> None:
        bundle = add_reference_presentation(add_reference_pass(base_bundle()))
        first = bundle["approval_presentations"][0]
        second = copy.deepcopy(first)
        second["id"] = "approval-presentation-ref-v1-second"
        second["presented_at"] = "2026-08-10T00:02:30Z"
        second["confirmation_token"] = "REF-DEF456"
        second["decision_prompt"] = "Approve visual-v1 using REF-DEF456?"
        second["version_delta"] = {
            "baseline_presentation_id": first["id"],
            "baseline_subject_version": first["subject_version"],
            "change_reason": "Re-presented after explanation",
            "changed_items": [],
            "unchanged_binding_facet_ids": [f["facet_id"] for f in first["scope_snapshot"]],
        }
        second["presentation_digest"] = canonical_digest(approval_presentation_payload(second))
        bundle["approval_presentations"].append(second)
        self.assertFalse(error_codes(bundle))
        second["version_delta"]["baseline_presentation_id"] = None
        second["presentation_digest"] = canonical_digest(approval_presentation_payload(second))
        self.assertIn("APPROVAL_BASELINE", error_codes(bundle))

    def test_unbound_ambiguous_yes_cannot_approve_a_card(self) -> None:
        bundle = add_user_reference_approval(
            add_reference_presentation(add_reference_pass(base_bundle())),
            response="yes",
        )
        self.assertIn("APPROVAL_CONFIRMATION_BINDING", error_codes(bundle))

    def test_clear_contextual_approval_can_bind_unique_current_card(self) -> None:
        bundle = add_reference_presentation(add_reference_pass(base_bundle()))
        presentation = bundle["approval_presentations"][-1]
        bundle = add_user_reference_approval(bundle, response="批准")
        user_source = next(source for source in bundle["sources"] if source.get("id") == "user-reference-decision-v1")
        user_source["inferences"] = [
            f"approval-binding:v1:{presentation['id']}:{presentation['presentation_digest']}"
        ]
        self.assertFalse(error_codes(bundle))

    def test_user_decision_must_bind_latest_card(self) -> None:
        bundle = add_reference_presentation(add_reference_pass(base_bundle()))
        first = bundle["approval_presentations"][0]
        second = copy.deepcopy(first)
        second["id"] = "approval-presentation-ref-v1-latest"
        second["presented_at"] = "2026-08-10T00:02:30Z"
        second["confirmation_token"] = "REF-XYZ789"
        second["decision_prompt"] = "Approve visual-v1 using REF-XYZ789?"
        second["version_delta"] = {
            "baseline_presentation_id": first["id"],
            "baseline_subject_version": first["subject_version"],
            "change_reason": "New decision surface",
            "changed_items": [],
            "unchanged_binding_facet_ids": [f["facet_id"] for f in first["scope_snapshot"]],
        }
        second["presentation_digest"] = canonical_digest(approval_presentation_payload(second))
        bundle["approval_presentations"].append(second)
        bundle = add_user_reference_approval(bundle, response="Approve REF-XYZ789")
        audit = bundle["audit_runs"][-1]
        review = bundle["review_history"][-1]
        decision = bundle["gate_history"][-1]
        for record in [audit, review, decision]:
            record["approval_presentation_id"] = first["id"]
            record["approval_presentation_digest"] = first["presentation_digest"]
        self.assertIn("STALE_APPROVAL_PRESENTATION", error_codes(bundle))

    def test_user_review_and_audit_must_bind_same_card(self) -> None:
        bundle = add_user_reference_approval(add_reference_presentation(add_reference_pass(base_bundle())))
        bundle["review_history"][-1]["approval_presentation_digest"] = digest("another-card")
        self.assertIn("APPROVAL_PRESENTATION_BINDING", error_codes(bundle))

    def test_user_gate_projection_includes_the_card_binding(self) -> None:
        bundle = add_user_reference_approval(add_reference_presentation(add_reference_pass(base_bundle())))
        bundle["workflow_gates"]["user_reference_approval"]["approval_presentation_id"] = "another-card"
        self.assertIn("GATE_PROJECTION", error_codes(bundle))

    def test_stale_gate_cannot_approve_new_contract_version(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["visual_contract"]["contract_version"] = "visual-v2"
        self.assertIn("STALE_GATE", error_codes(bundle))

    def test_binding_digest_must_match_artifact(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["review_history"][0]["subject_binding"]["artifacts"][0]["content_digest"] = digest("forged")
        self.assertIn("BINDING_DIGEST", error_codes(bundle))

    def test_passing_gate_requires_coverage(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["audit_runs"][0]["required_coverage"][0]["required_evidence_kinds"] = ["screenshot"]
        self.assertIn("COVERAGE_MATRIX", error_codes(bundle))

    def test_unauthorized_actor_is_rejected(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["review_history"][0]["reviewer_actor"] = "unknown:actor"
        bundle["gate_history"][0]["actor"] = "unknown:actor"
        bundle["workflow_gates"]["reference_review_a"]["actor"] = "unknown:actor"
        self.assertIn("REVIEW_ACTOR", error_codes(bundle))

    def test_p4_issue_cannot_be_major(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["constraint_stack"]["p4_advisory_heuristics"].append({"id": "P4-IMAGERY-CROP", "priority": "p4"})
        issue = {
            "id": "issue-p4",
            "audit_run_id": "audit-ref-v1",
            "subject_version": "visual-v1",
            "rule_id": "P4-IMAGERY-CROP",
            "severity": "major",
            "status": "open",
            "evidence_ids": ["candidate-v1"],
        }
        bundle["review_history"][0]["issues"] = [issue]
        bundle["review_history"][0]["result"] = "FAIL"
        bundle["gate_history"][0]["status"] = "FAIL"
        bundle["gate_history"][0]["blocking_issue_ids"] = ["issue-p4"]
        gate = bundle["workflow_gates"]["reference_review_a"]
        gate["status"] = "FAIL"
        gate["blocking_issue_ids"] = ["issue-p4"]
        self.assertIn("P4_SEVERITY", error_codes(bundle))

    def test_pass_with_material_issue_is_rejected(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["review_history"][0]["issues"] = [
            {
                "id": "issue-material",
                "audit_run_id": "audit-ref-v1",
                "subject_version": "visual-v1",
                "rule_id": "P0-TRUTH",
                "severity": "blocking",
                "status": "open",
                "evidence_ids": ["candidate-v1"],
            }
        ]
        self.assertIn("RESULT_DERIVATION", error_codes(bundle))

    def test_frozen_subject_digest_is_recomputed(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["visual_contract"]["generation_evidence"]["review_freeze"]["subject_digest"] = digest("forged-subject")
        self.assertIn("REFERENCE_SUBJECT_DIGEST", error_codes(bundle))

    def test_p2_requires_resolved_user_or_project_authority(self) -> None:
        bundle = base_bundle()
        bundle["constraint_stack"]["p2_approved_contract"].append(
            {
                "id": "P2-UNAUTHORIZED",
                "priority": "p2",
                "authority_source_id": None,
                "approved_in_contract_version": "intent-v1",
            }
        )
        self.assertIn("RULE_AUTHORITY", error_codes(bundle))

    def test_correction_cycle_requires_lineage(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["visual_contract"]["generation_evidence"]["review_freeze"]["audit_cycle"] = 1
        self.assertIn("CORRECTION_LINEAGE", error_codes(bundle))

    def test_workflow_gate_must_be_exact_history_projection(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["workflow_gates"]["reference_review_a"]["notes"] = "invented later"
        self.assertIn("GATE_PROJECTION", error_codes(bundle))

    def test_audit_and_freeze_digest_must_match(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["audit_runs"][0]["frozen_subject_digest"] = digest("another-subject")
        self.assertIn("AUDIT_FREEZE_DIGEST", error_codes(bundle))

    def test_one_audit_run_cannot_have_two_decisions(self) -> None:
        bundle = add_reference_pass(base_bundle())
        duplicate = copy.deepcopy(bundle["gate_history"][0])
        duplicate["decision_id"] = "decision-ref-v1-duplicate"
        bundle["gate_history"].append(duplicate)
        self.assertIn("AUDIT_DECISION", error_codes(bundle))

    def test_reviewer_evidence_must_follow_freeze(self) -> None:
        bundle = add_reference_pass(base_bundle())
        candidate = bundle["visual_contract"]["generation_evidence"]["candidate_images"][0]
        candidate.update(
            {
                "source": "reviewer",
                "audit_run_id": "audit-ref-v1",
                "subject_version": "visual-v1",
                "captured_at": "2026-08-10T00:00:05Z",
            }
        )
        self.assertIn("EVIDENCE_FRESHNESS", error_codes(bundle))

    def test_actor_and_audit_mode_must_agree(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["audit_runs"][0]["mode"] = "strict_audit"
        self.assertIn("REVIEW_MODE", error_codes(bundle))

    def test_same_version_visual_contract_mutation_is_detected(self) -> None:
        bundle = add_reference_pass(base_bundle())
        bundle["visual_contract"]["acceptance_contract"]["must_have"] = ["silently added rule"]
        self.assertIn("REFERENCE_CONTRACT_DIGEST", error_codes(bundle))

    def test_user_reference_failure_may_trigger_new_gate_a_audit(self) -> None:
        validator = IntegrityValidator(base_bundle())
        validator.audits = {
            "gate-a-v1": {
                "id": "gate-a-v1",
                "gate_id": "reference_review_a",
                "subject_binding": {"subject_version": "visual-v1"},
                "review_record_id": "gate-a-review-v1",
            },
            "user-ref-v1": {
                "id": "user-ref-v1",
                "gate_id": "user_reference_approval",
            },
        }
        validator.reviews = {
            "user-ref-review-v1": {
                "id": "user-ref-review-v1",
                "audit_run_id": "user-ref-v1",
                "result": "FAIL",
                "subject_binding": {"subject_version": "visual-v1"},
                "issues": [{"id": "user-change", "status": "open"}],
            }
        }
        current = {
            "id": "gate-a-v2",
            "gate_id": "reference_review_a",
            "status": "frozen",
            "supersedes_audit_run_id": "gate-a-v1",
            "correction_origin_review_id": "user-ref-review-v1",
            "correction_issue_ids": ["user-change"],
            "origin_issue_dispositions": [],
        }
        validator.validate_audit_lineage(current, "audit_runs.gate-a-v2")
        self.assertNotIn("AUDIT_LINEAGE", {e["code"] for e in validator.errors})

    def test_decided_correction_requires_every_origin_issue_disposition(self) -> None:
        validator = IntegrityValidator(base_bundle())
        validator.audits = {
            "gate-a-v1": {
                "id": "gate-a-v1",
                "gate_id": "reference_review_a",
                "subject_binding": {"subject_version": "visual-v1"},
                "review_record_id": "gate-a-review-v1",
            },
            "user-ref-v1": {
                "id": "user-ref-v1",
                "gate_id": "user_reference_approval",
            },
        }
        validator.reviews = {
            "user-ref-review-v1": {
                "id": "user-ref-review-v1",
                "audit_run_id": "user-ref-v1",
                "result": "FAIL",
                "subject_binding": {"subject_version": "visual-v1"},
                "issues": [
                    {"id": "issue-a", "status": "open"},
                    {"id": "issue-b", "status": "open"},
                ],
            },
            "gate-a-review-v2": {"id": "gate-a-review-v2", "issues": []},
        }
        current = {
            "id": "gate-a-v2",
            "gate_id": "reference_review_a",
            "status": "decided",
            "review_record_id": "gate-a-review-v2",
            "supersedes_audit_run_id": "gate-a-v1",
            "correction_origin_review_id": "user-ref-review-v1",
            "correction_issue_ids": ["issue-a"],
            "origin_issue_dispositions": [
                {
                    "origin_issue_id": "issue-a",
                    "status": "fixed",
                    "current_issue_id": None,
                    "authority_source_id": None,
                }
            ],
        }
        validator.validate_audit_lineage(current, "audit_runs.gate-a-v2")
        self.assertIn("ISSUE_DISPOSITION", {e["code"] for e in validator.errors})


if __name__ == "__main__":
    unittest.main()
