#!/usr/bin/env python3
"""Resolve the unique current approval card and emit backend-bound button payloads."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


GATE_SUBJECT_PATH = {
    "user_reference_approval": ("visual_contract", "contract_version"),
    "user_final_approval": ("implementation_contract", "contract_version"),
}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("contract", type=Path)
    parser.add_argument("--gate", required=True, choices=sorted(GATE_SUBJECT_PATH))
    args = parser.parse_args()
    bundle = json.loads(args.contract.read_text(encoding="utf-8"))
    gate = (bundle.get("workflow_gates") or {}).get(args.gate) or {}
    if gate.get("status") != "PENDING":
        print(json.dumps({"status": "NOT_PENDING", "gate": args.gate}, ensure_ascii=False, indent=2))
        return 1

    subject_owner, version_key = GATE_SUBJECT_PATH[args.gate]
    subject_version = (bundle.get(subject_owner) or {}).get(version_key)
    cards = [
        item for item in bundle.get("approval_presentations", [])
        if item.get("gate_id") == args.gate
        and item.get("subject_version") == subject_version
        and item.get("contract_version") == subject_version
    ]
    if not cards:
        print(json.dumps({"status": "NO_CURRENT_CARD", "gate": args.gate, "subject_version": subject_version}, ensure_ascii=False, indent=2))
        return 1

    card = cards[-1]
    marker = f"approval-binding:v1:{card['id']}:{card['presentation_digest']}"
    labels = {
        "approve": "批准",
        "approve_with_notes": "带备注批准",
        "request_changes_or_reject": "要求修改",
    }
    payloads = [
        {
            "label": labels[value],
            "decision": value,
            "presentation_id": card["id"],
            "presentation_digest": card["presentation_digest"],
            "subject_version": subject_version,
            "binding_marker": marker,
        }
        for value in card.get("decision_options", [])
    ]
    print(json.dumps({
        "status": "APPROVAL_ACTION_READY",
        "gate": args.gate,
        "subject_version": subject_version,
        "presentation_id": card["id"],
        "presentation_digest": card["presentation_digest"],
        "fallback_token": card.get("confirmation_token"),
        "binding_marker": marker,
        "buttons": payloads,
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
