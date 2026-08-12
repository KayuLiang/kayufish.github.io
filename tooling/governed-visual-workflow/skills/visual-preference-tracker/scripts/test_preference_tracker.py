import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("preference_tracker.py")


class PreferenceTrackerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name) / "store"

    def tearDown(self):
        self.temp.cleanup()

    def cli(self, *args, expected=0):
        proc = subprocess.run(
            [sys.executable, "-X", "utf8", str(SCRIPT), "--root", str(self.root), *args],
            text=True,
            encoding="utf-8",
            capture_output=True,
        )
        self.assertEqual(expected, proc.returncode, proc.stdout + proc.stderr)
        return json.loads(proc.stdout if proc.stdout.strip() else proc.stderr)

    def record(self, event_id, contract="contract-a", version="intent-v1", project="project-a", to="80", direction="increase", source=None):
        return self.cli(
            "record-change",
            "--event-id", event_id,
            "--contract-id", contract,
            "--contract-version", version,
            "--style-id", "minimal-zine",
            "--style-version", "1.0.0",
            "--project-key", project,
            "--product-type", "poster",
            "--delivery-route", "static_artifact",
            "--target-path", "/style_memory/quantitative_metrics/negative-space",
            "--direction", direction,
            "--from-json", "70",
            "--to-json", to,
            "--unit", "percent",
            "--source-id", source or "user-" + event_id,
            "--reason", "more breathing room",
            "--at", "2026-08-11T00:00:00Z",
        )

    def resolve(self, event_id, resolution="kept"):
        return self.cli(
            "resolve-change",
            "--event-id", "resolve-" + event_id + "-" + resolution,
            "--change-event-id", event_id,
            "--resolution", resolution,
            "--source-id", "user-resolution-" + event_id,
        )

    def kept(self, *args, **kwargs):
        self.record(*args, **kwargs)
        return self.resolve(args[0], "kept")

    def test_unresolved_change_does_not_count(self):
        self.record("c1")
        result = self.cli("suggest")
        self.assertEqual([], result["suggestions"])

    def test_two_local_kept_changes_produce_contract_suggestion(self):
        self.kept("c1", to="78")
        self.kept("c2", to="82")
        result = self.cli("suggest", "--contract-id", "contract-a")
        local = [item for item in result["suggestions"] if item["scope"] == "current_contract"]
        self.assertEqual(1, len(local))
        self.assertEqual(2, local[0]["retained_count"])
        self.assertEqual(80.0, local[0]["observed_targets"]["median"])
        self.assertEqual("propose_new_contract_version", local[0]["recommended_action"])

    def test_reverted_and_latest_resolution_do_not_count(self):
        self.kept("c1")
        self.resolve("c1", "reverted")
        self.kept("c2")
        self.assertEqual([], self.cli("suggest")["suggestions"])

    def test_cross_project_threshold_produces_style_version_suggestion(self):
        self.kept("c1", contract="contract-a", project="project-a", to="78")
        self.kept("c2", contract="contract-b", project="project-b", to="80")
        self.kept("c3", contract="contract-b", project="project-b", to="82")
        result = self.cli("suggest", "--style-id", "minimal-zine")
        global_items = [item for item in result["suggestions"] if item["scope"] == "new_style_version"]
        self.assertEqual(1, len(global_items))
        self.assertEqual(2, global_items[0]["distinct_projects"])
        self.assertEqual(2, global_items[0]["distinct_contracts"])
        self.assertEqual("propose_new_style_memory_version", global_items[0]["recommended_action"])

    def test_three_changes_in_one_project_do_not_change_style(self):
        self.kept("c1")
        self.kept("c2")
        self.kept("c3")
        result = self.cli("suggest")
        self.assertFalse(any(item["scope"] == "new_style_version" for item in result["suggestions"]))

    def test_one_user_source_split_into_two_issues_counts_once(self):
        self.kept("c1", source="same-user-message")
        self.kept("c2", source="same-user-message")
        self.assertEqual([], self.cli("suggest")["suggestions"])

    def test_event_retry_is_idempotent_and_conflict_is_rejected(self):
        first = self.record("c1")
        retry = self.record("c1")
        self.assertFalse(first["idempotent"])
        self.assertTrue(retry["idempotent"])
        conflict = self.cli(
            "record-change", "--event-id", "c1", "--contract-id", "different", "--contract-version", "intent-v1",
            "--style-id", "minimal-zine", "--style-version", "1.0.0", "--project-key", "project-a",
            "--product-type", "poster", "--delivery-route", "static_artifact", "--target-path", "/x",
            "--direction", "increase", "--source-id", "user-c1", expected=2,
        )
        self.assertIn("Event ID conflict", conflict["error"])

    def test_decision_is_recorded_but_contract_is_not_mutated(self):
        self.kept("c1")
        self.kept("c2")
        suggestion = self.cli("suggest")["suggestions"][0]
        decided = self.cli(
            "decide-suggestion", "--event-id", "decision-1", "--suggestion-key", suggestion["suggestion_key"],
            "--decision", "accept_current_contract", "--authority-source-id", "user-decision-1",
        )
        self.assertFalse(decided["contract_mutated"])
        self.assertEqual([], self.cli("suggest")["suggestions"])
        included = self.cli("suggest", "--include-decided")["suggestions"]
        self.assertEqual("accept_current_contract", included[0]["decision"])

    def test_defer_reopens_only_after_new_evidence(self):
        self.kept("c1")
        self.kept("c2")
        suggestion = self.cli("suggest")["suggestions"][0]
        self.cli(
            "decide-suggestion", "--event-id", "decision-1", "--suggestion-key", suggestion["suggestion_key"],
            "--decision", "defer", "--authority-source-id", "user-decision-1",
        )
        self.assertEqual([], self.cli("suggest")["suggestions"])
        self.kept("c3")
        reopened = self.cli("suggest")["suggestions"]
        self.assertEqual(1, len(reopened))
        self.assertTrue(reopened[0]["open"])

    def test_scope_mismatched_acceptance_is_rejected(self):
        self.kept("c1")
        self.kept("c2")
        local = self.cli("suggest")["suggestions"][0]
        conflict = self.cli(
            "decide-suggestion", "--event-id", "decision-x", "--suggestion-key", local["suggestion_key"],
            "--decision", "accept_new_style_version", "--authority-source-id", "user-x", expected=2,
        )
        self.assertIn("does not match suggestion scope", conflict["error"])

    def test_validate_detects_tampered_duplicate_event(self):
        self.record("c1")
        event_path = self.root / "events.jsonl"
        line = event_path.read_text(encoding="utf-8").strip()
        event_path.write_text(line + "\n" + line + "\n", encoding="utf-8")
        invalid = self.cli("validate", expected=1)
        self.assertEqual("PREFERENCE_STORE_INVALID", invalid["status"])
        self.assertTrue(any("duplicate event_id" in item for item in invalid["errors"]))

    def test_validate_clean_store(self):
        self.kept("c1")
        self.assertEqual("PREFERENCE_STORE_VALID", self.cli("validate")["status"])


if __name__ == "__main__":
    unittest.main()
