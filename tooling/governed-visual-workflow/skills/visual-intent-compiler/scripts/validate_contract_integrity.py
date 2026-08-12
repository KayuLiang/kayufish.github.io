#!/usr/bin/env python3
"""Deterministic cross-record validator for Visual Product Contract 4.0.0."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import urlparse


SCHEMA_VERSION = "4.0.0"
SHA256_RE = re.compile(r"^sha256:[a-f0-9]{64}$")
P0_IDS = {
    "P0-TRUTH",
    "P0-ESSENTIAL-ACCESS",
    "P0-RIGHTS",
    "P0-PRODUCT-INTEGRITY",
}
GATE_REVIEWER_KIND = {
    "intent_sufficiency": "automated_validation",
    "reference_review_a": "reference_reviewer_a",
    "user_reference_approval": "user_review",
    "implementation_review_b": "frontend_reviewer_b",
    "user_final_approval": "user_review",
}
GATE_ACTORS = {
    "intent_sufficiency": {"visual-intent-compiler:intent-sufficiency"},
    "reference_review_a": {
        "visual-reference-generator:embedded-gate-a",
        "visual-reference-reviewer-a:strict-audit",
    },
    "user_reference_approval": {"visual-reference-approval:user-decision"},
    "implementation_review_b": {
        "visual-frontend-executor:embedded-gate-b",
        "visual-frontend-reviewer-b:strict-audit",
    },
    "user_final_approval": {"visual-final-approval:user-decision"},
}
GATE_SUBJECT_TYPES = {
    "intent_sufficiency": "intent_contract",
    "reference_review_a": "visual_reference",
    "user_reference_approval": "user_reference_decision",
    "implementation_review_b": "frontend_implementation",
    "user_final_approval": "user_final_decision",
}
ACTOR_MODES = {
    "visual-intent-compiler:intent-sufficiency": "compiler",
    "visual-reference-generator:embedded-gate-a": "embedded",
    "visual-reference-reviewer-a:strict-audit": "strict_audit",
    "visual-reference-approval:user-decision": "user_decision",
    "visual-frontend-executor:embedded-gate-b": "embedded",
    "visual-frontend-reviewer-b:strict-audit": "strict_audit",
    "visual-final-approval:user-decision": "user_decision",
}
GOVERNANCE_RANK = {"lite": 0, "standard": 1, "strict": 2}
STRICT_GOVERNANCE_FACTORS = {
    "independent_audit_requested",
    "p0_p2_separation_required",
    "rights_or_safety_risk",
    "regulated_or_high_impact",
    "self_audit_unreliable",
    "external_assurance_required",
}
STANDARD_GOVERNANCE_FACTORS = {
    "standard_default",
    "multi_viewport_or_state",
    "interactive_behavior",
}
APPROVAL_FACETS = {
    "user_reference_approval": {
        "product_job",
        "visual_identity",
        "composition",
        "typography",
        "color",
        "imagery_material",
        "intervention_depth",
        "acceptance_rules",
    },
    "user_final_approval": {
        "product_job",
        "implementation_route",
        "approved_reference",
        "implemented_scope",
        "interaction_states",
        "responsive_behavior",
        "accessibility",
        "deviations_risks",
    },
}
TRANSFER_FIDELITY_RANK = {"compact": 0, "standard": 1, "forensic": 2}
TRANSFER_STANDARD_FACTORS = {
    "multi_viewport_or_recomposition",
    "custom_font_metrics",
    "material_or_imagery_translation",
    "motion_or_state_expansion",
    "accessibility_adaptation",
    "cross_browser_variance",
    "performance_fallback",
    "multiple_material_losses",
}
TRANSFER_FORENSIC_FACTORS = {
    "identity_critical_fidelity",
    "cross_platform_reproduction",
    "regulated_reproduction",
    "forensic_measurement_requested",
    "high_density_state_matrix",
    "rights_driven_asset_substitution",
    "uncertain_measurement",
}


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")


def canonical_digest(value: Any) -> str:
    return "sha256:" + hashlib.sha256(canonical_bytes(value)).hexdigest()


def approval_presentation_payload(presentation: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in presentation.items() if key != "presentation_digest"}


def resolve_json_pointer(document: Any, pointer: str) -> tuple[bool, Any]:
    if pointer == "":
        return True, document
    if not isinstance(pointer, str) or not pointer.startswith("/"):
        return False, None
    current = document
    for raw_part in pointer[1:].split("/"):
        part = raw_part.replace("~1", "/").replace("~0", "~")
        if isinstance(current, dict) and part in current:
            current = current[part]
        elif isinstance(current, list) and part.isdigit() and int(part) < len(current):
            current = current[int(part)]
        else:
            return False, None
    return True, current


def normalized_pairs(pairs: Iterable[dict[str, Any]]) -> list[dict[str, str]]:
    return sorted(
        ({"evidence_id": str(p["evidence_id"]), "content_digest": str(p["content_digest"])} for p in pairs),
        key=lambda p: p["evidence_id"],
    )


def evidence_set_digest(pairs: Iterable[dict[str, Any]]) -> str:
    return canonical_digest(normalized_pairs(pairs))


def reference_subject_payload(freeze: dict[str, Any]) -> dict[str, Any]:
    return {
        "subject_type": "visual_reference",
        "governance_profile": freeze.get("governance_profile"),
        "subject_version": freeze.get("subject_version"),
        "contract_version": freeze.get("contract_version"),
        "style_memory_version": freeze.get("style_memory_version"),
        "contract_payload_digest": freeze.get("contract_payload_digest"),
        "prompt_artifacts": normalized_pairs(freeze.get("prompt_artifacts", [])),
        "candidate_artifacts": normalized_pairs(freeze.get("candidate_artifacts", [])),
    }


def visual_contract_payload(bundle: dict[str, Any]) -> dict[str, Any]:
    visual = bundle.get("visual_contract") or {}
    payload = {key: value for key, value in visual.items() if key != "generation_evidence"}
    acceptance = payload.get("acceptance_contract")
    if isinstance(acceptance, dict):
        payload["acceptance_contract"] = {
            key: value for key, value in acceptance.items() if key != "reference_images"
        }
    return payload


def implementation_contract_payload(bundle: dict[str, Any]) -> dict[str, Any]:
    implementation = bundle.get("implementation_contract") or {}
    return {
        key: value
        for key, value in implementation.items()
        if key not in {"review_freeze", "evidence_manifest"}
    }


def implementation_subject_payload(bundle: dict[str, Any], freeze: dict[str, Any]) -> dict[str, Any]:
    implementation = bundle.get("implementation_contract") or {}
    return {
        "subject_type": "frontend_implementation",
        "governance_profile": freeze.get("governance_profile"),
        "subject_version": freeze.get("subject_version"),
        "contract_version": freeze.get("contract_version"),
        "contract_payload_digest": freeze.get("contract_payload_digest"),
        "runtime_locator": freeze.get("runtime_locator"),
        "source_artifacts": normalized_pairs(freeze.get("source_artifacts", [])),
        "approved_reference_artifacts": normalized_pairs(freeze.get("approved_reference_artifacts", [])),
        "token_mapping": implementation.get("token_mapping", []),
        "component_mapping": implementation.get("component_mapping", []),
        "state_fixtures": implementation.get("state_fixtures", []),
        "transfer_fidelity_profile": implementation.get("transfer_fidelity_profile"),
        "transfer_loss_policy": implementation.get("transfer_loss_policy"),
        "transfer_loss_register": implementation.get("transfer_loss_register", []),
        "allowed_deviations": implementation.get("allowed_deviations", []),
    }


def parse_time(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)
    except ValueError:
        return None


class IntegrityValidator:
    def __init__(self, bundle: dict[str, Any], bundle_path: Path | None = None, verify_files: bool = False, required_stage: str | None = None):
        self.bundle = bundle
        self.bundle_path = bundle_path
        self.verify_files = verify_files
        self.required_stage = required_stage
        self.errors: list[dict[str, str]] = []
        self.warnings: list[dict[str, str]] = []
        self.sources: dict[str, dict[str, Any]] = {}
        self.rules: dict[str, dict[str, Any]] = {}
        self.evidence: dict[str, dict[str, Any]] = {}
        self.audits: dict[str, dict[str, Any]] = {}
        self.reviews: dict[str, dict[str, Any]] = {}
        self.issues: dict[str, dict[str, Any]] = {}
        self.gate_decisions: dict[str, dict[str, Any]] = {}
        self.presentations: dict[str, dict[str, Any]] = {}
        self.presentation_order: list[str] = []

    def error(self, code: str, path: str, message: str) -> None:
        self.errors.append({"code": code, "path": path, "message": message})

    def warn(self, code: str, path: str, message: str) -> None:
        self.warnings.append({"code": code, "path": path, "message": message})

    def add_unique(self, target: dict[str, dict[str, Any]], record: dict[str, Any], path: str, key: str = "id") -> None:
        record_id = record.get(key)
        if not isinstance(record_id, str) or not record_id:
            self.error("MISSING_ID", path, f"missing nonempty {key}")
            return
        if record_id in target:
            if target[record_id] != record:
                self.error("DUPLICATE_ID", path, f"{record_id} resolves to different records")
            return
        target[record_id] = record

    def validate(self) -> dict[str, Any]:
        if self.bundle.get("schema_version") != SCHEMA_VERSION:
            self.error("SCHEMA_VERSION", "schema_version", f"expected {SCHEMA_VERSION}")
        self.validate_completion_route()
        self.index_sources_rules_and_decisions()
        self.validate_governance_profile()
        self.index_evidence()
        self.index_audit_records()
        self.index_approval_presentations()
        self.validate_required_approval_presentation()
        self.validate_freezes()
        self.validate_audits_reviews_and_gates()
        self.validate_transfer_losses()
        self.validate_conflicts()
        return {
            "valid": not self.errors,
            "schema_version": self.bundle.get("schema_version"),
            "errors": self.errors,
            "warnings": self.warnings,
            "counts": {
                "sources": len(self.sources),
                "rules": len(self.rules),
                "evidence": len(self.evidence),
                "audit_runs": len(self.audits),
                "reviews": len(self.reviews),
                "gate_decisions": len(self.gate_decisions),
                "approval_presentations": len(self.presentations),
            },
        }

    def validate_completion_route(self) -> None:
        stage = (self.bundle.get("lifecycle") or {}).get("stage")
        active_stages = {
            "intent_ready",
            "visualizing",
            "reference_review",
            "reference_approved",
            "implementing",
            "implementation_review",
            "accepted",
        }
        frontend_stages = {
            "reference_approved",
            "implementing",
            "implementation_review",
            "accepted",
        }
        if stage not in active_stages:
            return
        intent = self.bundle.get("intent_contract") or {}
        route = (intent.get("delivery") or {}).get("completion_route")
        path = "intent_contract.delivery.completion_route"
        if not isinstance(route, dict):
            self.error("COMPLETION_ROUTE", path, f"stage {stage} requires a confirmed locked completion route")
            return
        allowed = {"static_artifact", "frontend_implementation", "other_implementation"}
        if route.get("value") not in allowed:
            self.error("COMPLETION_ROUTE", f"{path}.value", "completion route is not recognized")
        if route.get("status") != "confirmed" or route.get("locked") is not True:
            self.error("COMPLETION_ROUTE", path, "completion route must be confirmed and locked")
        if stage in frontend_stages and route.get("value") != "frontend_implementation":
            self.error(
                "COMPLETION_ROUTE_STAGE",
                f"{path}.value",
                f"stage {stage} is valid only for frontend_implementation",
            )

    def selected_governance_profile(self) -> str | None:
        intent = self.bundle.get("intent_contract") or {}
        profile = intent.get("governance_profile") or {}
        value = profile.get("value")
        return value if value in GOVERNANCE_RANK else None

    def validate_governance_profile(self) -> None:
        stage = (self.bundle.get("lifecycle") or {}).get("stage")
        active_stages = {
            "intent_ready",
            "visualizing",
            "reference_review",
            "reference_approved",
            "implementing",
            "implementation_review",
            "accepted",
        }
        if stage not in active_stages:
            return
        intent = self.bundle.get("intent_contract") or {}
        selected = intent.get("governance_profile")
        minimum = intent.get("governance_minimum_profile")
        factors = intent.get("governance_factors")
        selected_path = "intent_contract.governance_profile"
        minimum_path = "intent_contract.governance_minimum_profile"
        if not isinstance(selected, dict) or selected.get("value") not in GOVERNANCE_RANK:
            self.error("GOVERNANCE_PROFILE", selected_path, "active stage requires a recognized governance profile")
            return
        if selected.get("status") != "confirmed" or selected.get("locked") is not True:
            self.error("GOVERNANCE_PROFILE", selected_path, "governance profile must be confirmed and locked")
        if not isinstance(minimum, dict) or minimum.get("value") not in GOVERNANCE_RANK:
            self.error("GOVERNANCE_PROFILE", minimum_path, "active stage requires a recognized minimum governance profile")
            return
        if minimum.get("status") != "confirmed" or minimum.get("locked") is not True:
            self.error("GOVERNANCE_PROFILE", minimum_path, "minimum governance profile must be confirmed and locked")
        if not isinstance(factors, list) or not factors:
            self.error("GOVERNANCE_FACTORS", "intent_contract.governance_factors", "at least one governance factor is required")
            return
        factor_set = set(factors)
        route = ((intent.get("delivery") or {}).get("completion_route") or {}).get("value")
        if factor_set & STRICT_GOVERNANCE_FACTORS:
            derived_floor = "strict"
        elif route != "static_artifact" or factor_set & STANDARD_GOVERNANCE_FACTORS:
            derived_floor = "standard"
        elif "low_risk_static" in factor_set:
            derived_floor = "lite"
        else:
            derived_floor = "standard"
        if minimum.get("value") != derived_floor:
            self.error(
                "GOVERNANCE_FLOOR",
                f"{minimum_path}.value",
                f"declared minimum {minimum.get('value')} does not equal derived floor {derived_floor}",
            )
        if GOVERNANCE_RANK[selected.get("value")] < GOVERNANCE_RANK[derived_floor]:
            self.error("GOVERNANCE_DOWNGRADE", f"{selected_path}.value", "selected governance profile is below the required floor")
        if selected.get("decision_version", 1) > 1:
            authority = self.sources.get(selected.get("authority_source_id"))
            if not authority or authority.get("authority") not in {"user", "project"}:
                self.error("GOVERNANCE_REVISION_AUTHORITY", selected_path, "a revised governance profile requires user or project authority")

    def index_sources_rules_and_decisions(self) -> None:
        for i, source in enumerate(self.bundle.get("sources", [])):
            self.add_unique(self.sources, source, f"sources[{i}]")
            digest = source.get("content_digest")
            if not isinstance(digest, str) or not SHA256_RE.fullmatch(digest):
                self.error("SOURCE_DIGEST", f"sources[{i}]", "source lacks a valid content digest")

        stack = self.bundle.get("constraint_stack") or {}
        layers = [
            "p0_invariants",
            "p1_project_mandates",
            "p2_approved_contract",
            "p3_reference_evidence",
            "p4_advisory_heuristics",
        ]
        for layer in layers:
            for i, rule in enumerate(stack.get(layer, [])):
                path = f"constraint_stack.{layer}[{i}]"
                self.add_unique(self.rules, rule, path)
                for source_id in rule.get("source_ids", []):
                    if source_id not in self.sources:
                        self.error("RULE_SOURCE", path, f"unresolved source {source_id}")
                supersedes = rule.get("supersedes_rule_id")
                if supersedes == rule.get("id"):
                    self.error("RULE_LINEAGE", path, "a rule cannot supersede itself")

        p0 = stack.get("p0_invariants", [])
        p0_ids = {r.get("id") for r in p0}
        if p0_ids != P0_IDS or len(p0) != 4:
            self.error("P0_SET", "constraint_stack.p0_invariants", "exactly the four canonical P0 rules are required")
        for rule in p0:
            if (rule.get("priority"), rule.get("strength"), rule.get("effect"), rule.get("waiver")) != ("p0", "hard", "block", "never"):
                self.error("P0_MUTATION", f"rules.{rule.get('id')}", "canonical P0 authority fields changed")

        for layer, expected in [("p1_project_mandates", "p1"), ("p2_approved_contract", "p2"), ("p3_reference_evidence", "p3")]:
            for rule in stack.get(layer, []):
                path = f"rules.{rule.get('id')}"
                if rule.get("priority") != expected:
                    self.error("RULE_LAYER", path, f"expected priority {expected}")
                if expected in {"p1", "p2"}:
                    authority = self.sources.get(rule.get("authority_source_id"))
                    if not authority or authority.get("authority") not in {"user", "project"}:
                        self.error("RULE_AUTHORITY", path, "P1/P2 authority must resolve to user or verified project authority")
                    if not rule.get("approved_in_contract_version"):
                        self.error("RULE_APPROVAL_VERSION", path, "P1/P2 requires approved_in_contract_version")
                if expected == "p3":
                    if rule.get("evidence_kind") not in {"direct_observation", "inference"}:
                        self.error("P3_EVIDENCE_KIND", path, "P3 must distinguish observation from inference")
                    confidence = rule.get("confidence")
                    if not isinstance(confidence, (int, float)) or not 0 <= confidence <= 1:
                        self.error("P3_CONFIDENCE", path, "P3 confidence must be within 0..1")

        self.walk_decisions(self.bundle)

    def walk_decisions(self, value: Any, path: str = "$") -> None:
        if isinstance(value, dict):
            if {"owner", "status", "source_ids", "decision_version", "authority_source_id"}.issubset(value):
                for source_id in value.get("source_ids", []):
                    if source_id not in self.sources:
                        self.error("DECISION_SOURCE", path, f"unresolved source {source_id}")
                authority_id = value.get("authority_source_id")
                if authority_id is not None and authority_id not in self.sources:
                    self.error("DECISION_AUTHORITY", path, f"unresolved authority source {authority_id}")
                if value.get("status") == "confirmed" and value.get("locked") and not authority_id:
                    self.error("DECISION_AUTHORITY", path, "locked confirmed decision requires authority_source_id")
                if value.get("decision_version", 0) > 1 and not value.get("supersedes_decision_id"):
                    self.error("DECISION_LINEAGE", path, "revised decision requires supersedes_decision_id")
            for key, child in value.items():
                self.walk_decisions(child, f"{path}.{key}")
        elif isinstance(value, list):
            for i, child in enumerate(value):
                self.walk_decisions(child, f"{path}[{i}]")

    def evidence_locations(self) -> Iterable[tuple[str, dict[str, Any]]]:
        visual = self.bundle.get("visual_contract") or {}
        generation = visual.get("generation_evidence") or {}
        if isinstance(generation.get("prompt"), dict):
            yield "visual_contract.generation_evidence.prompt", generation["prompt"]
        for i, artifact in enumerate(generation.get("candidate_images", [])):
            yield f"visual_contract.generation_evidence.candidate_images[{i}]", artifact
        acceptance = visual.get("acceptance_contract") or {}
        for i, artifact in enumerate(acceptance.get("reference_images", [])):
            yield f"visual_contract.acceptance_contract.reference_images[{i}]", artifact
        implementation = self.bundle.get("implementation_contract") or {}
        for i, artifact in enumerate(implementation.get("evidence_manifest", [])):
            yield f"implementation_contract.evidence_manifest[{i}]", artifact

    def index_evidence(self) -> None:
        for source_id, source in self.sources.items():
            self.evidence[source_id] = source
        for path, artifact in self.evidence_locations():
            self.add_unique(self.evidence, artifact, path)
            if self.verify_files:
                self.verify_file_digest(artifact, path)

    def verify_file_digest(self, artifact: dict[str, Any], path: str) -> None:
        locator = artifact.get("locator")
        if not isinstance(locator, str) or not locator or urlparse(locator).scheme in {"http", "https", "data"}:
            return
        candidates = [Path(locator)]
        stripped = re.sub(r":\d+(?::\d+)?$", "", locator)
        if stripped != locator:
            candidates.append(Path(stripped))
        if self.bundle_path:
            candidates.extend(self.bundle_path.parent / p for p in list(candidates) if not p.is_absolute())
        existing = next((p for p in candidates if p.is_file()), None)
        if not existing:
            self.error("FILE_MISSING", path, f"local evidence locator is inaccessible: {locator}")
            return
        actual = "sha256:" + hashlib.sha256(existing.read_bytes()).hexdigest()
        if actual != artifact.get("content_digest"):
            self.error("FILE_DIGEST", path, f"content digest mismatch for {existing}")

    def index_audit_records(self) -> None:
        for i, audit in enumerate(self.bundle.get("audit_runs", [])):
            self.add_unique(self.audits, audit, f"audit_runs[{i}]")
        for i, review in enumerate(self.bundle.get("review_history", [])):
            self.add_unique(self.reviews, review, f"review_history[{i}]")
            for j, issue in enumerate(review.get("issues", [])):
                self.add_unique(self.issues, issue, f"review_history[{i}].issues[{j}]")
        for i, decision in enumerate(self.bundle.get("gate_history", [])):
            self.add_unique(self.gate_decisions, decision, f"gate_history[{i}]", "decision_id")

    def index_approval_presentations(self) -> None:
        previous_by_gate: dict[str, dict[str, Any]] = {}
        seen_tokens: set[str] = set()
        for i, presentation in enumerate(self.bundle.get("approval_presentations", [])):
            path = f"approval_presentations[{i}]"
            self.add_unique(self.presentations, presentation, path)
            presentation_id = presentation.get("id")
            if isinstance(presentation_id, str) and presentation_id:
                self.presentation_order.append(presentation_id)
            gate_id = presentation.get("gate_id")
            required_facets = APPROVAL_FACETS.get(gate_id)
            if required_facets is None:
                self.error("APPROVAL_PRESENTATION_GATE", path, "presentation names an unsupported user-approval gate")
                continue
            digest = presentation.get("presentation_digest")
            if digest != canonical_digest(approval_presentation_payload(presentation)):
                self.error("APPROVAL_PRESENTATION_DIGEST", path, "presentation digest is incorrect")
            token = presentation.get("confirmation_token")
            if token in seen_tokens:
                self.error("APPROVAL_TOKEN_REUSE", path, "confirmation token was already used by another presentation")
            if isinstance(token, str):
                seen_tokens.add(token)

            expected_type = "visual_reference" if gate_id == "user_reference_approval" else "frontend_implementation"
            if presentation.get("subject_type") != expected_type:
                self.error("APPROVAL_PRESENTATION_SUBJECT", path, f"expected subject type {expected_type}")
            current_version = self.current_subject_version(gate_id)
            is_current_subject = presentation.get("subject_version") == current_version and presentation.get("contract_version") == current_version
            selected_profile = self.selected_governance_profile()
            if is_current_subject and selected_profile and presentation.get("governance_profile") != selected_profile:
                self.error("APPROVAL_PRESENTATION_PROFILE", path, "presentation does not bind the selected governance profile")

            upstream = presentation.get("upstream_gate") or {}
            decision = self.gate_decisions.get(upstream.get("decision_id"))
            expected_upstream_gate = "reference_review_a" if gate_id == "user_reference_approval" else "implementation_review_b"
            current_upstream = (self.bundle.get("workflow_gates") or {}).get(expected_upstream_gate, {})
            if not decision or decision.get("gate_id") != expected_upstream_gate:
                self.error("APPROVAL_UPSTREAM_GATE", path, "presentation upstream decision does not resolve to the required review gate")
            else:
                expected_upstream = {
                    "gate_id": decision.get("gate_id"),
                    "decision_id": decision.get("decision_id"),
                    "audit_run_id": decision.get("audit_run_id"),
                    "review_record_id": decision.get("review_record_id"),
                    "result": decision.get("status"),
                    "evidence_set_digest": decision.get("evidence_set_digest"),
                }
                if upstream != expected_upstream:
                    self.error("APPROVAL_UPSTREAM_GATE", path, "presentation does not exactly project the upstream review decision")
                if decision.get("subject_version") != presentation.get("subject_version"):
                    self.error("APPROVAL_UPSTREAM_GATE", path, "presentation and upstream review bind different subject versions")
                upstream_audit = self.audits.get(decision.get("audit_run_id")) or {}
                if upstream_audit.get("governance_profile") != presentation.get("governance_profile"):
                    self.error("APPROVAL_PRESENTATION_PROFILE", path, "presentation and upstream audit use different governance profiles")
                if is_current_subject and current_upstream.get("decision_id") != decision.get("decision_id"):
                    self.error("STALE_APPROVAL_PRESENTATION", path, "presentation uses a non-current upstream decision")
                evidence_pairs = normalized_pairs(presentation.get("evidence_artifacts", []))
                expected_pairs = self.resolve_pairs(decision.get("evidence_ids", []), path)
                if evidence_pairs != expected_pairs:
                    self.error("APPROVAL_PRESENTATION_EVIDENCE", path, "presentation evidence differs from the upstream review evidence")

            snapshot = presentation.get("scope_snapshot", [])
            facets: dict[str, dict[str, Any]] = {}
            for j, facet in enumerate(snapshot):
                facet_id = facet.get("facet_id")
                if facet_id in facets:
                    self.error("APPROVAL_FACET_DUPLICATE", f"{path}.scope_snapshot[{j}]", f"duplicate facet {facet_id}")
                facets[facet_id] = facet
                pairs: list[dict[str, Any]] = []
                for pointer in facet.get("source_paths", []):
                    if pointer.startswith("/approval_presentations"):
                        self.error("APPROVAL_FACET_SOURCE", f"{path}.scope_snapshot[{j}]", "facet cannot derive from approval presentation history")
                        continue
                    if not is_current_subject:
                        continue
                    found, value = resolve_json_pointer(self.bundle, pointer)
                    if not found:
                        self.error("APPROVAL_FACET_SOURCE", f"{path}.scope_snapshot[{j}]", f"unresolved JSON Pointer {pointer}")
                    else:
                        pairs.append({"path": pointer, "value": value})
                if is_current_subject and pairs and facet.get("source_digest") != canonical_digest(pairs):
                    self.error("APPROVAL_FACET_DIGEST", f"{path}.scope_snapshot[{j}]", "facet source digest is incorrect")
            binding_facets = {facet_id for facet_id, facet in facets.items() if facet.get("approval_relevance") == "binding"}
            if binding_facets != required_facets:
                self.error("APPROVAL_FACET_SET", path, "binding facets do not equal the required decision snapshot")
            if gate_id == "user_final_approval" and is_current_subject:
                risk_paths = set((facets.get("deviations_risks") or {}).get("source_paths", []))
                required_risk_paths = {
                    "/implementation_contract/transfer_fidelity_profile",
                    "/implementation_contract/transfer_loss_policy",
                    "/implementation_contract/transfer_loss_register",
                    "/implementation_contract/allowed_deviations",
                    "/implementation_contract/known_risks",
                }
                current_gate_b = (self.bundle.get("workflow_gates") or {}).get("implementation_review_b", {})
                current_review_id = current_gate_b.get("review_record_id")
                for review_index, review_record in enumerate(self.bundle.get("review_history", [])):
                    if review_record.get("id") == current_review_id:
                        required_risk_paths.add(f"/review_history/{review_index}/transfer_loss_results")
                        break
                if not required_risk_paths.issubset(risk_paths):
                    self.error("APPROVAL_TRANSFER_LOSS_SCOPE", path, "final deviations/risks facet omits transfer-loss policy, register, current Gate B results, deviations, or known risks")

            previous = previous_by_gate.get(gate_id)
            delta = presentation.get("version_delta") or {}
            if previous is None:
                if delta.get("baseline_presentation_id") is not None or delta.get("baseline_subject_version") is not None:
                    self.error("APPROVAL_BASELINE", path, "first presentation must have a null baseline")
                expected_changes: dict[str, tuple[str, str | None, str | None]] = {}
                expected_unchanged: set[str] = set()
            else:
                if delta.get("baseline_presentation_id") != previous.get("id") or delta.get("baseline_subject_version") != previous.get("subject_version"):
                    self.error("APPROVAL_BASELINE", path, "baseline is not the immediately preceding presentation for this gate")
                old_facets = {f.get("facet_id"): f for f in previous.get("scope_snapshot", [])}
                expected_changes = {}
                for facet_id in set(old_facets) | set(facets):
                    old_digest = (old_facets.get(facet_id) or {}).get("source_digest")
                    new_digest = (facets.get(facet_id) or {}).get("source_digest")
                    if old_digest != new_digest:
                        change_type = "added" if old_digest is None else "removed" if new_digest is None else "modified"
                        expected_changes[facet_id] = (change_type, old_digest, new_digest)
                expected_unchanged = {
                    facet_id
                    for facet_id in required_facets
                    if facet_id in old_facets and facet_id in facets
                    and old_facets[facet_id].get("source_digest") == facets[facet_id].get("source_digest")
                }
            actual_changes: dict[str, tuple[Any, Any, Any]] = {}
            for change in delta.get("changed_items", []):
                facet_id = change.get("facet_id")
                if facet_id in actual_changes:
                    self.error("APPROVAL_DELTA", path, f"duplicate changed facet {facet_id}")
                actual_changes[facet_id] = (change.get("change_type"), change.get("old_digest"), change.get("new_digest"))
            if actual_changes != expected_changes:
                self.error("APPROVAL_DELTA", path, "declared facet changes do not equal the baseline comparison")
            if set(delta.get("unchanged_binding_facet_ids", [])) != expected_unchanged:
                self.error("APPROVAL_DELTA", path, "unchanged binding facets do not equal the baseline comparison")
            previous_by_gate[gate_id] = presentation

    def validate_approval_decision_binding(self, audit: dict[str, Any], path: str) -> None:
        gate_id = audit.get("gate_id")
        presentation_id = audit.get("approval_presentation_id")
        presentation_digest = audit.get("approval_presentation_digest")
        if gate_id not in APPROVAL_FACETS:
            if presentation_id is not None or presentation_digest is not None:
                self.error("APPROVAL_PRESENTATION_SCOPE", path, "non-user audit binds an approval presentation")
            return
        presentation = self.presentations.get(presentation_id)
        if not presentation:
            self.error("APPROVAL_PRESENTATION_REQUIRED", path, "user decision does not bind a resolvable presentation")
            return
        if presentation.get("presentation_digest") != presentation_digest:
            self.error("APPROVAL_PRESENTATION_BINDING", path, "audit presentation digest does not match the presentation")
        latest = next((self.presentations[p] for p in reversed(self.presentation_order) if self.presentations[p].get("gate_id") == gate_id), None)
        if latest is not presentation:
            self.error("STALE_APPROVAL_PRESENTATION", path, "user decision binds an older presentation")
        binding = audit.get("subject_binding") or {}
        if presentation.get("gate_id") != gate_id or presentation.get("subject_version") != binding.get("subject_version") or presentation.get("contract_version") != binding.get("contract_version"):
            self.error("APPROVAL_PRESENTATION_BINDING", path, "presentation and user-decision subject differ")
        if presentation.get("governance_profile") != audit.get("governance_profile"):
            self.error("APPROVAL_PRESENTATION_BINDING", path, "presentation and user-decision governance profiles differ")
        presentation_evidence = {p.get("evidence_id") for p in presentation.get("evidence_artifacts", [])}
        if not presentation_evidence.issubset(set(audit.get("evidence_ids", []))):
            self.error("APPROVAL_PRESENTATION_EVIDENCE", path, "user decision omits evidence shown in the presentation")
        user_sources = [self.sources.get(i) for i in audit.get("evidence_ids", []) if i in self.sources]
        user_sources = [s for s in user_sources if s and s.get("kind") == "user_statement" and s.get("authority") == "user"]
        if len(user_sources) != 1:
            self.error("APPROVAL_USER_SOURCE", path, "user decision requires exactly one user-statement source")
        else:
            exact_text = "\n".join(str(v) for v in user_sources[0].get("observations", []))
            binding_marker = (
                f"approval-binding:v1:{presentation.get('id')}:{presentation.get('presentation_digest')}"
            )
            system_inferences = {str(v) for v in user_sources[0].get("inferences", [])}
            if presentation.get("confirmation_token") not in exact_text and binding_marker not in system_inferences:
                self.error(
                    "APPROVAL_CONFIRMATION_BINDING",
                    path,
                    "user response must include the fallback token or a deterministic unique-current-presentation binding marker",
                )

    def validate_required_approval_presentation(self) -> None:
        gate_id = self.required_stage
        if gate_id not in APPROVAL_FACETS:
            return
        latest = next((self.presentations[p] for p in reversed(self.presentation_order) if self.presentations[p].get("gate_id") == gate_id), None)
        path = f"approval_presentations.latest[{gate_id}]"
        if not latest:
            self.error("APPROVAL_PRESENTATION_REQUIRED", path, "approval stage requires a current decision card")
            return
        current_version = self.current_subject_version(gate_id)
        if latest.get("subject_version") != current_version or latest.get("contract_version") != current_version:
            self.error("STALE_APPROVAL_PRESENTATION", path, "latest decision card does not bind the current subject")
        selected_profile = self.selected_governance_profile()
        if selected_profile and latest.get("governance_profile") != selected_profile:
            self.error("APPROVAL_PRESENTATION_PROFILE", path, "latest decision card does not bind the current governance profile")
        upstream_gate_id = "reference_review_a" if gate_id == "user_reference_approval" else "implementation_review_b"
        current_upstream = (self.bundle.get("workflow_gates") or {}).get(upstream_gate_id, {})
        if (latest.get("upstream_gate") or {}).get("decision_id") != current_upstream.get("decision_id"):
            self.error("STALE_APPROVAL_PRESENTATION", path, "latest decision card does not bind the current upstream review")

    def resolve_pairs(self, ids: Iterable[str], path: str) -> list[dict[str, str]]:
        pairs: list[dict[str, str]] = []
        for evidence_id in ids:
            artifact = self.evidence.get(evidence_id)
            if not artifact:
                self.error("EVIDENCE_ID", path, f"unresolved evidence {evidence_id}")
                continue
            digest = artifact.get("content_digest")
            if not isinstance(digest, str):
                self.error("EVIDENCE_DIGEST", path, f"evidence {evidence_id} has no digest")
                continue
            pairs.append({"evidence_id": evidence_id, "content_digest": digest})
        return normalized_pairs(pairs)

    def validate_binding(self, binding: dict[str, Any], path: str) -> None:
        pairs = binding.get("artifacts", [])
        seen: set[str] = set()
        for i, pair in enumerate(pairs):
            evidence_id = pair.get("evidence_id")
            if evidence_id in seen:
                self.error("BINDING_DUPLICATE", path, f"duplicate binding artifact {evidence_id}")
            seen.add(evidence_id)
            artifact = self.evidence.get(evidence_id)
            if not artifact:
                self.error("BINDING_EVIDENCE", f"{path}.artifacts[{i}]", f"unresolved evidence {evidence_id}")
            elif artifact.get("content_digest") != pair.get("content_digest"):
                self.error("BINDING_DIGEST", f"{path}.artifacts[{i}]", f"digest mismatch for {evidence_id}")
        if pairs and binding.get("evidence_set_digest") != evidence_set_digest(pairs):
            self.error("BINDING_SET_DIGEST", path, "binding evidence_set_digest is incorrect")

    def validate_freezes(self) -> None:
        selected_profile = self.selected_governance_profile()
        visual = self.bundle.get("visual_contract") or {}
        generation = visual.get("generation_evidence") or {}
        reference_freeze = generation.get("review_freeze")
        if isinstance(reference_freeze, dict):
            if selected_profile and reference_freeze.get("governance_profile") != selected_profile:
                self.error("FREEZE_GOVERNANCE_PROFILE", "visual_contract.generation_evidence.review_freeze", "reference freeze does not bind the selected governance profile")
            payload_digest = canonical_digest(visual_contract_payload(self.bundle))
            if reference_freeze.get("contract_payload_digest") != payload_digest:
                self.error("REFERENCE_CONTRACT_DIGEST", "visual_contract.generation_evidence.review_freeze", "visual-contract payload digest is incorrect")
            expected = canonical_digest(reference_subject_payload(reference_freeze))
            if reference_freeze.get("subject_digest") != expected:
                self.error("REFERENCE_SUBJECT_DIGEST", "visual_contract.generation_evidence.review_freeze", "reference subject digest is incorrect")
            self.validate_freeze_lineage(reference_freeze, "visual_contract.generation_evidence.review_freeze")
            self.validate_freeze_artifacts(reference_freeze, ["prompt_artifacts", "candidate_artifacts"], "visual_contract.generation_evidence.review_freeze")
        implementation = self.bundle.get("implementation_contract") or {}
        implementation_freeze = implementation.get("review_freeze")
        if isinstance(implementation_freeze, dict):
            if selected_profile and implementation_freeze.get("governance_profile") != selected_profile:
                self.error("FREEZE_GOVERNANCE_PROFILE", "implementation_contract.review_freeze", "implementation freeze does not bind the selected governance profile")
            payload_digest = canonical_digest(implementation_contract_payload(self.bundle))
            if implementation_freeze.get("contract_payload_digest") != payload_digest:
                self.error("IMPLEMENTATION_CONTRACT_DIGEST", "implementation_contract.review_freeze", "implementation-contract payload digest is incorrect")
            expected = canonical_digest(implementation_subject_payload(self.bundle, implementation_freeze))
            if implementation_freeze.get("subject_digest") != expected:
                self.error("IMPLEMENTATION_SUBJECT_DIGEST", "implementation_contract.review_freeze", "implementation subject digest is incorrect")
            self.validate_freeze_lineage(implementation_freeze, "implementation_contract.review_freeze")
            self.validate_freeze_artifacts(implementation_freeze, ["source_artifacts", "approved_reference_artifacts"], "implementation_contract.review_freeze")

    def validate_freeze_artifacts(self, freeze: dict[str, Any], keys: list[str], path: str) -> None:
        for key in keys:
            for i, pair in enumerate(freeze.get(key, [])):
                artifact = self.evidence.get(pair.get("evidence_id"))
                if not artifact or artifact.get("content_digest") != pair.get("content_digest"):
                    self.error("FREEZE_ARTIFACT", f"{path}.{key}[{i}]", "frozen artifact cannot be resolved with the same digest")
        audit = self.audits.get(freeze.get("audit_run_id"))
        if not audit:
            self.error("FREEZE_AUDIT", path, "freeze audit_run_id does not resolve")
        elif audit.get("subject_binding", {}).get("subject_version") != freeze.get("subject_version"):
            self.error("FREEZE_VERSION", path, "freeze and audit run subject versions differ")
        evidence_ids = freeze.get("audit_evidence_ids", [])
        if evidence_ids:
            expected = evidence_set_digest(self.resolve_pairs(evidence_ids, path))
            if freeze.get("evidence_set_digest") != expected:
                self.error("FREEZE_EVIDENCE_SET", path, "freeze evidence_set_digest is incorrect")

    def validate_freeze_lineage(self, freeze: dict[str, Any], path: str) -> None:
        cycle = freeze.get("audit_cycle", 0)
        if cycle > 0:
            if not freeze.get("supersedes_subject_version") or not freeze.get("correction_origin_review_id") or not freeze.get("correction_issue_ids"):
                self.error("CORRECTION_LINEAGE", path, "correction freeze lacks superseded subject, origin review, or issue IDs")
            origin = self.reviews.get(freeze.get("correction_origin_review_id"))
            if not origin:
                self.error("CORRECTION_REVIEW", path, "correction origin review does not resolve")
            else:
                origin_issue_ids = {i.get("id") for i in origin.get("issues", [])}
                if not set(freeze.get("correction_issue_ids", [])).issubset(origin_issue_ids):
                    self.error("CORRECTION_ISSUES", path, "correction issue IDs are not from the origin review")

    def validate_audits_reviews_and_gates(self) -> None:
        for audit_id, audit in self.audits.items():
            path = f"audit_runs.{audit_id}"
            audit_profile = audit.get("governance_profile")
            if audit_profile not in GOVERNANCE_RANK:
                self.error("AUDIT_GOVERNANCE_PROFILE", path, "audit run lacks a recognized governance profile")
            if audit.get("gate_id") in {"reference_review_a", "implementation_review_b"}:
                required_mode = "strict_audit" if audit_profile == "strict" else "embedded"
                if audit_profile in GOVERNANCE_RANK and audit.get("mode") != required_mode:
                    self.error("GOVERNANCE_AUDIT_MODE", path, f"profile {audit_profile} requires audit mode {required_mode}")
            binding = audit.get("subject_binding") or {}
            self.validate_binding(binding, f"{path}.subject_binding")
            if binding.get("audit_run_id") != audit_id:
                self.error("AUDIT_BINDING_ID", path, "audit subject binding names another audit run")
            expected_type = GATE_SUBJECT_TYPES.get(audit.get("gate_id"))
            if binding.get("subject_type") != expected_type:
                self.error("AUDIT_SUBJECT_TYPE", path, f"expected subject type {expected_type}")
            evidence_ids = audit.get("evidence_ids", [])
            if evidence_ids:
                expected = evidence_set_digest(self.resolve_pairs(evidence_ids, path))
                if audit.get("evidence_set_digest") != expected:
                    self.error("AUDIT_EVIDENCE_SET", path, "audit evidence_set_digest is incorrect")
            linked_reviews = [r for r in self.reviews.values() if r.get("audit_run_id") == audit_id]
            linked_decisions = [d for d in self.gate_decisions.values() if d.get("audit_run_id") == audit_id]
            if audit.get("status") in {"decided", "released"}:
                if len(linked_reviews) != 1 or linked_reviews[0].get("id") != audit.get("review_record_id"):
                    self.error("AUDIT_REVIEW", path, "decided audit must have exactly one matching review")
                if len(linked_decisions) != 1:
                    self.error("AUDIT_DECISION", path, "decided audit must have exactly one gate decision")
            elif linked_decisions:
                self.error("EARLY_DECISION", path, "an undecided audit run already has a gate decision")
            self.validate_audit_lineage(audit, path)
            self.validate_audit_freeze_binding(audit, path)
            self.validate_reviewer_evidence(audit, path)
            self.validate_approval_decision_binding(audit, path)

        for review_id, review in self.reviews.items():
            self.validate_review(review_id, review)
        for decision_id, decision in self.gate_decisions.items():
            self.validate_gate_decision(decision_id, decision)
        self.validate_current_gate_projection()

    def freeze_for_audit(self, audit_id: str) -> dict[str, Any] | None:
        visual = self.bundle.get("visual_contract") or {}
        reference = (visual.get("generation_evidence") or {}).get("review_freeze")
        if isinstance(reference, dict) and reference.get("audit_run_id") == audit_id:
            return reference
        implementation = self.bundle.get("implementation_contract") or {}
        freeze = implementation.get("review_freeze")
        if isinstance(freeze, dict) and freeze.get("audit_run_id") == audit_id:
            return freeze
        return None

    def validate_audit_lineage(self, audit: dict[str, Any], path: str) -> None:
        predecessor_id = audit.get("supersedes_audit_run_id")
        if predecessor_id is None:
            if audit.get("correction_origin_review_id") is not None or audit.get("correction_issue_ids") or audit.get("origin_issue_dispositions"):
                self.error("AUDIT_LINEAGE", path, "non-correction audit carries correction lineage")
            return
        predecessor = self.audits.get(predecessor_id)
        if not predecessor or predecessor_id == audit.get("id"):
            self.error("AUDIT_LINEAGE", path, "superseded audit run does not resolve to a prior run")
            return
        if predecessor.get("gate_id") != audit.get("gate_id"):
            self.error("AUDIT_LINEAGE", path, "correction audit supersedes a different gate")
        origin = self.reviews.get(audit.get("correction_origin_review_id"))
        origin_audit = self.audits.get(origin.get("audit_run_id")) if origin else None
        allowed_origin_gates = {audit.get("gate_id")}
        if audit.get("gate_id") == "reference_review_a":
            allowed_origin_gates.add("user_reference_approval")
        if audit.get("gate_id") == "implementation_review_b":
            allowed_origin_gates.add("user_final_approval")
        if not origin or not origin_audit or origin.get("result") != "FAIL" or origin_audit.get("gate_id") not in allowed_origin_gates:
            self.error("AUDIT_LINEAGE", path, "correction origin must be an allowed failed same-gate or downstream user review")
            return
        if origin_audit.get("gate_id") == audit.get("gate_id") and origin_audit.get("id") != predecessor_id:
            self.error("AUDIT_LINEAGE", path, "same-gate correction origin is not the superseded audit")
        if origin.get("subject_binding", {}).get("subject_version") != predecessor.get("subject_binding", {}).get("subject_version"):
            self.error("AUDIT_LINEAGE", path, "correction trigger and superseded audit bind different subject versions")
        origin_issue_ids = {i.get("id") for i in origin.get("issues", []) if i.get("status") == "open"}
        if not set(audit.get("correction_issue_ids", [])).issubset(origin_issue_ids):
            self.error("AUDIT_LINEAGE", path, "correction issue IDs are not open issues from the origin review")
        if audit.get("status") in {"decided", "released"}:
            self.validate_origin_issue_dispositions(audit, origin, origin_issue_ids, path)

    def validate_origin_issue_dispositions(
        self, audit: dict[str, Any], origin: dict[str, Any], origin_issue_ids: set[str], path: str
    ) -> None:
        dispositions = audit.get("origin_issue_dispositions", [])
        disposition_ids = [d.get("origin_issue_id") for d in dispositions]
        if len(disposition_ids) != len(set(disposition_ids)) or set(disposition_ids) != origin_issue_ids:
            self.error("ISSUE_DISPOSITION", path, "every open origin issue requires exactly one disposition")
            return
        current_review = self.reviews.get(audit.get("review_record_id")) or {}
        current_issues = {i.get("id"): i for i in current_review.get("issues", [])}
        origin_issues = {i.get("id"): i for i in origin.get("issues", [])}
        for disposition in dispositions:
            origin_issue = origin_issues.get(disposition.get("origin_issue_id"), {})
            status = disposition.get("status")
            if status == "still_open":
                current_issue = current_issues.get(disposition.get("current_issue_id"))
                if not current_issue or current_issue.get("status") != "open":
                    self.error("ISSUE_DISPOSITION", path, "still-open origin issue does not resolve to an open current issue")
            elif status == "authorized_deviation":
                authority = self.sources.get(disposition.get("authority_source_id"))
                rule = self.rules.get(origin_issue.get("rule_id"))
                if not authority or authority.get("authority") not in {"user", "project"}:
                    self.error("ISSUE_DISPOSITION", path, "authorized deviation lacks user/project authority")
                if not rule or rule.get("priority") not in {"p3", "p4"}:
                    self.error("ISSUE_DISPOSITION", path, "only P3/P4 origin issues may be dispositioned as authorized deviations")

    def validate_audit_freeze_binding(self, audit: dict[str, Any], path: str) -> None:
        if audit.get("gate_id") not in {"reference_review_a", "implementation_review_b"}:
            return
        freeze = self.freeze_for_audit(audit.get("id"))
        if not freeze:
            current_gate = (self.bundle.get("workflow_gates") or {}).get(audit.get("gate_id"), {})
            if current_gate.get("audit_run_id") == audit.get("id"):
                self.error("AUDIT_FREEZE", path, "the current gate audit does not resolve the current freeze")
            return
        if audit.get("frozen_subject_digest") != freeze.get("subject_digest"):
            self.error("AUDIT_FREEZE_DIGEST", path, "audit and freeze subject digests differ")
        binding = audit.get("subject_binding") or {}
        if audit.get("governance_profile") != freeze.get("governance_profile"):
            self.error("AUDIT_FREEZE_GOVERNANCE", path, "audit and freeze governance profiles differ")
        for key in ["subject_version", "contract_version"]:
            if binding.get(key) != freeze.get(key):
                self.error("AUDIT_FREEZE_VERSION", path, f"audit binding and freeze differ on {key}")
        current_version = self.current_subject_version(audit.get("gate_id"))
        if freeze.get("subject_version") != current_version or freeze.get("contract_version") != current_version:
            self.error("CURRENT_FREEZE_VERSION", path, "current freeze does not bind the current contract version")
        predecessor = self.audits.get(audit.get("supersedes_audit_run_id"))
        if predecessor:
            if freeze.get("supersedes_subject_version") != predecessor.get("subject_binding", {}).get("subject_version"):
                self.error("FREEZE_LINEAGE", path, "freeze superseded subject differs from predecessor audit")
            if freeze.get("correction_origin_review_id") != audit.get("correction_origin_review_id"):
                self.error("FREEZE_LINEAGE", path, "freeze and audit correction origins differ")
            if set(freeze.get("correction_issue_ids", [])) != set(audit.get("correction_issue_ids", [])):
                self.error("FREEZE_LINEAGE", path, "freeze and audit correction issue IDs differ")
        if audit.get("status") in {"decided", "released"}:
            if sorted(audit.get("evidence_ids", [])) != sorted(freeze.get("audit_evidence_ids", [])):
                self.error("AUDIT_FREEZE_EVIDENCE", path, "audit and freeze evidence IDs differ")
            if audit.get("evidence_set_digest") != freeze.get("evidence_set_digest"):
                self.error("AUDIT_FREEZE_EVIDENCE", path, "audit and freeze evidence-set digests differ")

    def validate_reviewer_evidence(self, audit: dict[str, Any], path: str) -> None:
        # Reviewer freshness and audit ownership apply when reviewer artifacts are
        # created for Gate A/B. User-decision audits intentionally cite the exact
        # already-reviewed upstream artifacts shown by their approval card.
        if audit.get("gate_id") not in {"reference_review_a", "implementation_review_b"}:
            return
        started = parse_time(audit.get("started_at"))
        freeze = self.freeze_for_audit(audit.get("id"))
        frozen_at = parse_time(freeze.get("frozen_at")) if freeze else None
        for evidence_id in audit.get("evidence_ids", []):
            artifact = self.evidence.get(evidence_id)
            if not artifact:
                continue
            if artifact.get("source") == "reviewer":
                if artifact.get("audit_run_id") != audit.get("id"):
                    self.error("EVIDENCE_AUDIT", path, f"reviewer evidence {evidence_id} belongs to another audit")
                if artifact.get("subject_version") != audit.get("subject_binding", {}).get("subject_version"):
                    self.error("EVIDENCE_VERSION", path, f"reviewer evidence {evidence_id} belongs to another subject version")
                captured = parse_time(artifact.get("captured_at"))
                if not captured or (started and captured < started) or (frozen_at and captured < frozen_at):
                    self.error("EVIDENCE_FRESHNESS", path, f"reviewer evidence {evidence_id} predates the audit or freeze")

    def validate_review(self, review_id: str, review: dict[str, Any]) -> None:
        path = f"review_history.{review_id}"
        audit = self.audits.get(review.get("audit_run_id"))
        if not audit:
            self.error("REVIEW_AUDIT", path, "review audit_run_id does not resolve")
            return
        gate_id = audit.get("gate_id")
        expected_kind = GATE_REVIEWER_KIND.get(gate_id)
        if review.get("reviewer_kind") != expected_kind:
            self.error("REVIEW_KIND", path, f"expected reviewer kind {expected_kind}")
        if review.get("reviewer_actor") not in GATE_ACTORS.get(gate_id, set()):
            self.error("REVIEW_ACTOR", path, "reviewer actor is not authorized for this gate")
        expected_mode = ACTOR_MODES.get(review.get("reviewer_actor"))
        if expected_mode and audit.get("mode") != expected_mode:
            self.error("REVIEW_MODE", path, f"review actor requires audit mode {expected_mode}")
        binding = review.get("subject_binding") or {}
        self.validate_binding(binding, f"{path}.subject_binding")
        audit_binding = audit.get("subject_binding") or {}
        for key in ["subject_type", "subject_version", "contract_version", "audit_run_id"]:
            if binding.get(key) != audit_binding.get(key):
                self.error("REVIEW_SUBJECT", path, f"review and audit differ on {key}")
        predecessor = self.audits.get(audit.get("supersedes_audit_run_id"))
        if predecessor:
            if review.get("supersedes_review_id") != predecessor.get("review_record_id"):
                self.error("REVIEW_LINEAGE", path, "correction review does not supersede the predecessor gate review")
            if set(review.get("correction_issue_ids", [])) != set(audit.get("correction_issue_ids", [])):
                self.error("REVIEW_LINEAGE", path, "review and audit correction issue IDs differ")
        elif review.get("supersedes_review_id") is not None or review.get("correction_issue_ids"):
            self.error("REVIEW_LINEAGE", path, "non-correction review carries correction lineage")
        review_ids = list(review.get("evidence_ids", []))
        binding_ids = [p.get("evidence_id") for p in binding.get("artifacts", [])]
        if sorted(review_ids) != sorted(binding_ids) or sorted(review_ids) != sorted(audit.get("evidence_ids", [])):
            self.error("REVIEW_EVIDENCE_SET", path, "review, binding, and audit evidence IDs differ")
        if binding.get("evidence_set_digest") != audit.get("evidence_set_digest"):
            self.error("REVIEW_EVIDENCE_DIGEST", path, "review and audit evidence-set digests differ")
        if review.get("approval_presentation_id") != audit.get("approval_presentation_id") or review.get("approval_presentation_digest") != audit.get("approval_presentation_digest"):
            self.error("APPROVAL_PRESENTATION_BINDING", path, "review and audit bind different approval presentations")
        for issue in review.get("issues", []):
            if issue.get("audit_run_id") != audit.get("id") or issue.get("subject_version") != binding.get("subject_version"):
                self.error("ISSUE_SUBJECT", f"{path}.issues.{issue.get('id')}", "issue belongs to another audit or subject")
            if not set(issue.get("evidence_ids", [])).issubset(set(review_ids)):
                self.error("ISSUE_EVIDENCE", f"{path}.issues.{issue.get('id')}", "issue cites evidence outside this review")
            if str(issue.get("rule_id", "")).startswith("P4-") and issue.get("severity") not in {"minor", "advisory"}:
                self.error("P4_SEVERITY", f"{path}.issues.{issue.get('id')}", "P4-only issue severity is too high")
        open_material = [i for i in review.get("issues", []) if i.get("status") == "open" and i.get("severity") in {"blocking", "major"}]
        if review.get("result") == "PASS" and review.get("issues"):
            self.error("RESULT_DERIVATION", path, "PASS requires zero issues")
        if review.get("result") == "PASS_WITH_NOTES":
            if not review.get("issues") or any(i.get("severity") not in {"minor", "advisory"} for i in review.get("issues", [])):
                self.error("RESULT_DERIVATION", path, "PASS_WITH_NOTES permits only minor/advisory issues")
            for issue in review.get("issues", []):
                rule = self.rules.get(issue.get("rule_id"))
                if not rule or rule.get("priority") not in {"p3", "p4"}:
                    self.error("NOTES_PRIORITY", f"{path}.issues.{issue.get('id')}", "PASS_WITH_NOTES issue must resolve to P3/P4")
        if review.get("result") == "FAIL" and not open_material:
            self.error("RESULT_DERIVATION", path, "FAIL requires an open major/blocking issue")

    def validate_gate_decision(self, decision_id: str, decision: dict[str, Any]) -> None:
        path = f"gate_history.{decision_id}"
        audit = self.audits.get(decision.get("audit_run_id"))
        review = self.reviews.get(decision.get("review_record_id"))
        if not audit or not review:
            self.error("GATE_LINK", path, "gate decision must resolve audit and review")
            return
        if decision.get("gate_id") != audit.get("gate_id") or review.get("audit_run_id") != audit.get("id"):
            self.error("GATE_AUDIT", path, "gate, audit, and review identities differ")
        if decision.get("status") != review.get("result"):
            self.error("GATE_RESULT", path, "gate status differs from review result")
        if decision.get("actor") != review.get("reviewer_actor"):
            self.error("GATE_ACTOR", path, "gate actor differs from review actor")
        if decision.get("subject_version") != review.get("subject_binding", {}).get("subject_version"):
            self.error("GATE_VERSION", path, "gate subject version differs from review")
        if sorted(decision.get("evidence_ids", [])) != sorted(review.get("evidence_ids", [])):
            self.error("GATE_EVIDENCE", path, "gate evidence differs from review evidence")
        if decision.get("evidence_set_digest") != review.get("subject_binding", {}).get("evidence_set_digest"):
            self.error("GATE_EVIDENCE_DIGEST", path, "gate evidence-set digest differs from review")
        if decision.get("approval_presentation_id") != review.get("approval_presentation_id") or decision.get("approval_presentation_digest") != review.get("approval_presentation_digest"):
            self.error("APPROVAL_PRESENTATION_BINDING", path, "gate decision and review bind different approval presentations")
        expected_blocking = sorted(i.get("id") for i in review.get("issues", []) if i.get("status") == "open" and i.get("severity") in {"blocking", "major"})
        if sorted(decision.get("blocking_issue_ids", [])) != expected_blocking:
            self.error("GATE_BLOCKING_IDS", path, "gate blocking IDs do not equal current open major/blocking issues")

    def current_subject_version(self, gate_id: str) -> str | None:
        if gate_id == "intent_sufficiency":
            return (self.bundle.get("intent_contract") or {}).get("contract_version")
        if gate_id in {"reference_review_a", "user_reference_approval"}:
            return (self.bundle.get("visual_contract") or {}).get("contract_version")
        return (self.bundle.get("implementation_contract") or {}).get("contract_version")

    def validate_current_gate_projection(self) -> None:
        for gate_id, gate in (self.bundle.get("workflow_gates") or {}).items():
            path = f"workflow_gates.{gate_id}"
            if gate.get("status") == "PENDING":
                for key in ["decision_id", "audit_run_id", "review_record_id", "subject_version", "evidence_set_digest"]:
                    if gate.get(key) is not None:
                        self.error("PENDING_GATE", path, f"pending gate has {key}")
                if gate.get("evidence_ids") or gate.get("blocking_issue_ids"):
                    self.error("PENDING_GATE", path, "pending gate has decision evidence")
                continue
            decision = self.gate_decisions.get(gate.get("decision_id"))
            if not decision:
                self.error("GATE_PROJECTION", path, "current gate decision_id does not resolve")
                continue
            expected = {
                "status": decision.get("status"), "actor": decision.get("actor"), "checked_at": decision.get("checked_at"),
                "evidence_ids": decision.get("evidence_ids"), "blocking_issue_ids": decision.get("blocking_issue_ids"),
                "decision_id": decision.get("decision_id"), "audit_run_id": decision.get("audit_run_id"),
                "review_record_id": decision.get("review_record_id"), "subject_version": decision.get("subject_version"),
                "evidence_set_digest": decision.get("evidence_set_digest"), "notes": decision.get("notes"),
            }
            if "approval_presentation_id" in decision or "approval_presentation_id" in gate:
                expected["approval_presentation_id"] = decision.get("approval_presentation_id")
                expected["approval_presentation_digest"] = decision.get("approval_presentation_digest")
            if gate != expected:
                self.error("GATE_PROJECTION", path, "workflow gate is not an exact projection of gate history")
            if gate.get("subject_version") != self.current_subject_version(gate_id):
                self.error("STALE_GATE", path, "gate does not bind the current subject version")
            if decision.get("gate_id") != gate_id:
                self.error("GATE_ID", path, "projected decision belongs to another gate")
            audit = self.audits.get(decision.get("audit_run_id")) or {}
            selected_profile = self.selected_governance_profile()
            if gate_id in {"reference_review_a", "implementation_review_b"} and selected_profile and audit.get("governance_profile") != selected_profile:
                self.error("STALE_GOVERNANCE_PROFILE", path, "gate was decided under another governance profile")
            self.validate_coverage(decision)

    def validate_coverage(self, decision: dict[str, Any]) -> None:
        audit = self.audits.get(decision.get("audit_run_id")) or {}
        missing: list[str] = []
        artifacts = [self.evidence.get(i) for i in audit.get("evidence_ids", [])]
        for requirement in audit.get("required_coverage", []):
            for kind in requirement.get("required_evidence_kinds", []):
                found = any(
                    a and a.get("kind") == kind
                    and (requirement.get("viewport_id") is None or a.get("viewport_id") == requirement.get("viewport_id"))
                    and (requirement.get("state_id") is None or a.get("state_id") == requirement.get("state_id"))
                    for a in artifacts
                )
                if not found:
                    missing.append(f"{requirement.get('id')}:{kind}")
        if missing and decision.get("status") in {"PASS", "PASS_WITH_NOTES"}:
            self.error("COVERAGE_MATRIX", f"gate_history.{decision.get('decision_id')}", "missing coverage: " + ", ".join(missing))
        elif missing:
            self.warn("NEGATIVE_COVERAGE", f"gate_history.{decision.get('decision_id')}", "failed run lacks normal coverage: " + ", ".join(missing))

    def validate_transfer_losses(self) -> None:
        implementation = self.bundle.get("implementation_contract")
        if not isinstance(implementation, dict):
            return
        base_path = "implementation_contract"
        profile = implementation.get("transfer_fidelity_profile")
        selected_fidelity: str | None = None
        factors: set[str] = set()
        if not isinstance(profile, dict):
            self.error("TRANSFER_FIDELITY_PROFILE", f"{base_path}.transfer_fidelity_profile", "frontend implementation requires a locked transfer-fidelity profile")
        else:
            selected_fidelity = profile.get("value")
            declared_minimum = profile.get("minimum")
            raw_factors = profile.get("factors", [])
            factors = set(raw_factors) if isinstance(raw_factors, list) else set()
            if profile.get("locked") is not True or selected_fidelity not in TRANSFER_FIDELITY_RANK or declared_minimum not in TRANSFER_FIDELITY_RANK:
                self.error("TRANSFER_FIDELITY_PROFILE", f"{base_path}.transfer_fidelity_profile", "transfer-fidelity value/minimum must be recognized and locked")
            if factors & TRANSFER_FORENSIC_FACTORS:
                derived_minimum = "forensic"
            elif factors & TRANSFER_STANDARD_FACTORS:
                derived_minimum = "standard"
            elif factors == {"compact_default"}:
                derived_minimum = "compact"
            else:
                derived_minimum = None
                self.error("TRANSFER_FIDELITY_FACTORS", f"{base_path}.transfer_fidelity_profile.factors", "factors do not produce one unambiguous transfer-fidelity floor")
            if derived_minimum and declared_minimum != derived_minimum:
                self.error("TRANSFER_FIDELITY_FLOOR", f"{base_path}.transfer_fidelity_profile.minimum", f"declared minimum {declared_minimum} does not equal derived floor {derived_minimum}")
            if selected_fidelity in TRANSFER_FIDELITY_RANK and derived_minimum and TRANSFER_FIDELITY_RANK[selected_fidelity] < TRANSFER_FIDELITY_RANK[derived_minimum]:
                self.error("TRANSFER_FIDELITY_DOWNGRADE", f"{base_path}.transfer_fidelity_profile.value", "selected transfer fidelity is below the derived floor")
            if "regulated_reproduction" in factors and self.selected_governance_profile() != "strict":
                self.error("TRANSFER_GOVERNANCE_COUPLING", f"{base_path}.transfer_fidelity_profile.factors", "regulated reproduction also requires Strict governance")
            selector = profile.get("selected_by", "executor")
            if selector in {"user", "project"}:
                authority = self.sources.get(profile.get("authority_source_id"))
                if not authority or authority.get("authority") != selector:
                    self.error("TRANSFER_FIDELITY_AUTHORITY", f"{base_path}.transfer_fidelity_profile", "user/project transfer-fidelity selection lacks matching authority")

        policy = implementation.get("transfer_loss_policy")
        expected_policy = {
            "semantic_loss_allowed": False,
            "identity_loss_allowed": False,
            "undeclared_loss_fails_gate": True,
            "budget_exceedance_action": "correction_or_reapproval",
        }
        if not isinstance(policy, dict) or any(policy.get(key) != value for key, value in expected_policy.items()):
            self.error("TRANSFER_LOSS_POLICY", f"{base_path}.transfer_loss_policy", "frontend implementation requires the canonical no-semantic/no-identity-loss policy")
        elif policy.get("assessment_profile_id") != "web-runtime-core-v1":
            self.error("TRANSFER_LOSS_ASSESSMENT", f"{base_path}.transfer_loss_policy", "transfer-loss assessment must use the versioned all-domain profile")
        elif not all(isinstance(policy.get(key), str) and policy.get(key) for key in ["assessment_method", "assessed_by"]):
            self.error("TRANSFER_LOSS_ASSESSMENT", f"{base_path}.transfer_loss_policy", "transfer-loss assessment lacks method or assessor")
        elif parse_time(policy.get("assessed_at")) is None:
            self.error("TRANSFER_LOSS_ASSESSMENT", f"{base_path}.transfer_loss_policy", "transfer-loss assessment lacks a valid timestamp")

        register = implementation.get("transfer_loss_register")
        if not isinstance(register, list):
            self.error("TRANSFER_LOSS_REGISTER", f"{base_path}.transfer_loss_register", "frontend implementation requires a transfer-loss register")
            return
        if len(register) > 3 and "multiple_material_losses" not in factors:
            self.error("TRANSFER_FIDELITY_ESCALATION", f"{base_path}.transfer_loss_register", "four or more material losses require the multiple_material_losses factor")
        if selected_fidelity == "compact" and len(register) > 3:
            self.error("TRANSFER_FIDELITY_ESCALATION", f"{base_path}.transfer_fidelity_profile.value", "Compact permits at most three material losses")
        entries: dict[str, dict[str, Any]] = {}
        approved_deviations = {
            deviation.get("id"): deviation
            for deviation in implementation.get("allowed_deviations", [])
            if isinstance(deviation, dict)
        }
        active_stage = (self.bundle.get("lifecycle") or {}).get("stage")
        coverage_requirements = {
            requirement.get("id"): requirement
            for requirement in ((implementation.get("review_freeze") or {}).get("required_coverage", []))
            if isinstance(requirement, dict)
        }
        for index, entry in enumerate(register):
            path = f"{base_path}.transfer_loss_register[{index}]"
            if not isinstance(entry, dict):
                self.error("TRANSFER_LOSS_ENTRY", path, "transfer-loss entry must be an object")
                continue
            loss_id = entry.get("id")
            if not isinstance(loss_id, str) or not loss_id:
                self.error("TRANSFER_LOSS_ID", path, "transfer-loss entry lacks a stable ID")
                continue
            if loss_id in entries:
                self.error("TRANSFER_LOSS_ID", path, f"duplicate transfer-loss ID {loss_id}")
            entries[loss_id] = entry

            coverage_ids = entry.get("required_coverage_ids", [])
            if selected_fidelity == "forensic" and not coverage_ids:
                self.error("TRANSFER_FIDELITY_FORENSIC", path, "Forensic transfer loss requires at least one coverage ID")
            if selected_fidelity == "forensic" and (entry.get("measurement") or {}).get("precision") == "ordinal_proxy":
                self.error("TRANSFER_FIDELITY_FORENSIC", path, "Forensic transfer loss cannot use ordinal proxy measurement")
            for coverage_id in coverage_ids:
                if coverage_id not in coverage_requirements:
                    self.error("TRANSFER_LOSS_COVERAGE", path, f"unresolved current coverage requirement {coverage_id}")

            for rule_id in entry.get("source_rule_ids", []):
                if rule_id not in self.rules:
                    self.error("TRANSFER_LOSS_RULE", path, f"unresolved current rule {rule_id}")
            for pointer in entry.get("source_paths", []):
                if not isinstance(pointer, str) or not pointer.startswith(("/intent_contract", "/style_memory", "/visual_contract", "/constraint_stack")):
                    self.error("TRANSFER_LOSS_PATH", path, f"source path {pointer!r} is not an approved upstream contract path")
                    continue
                found, _ = resolve_json_pointer(self.bundle, pointer)
                if not found:
                    self.error("TRANSFER_LOSS_PATH", path, f"source path {pointer} does not resolve in the current bundle")

            evidence_ids = entry.get("evidence_ids", [])
            evidence_kinds: set[str] = set()
            for evidence_id in evidence_ids:
                artifact = self.evidence.get(evidence_id)
                if not artifact:
                    self.error("TRANSFER_LOSS_EVIDENCE", path, f"unresolved executor evidence {evidence_id}")
                else:
                    evidence_kinds.add(artifact.get("kind"))
            missing_kinds = set(entry.get("planned_evidence_kinds", [])) - evidence_kinds
            if entry.get("status") != "planned" and missing_kinds:
                self.error("TRANSFER_LOSS_EVIDENCE", path, "missing planned evidence kinds: " + ", ".join(sorted(missing_kinds)))

            status = entry.get("status")
            observed = entry.get("observed_score")
            maximum = (entry.get("measurement") or {}).get("maximum_acceptable_score")
            if active_stage in {"implementation_review", "accepted"} and status == "planned":
                self.error("TRANSFER_LOSS_UNRESOLVED", path, "a frozen or accepted implementation cannot carry a planned loss")
            if status == "verified_within_budget" and isinstance(observed, (int, float)) and isinstance(maximum, (int, float)) and observed > maximum:
                self.error("TRANSFER_LOSS_BUDGET", path, "within-budget status exceeds the declared maximum")
            if status == "exceeds_budget" and isinstance(observed, (int, float)) and isinstance(maximum, (int, float)) and observed <= maximum:
                self.error("TRANSFER_LOSS_BUDGET", path, "exceeds-budget status does not exceed the declared maximum")
            if (entry.get("affects_semantics") or entry.get("affects_identity")) and status == "verified_within_budget":
                self.error("TRANSFER_LOSS_INVARIANT", path, "semantic or identity loss cannot be accepted as within budget")

            deviation_id = entry.get("deviation_id")
            if entry.get("requires_deviation"):
                deviation = approved_deviations.get(deviation_id)
                if not deviation or deviation.get("status") != "approved":
                    self.error("TRANSFER_LOSS_DEVIATION", path, "required deviation does not resolve to an approved implementation deviation")
            elif deviation_id is not None:
                self.error("TRANSFER_LOSS_DEVIATION", path, "a non-deviation loss entry carries a deviation ID")

        gate = (self.bundle.get("workflow_gates") or {}).get("implementation_review_b") or {}
        if gate.get("status") == "PENDING":
            return
        review = self.reviews.get(gate.get("review_record_id"))
        if not review or review.get("reviewer_kind") != "frontend_reviewer_b":
            return
        path = f"review_history.{review.get('id')}.transfer_loss_results"
        results = review.get("transfer_loss_results")
        if not isinstance(results, list):
            self.error("TRANSFER_LOSS_REVIEW", path, "current Gate B review lacks transfer-loss results")
            return
        result_ids = [result.get("loss_id") for result in results if isinstance(result, dict)]
        if len(result_ids) != len(set(result_ids)) or set(result_ids) != set(entries):
            self.error("TRANSFER_LOSS_REVIEW", path, "Gate B must review every current transfer-loss ID exactly once")
        review_evidence = set(review.get("evidence_ids", []))
        for index, result in enumerate(results):
            result_path = f"{path}[{index}]"
            if not isinstance(result, dict):
                self.error("TRANSFER_LOSS_REVIEW", result_path, "transfer-loss result must be an object")
                continue
            loss_id = result.get("loss_id")
            entry = entries.get(loss_id)
            evidence_ids = set(result.get("evidence_ids", []))
            if not evidence_ids or not evidence_ids.issubset(review_evidence):
                self.error("TRANSFER_LOSS_REVIEW_EVIDENCE", result_path, "loss result cites evidence outside the current Gate B review")
            for evidence_id in evidence_ids:
                artifact = self.evidence.get(evidence_id) or {}
                if artifact.get("source") != "reviewer" or artifact.get("audit_run_id") != review.get("audit_run_id"):
                    self.error("TRANSFER_LOSS_REVIEW_EVIDENCE", result_path, f"{evidence_id} is not fresh reviewer evidence for this audit")
            if not entry:
                continue
            result_artifacts = [self.evidence.get(evidence_id) for evidence_id in evidence_ids]
            for coverage_id in entry.get("required_coverage_ids", []):
                requirement = coverage_requirements.get(coverage_id)
                if not requirement:
                    continue
                missing_kinds = []
                for kind in requirement.get("required_evidence_kinds", []):
                    found = any(
                        artifact
                        and artifact.get("kind") == kind
                        and (requirement.get("viewport_id") is None or artifact.get("viewport_id") == requirement.get("viewport_id"))
                        and (requirement.get("state_id") is None or artifact.get("state_id") == requirement.get("state_id"))
                        for artifact in result_artifacts
                    )
                    if not found:
                        missing_kinds.append(kind)
                if missing_kinds:
                    self.error("TRANSFER_LOSS_REVIEW_COVERAGE", result_path, f"coverage {coverage_id} is missing reviewer evidence kinds: " + ", ".join(missing_kinds))
            reviewer_score = result.get("reviewer_observed_score")
            maximum = (entry.get("measurement") or {}).get("maximum_acceptable_score")
            result_status = result.get("result")
            if result_status == "confirmed_within_budget":
                if entry.get("status") != "verified_within_budget":
                    self.error("TRANSFER_LOSS_REVIEW_RESULT", result_path, "reviewer confirmed an executor entry that was not frozen within budget")
                if isinstance(reviewer_score, (int, float)) and isinstance(maximum, (int, float)) and reviewer_score > maximum:
                    self.error("TRANSFER_LOSS_REVIEW_RESULT", result_path, "reviewer score exceeds the frozen budget")
            elif result_status == "exceeds_budget" and isinstance(reviewer_score, (int, float)) and isinstance(maximum, (int, float)) and reviewer_score <= maximum:
                self.error("TRANSFER_LOSS_REVIEW_RESULT", result_path, "reviewer exceeds-budget result does not exceed the frozen maximum")

        if gate.get("status") in {"PASS", "PASS_WITH_NOTES"}:
            unresolved = [entry_id for entry_id, entry in entries.items() if entry.get("status") != "verified_within_budget" or entry.get("affects_semantics") or entry.get("affects_identity")]
            nonpassing = [result.get("loss_id") for result in results if result.get("result") != "confirmed_within_budget"]
            if unresolved or nonpassing:
                self.error("TRANSFER_LOSS_GATE_RESULT", path, "a passing Gate B contains unresolved or nonpassing transfer loss")

    def validate_conflicts(self) -> None:
        stack = self.bundle.get("constraint_stack") or {}
        for i, conflict in enumerate(stack.get("active_conflicts", [])):
            path = f"constraint_stack.active_conflicts[{i}]"
            rule_ids = conflict.get("rule_ids", [])
            for rule_id in rule_ids:
                if rule_id not in self.rules:
                    self.error("CONFLICT_RULE", path, f"unresolved conflict rule {rule_id}")
            winner = conflict.get("winner_rule_id")
            if winner is not None and winner not in rule_ids:
                self.error("CONFLICT_WINNER", path, "winner_rule_id is not part of the conflict")
            if conflict.get("status") == "resolved" and not winner:
                self.error("CONFLICT_RESOLUTION", path, "resolved conflict lacks a winner")
            if conflict.get("status") in {"open", "blocked"}:
                priorities = {self.rules.get(r, {}).get("priority") for r in rule_ids}
                if priorities & {"p0", "p1", "p2"}:
                    for gate_id, gate in (self.bundle.get("workflow_gates") or {}).items():
                        if gate.get("status") in {"PASS", "PASS_WITH_NOTES"}:
                            self.error("BLOCKING_CONFLICT", f"workflow_gates.{gate_id}", "passing gate exists with unresolved P0-P2 conflict")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("contract", type=Path)
    parser.add_argument("--stage", choices=list(GATE_REVIEWER_KIND), help="Require this gate to be present in the bundle")
    parser.add_argument("--verify-files", action="store_true", help="Recompute accessible local evidence files")
    args = parser.parse_args(argv)
    try:
        bundle = json.loads(args.contract.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(json.dumps({"valid": False, "errors": [{"code": "INPUT", "path": str(args.contract), "message": str(exc)}]}, ensure_ascii=False, indent=2))
        return 2
    validator = IntegrityValidator(bundle, args.contract.resolve(), args.verify_files, args.stage)
    report = validator.validate()
    if args.stage and args.stage not in (bundle.get("workflow_gates") or {}):
        report["valid"] = False
        report["errors"].append({"code": "STAGE", "path": "workflow_gates", "message": f"missing gate {args.stage}"})
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
