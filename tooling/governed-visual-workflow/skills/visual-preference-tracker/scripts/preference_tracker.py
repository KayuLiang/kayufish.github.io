#!/usr/bin/env python3
"""Append-only tracker for explicit, retained visual preference changes."""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import statistics
import sys
import tempfile
import uuid
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


SCHEMA_VERSION = "1.0.0"
DIRECTIONS = {"increase", "decrease", "set", "add", "remove", "replace", "preserve"}
RESOLUTIONS = {"kept", "reverted", "superseded"}
DECISIONS = {"accept_current_contract", "accept_new_style_version", "decline", "defer"}


class StoreError(RuntimeError):
    pass


def now_utc() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def timestamp(value: str | None) -> str:
    if not value:
        return now_utc()
    try:
        parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise StoreError(f"Invalid RFC 3339 timestamp: {value}") from exc
    if parsed.tzinfo is None:
        raise StoreError("Timestamp must include a timezone")
    return parsed.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def default_root() -> Path:
    configured = os.environ.get("CODEX_VISUAL_PREFERENCE_STORE")
    return Path(configured).expanduser() if configured else Path.home() / ".codex" / "visual-preferences"


def paths(root: Path) -> tuple[Path, Path]:
    return root / "store.json", root / "events.jsonl"


def atomic_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temp_name = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(handle, "w", encoding="utf-8", newline="\n") as stream:
            json.dump(value, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def atomic_events(path: Path, events: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temp_name = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(handle, "w", encoding="utf-8", newline="\n") as stream:
            for event in events:
                stream.write(json.dumps(event, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def initialize(root: Path, at: str | None = None) -> dict[str, Any]:
    store_path, event_path = paths(root)
    if store_path.exists():
        try:
            return json.loads(store_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise StoreError(f"Invalid store metadata: {store_path}") from exc
    root.mkdir(parents=True, exist_ok=True)
    store = {
        "schema_version": SCHEMA_VERSION,
        "store_id": "visual-preferences-" + uuid.uuid4().hex[:12],
        "updated_at": timestamp(at),
        "events_locator": str(event_path.resolve()),
    }
    atomic_json(store_path, store)
    atomic_events(event_path, [])
    return store


def load_store(root: Path, create: bool = False, at: str | None = None) -> dict[str, Any]:
    store_path, _ = paths(root)
    if not store_path.exists():
        if create:
            return initialize(root, at)
        raise StoreError(f"Preference store does not exist: {store_path}")
    try:
        store = json.loads(store_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise StoreError(f"Invalid store metadata: {store_path}") from exc
    if not isinstance(store, dict) or store.get("schema_version") != SCHEMA_VERSION:
        raise StoreError("Unsupported preference store")
    return store


def load_events(root: Path) -> list[dict[str, Any]]:
    _, event_path = paths(root)
    if not event_path.exists():
        return []
    result = []
    with event_path.open(encoding="utf-8") as stream:
        for line_no, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                value = json.loads(line)
            except json.JSONDecodeError as exc:
                raise StoreError(f"Invalid event JSON at line {line_no}: {exc}") from exc
            if not isinstance(value, dict):
                raise StoreError(f"Event at line {line_no} is not an object")
            result.append(value)
    return result


def update_store(root: Path, store: dict[str, Any], at: str) -> None:
    store["updated_at"] = at
    atomic_json(root / "store.json", store)


def append_idempotent(root: Path, event: dict[str, Any]) -> bool:
    events = load_events(root)
    existing = next((item for item in events if item.get("event_id") == event["event_id"]), None)
    if existing:
        left = {key: value for key, value in existing.items() if key != "recorded_at"}
        right = {key: value for key, value in event.items() if key != "recorded_at"}
        if left != right:
            raise StoreError(f"Event ID conflict: {event['event_id']}")
        return True
    events.append(event)
    atomic_events(root / "events.jsonl", events)
    return False


def parse_json_arg(value: str | None) -> Any:
    if value is None:
        return None
    try:
        return json.loads(value)
    except json.JSONDecodeError as exc:
        raise StoreError(f"Invalid JSON value: {value}") from exc


def required_text(args: argparse.Namespace, names: list[str]) -> None:
    for name in names:
        value = getattr(args, name)
        if not isinstance(value, str) or not value.strip():
            raise StoreError(f"--{name.replace('_', '-')} must be non-empty")


def command_init(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.root).expanduser().resolve()
    store = initialize(root, args.at)
    return {"status": "PREFERENCE_STORE_READY", "store_id": store["store_id"], "locator": str((root / "store.json").resolve())}


def command_record(args: argparse.Namespace) -> dict[str, Any]:
    if args.direction not in DIRECTIONS:
        raise StoreError(f"Unsupported direction: {args.direction}")
    required_text(args, ["event_id", "contract_id", "contract_version", "style_id", "style_version", "project_key", "product_type", "delivery_route", "target_path", "source_id"])
    if not args.target_path.startswith("/"):
        raise StoreError("--target-path must be a JSON-style path beginning with /")
    root = Path(args.root).expanduser().resolve()
    at = timestamp(args.at)
    store = load_store(root, create=True, at=at)
    event = {
        "event_id": args.event_id,
        "kind": "change_requested",
        "recorded_at": at,
        "contract_id": args.contract_id,
        "contract_version": args.contract_version,
        "style_id": args.style_id,
        "style_version": args.style_version,
        "project_key": args.project_key,
        "product_type": args.product_type,
        "delivery_route": args.delivery_route,
        "target_path": args.target_path,
        "direction": args.direction,
        "from_value": parse_json_arg(args.from_json),
        "to_value": parse_json_arg(args.to_json),
        "unit": args.unit,
        "source_id": args.source_id,
        "reason": args.reason,
    }
    idempotent = append_idempotent(root, event)
    update_store(root, store, at)
    return {"status": "PREFERENCE_CHANGE_RECORDED", "event_id": args.event_id, "idempotent": idempotent}


def command_resolve(args: argparse.Namespace) -> dict[str, Any]:
    if args.resolution not in RESOLUTIONS:
        raise StoreError(f"Unsupported resolution: {args.resolution}")
    required_text(args, ["event_id", "change_event_id", "source_id"])
    root = Path(args.root).expanduser().resolve()
    at = timestamp(args.at)
    store = load_store(root)
    events = load_events(root)
    change = next((item for item in events if item.get("event_id") == args.change_event_id and item.get("kind") == "change_requested"), None)
    if not change:
        raise StoreError(f"Unknown change event: {args.change_event_id}")
    event = {
        "event_id": args.event_id,
        "kind": "change_resolved",
        "recorded_at": at,
        "change_event_id": args.change_event_id,
        "resolution": args.resolution,
        "source_id": args.source_id,
    }
    idempotent = append_idempotent(root, event)
    update_store(root, store, at)
    return {"status": "PREFERENCE_CHANGE_RESOLVED", "event_id": args.event_id, "change_event_id": args.change_event_id, "resolution": args.resolution, "idempotent": idempotent}


def latest_resolutions(events: list[dict[str, Any]]) -> dict[str, str]:
    result: dict[str, str] = {}
    for event in events:
        if event.get("kind") == "change_resolved":
            result[event.get("change_event_id")] = event.get("resolution")
    return result


def suggestion_key(scope: str, group: tuple[Any, ...]) -> str:
    payload = json.dumps([scope, *group], ensure_ascii=False, separators=(",", ":"), sort_keys=False).encode("utf-8")
    return "sha256:" + hashlib.sha256(payload).hexdigest()


def summarize_values(changes: list[dict[str, Any]]) -> dict[str, Any]:
    values = [item.get("to_value") for item in changes if item.get("to_value") is not None]
    numeric = [float(value) for value in values if isinstance(value, (int, float)) and not isinstance(value, bool)]
    if values and len(numeric) == len(values):
        return {
            "kind": "numeric_observations",
            "count": len(numeric),
            "minimum": min(numeric),
            "median": statistics.median(numeric),
            "maximum": max(numeric),
            "unit": next((item.get("unit") for item in changes if item.get("unit")), None),
        }
    canonical = [json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) for value in values]
    common = Counter(canonical).most_common(3)
    return {
        "kind": "categorical_observations",
        "count": len(values),
        "most_common": [{"value": json.loads(value), "count": count} for value, count in common],
    }


def latest_decisions(events: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    result = {}
    for event in events:
        if event.get("kind") == "suggestion_decided":
            result[event.get("suggestion_key")] = event
    return result


def unique_user_occurrences(changes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    by_source: dict[str, dict[str, Any]] = {}
    for change in changes:
        source = str(change.get("source_id") or change.get("event_id"))
        by_source[source] = change
    return list(by_source.values())


def build_suggestions(events: list[dict[str, Any]], local_threshold: int, style_threshold: int) -> list[dict[str, Any]]:
    resolutions = latest_resolutions(events)
    kept = [event for event in events if event.get("kind") == "change_requested" and resolutions.get(event.get("event_id")) == "kept"]
    local_groups: dict[tuple[Any, ...], list[dict[str, Any]]] = defaultdict(list)
    style_groups: dict[tuple[Any, ...], list[dict[str, Any]]] = defaultdict(list)
    for change in kept:
        local = (
            change["contract_id"], change["contract_version"], change["style_id"], change["style_version"],
            change["target_path"], change["direction"],
        )
        global_key = (change["style_id"], change["style_version"], change["target_path"], change["direction"])
        local_groups[local].append(change)
        style_groups[global_key].append(change)

    suggestions: list[dict[str, Any]] = []
    for group, changes in local_groups.items():
        changes = unique_user_occurrences(changes)
        if len(changes) < local_threshold:
            continue
        key = suggestion_key("current_contract", group)
        suggestions.append({
            "suggestion_key": key,
            "scope": "current_contract",
            "contract_id": group[0],
            "contract_version": group[1],
            "style_id": group[2],
            "style_version": group[3],
            "target_path": group[4],
            "direction": group[5],
            "retained_count": len(changes),
            "distinct_projects": len({item["project_key"] for item in changes}),
            "evidence_event_ids": sorted(item["event_id"] for item in changes),
            "observed_targets": summarize_values(changes),
            "recommended_action": "propose_new_contract_version",
        })
    for group, changes in style_groups.items():
        changes = unique_user_occurrences(changes)
        projects = {item["project_key"] for item in changes}
        contracts = {item["contract_id"] for item in changes}
        if len(changes) < style_threshold or len(projects) < 2 or len(contracts) < 2:
            continue
        key = suggestion_key("new_style_version", group)
        suggestions.append({
            "suggestion_key": key,
            "scope": "new_style_version",
            "contract_id": None,
            "contract_version": None,
            "style_id": group[0],
            "style_version": group[1],
            "target_path": group[2],
            "direction": group[3],
            "retained_count": len(changes),
            "distinct_projects": len(projects),
            "distinct_contracts": len(contracts),
            "evidence_event_ids": sorted(item["event_id"] for item in changes),
            "observed_targets": summarize_values(changes),
            "recommended_action": "propose_new_style_memory_version",
        })
    return suggestions


def command_suggest(args: argparse.Namespace) -> dict[str, Any]:
    if args.local_threshold < 2 or args.style_threshold < 3:
        raise StoreError("Thresholds may not be lower than 2 local / 3 cross-project")
    root = Path(args.root).expanduser().resolve()
    load_store(root)
    events = load_events(root)
    decisions = latest_decisions(events)
    suggestions = build_suggestions(events, args.local_threshold, args.style_threshold)
    output = []
    for item in suggestions:
        if args.style_id and item["style_id"] != args.style_id:
            continue
        if args.contract_id and item["contract_id"] not in {None, args.contract_id}:
            continue
        decision = decisions.get(item["suggestion_key"])
        item["decision"] = decision["decision"] if decision else None
        item["decision_evidence_count"] = decision["evidence_count"] if decision else None
        open_item = decision is None or (decision["decision"] == "defer" and item["retained_count"] > decision["evidence_count"])
        item["open"] = open_item
        if open_item or args.include_decided:
            output.append(item)
    output.sort(key=lambda item: (0 if item["scope"] == "current_contract" else 1, item["style_id"], item["target_path"], item["direction"]))
    return {"status": "CONTRACT_CHANGE_SUGGESTIONS", "open_count": sum(item["open"] for item in output), "suggestions": output}


def command_decide(args: argparse.Namespace) -> dict[str, Any]:
    if args.decision not in DECISIONS:
        raise StoreError(f"Unsupported decision: {args.decision}")
    required_text(args, ["event_id", "suggestion_key", "authority_source_id"])
    root = Path(args.root).expanduser().resolve()
    at = timestamp(args.at)
    store = load_store(root)
    events = load_events(root)
    suggestions = {item["suggestion_key"]: item for item in build_suggestions(events, 2, 3)}
    suggestion = suggestions.get(args.suggestion_key)
    if not suggestion:
        raise StoreError(f"Suggestion is not currently supported by evidence: {args.suggestion_key}")
    if args.decision == "accept_current_contract" and suggestion["scope"] != "current_contract":
        raise StoreError("accept_current_contract does not match suggestion scope")
    if args.decision == "accept_new_style_version" and suggestion["scope"] != "new_style_version":
        raise StoreError("accept_new_style_version does not match suggestion scope")
    event = {
        "event_id": args.event_id,
        "kind": "suggestion_decided",
        "recorded_at": at,
        "suggestion_key": args.suggestion_key,
        "suggestion_scope": suggestion["scope"],
        "decision": args.decision,
        "evidence_count": suggestion["retained_count"],
        "authority_source_id": args.authority_source_id,
    }
    idempotent = append_idempotent(root, event)
    update_store(root, store, at)
    return {
        "status": "SUGGESTION_DECISION_RECORDED",
        "suggestion_key": args.suggestion_key,
        "suggestion_scope": suggestion["scope"],
        "decision": args.decision,
        "evidence_count": suggestion["retained_count"],
        "idempotent": idempotent,
        "contract_mutated": False,
    }


def validate_events(root: Path) -> list[str]:
    errors: list[str] = []
    try:
        store = load_store(root)
        events = load_events(root)
    except StoreError as exc:
        return [str(exc)]
    if set(store) != {"schema_version", "store_id", "updated_at", "events_locator"}:
        errors.append("store metadata keys do not match schema 1.0.0")
    seen: set[str] = set()
    changes: set[str] = set()
    for event in events:
        event_id = event.get("event_id")
        if not isinstance(event_id, str) or not event_id:
            errors.append("event missing event_id")
        elif event_id in seen:
            errors.append(f"duplicate event_id {event_id}")
        seen.add(event_id)
        try:
            timestamp(event.get("recorded_at"))
        except StoreError as exc:
            errors.append(f"{event_id}:{exc}")
        kind = event.get("kind")
        if kind == "change_requested":
            changes.add(event_id)
            if event.get("direction") not in DIRECTIONS:
                errors.append(f"{event_id}:invalid direction")
            if not isinstance(event.get("target_path"), str) or not event["target_path"].startswith("/"):
                errors.append(f"{event_id}:invalid target_path")
            for key in ["contract_id", "contract_version", "style_id", "style_version", "project_key", "product_type", "delivery_route", "source_id"]:
                if not isinstance(event.get(key), str) or not event[key]:
                    errors.append(f"{event_id}:missing {key}")
        elif kind == "change_resolved":
            if event.get("resolution") not in RESOLUTIONS:
                errors.append(f"{event_id}:invalid resolution")
        elif kind == "suggestion_decided":
            if event.get("decision") not in DECISIONS:
                errors.append(f"{event_id}:invalid decision")
            if not re.fullmatch(r"sha256:[0-9a-f]{64}", str(event.get("suggestion_key"))):
                errors.append(f"{event_id}:invalid suggestion_key")
        else:
            errors.append(f"{event_id}:invalid kind")
    for event in events:
        if event.get("kind") == "change_resolved" and event.get("change_event_id") not in changes:
            errors.append(f"{event.get('event_id')}:unknown change_event_id")
    return errors


def command_validate(args: argparse.Namespace) -> dict[str, Any]:
    errors = validate_events(Path(args.root).expanduser().resolve())
    return {"status": "PREFERENCE_STORE_VALID" if not errors else "PREFERENCE_STORE_INVALID", "error_count": len(errors), "errors": errors}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=str(default_root()))
    sub = parser.add_subparsers(dest="command", required=True)

    init = sub.add_parser("init")
    init.add_argument("--at")
    init.set_defaults(func=command_init)

    record = sub.add_parser("record-change")
    for name in ["event-id", "contract-id", "contract-version", "style-id", "style-version", "project-key", "product-type", "delivery-route", "target-path", "source-id"]:
        record.add_argument("--" + name, required=True)
    record.add_argument("--direction", required=True, choices=sorted(DIRECTIONS))
    record.add_argument("--from-json")
    record.add_argument("--to-json")
    record.add_argument("--unit")
    record.add_argument("--reason")
    record.add_argument("--at")
    record.set_defaults(func=command_record)

    resolve = sub.add_parser("resolve-change")
    resolve.add_argument("--event-id", required=True)
    resolve.add_argument("--change-event-id", required=True)
    resolve.add_argument("--resolution", required=True, choices=sorted(RESOLUTIONS))
    resolve.add_argument("--source-id", required=True)
    resolve.add_argument("--at")
    resolve.set_defaults(func=command_resolve)

    suggest = sub.add_parser("suggest")
    suggest.add_argument("--style-id")
    suggest.add_argument("--contract-id")
    suggest.add_argument("--local-threshold", type=int, default=2)
    suggest.add_argument("--style-threshold", type=int, default=3)
    suggest.add_argument("--include-decided", action="store_true")
    suggest.set_defaults(func=command_suggest)

    decide = sub.add_parser("decide-suggestion")
    decide.add_argument("--event-id", required=True)
    decide.add_argument("--suggestion-key", required=True)
    decide.add_argument("--decision", required=True, choices=sorted(DECISIONS))
    decide.add_argument("--authority-source-id", required=True)
    decide.add_argument("--at")
    decide.set_defaults(func=command_decide)

    validate = sub.add_parser("validate")
    validate.set_defaults(func=command_validate)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        result = args.func(args)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0 if result.get("status") != "PREFERENCE_STORE_INVALID" else 1
    except StoreError as exc:
        print(json.dumps({"status": "PREFERENCE_STORE_CONFLICT", "error": str(exc)}, ensure_ascii=False, indent=2), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
