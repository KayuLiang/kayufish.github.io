import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("resolve_next_action.py")


def decision(value=None, confirmed=True):
    return {"value": value, "status": "confirmed" if confirmed else "unresolved", "locked": confirmed}


def gates(intent="PASS", gate_a="PENDING", user_ref="PENDING", gate_b="PENDING", final="PENDING"):
    return {
        "intent_sufficiency": {"status": intent},
        "reference_review_a": {"status": gate_a},
        "user_reference_approval": {"status": user_ref},
        "implementation_review_b": {"status": gate_b},
        "user_final_approval": {"status": final},
    }


def bundle(stage="intent_ready", route="frontend_implementation", profile="standard", minimum="standard", gate_values=None):
    return {
        "schema_version": "4.0.0",
        "contract_id": "contract-1",
        "lifecycle": {"stage": stage},
        "intent_contract": {
            "delivery": {"completion_route": decision(route)},
            "governance_profile": decision(profile),
            "governance_minimum_profile": decision(minimum),
        },
        "style_memory": {"id": "style-1", "version": "1.0.0", "status": "confirmed", "storage": {"persisted": True, "sync_status": "current"}},
        "visual_contract": None,
        "implementation_contract": None,
        "workflow_gates": gate_values or gates(),
    }


def visual(candidate="UNREVIEWED_REFERENCE", freeze_status="preparing"):
    return {"contract_version": "visual-v1", "generation_evidence": {"candidate_status": candidate, "review_freeze": {"status": freeze_status}}}


def implementation(freeze_status="preparing"):
    return {"contract_version": "implementation-v1", "review_freeze": {"status": freeze_status}}


class ResolverTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "contract.json"

    def tearDown(self):
        self.temp.cleanup()

    def run_bundle(self, value, expected=0, extra=None):
        self.path.write_text(json.dumps(value), encoding="utf-8")
        proc = subprocess.run([sys.executable, "-X", "utf8", str(SCRIPT), str(self.path), *(extra or [])], text=True, encoding="utf-8", capture_output=True)
        self.assertEqual(expected, proc.returncode, proc.stdout + proc.stderr)
        return json.loads(proc.stdout)

    def assert_next(self, value, skill):
        result = self.run_bundle(value)
        self.assertEqual("NEXT_ACTION", result["status"])
        self.assertEqual(skill, result["next_skill"])
        return result

    def test_draft_routes_to_compiler(self):
        value = bundle(stage="draft", gate_values=gates(intent="PENDING"))
        value["intent_contract"]["delivery"]["completion_route"] = decision(None, False)
        value["intent_contract"]["governance_profile"] = decision(None, False)
        value["intent_contract"]["governance_minimum_profile"] = decision(None, False)
        value["style_memory"] = None
        self.assert_next(value, "visual-intent-compiler")

    def test_intent_ready_routes_to_generator(self):
        self.assert_next(bundle(), "visual-reference-generator")

    def test_standard_pending_gate_a_routes_to_generator(self):
        value = bundle(stage="reference_review")
        value["visual_contract"] = visual(freeze_status="frozen")
        self.assert_next(value, "visual-reference-generator")

    def test_strict_preparing_gate_a_routes_to_generator(self):
        value = bundle(stage="reference_review", profile="strict", minimum="strict")
        value["visual_contract"] = visual(freeze_status="preparing")
        self.assert_next(value, "visual-reference-generator")

    def test_strict_frozen_gate_a_routes_to_reviewer_a(self):
        value = bundle(stage="reference_review", profile="strict", minimum="strict")
        value["visual_contract"] = visual(freeze_status="frozen")
        self.assert_next(value, "visual-reference-reviewer-a")

    def test_gate_a_failure_routes_to_generator(self):
        value = bundle(stage="reference_review", gate_values=gates(gate_a="FAIL"))
        value["visual_contract"] = visual(candidate="REVIEWED_FAIL", freeze_status="released")
        self.assert_next(value, "visual-reference-generator")

    def test_static_pass_is_complete(self):
        value = bundle(stage="reference_review", route="static_artifact", profile="lite", minimum="lite", gate_values=gates(gate_a="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        result = self.run_bundle(value)
        self.assertEqual("COMPLETE", result["status"])

    def test_other_implementation_pass_is_external_handoff(self):
        value = bundle(stage="reference_review", route="other_implementation", gate_values=gates(gate_a="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        result = self.run_bundle(value)
        self.assertEqual("EXTERNAL_HANDOFF_REQUIRED", result["status"])

    def test_frontend_gate_a_pass_routes_to_reference_approval(self):
        value = bundle(stage="reference_review", gate_values=gates(gate_a="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        self.assert_next(value, "visual-reference-approval")

    def test_reference_approved_routes_to_executor(self):
        value = bundle(stage="reference_approved", gate_values=gates(gate_a="PASS", user_ref="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        self.assert_next(value, "visual-frontend-executor")

    def test_standard_pending_gate_b_routes_to_executor(self):
        value = bundle(stage="implementation_review", gate_values=gates(gate_a="PASS", user_ref="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("frozen")
        self.assert_next(value, "visual-frontend-executor")

    def test_strict_preparing_gate_b_routes_to_executor(self):
        value = bundle(stage="implementation_review", profile="strict", minimum="strict", gate_values=gates(gate_a="PASS", user_ref="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("preparing")
        self.assert_next(value, "visual-frontend-executor")

    def test_strict_frozen_gate_b_routes_to_reviewer_b(self):
        value = bundle(stage="implementation_review", profile="strict", minimum="strict", gate_values=gates(gate_a="PASS", user_ref="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("frozen")
        self.assert_next(value, "visual-frontend-reviewer-b")

    def test_gate_b_failure_routes_to_executor(self):
        value = bundle(stage="implementation_review", gate_values=gates(gate_a="PASS", user_ref="PASS", gate_b="FAIL"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("released")
        self.assert_next(value, "visual-frontend-executor")

    def test_gate_b_pass_routes_to_final_approval(self):
        value = bundle(stage="implementation_review", gate_values=gates(gate_a="PASS", user_ref="PASS", gate_b="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("released")
        self.assert_next(value, "visual-final-approval")

    def test_accepted_final_pass_is_complete(self):
        value = bundle(stage="accepted", gate_values=gates(gate_a="PASS", user_ref="PASS", gate_b="PASS", final="PASS"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("released")
        result = self.run_bundle(value)
        self.assertEqual("COMPLETE", result["status"])

    def test_user_reference_failure_requires_structured_owner(self):
        value = bundle(stage="reference_review", gate_values=gates(gate_a="PASS", user_ref="FAIL"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        result = self.run_bundle(value, expected=1)
        self.assertEqual("CORRECTION_OWNER_REQUIRED", result["blocking_reasons"][0]["code"])

    def test_user_final_failure_requires_structured_owner(self):
        value = bundle(stage="implementation_review", gate_values=gates(gate_a="PASS", user_ref="PASS", gate_b="PASS", final="FAIL"))
        value["visual_contract"] = visual(candidate="REVIEWED_PASS", freeze_status="released")
        value["implementation_contract"] = implementation("released")
        result = self.run_bundle(value, expected=1)
        self.assertEqual("CORRECTION_OWNER_REQUIRED", result["blocking_reasons"][0]["code"])

    def test_profile_below_floor_is_blocked(self):
        result = self.run_bundle(bundle(profile="standard", minimum="strict"), expected=1)
        self.assertTrue(any(item["code"] == "PROFILE_BELOW_FLOOR" for item in result["blocking_reasons"]))

    def test_lite_frontend_is_blocked(self):
        result = self.run_bundle(bundle(profile="lite", minimum="lite"), expected=1)
        self.assertTrue(any(item["code"] == "LITE_FRONTEND_FORBIDDEN" for item in result["blocking_reasons"]))

    def test_downstream_gate_cannot_bypass_upstream(self):
        value = bundle(gate_values=gates(intent="PASS", gate_a="PENDING", user_ref="PASS"))
        result = self.run_bundle(value, expected=1)
        self.assertEqual("UPSTREAM_GATE_NOT_PASSED", result["blocking_reasons"][0]["code"])

    def test_waiver_is_blocked(self):
        value = bundle(gate_values=gates(gate_a="WAIVED"))
        result = self.run_bundle(value, expected=1)
        self.assertTrue(any(item["code"] == "UNSUPPORTED_WAIVER" for item in result["blocking_reasons"]))

    def test_candidate_status_must_match_gate(self):
        value = bundle(stage="reference_review", gate_values=gates(gate_a="PASS"))
        value["visual_contract"] = visual(candidate="UNREVIEWED_REFERENCE", freeze_status="released")
        result = self.run_bundle(value, expected=1)
        self.assertEqual("CANDIDATE_GATE_MISMATCH", result["blocking_reasons"][0]["code"])

    def test_lifecycle_mismatch_is_blocked(self):
        value = bundle(stage="clarifying")
        result = self.run_bundle(value, expected=1)
        self.assertEqual("LIFECYCLE_GATE_MISMATCH", result["blocking_reasons"][0]["code"])

    def test_integrity_validator_failure_blocks_handoff(self):
        result = self.run_bundle(bundle(), expected=1, extra=["--run-integrity"])
        self.assertEqual("CONTRACT_INTEGRITY_FAILED", result["blocking_reasons"][0]["code"])
        self.assertEqual("failed", result["integrity_check"]["status"])


if __name__ == "__main__":
    unittest.main()
