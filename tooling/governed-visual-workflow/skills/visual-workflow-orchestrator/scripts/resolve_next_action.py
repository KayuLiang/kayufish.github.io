#!/usr/bin/env python3
"""Return one legal next action for a Visual Product Contract 4.0 bundle."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any


PASSING = {"PASS", "PASS_WITH_NOTES"}
GATE_IDS = [
    "intent_sufficiency",
    "reference_review_a",
    "user_reference_approval",
    "implementation_review_b",
    "user_final_approval",
]
PROFILE_RANK = {"lite": 0, "standard": 1, "strict": 2}


def pointer(value: Any, *keys: str, default: Any = None) -> Any:
    current = value
    for key in keys:
        if not isinstance(current, dict) or key not in current:
            return default
        current = current[key]
    return current


def blocker(code: str, path: str, message: str, owner: str) -> dict[str, str]:
    return {"code": code, "path": path, "message": message, "owner": owner}


def blocked(bundle: dict[str, Any], reasons: list[dict[str, str]], integrity: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "status": "BLOCKED",
        "contract_id": bundle.get("contract_id"),
        "current_stage": pointer(bundle, "lifecycle", "stage"),
        "next_skill": None,
        "action": None,
        "completion_route": pointer(bundle, "intent_contract", "delivery", "completion_route", "value"),
        "governance_profile": pointer(bundle, "intent_contract", "governance_profile", "value"),
        "blocking_reasons": reasons,
        "integrity_check": integrity or {"status": "not_run"},
    }


def next_action(bundle: dict[str, Any], skill: str, action: str, required: list[str], integrity: dict[str, Any]) -> dict[str, Any]:
    return {
        "status": "NEXT_ACTION",
        "contract_id": bundle.get("contract_id"),
        "current_stage": pointer(bundle, "lifecycle", "stage"),
        "next_skill": skill,
        "action": action,
        "completion_route": pointer(bundle, "intent_contract", "delivery", "completion_route", "value"),
        "governance_profile": pointer(bundle, "intent_contract", "governance_profile", "value"),
        "required_inputs": required,
        "blocking_reasons": [],
        "integrity_check": integrity,
    }


def terminal(bundle: dict[str, Any], status: str, action: str, integrity: dict[str, Any]) -> dict[str, Any]:
    return {
        "status": status,
        "contract_id": bundle.get("contract_id"),
        "current_stage": pointer(bundle, "lifecycle", "stage"),
        "next_skill": None,
        "action": action,
        "completion_route": pointer(bundle, "intent_contract", "delivery", "completion_route", "value"),
        "governance_profile": pointer(bundle, "intent_contract", "governance_profile", "value"),
        "required_inputs": [],
        "blocking_reasons": [],
        "integrity_check": integrity,
    }


def structural_errors(bundle: Any) -> list[dict[str, str]]:
    if not isinstance(bundle, dict):
        return [blocker("NOT_AN_OBJECT", "/", "Contract bundle must be a JSON object", "visual-intent-compiler")]
    errors = []
    required = ["schema_version", "contract_id", "lifecycle", "intent_contract", "style_memory", "visual_contract", "implementation_contract", "workflow_gates"]
    for key in required:
        if key not in bundle:
            errors.append(blocker("MISSING_FIELD", f"/{key}", "Required routing field is absent", "visual-intent-compiler"))
    gates = bundle.get("workflow_gates")
    if not isinstance(gates, dict):
        errors.append(blocker("INVALID_GATES", "/workflow_gates", "workflow_gates must be an object", "visual-intent-compiler"))
    else:
        for gate_id in GATE_IDS:
            status = pointer(gates, gate_id, "status")
            if status not in {"PENDING", "PASS", "PASS_WITH_NOTES", "FAIL", "WAIVED"}:
                errors.append(blocker("INVALID_GATE_STATUS", f"/workflow_gates/{gate_id}/status", f"Invalid gate status: {status}", "gate-owner"))
            if status == "WAIVED":
                errors.append(blocker("UNSUPPORTED_WAIVER", f"/workflow_gates/{gate_id}/status", "Schema 4.0 has no lawful routing semantics for this waiver", "contract-authority"))
    return errors


def progression_errors(bundle: dict[str, Any]) -> list[dict[str, str]]:
    gates = bundle["workflow_gates"]
    errors = []
    statuses = [pointer(gates, gate, "status") for gate in GATE_IDS]
    for index in range(1, len(statuses)):
        if statuses[index] != "PENDING":
            for upstream in range(index):
                if statuses[upstream] not in PASSING:
                    errors.append(blocker(
                        "UPSTREAM_GATE_NOT_PASSED",
                        f"/workflow_gates/{GATE_IDS[index]}/status",
                        f"{GATE_IDS[index]} is {statuses[index]} while {GATE_IDS[upstream]} is {statuses[upstream]}",
                        "contract-integrity",
                    ))
                    break
    return errors


def locked_decision_errors(bundle: dict[str, Any]) -> list[dict[str, str]]:
    stage = pointer(bundle, "lifecycle", "stage")
    if stage in {"draft", "clarifying"}:
        return []
    errors = []
    paths = [
        ("/intent_contract/delivery/completion_route", pointer(bundle, "intent_contract", "delivery", "completion_route")),
        ("/intent_contract/governance_profile", pointer(bundle, "intent_contract", "governance_profile")),
        ("/intent_contract/governance_minimum_profile", pointer(bundle, "intent_contract", "governance_minimum_profile")),
    ]
    for path, decision in paths:
        if not isinstance(decision, dict) or decision.get("status") != "confirmed" or decision.get("locked") is not True:
            errors.append(blocker("DECISION_NOT_LOCKED", path, "Routing decision must be confirmed and locked", "visual-intent-compiler"))
    return errors


def style_errors(bundle: dict[str, Any]) -> list[dict[str, str]]:
    if pointer(bundle, "workflow_gates", "intent_sufficiency", "status") not in PASSING:
        return []
    style = bundle.get("style_memory")
    if not isinstance(style, dict):
        return [blocker("STYLE_MEMORY_MISSING", "/style_memory", "Passed intent requires a style memory", "visual-intent-compiler")]
    errors = []
    if style.get("status") != "confirmed":
        errors.append(blocker("STYLE_NOT_CONFIRMED", "/style_memory/status", "Style memory is not confirmed", "visual-intent-compiler"))
    if pointer(style, "storage", "persisted") is not True or pointer(style, "storage", "sync_status") != "current":
        errors.append(blocker("STYLE_STORAGE_NOT_CURRENT", "/style_memory/storage", "Style memory must be persisted and current", "visual-style-registry"))
    return errors


def profile_errors(bundle: dict[str, Any]) -> list[dict[str, str]]:
    selected = pointer(bundle, "intent_contract", "governance_profile", "value")
    minimum = pointer(bundle, "intent_contract", "governance_minimum_profile", "value")
    route = pointer(bundle, "intent_contract", "delivery", "completion_route", "value")
    errors = []
    if selected not in PROFILE_RANK or minimum not in PROFILE_RANK:
        errors.append(blocker("INVALID_PROFILE", "/intent_contract/governance_profile", "Selected and minimum profiles must be lite, standard, or strict", "visual-intent-compiler"))
    elif PROFILE_RANK[selected] < PROFILE_RANK[minimum]:
        errors.append(blocker("PROFILE_BELOW_FLOOR", "/intent_contract/governance_profile/value", f"Selected {selected} is below minimum {minimum}", "visual-intent-compiler"))
    if route == "frontend_implementation" and selected == "lite":
        errors.append(blocker("LITE_FRONTEND_FORBIDDEN", "/intent_contract/governance_profile/value", "Frontend implementation requires Standard or Strict", "visual-intent-compiler"))
    if route not in {"static_artifact", "frontend_implementation", "other_implementation"}:
        errors.append(blocker("INVALID_COMPLETION_ROUTE", "/intent_contract/delivery/completion_route/value", f"Unknown route: {route}", "visual-intent-compiler"))
    return errors


def latest_integrity_stage(bundle: dict[str, Any]) -> str:
    gates = bundle["workflow_gates"]
    if pointer(gates, "user_final_approval", "status") != "PENDING":
        return "user_final_approval"
    if pointer(gates, "implementation_review_b", "status") != "PENDING" or bundle.get("implementation_contract") is not None:
        return "implementation_review_b"
    if pointer(gates, "user_reference_approval", "status") != "PENDING":
        return "user_reference_approval"
    if pointer(gates, "reference_review_a", "status") != "PENDING" or bundle.get("visual_contract") is not None:
        return "reference_review_a"
    return "intent_sufficiency"


def run_integrity(contract_path: Path, bundle: dict[str, Any], verify_files: bool) -> dict[str, Any]:
    validator = Path(__file__).resolve().parents[2] / "visual-intent-compiler" / "scripts" / "validate_contract_integrity.py"
    stage = latest_integrity_stage(bundle)
    command = [sys.executable, "-X", "utf8", str(validator), str(contract_path), "--stage", stage]
    if verify_files:
        command.append("--verify-files")
    result = subprocess.run(command, text=True, encoding="utf-8", capture_output=True)
    combined = (result.stdout + "\n" + result.stderr).strip().splitlines()
    return {
        "status": "passed" if result.returncode == 0 else "failed",
        "stage": stage,
        "exit_code": result.returncode,
        "diagnostics": combined[:20],
        "truncated": len(combined) > 20,
    }


def lifecycle_guard(bundle: dict[str, Any], allowed: set[str], target: str) -> list[dict[str, str]]:
    stage = pointer(bundle, "lifecycle", "stage")
    if stage not in allowed:
        return [blocker("LIFECYCLE_GATE_MISMATCH", "/lifecycle/stage", f"Stage {stage} cannot route to {target}", "current-stage-owner")]
    return []


def resolve(bundle: dict[str, Any], integrity: dict[str, Any]) -> dict[str, Any]:
    stage = pointer(bundle, "lifecycle", "stage")
    gates = bundle["workflow_gates"]
    intent = pointer(gates, "intent_sufficiency", "status")
    gate_a = pointer(gates, "reference_review_a", "status")
    user_ref = pointer(gates, "user_reference_approval", "status")
    gate_b = pointer(gates, "implementation_review_b", "status")
    final = pointer(gates, "user_final_approval", "status")
    route = pointer(bundle, "intent_contract", "delivery", "completion_route", "value")
    profile = pointer(bundle, "intent_contract", "governance_profile", "value")

    if stage == "superseded":
        return terminal(bundle, "COMPLETE", "superseded_contract_no_action", integrity)
    if integrity.get("status") == "failed":
        return blocked(bundle, [blocker("CONTRACT_INTEGRITY_FAILED", "/", "Deterministic contract integrity validation failed", "current-stage-owner")], integrity)
    if stage == "accepted":
        if final in PASSING:
            return terminal(bundle, "COMPLETE", "frontend_visual_product_accepted", integrity)
        return blocked(bundle, [blocker("ACCEPTED_WITHOUT_FINAL_PASS", "/lifecycle/stage", "Accepted lifecycle requires final approval PASS or PASS_WITH_NOTES", "visual-final-approval")], integrity)

    if intent not in PASSING:
        problems = lifecycle_guard(bundle, {"draft", "clarifying", "intent_ready"}, "visual-intent-compiler")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-intent-compiler", "clarify_or_revalidate_intent", ["/intent_contract", "/style_memory", "/constraint_stack", "/sources"], integrity)

    visual = bundle.get("visual_contract")
    if visual is None:
        problems = lifecycle_guard(bundle, {"intent_ready", "visualizing"}, "visual-reference-generator")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-reference-generator", "generate_reference_candidate", ["/intent_contract", "/style_memory", "/constraint_stack"], integrity)

    candidate_status = pointer(visual, "generation_evidence", "candidate_status")
    freeze_a = pointer(visual, "generation_evidence", "review_freeze")
    if gate_a == "PENDING":
        problems = lifecycle_guard(bundle, {"visualizing", "reference_review"}, "reference_gate_a")
        if problems:
            return blocked(bundle, problems, integrity)
        if profile == "strict" and isinstance(freeze_a, dict) and freeze_a.get("status") == "frozen" and candidate_status == "UNREVIEWED_REFERENCE":
            return next_action(bundle, "visual-reference-reviewer-a", "perform_strict_gate_a", ["/visual_contract", "/visual_contract/generation_evidence/review_freeze"], integrity)
        return next_action(bundle, "visual-reference-generator", "prepare_or_run_gate_a", ["/visual_contract", "/style_memory"], integrity)
    if gate_a == "FAIL":
        problems = lifecycle_guard(bundle, {"reference_review"}, "visual-reference-generator")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-reference-generator", "correct_failed_reference", ["/visual_contract", "/workflow_gates/reference_review_a", "/review_history"], integrity)
    expected_candidate = "REVIEWED_PASS" if gate_a == "PASS" else "REVIEWED_WITH_NOTES"
    if candidate_status != expected_candidate:
        return blocked(bundle, [blocker("CANDIDATE_GATE_MISMATCH", "/visual_contract/generation_evidence/candidate_status", f"Expected {expected_candidate} for Gate A {gate_a}", "gate-a-owner")], integrity)

    if route in {"static_artifact", "other_implementation"}:
        if user_ref != "PENDING" or gate_b != "PENDING" or final != "PENDING" or bundle.get("implementation_contract") is not None:
            return blocked(bundle, [blocker("NONFRONTEND_DOWNSTREAM_STATE", "/workflow_gates", "Static/other implementation routes must not enter frontend approvals or implementation", "contract-integrity")], integrity)
        if stage != "reference_review":
            return blocked(bundle, lifecycle_guard(bundle, {"reference_review"}, "route completion"), integrity)
        if route == "static_artifact":
            return terminal(bundle, "COMPLETE", "static_artifact_gate_a_reviewed_and_delivered_by_stage_contract", integrity)
        return terminal(bundle, "EXTERNAL_HANDOFF_REQUIRED", "route_to_authorized_nonfrontend_implementation_discipline", integrity)

    if user_ref == "PENDING":
        problems = lifecycle_guard(bundle, {"reference_review"}, "visual-reference-approval")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-reference-approval", "present_reference_decision_card", ["/visual_contract", "/workflow_gates/reference_review_a", "/approval_presentations"], integrity)
    if user_ref == "FAIL":
        return blocked(bundle, [blocker("CORRECTION_OWNER_REQUIRED", "/workflow_gates/user_reference_approval", "The user requested changes, but schema 4.0 does not encode a deterministic correction owner", "visual-reference-approval")], integrity)

    implementation = bundle.get("implementation_contract")
    if implementation is None:
        problems = lifecycle_guard(bundle, {"reference_approved", "implementing"}, "visual-frontend-executor")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-frontend-executor", "compile_and_implement_frontend", ["/visual_contract", "/workflow_gates/user_reference_approval", "/style_memory"], integrity)

    freeze_b = pointer(implementation, "review_freeze")
    if gate_b == "PENDING":
        problems = lifecycle_guard(bundle, {"implementing", "implementation_review"}, "implementation_gate_b")
        if problems:
            return blocked(bundle, problems, integrity)
        if profile == "strict" and isinstance(freeze_b, dict) and freeze_b.get("status") == "frozen":
            return next_action(bundle, "visual-frontend-reviewer-b", "perform_strict_gate_b", ["/implementation_contract", "/implementation_contract/review_freeze"], integrity)
        return next_action(bundle, "visual-frontend-executor", "implement_or_run_embedded_gate_b", ["/implementation_contract", "/visual_contract"], integrity)
    if gate_b == "FAIL":
        problems = lifecycle_guard(bundle, {"implementation_review"}, "visual-frontend-executor")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-frontend-executor", "correct_failed_implementation", ["/implementation_contract", "/workflow_gates/implementation_review_b", "/review_history"], integrity)

    if final == "PENDING":
        problems = lifecycle_guard(bundle, {"implementation_review"}, "visual-final-approval")
        if problems:
            return blocked(bundle, problems, integrity)
        return next_action(bundle, "visual-final-approval", "present_final_decision_card", ["/implementation_contract", "/workflow_gates/implementation_review_b", "/approval_presentations"], integrity)
    if final == "FAIL":
        return blocked(bundle, [blocker("CORRECTION_OWNER_REQUIRED", "/workflow_gates/user_final_approval", "The user requested changes, but schema 4.0 does not encode a deterministic correction owner", "visual-final-approval")], integrity)
    if final in PASSING:
        return blocked(bundle, [blocker("FINAL_PASS_WITHOUT_ACCEPTED_STAGE", "/lifecycle/stage", "Final approval passed but lifecycle is not accepted", "visual-final-approval")], integrity)
    return blocked(bundle, [blocker("UNROUTABLE_STATE", "/workflow_gates", "No legal transition matches this bundle", "contract-integrity")], integrity)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("contract")
    parser.add_argument("--run-integrity", action="store_true")
    parser.add_argument("--verify-files", action="store_true")
    args = parser.parse_args(argv)
    path = Path(args.contract).expanduser().resolve()
    try:
        bundle = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        result = blocked({}, [blocker("CONTRACT_READ_FAILED", "/", str(exc), "caller")])
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 2

    errors = structural_errors(bundle)
    if not errors:
        errors.extend(progression_errors(bundle))
        errors.extend(locked_decision_errors(bundle))
        errors.extend(style_errors(bundle))
        if pointer(bundle, "workflow_gates", "intent_sufficiency", "status") in PASSING:
            errors.extend(profile_errors(bundle))
    if errors:
        print(json.dumps(blocked(bundle, errors), ensure_ascii=False, indent=2))
        return 1
    integrity = run_integrity(path, bundle, args.verify_files) if args.run_integrity else {"status": "not_run"}
    result = resolve(bundle, integrity)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 1 if result["status"] == "BLOCKED" else 0


if __name__ == "__main__":
    raise SystemExit(main())
