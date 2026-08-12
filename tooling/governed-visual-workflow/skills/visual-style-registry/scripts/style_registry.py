#!/usr/bin/env python3
"""Deterministic, file-backed registry for confirmed visual style memories."""

from __future__ import annotations

import argparse
import copy
import datetime as dt
import hashlib
import json
import os
import re
import sys
import tempfile
import uuid
from pathlib import Path
from typing import Any


SCHEMA_VERSION = "1.0.0"
SEMVER = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
OUTCOMES = {
    "selected",
    "reference-pass",
    "promotion-offered",
    "promotion-declined",
    "promotion-accepted",
    "skill-created",
}


class RegistryError(RuntimeError):
    pass


def utc_now() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def parse_time(value: str | None) -> str:
    if not value:
        return utc_now()
    try:
        parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise RegistryError(f"Invalid RFC 3339 timestamp: {value}") from exc
    if parsed.tzinfo is None:
        raise RegistryError("Timestamp must include a timezone")
    return parsed.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def default_root() -> Path:
    configured = os.environ.get("CODEX_STYLE_REGISTRY")
    return Path(configured).expanduser() if configured else Path.home() / ".codex" / "style-memory"


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")


def digest(value: Any) -> str:
    return "sha256:" + hashlib.sha256(canonical_bytes(value)).hexdigest()


def semantic_payload(memory: dict[str, Any]) -> dict[str, Any]:
    payload = copy.deepcopy(memory)
    payload.pop("storage", None)
    payload.pop("reuse", None)
    return payload


def semver_key(value: str) -> tuple[int, int, int]:
    if not SEMVER.fullmatch(value):
        raise RegistryError(f"Invalid semantic version: {value}")
    return tuple(int(part) for part in value.split("."))  # type: ignore[return-value]


def normalized(value: str) -> str:
    return " ".join(value.casefold().strip().split())


def unique_strings(values: list[str] | None) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for raw in values or []:
        value = " ".join(raw.strip().split())
        key = normalized(value)
        if value and key not in seen:
            result.append(value)
            seen.add(key)
    return result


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


def atomic_jsonl(path: Path, values: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temp_name = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(handle, "w", encoding="utf-8", newline="\n") as stream:
            for value in values:
                stream.write(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def read_json(path: Path) -> Any:
    try:
        with path.open(encoding="utf-8") as stream:
            return json.load(stream)
    except FileNotFoundError as exc:
        raise RegistryError(f"Missing file: {path}") from exc
    except json.JSONDecodeError as exc:
        raise RegistryError(f"Invalid JSON in {path}: {exc}") from exc


def paths(root: Path) -> tuple[Path, Path]:
    return root / "registry.json", root / "events.jsonl"


def new_registry(root: Path, at: str | None = None) -> dict[str, Any]:
    _, events_path = paths(root)
    return {
        "schema_version": SCHEMA_VERSION,
        "registry_id": "style-registry-" + uuid.uuid4().hex[:12],
        "updated_at": parse_time(at),
        "events_locator": str(events_path.resolve()),
        "entries": [],
    }


def load_registry(root: Path, create: bool = False, at: str | None = None) -> dict[str, Any]:
    registry_path, events_path = paths(root)
    if not registry_path.exists():
        if not create:
            raise RegistryError(f"Registry does not exist: {registry_path}")
        registry = new_registry(root, at)
        atomic_json(registry_path, registry)
        if not events_path.exists():
            atomic_jsonl(events_path, [])
        return registry
    registry = read_json(registry_path)
    if not isinstance(registry, dict) or registry.get("schema_version") != SCHEMA_VERSION:
        raise RegistryError(f"Unsupported or invalid registry: {registry_path}")
    return registry


def load_events(root: Path) -> list[dict[str, Any]]:
    _, event_path = paths(root)
    if not event_path.exists():
        return []
    result: list[dict[str, Any]] = []
    with event_path.open(encoding="utf-8") as stream:
        for line_number, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                value = json.loads(line)
            except json.JSONDecodeError as exc:
                raise RegistryError(f"Invalid event JSON at line {line_number}: {exc}") from exc
            if not isinstance(value, dict):
                raise RegistryError(f"Event at line {line_number} is not an object")
            result.append(value)
    return result


def find_entry(registry: dict[str, Any], style_id: str) -> dict[str, Any]:
    for entry in registry.get("entries", []):
        if entry.get("style_id") == style_id:
            return entry
    raise RegistryError(f"Unknown style_id: {style_id}")


def find_version(entry: dict[str, Any], version: str) -> dict[str, Any]:
    for item in entry.get("versions", []):
        if item.get("version") == version:
            return item
    raise RegistryError(f"Unknown version {version} for {entry.get('style_id')}")


def extract_memory(path: Path) -> dict[str, Any]:
    value = read_json(path)
    if isinstance(value, dict) and isinstance(value.get("style_memory"), dict):
        value = value["style_memory"]
    if not isinstance(value, dict):
        raise RegistryError("Input must be a style_memory object or a contract containing style_memory")
    required = [
        "id", "version", "name", "status", "derived_from_intent_version", "source_ids",
        "evidence_basis", "fixed_rules", "variable_rules", "anti_rules", "sample_residue",
        "unsupported_claims", "quantitative_metrics", "semantic_traits", "variation_engine",
        "prompt_constraints", "embedded_quality_gate", "storage", "reuse",
    ]
    missing = [key for key in required if key not in value]
    if missing:
        raise RegistryError("Style memory missing required fields: " + ", ".join(missing))
    if value.get("status") != "confirmed":
        raise RegistryError("Only confirmed style memories may be registered")
    style_id = value.get("id")
    if not isinstance(style_id, str) or not re.fullmatch(r"[a-z0-9][a-z0-9._-]*", style_id):
        raise RegistryError(f"Invalid style ID: {style_id}")
    semver_key(str(value.get("version")))
    confidence = (value.get("evidence_basis") or {}).get("confidence")
    if not isinstance(confidence, (int, float)) or not 0 <= confidence <= 1:
        raise RegistryError("Style memory needs evidence_basis.confidence in [0, 1]")
    return copy.deepcopy(value)


def alias_owners(registry: dict[str, Any], excluding: str | None = None) -> dict[str, str]:
    owners: dict[str, str] = {}
    for entry in registry.get("entries", []):
        style_id = entry.get("style_id")
        if style_id == excluding:
            continue
        for value in [style_id, entry.get("name"), *(entry.get("aliases") or [])]:
            if isinstance(value, str) and value.strip():
                owners[normalized(value)] = style_id
    return owners


def usage_defaults(memory: dict[str, Any]) -> dict[str, Any]:
    source = memory.get("reuse") or {}
    return {
        "use_count": max(0, int(source.get("use_count", 0))),
        "successful_use_count": max(0, int(source.get("successful_use_count", 0))),
        "last_used_at": source.get("last_used_at"),
        "promotion_status": source.get("promotion_status", "not_offered"),
        "offer_after_successful_uses": max(2, int(source.get("offer_after_successful_uses", 3))),
        "promoted_skill_name": source.get("promoted_skill_name"),
    }


def command_init(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.root).expanduser().resolve()
    registry = load_registry(root, create=True, at=args.at)
    return {"status": "STYLE_REGISTRY_READY", "registry": str((root / "registry.json").resolve()), "registry_id": registry["registry_id"]}


def command_register(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.root).expanduser().resolve()
    now = parse_time(args.at)
    registry = load_registry(root, create=True, at=now)
    memory = extract_memory(Path(args.input).expanduser().resolve())
    style_id = memory["id"]
    version = memory["version"]
    semantic = digest(semantic_payload(memory))

    entry = next((item for item in registry["entries"] if item["style_id"] == style_id), None)
    aliases = unique_strings(args.alias)
    tags = unique_strings(args.tag)
    applicable = unique_strings(args.applicable_to)
    not_for = unique_strings(args.not_for)

    owners = alias_owners(registry, excluding=style_id)
    for value in [style_id, memory["name"], *aliases]:
        owner = owners.get(normalized(value))
        if owner:
            raise RegistryError(f"Name or alias '{value}' already belongs to {owner}")

    if entry is None:
        entry = {
            "style_id": style_id,
            "name": memory["name"],
            "status": "active",
            "current_version": version,
            "aliases": aliases,
            "tags": tags,
            "applicable_to": applicable,
            "not_for": not_for,
            "confidence": memory["evidence_basis"]["confidence"],
            "versions": [],
            "usage_baseline": usage_defaults(memory),
            "usage": usage_defaults(memory),
        }
        registry["entries"].append(entry)
    else:
        existing_version = next((item for item in entry["versions"] if item["version"] == version), None)
        if existing_version and existing_version["semantic_digest"] != semantic:
            raise RegistryError(f"Same-version semantic conflict for {style_id}@{version}; create a new version")
        entry["name"] = memory["name"]
        entry["aliases"] = unique_strings([*entry["aliases"], *aliases])
        entry["tags"] = unique_strings([*entry["tags"], *tags])
        entry["applicable_to"] = unique_strings([*entry["applicable_to"], *applicable])
        entry["not_for"] = unique_strings([*entry["not_for"], *not_for])
        entry["confidence"] = memory["evidence_basis"]["confidence"]
        memory["reuse"] = copy.deepcopy(entry["usage"])

    target = (root / "styles" / style_id / version / "style-memory.json").resolve()
    scope = args.scope or (memory.get("storage") or {}).get("scope") or "personal"
    memory["storage"] = {"scope": scope, "locator": str(target), "persisted": True, "sync_status": "current"}
    memory["reuse"] = copy.deepcopy(entry["usage"])
    document = digest(memory)
    atomic_json(target, memory)

    version_record = next((item for item in entry["versions"] if item["version"] == version), None)
    if version_record is None:
        version_record = {
            "version": version,
            "status": "superseded",
            "locator": str(target),
            "semantic_digest": semantic,
            "document_digest": document,
            "registered_at": now,
        }
        entry["versions"].append(version_record)
    else:
        version_record.update(locator=str(target), document_digest=document, registered_at=now)

    if args.make_current:
        entry["current_version"] = version
    else:
        entry["current_version"] = max((item["version"] for item in entry["versions"]), key=semver_key)
    for item in entry["versions"]:
        if item["status"] != "deprecated":
            item["status"] = "current" if item["version"] == entry["current_version"] else "superseded"
    entry["versions"].sort(key=lambda item: semver_key(item["version"]))
    registry["entries"].sort(key=lambda item: item["style_id"])
    registry["updated_at"] = now
    atomic_json(root / "registry.json", registry)
    return {
        "status": "STYLE_MEMORY_REGISTERED",
        "style_id": style_id,
        "version": version,
        "current_version": entry["current_version"],
        "locator": str(target),
        "semantic_digest": semantic,
        "document_digest": document,
        "style_memory": memory,
    }


def tokenize(value: str) -> set[str]:
    return {part for part in re.split(r"[^\w.-]+", normalized(value)) if part}


def command_search(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.root).expanduser().resolve()
    registry = load_registry(root)
    query = normalized(args.query)
    query_tokens = tokenize(query)
    use = normalized(args.applicable_to or "")
    results: list[tuple[int, dict[str, Any]]] = []
    for entry in registry["entries"]:
        if entry["status"] == "deprecated" and not args.include_deprecated:
            continue
        identifiers = [entry["style_id"], entry["name"], *entry["aliases"]]
        fields = identifiers + entry["tags"] + entry["applicable_to"] + entry["not_for"]
        field_tokens = set().union(*(tokenize(value) for value in fields))
        score = len(query_tokens & field_tokens) * 10
        if query == normalized(entry["style_id"]):
            score += 100
        if query in {normalized(value) for value in entry["aliases"]}:
            score += 90
        if query == normalized(entry["name"]):
            score += 80
        if any(query and query in normalized(value) for value in identifiers):
            score += 30
        applicable_match = bool(use and use in {normalized(value) for value in entry["applicable_to"]})
        exclusion_match = bool(use and use in {normalized(value) for value in entry["not_for"]})
        if applicable_match:
            score += 20
        if exclusion_match:
            score -= 100
        if score <= 0 and not args.all:
            continue
        current = find_version(entry, entry["current_version"])
        results.append((score, {
            "style_id": entry["style_id"],
            "name": entry["name"],
            "current_version": entry["current_version"],
            "aliases": entry["aliases"],
            "tags": entry["tags"],
            "applicable_to": entry["applicable_to"],
            "not_for": entry["not_for"],
            "excluded_for_requested_use": exclusion_match,
            "confidence": entry["confidence"],
            "semantic_digest": current["semantic_digest"],
            "use_count": entry["usage"]["use_count"],
            "successful_use_count": entry["usage"]["successful_use_count"],
            "promotion_status": entry["usage"]["promotion_status"],
            "score": score,
        }))
    results.sort(key=lambda pair: (-pair[0], -pair[1]["successful_use_count"], pair[1]["style_id"]))
    matches = [item for _, item in results[: args.limit]]
    return {"status": "STYLE_CANDIDATES_FOUND", "query": args.query, "count": len(matches), "candidates": matches}


def verified_memory(version_record: dict[str, Any]) -> dict[str, Any]:
    locator = Path(version_record["locator"])
    memory = read_json(locator)
    if not isinstance(memory, dict):
        raise RegistryError(f"Stored memory is not an object: {locator}")
    if digest(semantic_payload(memory)) != version_record["semantic_digest"]:
        raise RegistryError(f"Semantic digest mismatch: {locator}")
    if digest(memory) != version_record["document_digest"]:
        raise RegistryError(f"Document digest mismatch: {locator}")
    return memory


def command_get(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.root).expanduser().resolve()
    registry = load_registry(root)
    entry = find_entry(registry, args.style_id)
    version = args.version or entry["current_version"]
    record = find_version(entry, version)
    if (entry["status"] == "deprecated" or record["status"] == "deprecated") and not args.allow_deprecated:
        raise RegistryError(f"Style {args.style_id}@{version} is deprecated")
    memory = verified_memory(record)
    return {
        "status": "STYLE_MEMORY_LOADED",
        "style_id": args.style_id,
        "version": version,
        "locator": record["locator"],
        "semantic_digest": record["semantic_digest"],
        "document_digest": record["document_digest"],
        "style_memory": memory,
    }


def recompute_usage(entry: dict[str, Any], events: list[dict[str, Any]]) -> dict[str, Any]:
    relevant = [event for event in events if event.get("style_id") == entry["style_id"]]
    baseline = copy.deepcopy(entry.get("usage_baseline") or usage_defaults({}))
    usage = copy.deepcopy(baseline)
    usage["use_count"] = baseline["use_count"] + sum(event.get("outcome") == "selected" for event in relevant)
    usage["successful_use_count"] = baseline["successful_use_count"] + sum(event.get("outcome") == "reference-pass" for event in relevant)
    used = [event["recorded_at"] for event in relevant if event.get("outcome") in {"selected", "reference-pass"}]
    all_used = [value for value in [baseline.get("last_used_at"), *used] if value]
    usage["last_used_at"] = max(all_used) if all_used else None
    usage["promoted_skill_name"] = baseline.get("promoted_skill_name")
    status = baseline.get("promotion_status", "not_offered")
    for event in relevant:
        outcome = event.get("outcome")
        if outcome == "promotion-offered":
            status = "offered"
        elif outcome == "promotion-declined":
            status = "declined"
        elif outcome == "promotion-accepted":
            status = "accepted"
        elif outcome == "skill-created":
            status = "skill_created"
            usage["promoted_skill_name"] = event.get("skill_name")
    if status == "not_offered" and usage["successful_use_count"] >= usage["offer_after_successful_uses"]:
        status = "offer_due"
    usage["promotion_status"] = status
    return usage


def sync_usage_files(entry: dict[str, Any]) -> None:
    for record in entry["versions"]:
        memory = read_json(Path(record["locator"]))
        if not isinstance(memory, dict):
            raise RegistryError(f"Stored memory is not an object: {record['locator']}")
        if digest(semantic_payload(memory)) != record["semantic_digest"]:
            raise RegistryError(f"Refusing usage update because semantic digest changed: {record['locator']}")
        memory["reuse"] = copy.deepcopy(entry["usage"])
        atomic_json(Path(record["locator"]), memory)
        record["document_digest"] = digest(memory)


def command_record_use(args: argparse.Namespace) -> dict[str, Any]:
    if args.outcome not in OUTCOMES:
        raise RegistryError(f"Unsupported outcome: {args.outcome}")
    root = Path(args.root).expanduser().resolve()
    now = parse_time(args.at)
    registry = load_registry(root)
    entry = find_entry(registry, args.style_id)
    version = args.version or entry["current_version"]
    record = find_version(entry, version)
    if record["status"] == "deprecated" or entry["status"] == "deprecated":
        raise RegistryError("Cannot record use for a deprecated style version")
    events = load_events(root)
    proposed = {
        "event_id": args.event_id,
        "style_id": args.style_id,
        "version": version,
        "outcome": args.outcome,
        "recorded_at": now,
        "selection_event_id": args.selection_event_id,
        "skill_name": args.skill_name,
    }
    existing = next((event for event in events if event.get("event_id") == args.event_id), None)
    idempotent = False
    if existing:
        comparable = ["style_id", "version", "outcome", "selection_event_id", "skill_name"]
        if any(existing.get(key) != proposed.get(key) for key in comparable):
            raise RegistryError(f"Event ID conflict: {args.event_id}")
        idempotent = True
    else:
        if args.outcome == "reference-pass":
            if not args.selection_event_id:
                raise RegistryError("reference-pass requires --selection-event-id")
            selected = next((event for event in events if event.get("event_id") == args.selection_event_id), None)
            if not selected or selected.get("outcome") != "selected":
                raise RegistryError("selection event not found for reference-pass")
            if selected.get("style_id") != args.style_id or selected.get("version") != version:
                raise RegistryError("reference-pass does not bind the same style version as its selection")
            prior_pass = next(
                (
                    event
                    for event in events
                    if event.get("outcome") == "reference-pass"
                    and event.get("selection_event_id") == args.selection_event_id
                ),
                None,
            )
            if prior_pass:
                raise RegistryError(
                    f"Selection {args.selection_event_id} already has reference-pass event {prior_pass.get('event_id')}"
                )
        if args.outcome == "skill-created" and not args.skill_name:
            raise RegistryError("skill-created requires --skill-name")
        events.append(proposed)
        atomic_jsonl(root / "events.jsonl", events)
    entry["usage"] = recompute_usage(entry, events)
    sync_usage_files(entry)
    registry["updated_at"] = now
    atomic_json(root / "registry.json", registry)
    return {
        "status": "STYLE_USAGE_RECORDED",
        "event_id": args.event_id,
        "idempotent": idempotent,
        "style_id": args.style_id,
        "version": version,
        "outcome": args.outcome,
        "usage": entry["usage"],
    }


def validate_registry(root: Path) -> list[str]:
    errors: list[str] = []
    try:
        registry = load_registry(root)
    except RegistryError as exc:
        return [str(exc)]
    if set(registry) != {"schema_version", "registry_id", "updated_at", "events_locator", "entries"}:
        errors.append("schema:registry keys do not match the 1.0.0 index contract")
    if not isinstance(registry.get("registry_id"), str) or not registry.get("registry_id"):
        errors.append("schema:registry_id must be a non-empty string")
    if not isinstance(registry.get("entries"), list):
        errors.append("schema:entries must be an array")
        return errors
    try:
        import jsonschema

        schema_path = Path(__file__).resolve().parent.parent / "references" / "style-registry.schema.json"
        validator = jsonschema.Draft202012Validator(read_json(schema_path), format_checker=jsonschema.FormatChecker())
        errors.extend(f"schema:{'/'.join(map(str, error.absolute_path))}:{error.message}" for error in validator.iter_errors(registry))
    except ImportError:
        pass
    except Exception as exc:  # validation setup failure must be visible
        errors.append(f"schema-validator:{exc}")

    style_ids: set[str] = set()
    names: dict[str, str] = {}
    try:
        events = load_events(root)
    except RegistryError as exc:
        errors.append(str(exc))
        events = []
    event_ids: dict[str, dict[str, Any]] = {}
    for event in events:
        event_id = event.get("event_id")
        if not isinstance(event_id, str) or not event_id:
            errors.append("event:missing event_id")
        elif event_id in event_ids:
            errors.append(f"event:duplicate event_id {event_id}")
        else:
            event_ids[event_id] = event

    for entry in registry.get("entries", []):
        required_entry = {"style_id", "name", "status", "current_version", "aliases", "tags", "applicable_to", "not_for", "confidence", "versions", "usage_baseline", "usage"}
        if not isinstance(entry, dict) or set(entry) != required_entry:
            errors.append("schema:entry keys do not match the 1.0.0 index contract")
            continue
        style_id = entry.get("style_id")
        if style_id in style_ids:
            errors.append(f"entry:duplicate style_id {style_id}")
        style_ids.add(style_id)
        for value in [style_id, entry.get("name"), *(entry.get("aliases") or [])]:
            if not isinstance(value, str):
                continue
            key = normalized(value)
            if key in names and names[key] != style_id:
                errors.append(f"alias:{value} belongs to both {names[key]} and {style_id}")
            names[key] = style_id
        versions = entry.get("versions") or []
        version_ids = [item.get("version") for item in versions]
        if len(version_ids) != len(set(version_ids)):
            errors.append(f"version:duplicate version in {style_id}")
        current = [item for item in versions if item.get("status") == "current"]
        if len(current) != 1 or current[0].get("version") != entry.get("current_version"):
            errors.append(f"version:invalid current projection for {style_id}")
        for record in versions:
            try:
                memory = verified_memory(record)
                if memory.get("id") != style_id or memory.get("version") != record.get("version"):
                    errors.append(f"memory:identity mismatch at {record.get('locator')}")
                if memory.get("reuse") != entry.get("usage"):
                    errors.append(f"memory:usage mismatch at {record.get('locator')}")
                storage = memory.get("storage") or {}
                if storage.get("locator") != record.get("locator") or storage.get("sync_status") != "current" or storage.get("persisted") is not True:
                    errors.append(f"memory:storage mismatch at {record.get('locator')}")
            except RegistryError as exc:
                errors.append(str(exc))
        expected_usage = recompute_usage(entry, events)
        if expected_usage != entry.get("usage"):
            errors.append(f"usage:event projection mismatch for {style_id}")
    return errors


def command_validate(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.root).expanduser().resolve()
    errors = validate_registry(root)
    return {"status": "STYLE_REGISTRY_VALID" if not errors else "STYLE_REGISTRY_INVALID", "errors": errors, "error_count": len(errors)}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=str(default_root()), help="Registry root directory")
    sub = parser.add_subparsers(dest="command", required=True)

    init = sub.add_parser("init")
    init.add_argument("--at")
    init.set_defaults(func=command_init)

    register = sub.add_parser("register")
    register.add_argument("--input", required=True)
    register.add_argument("--alias", action="append")
    register.add_argument("--tag", action="append")
    register.add_argument("--applicable-to", action="append")
    register.add_argument("--not-for", action="append")
    register.add_argument("--scope", choices=["project", "personal", "shared"])
    register.add_argument("--make-current", action="store_true")
    register.add_argument("--at")
    register.set_defaults(func=command_register)

    search = sub.add_parser("search")
    search.add_argument("--query", required=True)
    search.add_argument("--applicable-to")
    search.add_argument("--limit", type=int, default=3)
    search.add_argument("--include-deprecated", action="store_true")
    search.add_argument("--all", action="store_true")
    search.set_defaults(func=command_search)

    get = sub.add_parser("get")
    get.add_argument("--style-id", required=True)
    get.add_argument("--version")
    get.add_argument("--allow-deprecated", action="store_true")
    get.set_defaults(func=command_get)

    use = sub.add_parser("record-use")
    use.add_argument("--style-id", required=True)
    use.add_argument("--version")
    use.add_argument("--outcome", required=True, choices=sorted(OUTCOMES))
    use.add_argument("--event-id", required=True)
    use.add_argument("--selection-event-id")
    use.add_argument("--skill-name")
    use.add_argument("--at")
    use.set_defaults(func=command_record_use)

    validate = sub.add_parser("validate")
    validate.set_defaults(func=command_validate)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        result = args.func(args)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0 if result.get("status") != "STYLE_REGISTRY_INVALID" else 1
    except RegistryError as exc:
        print(json.dumps({"status": "STYLE_REGISTRY_CONFLICT", "error": str(exc)}, ensure_ascii=False, indent=2), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
