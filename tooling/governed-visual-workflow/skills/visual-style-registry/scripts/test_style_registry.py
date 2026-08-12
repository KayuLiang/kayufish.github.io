import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("style_registry.py")


def memory(style_id="minimal-zine", version="1.0.0", name="Minimal Zine"):
    return {
        "id": style_id,
        "version": version,
        "name": name,
        "status": "confirmed",
        "derived_from_intent_version": "intent-v1",
        "source_ids": ["source-1"],
        "evidence_basis": {"usable_sample_count": 2, "direct_measurement_count": 2, "confidence": 0.88, "limitations": []},
        "fixed_rules": [{"id": "rule-1"}],
        "variable_rules": [],
        "anti_rules": [{"id": "anti-1"}],
        "sample_residue": [],
        "unsupported_claims": [],
        "quantitative_metrics": [{"id": "metric-space", "nominal": 80}],
        "semantic_traits": [{"id": "trait-quiet"}],
        "variation_engine": {"axes": [{"id": "axis-anchor"}], "combination_policy": "bounded", "adjacent_output_difference_minimum": 1, "family_invariants": ["quiet"]},
        "prompt_constraints": {"required_numeric_metric_ids": ["metric-space"], "required_semantic_trait_ids": ["trait-quiet"], "hard_avoids": ["crowding"], "allowed_inference": []},
        "embedded_quality_gate": {"checks": [{"id": "check-1"}], "max_regenerations": 2, "pass_requires_all_blocking_checks": True, "actual_artifact_inspection_required": True},
        "storage": {"scope": "personal", "locator": "pending", "persisted": False, "sync_status": "pending"},
        "reuse": {"use_count": 0, "successful_use_count": 0, "last_used_at": None, "promotion_status": "not_offered", "offer_after_successful_uses": 2, "promoted_skill_name": None},
    }


class RegistryCliTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name) / "registry"
        self.inputs = Path(self.temp.name) / "inputs"
        self.inputs.mkdir()

    def tearDown(self):
        self.temp.cleanup()

    def write(self, value, name="memory.json"):
        path = self.inputs / name
        path.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")
        return path

    def cli(self, *args, expected=0):
        proc = subprocess.run(
            [sys.executable, "-X", "utf8", str(SCRIPT), "--root", str(self.root), *args],
            text=True,
            encoding="utf-8",
            capture_output=True,
        )
        self.assertEqual(expected, proc.returncode, proc.stdout + proc.stderr)
        stream = proc.stdout if proc.stdout.strip() else proc.stderr
        return json.loads(stream)

    def register(self, value=None, *extra):
        path = self.write(value or memory())
        return self.cli("register", "--input", str(path), *extra, "--at", "2026-08-11T00:00:00Z")

    def test_register_search_get_and_validate(self):
        registered = self.register(memory(), "--alias", "quiet editorial", "--tag", "editorial", "--applicable-to", "poster")
        self.assertEqual("STYLE_MEMORY_REGISTERED", registered["status"])
        self.assertTrue(Path(registered["locator"]).exists())
        search = self.cli("search", "--query", "quiet editorial", "--applicable-to", "poster")
        self.assertEqual("minimal-zine", search["candidates"][0]["style_id"])
        self.assertNotIn("style_memory", search["candidates"][0])
        loaded = self.cli("get", "--style-id", "minimal-zine")
        self.assertEqual(registered["semantic_digest"], loaded["semantic_digest"])
        valid = self.cli("validate")
        self.assertEqual("STYLE_REGISTRY_VALID", valid["status"])

    def test_full_contract_input_is_accepted(self):
        path = self.write({"schema_version": "4.0.0", "style_memory": memory()}, "contract.json")
        result = self.cli("register", "--input", str(path))
        self.assertEqual("minimal-zine", result["style_id"])

    def test_registration_preserves_every_semantic_field(self):
        source = memory()
        result = self.register(copy.deepcopy(source))
        persisted = result["style_memory"]
        source.pop("storage")
        source.pop("reuse")
        persisted.pop("storage")
        persisted.pop("reuse")
        self.assertEqual(source, persisted)

    def test_same_version_semantic_mutation_is_rejected(self):
        self.register()
        changed = memory()
        changed["quantitative_metrics"][0]["nominal"] = 55
        path = self.write(changed, "changed.json")
        result = self.cli("register", "--input", str(path), expected=2)
        self.assertIn("Same-version semantic conflict", result["error"])

    def test_new_version_becomes_current_and_old_remains_loadable(self):
        self.register()
        changed = memory(version="1.1.0")
        changed["quantitative_metrics"][0]["nominal"] = 75
        self.register(changed)
        current = self.cli("get", "--style-id", "minimal-zine")
        old = self.cli("get", "--style-id", "minimal-zine", "--version", "1.0.0")
        self.assertEqual("1.1.0", current["version"])
        self.assertEqual("1.0.0", old["version"])

    def test_alias_collision_is_rejected(self):
        self.register(memory(), "--alias", "quiet")
        other = memory(style_id="other-style", name="Other Style")
        path = self.write(other, "other.json")
        result = self.cli("register", "--input", str(path), "--alias", "quiet", expected=2)
        self.assertIn("already belongs", result["error"])

    def test_usage_events_are_idempotent_and_trigger_offer(self):
        self.register()
        first = self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "selected", "--event-id", "select-1", "--at", "2026-08-11T01:00:00Z")
        retry = self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "selected", "--event-id", "select-1", "--at", "2026-08-11T02:00:00Z")
        self.assertFalse(first["idempotent"])
        self.assertTrue(retry["idempotent"])
        self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "reference-pass", "--event-id", "pass-1", "--selection-event-id", "select-1")
        self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "selected", "--event-id", "select-2")
        promoted = self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "reference-pass", "--event-id", "pass-2", "--selection-event-id", "select-2")
        self.assertEqual(2, promoted["usage"]["use_count"])
        self.assertEqual(2, promoted["usage"]["successful_use_count"])
        self.assertEqual("offer_due", promoted["usage"]["promotion_status"])
        self.assertEqual("STYLE_REGISTRY_VALID", self.cli("validate")["status"])

    def test_existing_usage_counts_are_preserved_as_baseline(self):
        existing = memory()
        existing["reuse"]["use_count"] = 4
        existing["reuse"]["successful_use_count"] = 1
        existing["reuse"]["last_used_at"] = "2026-08-01T00:00:00Z"
        self.register(existing)
        self.assertEqual("STYLE_REGISTRY_VALID", self.cli("validate")["status"])
        updated = self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "selected", "--event-id", "new-selection")
        self.assertEqual(5, updated["usage"]["use_count"])
        self.assertEqual(1, updated["usage"]["successful_use_count"])

    def test_reference_pass_requires_matching_selection(self):
        self.register()
        result = self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "reference-pass", "--event-id", "pass", "--selection-event-id", "missing", expected=2)
        self.assertIn("selection event not found", result["error"])

    def test_selection_can_count_only_one_reference_pass(self):
        self.register()
        self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "selected", "--event-id", "select")
        self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "reference-pass", "--event-id", "pass-1", "--selection-event-id", "select")
        conflict = self.cli("record-use", "--style-id", "minimal-zine", "--outcome", "reference-pass", "--event-id", "pass-2", "--selection-event-id", "select", expected=2)
        self.assertIn("already has reference-pass", conflict["error"])

    def test_tamper_is_detected(self):
        registered = self.register()
        path = Path(registered["locator"])
        stored = json.loads(path.read_text(encoding="utf-8"))
        stored["name"] = "Tampered"
        path.write_text(json.dumps(stored), encoding="utf-8")
        invalid = self.cli("validate", expected=1)
        self.assertEqual("STYLE_REGISTRY_INVALID", invalid["status"])
        self.assertTrue(any("digest mismatch" in item.lower() for item in invalid["errors"]))

    def test_incomplete_style_memory_is_rejected(self):
        incomplete = memory()
        incomplete.pop("quantitative_metrics")
        path = self.write(incomplete)
        result = self.cli("register", "--input", str(path), expected=2)
        self.assertIn("missing required fields", result["error"])


if __name__ == "__main__":
    unittest.main()
