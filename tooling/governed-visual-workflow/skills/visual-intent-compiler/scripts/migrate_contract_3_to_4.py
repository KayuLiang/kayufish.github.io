#!/usr/bin/env python3
"""Conservatively migrate a Visual Product Contract 3.0.0 bundle to a 4.0.0 revalidation draft."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

from validate_contract_integrity import IntegrityValidator, canonical_digest


SOURCE_VERSION = "3.0.0"
TARGET_VERSION = "4.0.0"
GATE_IDS = [
    "intent_sufficiency",
    "reference_review_a",
    "user_reference_approval",
    "implementation_review_b",
    "user_final_approval",
]
RULE_LAYERS = {
    "p0_invariants": "p0",
    "p1_project_mandates": "p1",
    "p2_approved_contract": "p2",
    "p3_reference_evidence": "p3",
    "p4_advisory_heuristics": "p4",
}
P0_IDS = {
    "P0-TRUTH",
    "P0-ESSENTIAL-ACCESS",
    "P0-RIGHTS",
    "P0-PRODUCT-INTEGRITY",
}
SEMVER_RE = re.compile(r"^(\d+)\.(\d+)\.(\d+)$")
DATETIME_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$")


def file_digest(data: bytes) -> str:
    return "sha256:" + hashlib.sha256(data).hexdigest()


def pending_gate(note: str) -> dict[str, Any]:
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
        "notes": note,
    }


def increment_patch(version: str) -> str | None:
    match = SEMVER_RE.fullmatch(version or "")
    if not match:
        return None
    major, minor, patch = (int(value) for value in match.groups())
    return f"{major}.{minor}.{patch + 1}"


class ContractMigrator:
    """Create a safe 4.0.0 draft without carrying legacy approvals forward as current truth."""

    def __init__(self, legacy: dict[str, Any], timestamp: str | None = None, perform_schema_validation: bool = True):
        self.legacy = legacy
        self.timestamp = timestamp or ((legacy.get("lifecycle") or {}).get("updated_at"))
        self.output = copy.deepcopy(legacy)
        self.blockers: list[dict[str, str]] = []
        self.warnings: list[dict[str, str]] = []
        self.changes: list[str] = []
        self.sources: dict[str, dict[str, Any]] = {}
        self.intent_version = ((legacy.get("intent_contract") or {}).get("contract_version"))
        self.schema_validation: dict[str, Any] = {"status": "NOT_RUN"}
        self.perform_schema_validation = perform_schema_validation

    def blocker(self, code: str, path: str, message: str) -> None:
        self.blockers.append({"code": code, "path": path, "message": message})

    def warning(self, code: str, path: str, message: str) -> None:
        self.warnings.append({"code": code, "path": path, "message": message})

    def migrate(self) -> tuple[dict[str, Any] | None, dict[str, Any]]:
        self.validate_entry()
        if self.blockers:
            return None, self.report()
        self.migrate_sources()
        self.migrate_rules()
        self.migrate_decisions()
        self.reset_for_revalidation()
        self.migrate_lifecycle()
        self.output["schema_version"] = TARGET_VERSION
        if not self.blockers:
            semantic = IntegrityValidator(self.output).validate()
            for error in semantic["errors"]:
                self.blocker("OUTPUT_INTEGRITY", error["path"], f"{error['code']}: {error['message']}")
            for warning in semantic["warnings"]:
                self.warning("OUTPUT_INTEGRITY_WARNING", warning["path"], f"{warning['code']}: {warning['message']}")
        if not self.blockers:
            self.validate_schema_if_available()
        return (None if self.blockers else self.output), self.report()

    def validate_schema_if_available(self) -> None:
        if not self.perform_schema_validation:
            self.schema_validation = {
                "status": "EXTERNAL_REQUIRED",
                "schema": "references/visual-product-contract.schema.json",
            }
            self.warning("SCHEMA_VALIDATION_EXTERNAL_REQUIRED", "$", "canonical schema validation was explicitly deferred")
            return
        try:
            from jsonschema import Draft202012Validator
        except ModuleNotFoundError:
            self.schema_validation = {
                "status": "EXTERNAL_REQUIRED",
                "schema": "references/visual-product-contract.schema.json",
            }
            self.warning(
                "SCHEMA_VALIDATION_EXTERNAL_REQUIRED",
                "$",
                "Python jsonschema is unavailable; canonical schema validation must run before revalidation handoff",
            )
            return
        schema_path = Path(__file__).resolve().parent.parent / "references" / "visual-product-contract.schema.json"
        try:
            schema = json.loads(schema_path.read_text(encoding="utf-8"))
            errors = sorted(Draft202012Validator(schema).iter_errors(self.output), key=lambda error: list(error.absolute_path))
        except (OSError, json.JSONDecodeError) as exc:
            self.blocker("SCHEMA_VALIDATOR", str(schema_path), str(exc))
            self.schema_validation = {"status": "ERROR", "schema": str(schema_path)}
            return
        if errors:
            for error in errors:
                path = "$" + "".join(f"[{item}]" if isinstance(item, int) else f".{item}" for item in error.absolute_path)
                self.blocker("OUTPUT_SCHEMA", path, error.message)
            self.schema_validation = {"status": "FAIL", "schema": str(schema_path), "error_count": len(errors)}
        else:
            self.schema_validation = {"status": "PASS", "schema": str(schema_path), "error_count": 0}

    def validate_entry(self) -> None:
        if not isinstance(self.legacy, dict):
            self.blocker("INPUT_TYPE", "$", "contract root must be an object")
            return
        if self.legacy.get("schema_version") != SOURCE_VERSION:
            self.blocker("SOURCE_VERSION", "schema_version", f"expected {SOURCE_VERSION}")
        if not isinstance(self.timestamp, str) or not DATETIME_RE.fullmatch(self.timestamp):
            self.blocker("TIMESTAMP", "lifecycle.updated_at", "a stable ISO 8601 timestamp is required; pass --timestamp when absent")
        if not isinstance(self.intent_version, str) or not self.intent_version:
            self.blocker("INTENT_VERSION", "intent_contract.contract_version", "a legacy intent-contract version is required")
        lifecycle = self.legacy.get("lifecycle") or {}
        if increment_patch(lifecycle.get("version", "")) is None:
            self.blocker("LIFECYCLE_VERSION", "lifecycle.version", "expected semantic version x.y.z")
        stack = self.legacy.get("constraint_stack") or {}
        p0 = stack.get("p0_invariants", [])
        if len(p0) != 4 or {rule.get("id") for rule in p0} != P0_IDS:
            self.blocker("P0_SET", "constraint_stack.p0_invariants", "legacy bundle must contain the four canonical P0 rules exactly")
        if not isinstance(self.legacy.get("sources"), list):
            self.blocker("SOURCES", "sources", "sources must be an array")

    def migrate_sources(self) -> None:
        migrated: list[dict[str, Any]] = []
        for index, source in enumerate(self.output.get("sources", [])):
            path = f"sources[{index}]"
            source_id = source.get("id")
            if not isinstance(source_id, str) or not source_id:
                self.blocker("SOURCE_ID", path, "source requires a nonempty ID")
                continue
            if source_id in self.sources:
                self.blocker("SOURCE_ID", path, f"duplicate source ID {source_id}")
                continue
            digest_payload = {key: value for key, value in source.items() if key not in {"content_digest", "recorded_at"}}
            computed_digest = canonical_digest(digest_payload)
            if source.get("content_digest") not in {None, computed_digest}:
                self.warning("SOURCE_DIGEST_RECOMPUTED", path, "discarded an unverified legacy digest and recomputed it from source content")
            source["content_digest"] = computed_digest
            source["recorded_at"] = source.get("recorded_at") or self.timestamp
            self.sources[source_id] = source
            migrated.append(source)
        self.output["sources"] = migrated
        self.changes.append(f"added stable digest/timestamp fields to {len(migrated)} sources")

    def authority_for(self, record: dict[str, Any], path: str) -> str | None:
        existing = record.get("authority_source_id")
        if existing in self.sources and self.sources[existing].get("authority") in {"user", "project"}:
            return existing
        candidates = sorted(
            source_id
            for source_id in record.get("source_ids", [])
            if source_id in self.sources and self.sources[source_id].get("authority") in {"user", "project"}
        )
        if len(candidates) == 1:
            return candidates[0]
        self.blocker(
            "AUTHORITY_AMBIGUOUS",
            path,
            "requires exactly one user/project authority in source_ids; correct the legacy source trail before migration",
        )
        return None

    def migrate_rules(self) -> None:
        stack = self.output.get("constraint_stack") or {}
        for layer, expected_priority in RULE_LAYERS.items():
            for index, rule in enumerate(stack.get(layer, [])):
                path = f"constraint_stack.{layer}[{index}]"
                if rule.get("priority") != expected_priority:
                    self.blocker("RULE_LAYER", path, f"expected priority {expected_priority}")
                rule["rule_revision"] = rule.get("rule_revision") or 1
                rule["supersedes_rule_id"] = rule.get("supersedes_rule_id")
                rule["promoted_from_rule_id"] = rule.get("promoted_from_rule_id")
                if expected_priority == "p0":
                    rule.update(
                        {
                            "authority_source_id": None,
                            "approved_in_contract_version": None,
                            "supersedes_rule_id": None,
                            "promoted_from_rule_id": None,
                            "evidence_kind": None,
                            "confidence": None,
                        }
                    )
                elif expected_priority in {"p1", "p2"}:
                    rule["authority_source_id"] = self.authority_for(rule, path)
                    if not rule.get("approved_in_contract_version"):
                        rule["approved_in_contract_version"] = self.intent_version
                        self.warning(
                            "APPROVAL_VERSION_INFERRED",
                            path,
                            f"bound legacy rule to current legacy intent version {self.intent_version}; user revalidation is required",
                        )
                    rule["evidence_kind"] = None
                    rule["confidence"] = None
                    if expected_priority == "p1":
                        rule["promoted_from_rule_id"] = None
                elif expected_priority == "p3":
                    rule["authority_source_id"] = None
                    rule["approved_in_contract_version"] = None
                    rule["promoted_from_rule_id"] = None
                    if rule.get("evidence_kind") not in {"direct_observation", "inference"}:
                        has_observation = any((self.sources.get(source_id) or {}).get("observations") for source_id in rule.get("source_ids", []))
                        rule["evidence_kind"] = "direct_observation" if has_observation else "inference"
                    confidence = rule.get("confidence")
                    if not isinstance(confidence, (int, float)) or not 0 <= confidence <= 1:
                        rule["confidence"] = 0.0
                        self.warning(
                            "P3_CONFIDENCE_RESET",
                            path,
                            "legacy P3 confidence was unavailable; set to 0.0 pending remeasurement",
                        )
                else:
                    rule.update(
                        {
                            "authority_source_id": None,
                            "approved_in_contract_version": None,
                            "supersedes_rule_id": None,
                            "promoted_from_rule_id": None,
                            "evidence_kind": None,
                            "confidence": None,
                        }
                    )
        self.changes.append("added 4.0 rule provenance, revision, evidence-kind, and confidence fields")

    def migrate_decisions(self) -> None:
        self.walk_decisions(self.output.get("intent_contract"), "intent_contract", self.intent_version)
        self.walk_decisions(self.output.get("style_memory"), "style_memory", self.intent_version)
        self.changes.append("added decision revision, authority, supersession, and contract-version fields")

    def walk_decisions(self, value: Any, path: str, contract_version: str) -> None:
        if isinstance(value, dict):
            decision_keys = {"id", "owner", "status", "locked", "source_ids"}
            if decision_keys.issubset(value):
                value["decision_version"] = value.get("decision_version") or 1
                value["supersedes_decision_id"] = value.get("supersedes_decision_id")
                if value.get("status") == "confirmed" or value.get("locked"):
                    had_confirmed_version = bool(value.get("confirmed_in_contract_version"))
                    value["authority_source_id"] = self.authority_for(value, path)
                    value["confirmed_in_contract_version"] = value.get("confirmed_in_contract_version") or contract_version
                    if not had_confirmed_version:
                        self.warning("DECISION_VERSION_INFERRED", path, f"bound legacy decision to {contract_version}")
                else:
                    value["authority_source_id"] = value.get("authority_source_id")
                    value["confirmed_in_contract_version"] = value.get("confirmed_in_contract_version")
            for key, child in value.items():
                self.walk_decisions(child, f"{path}.{key}", contract_version)
        elif isinstance(value, list):
            for index, child in enumerate(value):
                self.walk_decisions(child, f"{path}[{index}]", contract_version)

    def reset_for_revalidation(self) -> None:
        legacy_visual = self.output.get("visual_contract")
        legacy_implementation = self.output.get("implementation_contract")
        legacy_reviews = self.output.get("review_history", [])
        legacy_gates = copy.deepcopy(self.output.get("workflow_gates") or {})
        self.output["visual_contract"] = None
        self.output["implementation_contract"] = None
        self.output["review_history"] = []
        self.output["gate_history"] = []
        self.output["audit_runs"] = []
        note = "Migrated from 3.0.0; explicit revalidation required before this gate may decide."
        self.output["workflow_gates"] = {gate_id: pending_gate(note) for gate_id in GATE_IDS}
        intent = self.output.get("intent_contract") or {}
        sufficiency = intent.get("sufficiency_gate")
        if isinstance(sufficiency, dict):
            sufficiency["ready"] = False
            sufficiency["checked_at"] = self.timestamp
            assumptions = list(sufficiency.get("assumptions", []))
            assumptions.append("3.0→4.0 migration invalidated current gate projections; explicit intent/style revalidation is required.")
            sufficiency["assumptions"] = list(dict.fromkeys(assumptions))
        style = self.output.get("style_memory")
        if isinstance(style, dict):
            style["status"] = "draft"
            storage = style.get("storage")
            if isinstance(storage, dict):
                storage["sync_status"] = "pending"
        self.warning(
            "LEGACY_APPROVALS_INVALIDATED",
            "workflow_gates",
            "legacy current approvals were not promoted into 4.0 audit history; all gates require explicit revalidation",
        )
        self.changes.extend(
            [
                "reset all current workflow gates to empty PENDING projections",
                f"removed {len(legacy_reviews)} legacy review records from the active 4.0 bundle; exact history remains in the snapshot",
                "set visual_contract and implementation_contract to null for safe recompilation",
                "set style memory to draft/pending sync where present",
            ]
        )
        self.legacy_summary = {
            "visual_contract_present": legacy_visual is not None,
            "implementation_contract_present": legacy_implementation is not None,
            "review_record_count": len(legacy_reviews),
            "gate_statuses": {gate_id: (legacy_gates.get(gate_id) or {}).get("status") for gate_id in GATE_IDS},
        }

    def migrate_lifecycle(self) -> None:
        lifecycle = self.output.get("lifecycle") or {}
        old_version = lifecycle.get("version")
        lifecycle["version"] = increment_patch(old_version) or old_version
        lifecycle["stage"] = "clarifying"
        lifecycle["updated_at"] = self.timestamp
        lifecycle["supersedes"] = old_version
        prior = lifecycle.get("change_summary", "").strip()
        summary = "Migrated contract schema 3.0.0→4.0.0; reset approvals and downstream contracts for explicit revalidation."
        lifecycle["change_summary"] = f"{prior} {summary}".strip()
        self.output["lifecycle"] = lifecycle
        self.changes.append(f"advanced lifecycle version {old_version}→{lifecycle['version']} and returned stage to clarifying")

    def report(self) -> dict[str, Any]:
        if self.blockers:
            status = "BLOCKED"
        elif self.schema_validation.get("status") == "PASS":
            status = "READY_FOR_REVALIDATION"
        else:
            status = "MIGRATED_AWAITING_SCHEMA_VALIDATION"
        return {
            "migration": "visual-product-contract-3.0.0-to-4.0.0",
            "policy": "revalidate",
            "source_schema_version": self.legacy.get("schema_version") if isinstance(self.legacy, dict) else None,
            "target_schema_version": TARGET_VERSION,
            "timestamp": self.timestamp,
            "status": status,
            "changes": [] if self.blockers else self.changes,
            "planned_changes": [f"Would apply: {change}" for change in self.changes] if self.blockers else [],
            "warnings": [] if self.blockers else self.warnings,
            "provisional_warnings": (
                [
                    {**warning, "message": f"If migration were unblocked: {warning['message']}"}
                    for warning in self.warnings
                ]
                if self.blockers
                else []
            ),
            "blockers": self.blockers,
            "legacy_summary": getattr(self, "legacy_summary", None),
            "schema_validation": self.schema_validation,
            "required_next_stage": "visual-intent-compiler",
        }


def atomic_write_set(items: list[tuple[Path, bytes]]) -> None:
    targets = [str(path.resolve()) for path, _ in items]
    if len(targets) != len(set(targets)):
        raise FileExistsError("output, report, and snapshot paths must be distinct")
    for path, _ in items:
        if path.exists():
            raise FileExistsError(f"refusing to overwrite existing path: {path}")
        path.parent.mkdir(parents=True, exist_ok=True)
    temporary: list[tuple[Path, Path]] = []
    try:
        for path, data in items:
            temp = path.with_name(f".{path.name}.tmp-{os.getpid()}")
            temp.write_bytes(data)
            temporary.append((temp, path))
        for temp, path in temporary:
            temp.replace(path)
    finally:
        for temp, _ in temporary:
            if temp.exists():
                temp.unlink()


def derived_path(output: Path, suffix: str) -> Path:
    return output.with_name(output.stem + suffix)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Legacy 3.0.0 JSON contract")
    parser.add_argument("--output", type=Path, help="Destination for the 4.0.0 revalidation draft")
    parser.add_argument("--report", type=Path, help="Migration report path; derived from --output by default")
    parser.add_argument("--snapshot", type=Path, help="Exact legacy snapshot path; derived from --output by default")
    parser.add_argument("--timestamp", help="Stable ISO 8601 migration time; defaults to legacy lifecycle.updated_at")
    parser.add_argument("--dry-run", action="store_true", help="Print report without writing files")
    parser.add_argument("--defer-schema-validation", action="store_true", help="Write an awaiting-validation draft even when built-in schema validation is available")
    args = parser.parse_args(argv)
    if not args.dry_run and not args.output:
        parser.error("--output is required unless --dry-run is used")
    try:
        raw = args.input.read_bytes()
        legacy = json.loads(raw.decode("utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        print(json.dumps({"status": "BLOCKED", "blockers": [{"code": "INPUT", "path": str(args.input), "message": str(exc)}]}, ensure_ascii=False, indent=2))
        return 2
    migrated, report = ContractMigrator(legacy, args.timestamp, perform_schema_validation=not args.defer_schema_validation).migrate()
    report["source_file"] = str(args.input.resolve())
    report["source_digest"] = file_digest(raw)
    if migrated is not None:
        migrated_bytes = (json.dumps(migrated, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
        report["output_digest"] = file_digest(migrated_bytes)
    else:
        migrated_bytes = b""
        report["output_digest"] = None
    if args.dry_run:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0 if migrated is not None else 1
    output = args.output.resolve()
    report_path = (args.report or derived_path(output, ".migration-report.json")).resolve()
    snapshot_path = (args.snapshot or derived_path(output, ".legacy-3.0.snapshot.json")).resolve()
    if migrated is None:
        try:
            atomic_write_set([(report_path, (json.dumps(report, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))])
        except OSError as exc:
            print(str(exc), file=sys.stderr)
            return 2
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 1
    report["output_file"] = str(output)
    report["snapshot_file"] = str(snapshot_path)
    report["report_file"] = str(report_path)
    report_bytes = (json.dumps(report, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    try:
        atomic_write_set([(output, migrated_bytes), (report_path, report_bytes), (snapshot_path, raw)])
    except OSError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
