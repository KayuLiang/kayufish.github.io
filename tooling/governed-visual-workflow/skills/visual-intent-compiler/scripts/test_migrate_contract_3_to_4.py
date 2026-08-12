#!/usr/bin/env python3
"""Tests for the conservative Visual Product Contract 3.0.0→4.0.0 migrator."""

from __future__ import annotations

import copy
import json
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
from pathlib import Path

from migrate_contract_3_to_4 import ContractMigrator, main
from validate_contract_integrity import IntegrityValidator


TIMESTAMP = "2026-08-10T08:00:00+08:00"


def old_rule(rule_id: str, priority: str, source_ids: list[str]) -> dict:
    policy = {
        "p0": ("hard", "block", "never"),
        "p1": ("hard", "require_revision", "user_revision"),
        "p2": ("hard", "require_reapproval", "contract_revision"),
        "p3": ("default", "prefer", "recorded_deviation"),
        "p4": ("advisory", "suggest", "not_required"),
    }
    strength, effect, waiver = policy[priority]
    return {
        "id": rule_id,
        "statement": f"legacy {rule_id}",
        "priority": priority,
        "strength": strength,
        "effect": effect,
        "waiver": waiver,
        "scope": ["global"],
        "source_ids": source_ids,
        "test_method": "manual",
        "exceptions": [],
    }


def legacy_bundle() -> dict:
    return {
        "schema_version": "3.0.0",
        "contract_id": "legacy-contract",
        "lifecycle": {
            "version": "1.2.3",
            "stage": "implementation_review",
            "created_at": "2026-08-01T08:00:00+08:00",
            "updated_at": TIMESTAMP,
            "supersedes": None,
            "change_summary": "Legacy active contract.",
        },
        "sources": [
            {
                "id": "src-user",
                "kind": "user_statement",
                "locator": "message:1",
                "authority": "user",
                "rights_status": "not_applicable",
                "roles": ["meaning"],
                "observations": ["User approved the legacy brief."],
                "inferences": [],
                "last_verified": None,
            },
            {
                "id": "src-reference",
                "kind": "visual_reference",
                "locator": "legacy-reference.png",
                "authority": "unverified_third_party",
                "rights_status": "analysis_only",
                "roles": ["composition"],
                "observations": ["Asymmetric composition."],
                "inferences": [],
                "last_verified": None,
            },
        ],
        "constraint_stack": {
            "p0_invariants": [
                old_rule("P0-TRUTH", "p0", []),
                old_rule("P0-ESSENTIAL-ACCESS", "p0", []),
                old_rule("P0-RIGHTS", "p0", []),
                old_rule("P0-PRODUCT-INTEGRITY", "p0", []),
            ],
            "p1_project_mandates": [old_rule("P1-BRIEF", "p1", ["src-user"])],
            "p2_approved_contract": [old_rule("P2-STYLE", "p2", ["src-user"])],
            "p3_reference_evidence": [old_rule("P3-COMPOSITION", "p3", ["src-reference"])],
            "p4_advisory_heuristics": [],
            "active_conflicts": [],
        },
        "intent_contract": {
            "contract_version": "intent-v1",
            "legacy_decision": {
                "id": "decision-primary-job",
                "value": "Show the product clearly",
                "owner": "user",
                "status": "confirmed",
                "locked": True,
                "source_ids": ["src-user"],
                "rationale": "Explicit legacy approval",
            },
            "sufficiency_gate": {
                "ready": True,
                "blocking_decision_ids": [],
                "unresolved_nonblocking_ids": [],
                "assumptions": [],
                "checked_at": TIMESTAMP,
            },
        },
        "style_memory": {
            "version": "style-v1",
            "status": "confirmed",
            "storage": {
                "scope": "project",
                "locator": "styles/style-v1.json",
                "persisted": True,
                "sync_status": "current",
            },
        },
        "visual_contract": {"contract_version": "visual-v1", "legacy": True},
        "implementation_contract": {"contract_version": "implementation-v1", "legacy": True},
        "workflow_gates": {
            "intent_sufficiency": {"status": "PASS"},
            "reference_review_a": {"status": "PASS"},
            "user_reference_approval": {"status": "PASS"},
            "implementation_review_b": {"status": "PASS_WITH_NOTES"},
            "user_final_approval": {"status": "PENDING"},
        },
        "review_history": [{"id": "legacy-review", "result": "PASS"}],
    }


class MigratorTests(unittest.TestCase):
    def test_revalidation_migration_is_semantically_valid(self) -> None:
        migrated, report = ContractMigrator(legacy_bundle(), perform_schema_validation=False).migrate()
        self.assertIsNotNone(migrated, report)
        self.assertEqual(migrated["schema_version"], "4.0.0")
        self.assertEqual(migrated["lifecycle"]["version"], "1.2.4")
        self.assertEqual(migrated["lifecycle"]["stage"], "clarifying")
        self.assertIsNone(migrated["visual_contract"])
        self.assertIsNone(migrated["implementation_contract"])
        self.assertFalse(migrated["review_history"])
        self.assertFalse(migrated["gate_history"])
        self.assertFalse(migrated["audit_runs"])
        self.assertTrue(all(gate["status"] == "PENDING" for gate in migrated["workflow_gates"].values()))
        self.assertFalse(IntegrityValidator(migrated).validate()["errors"])

    def test_sources_rules_and_decisions_gain_provenance(self) -> None:
        migrated, _ = ContractMigrator(legacy_bundle(), perform_schema_validation=False).migrate()
        self.assertRegex(migrated["sources"][0]["content_digest"], r"^sha256:[a-f0-9]{64}$")
        self.assertEqual(migrated["sources"][0]["recorded_at"], TIMESTAMP)
        p1 = migrated["constraint_stack"]["p1_project_mandates"][0]
        self.assertEqual(p1["authority_source_id"], "src-user")
        self.assertEqual(p1["approved_in_contract_version"], "intent-v1")
        p3 = migrated["constraint_stack"]["p3_reference_evidence"][0]
        self.assertEqual(p3["evidence_kind"], "direct_observation")
        self.assertEqual(p3["confidence"], 0.0)
        decision = migrated["intent_contract"]["legacy_decision"]
        self.assertEqual(decision["decision_version"], 1)
        self.assertEqual(decision["authority_source_id"], "src-user")
        self.assertEqual(decision["confirmed_in_contract_version"], "intent-v1")

    def test_ambiguous_p1_authority_blocks_migration(self) -> None:
        legacy = legacy_bundle()
        legacy["sources"].append(
            {
                **copy.deepcopy(legacy["sources"][0]),
                "id": "src-user-2",
                "locator": "message:2",
            }
        )
        legacy["constraint_stack"]["p1_project_mandates"][0]["source_ids"].append("src-user-2")
        migrated, report = ContractMigrator(legacy, perform_schema_validation=False).migrate()
        self.assertIsNone(migrated)
        self.assertIn("AUTHORITY_AMBIGUOUS", {item["code"] for item in report["blockers"]})

    def test_wrong_source_version_blocks_migration(self) -> None:
        legacy = legacy_bundle()
        legacy["schema_version"] = "2.0.0"
        migrated, report = ContractMigrator(legacy, perform_schema_validation=False).migrate()
        self.assertIsNone(migrated)
        self.assertIn("SOURCE_VERSION", {item["code"] for item in report["blockers"]})

    def test_missing_stable_timestamp_blocks_migration(self) -> None:
        legacy = legacy_bundle()
        legacy["lifecycle"]["updated_at"] = None
        migrated, report = ContractMigrator(legacy, perform_schema_validation=False).migrate()
        self.assertIsNone(migrated)
        self.assertIn("TIMESTAMP", {item["code"] for item in report["blockers"]})

    def test_missing_canonical_p0_blocks_migration(self) -> None:
        legacy = legacy_bundle()
        legacy["constraint_stack"]["p0_invariants"].pop()
        migrated, report = ContractMigrator(legacy, perform_schema_validation=False).migrate()
        self.assertIsNone(migrated)
        self.assertIn("P0_SET", {item["code"] for item in report["blockers"]})

    def test_locked_decision_without_user_or_project_authority_blocks(self) -> None:
        legacy = legacy_bundle()
        legacy["intent_contract"]["legacy_decision"]["source_ids"] = ["src-reference"]
        migrated, report = ContractMigrator(legacy, perform_schema_validation=False).migrate()
        self.assertIsNone(migrated)
        self.assertIn("AUTHORITY_AMBIGUOUS", {item["code"] for item in report["blockers"]})

    def test_cli_writes_output_report_and_exact_snapshot_without_overwrite(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            input_path = root / "legacy.json"
            output_path = root / "migrated.json"
            raw = (json.dumps(legacy_bundle(), ensure_ascii=False, indent=2) + "\n").encode("utf-8")
            input_path.write_bytes(raw)
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                first = main([str(input_path), "--output", str(output_path), "--defer-schema-validation"])
            self.assertEqual(first, 0)
            report_path = root / "migrated.migration-report.json"
            snapshot_path = root / "migrated.legacy-3.0.snapshot.json"
            self.assertTrue(output_path.is_file())
            self.assertTrue(report_path.is_file())
            self.assertEqual(snapshot_path.read_bytes(), raw)
            before = output_path.read_bytes()
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                second = main([str(input_path), "--output", str(output_path), "--defer-schema-validation"])
            self.assertEqual(second, 2)
            self.assertEqual(output_path.read_bytes(), before)

    def test_dry_run_writes_nothing(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            input_path = root / "legacy.json"
            input_path.write_text(json.dumps(legacy_bundle()), encoding="utf-8")
            stream = StringIO()
            with redirect_stdout(stream):
                result = main([str(input_path), "--dry-run", "--defer-schema-validation"])
            self.assertEqual(result, 0)
            report = json.loads(stream.getvalue())
            self.assertIn(report["status"], {"READY_FOR_REVALIDATION", "MIGRATED_AWAITING_SCHEMA_VALIDATION"})
            self.assertEqual({path.name for path in root.iterdir()}, {"legacy.json"})

    def test_blocked_cli_writes_only_report(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            legacy = legacy_bundle()
            legacy["constraint_stack"]["p1_project_mandates"][0]["source_ids"] = []
            input_path = root / "legacy.json"
            output_path = root / "migrated.json"
            input_path.write_text(json.dumps(legacy), encoding="utf-8")
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                result = main([str(input_path), "--output", str(output_path), "--defer-schema-validation"])
            self.assertEqual(result, 1)
            self.assertFalse(output_path.exists())
            self.assertFalse((root / "migrated.legacy-3.0.snapshot.json").exists())
            report = json.loads((root / "migrated.migration-report.json").read_text(encoding="utf-8"))
            self.assertEqual(report["status"], "BLOCKED")
            self.assertEqual(report["changes"], [])
            self.assertTrue(report["planned_changes"])

    def test_cli_rejects_colliding_output_paths(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            input_path = root / "legacy.json"
            output_path = root / "same.json"
            input_path.write_text(json.dumps(legacy_bundle()), encoding="utf-8")
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                result = main(
                    [
                        str(input_path),
                        "--output",
                        str(output_path),
                        "--report",
                        str(output_path),
                        "--defer-schema-validation",
                    ]
                )
            self.assertEqual(result, 2)
            self.assertFalse(output_path.exists())


if __name__ == "__main__":
    unittest.main()
