---
name: visual-style-registry
description: Persist, version, search, retrieve, and usage-track confirmed quantitative style_memory records without silently merging styles or loading the full library into context. Use when visual-intent-compiler needs to reuse an earlier visual family, when a confirmed style memory must be registered or versioned, after a selected style is used or passes Reference Gate A, or when repeated successful reuse may justify offering an optional standalone style skill. Do not compile visual intent, alter style rules, infer user approval, generate images, or automatically create a style skill.
---

# Visual Style Registry

Keep reusable visual style memories discoverable across projects while preserving exact versions and user authority.

## Required reference

Read [references/registry-protocol.md](references/registry-protocol.md) before any mutating command. The deterministic interface is `scripts/style_registry.py`; do not hand-edit `registry.json`, stored style memories, or `events.jsonl`.

## Boundary

- Store only confirmed `style_memory` objects.
- Treat the semantic style payload as every field except mutable `storage` and `reuse` metadata.
- Reject the same `style_id` and version when its semantic digest differs.
- Keep lookup summaries compact. Load the full memory only after the user selects an exact candidate.
- Never merge two versions or aliases silently.
- Count selection and successful Reference Gate A use only through unique event IDs.
- Offer optional Skill promotion only when the stored threshold becomes due; require explicit user authorization before creating one.
- Do not decide that a retrieved style fits the new product. `visual-intent-compiler` owns that comparison and confirmation.

## Workflow

1. **Locate the registry.** Use `--root` when configured; otherwise use `CODEX_STYLE_REGISTRY`, then `~/.codex/style-memory`.
2. **Search before recompiling.** Run `search` with the user's words plus relevant product or domain terms. Show at most three compact candidates with ID, current version, aliases, applicability, exclusions, semantic digest, confidence, and use counts.
3. **Require selection.** Never interpret a search result as approval. Let the user select an exact ID and version or choose to compile a new style.
4. **Load exactly.** Run `get`, verify the stored digests, and compare the memory against the new intent. A conflict, deprecated style, exclusion, or unsupported required domain returns to clarification.
5. **Record selection.** After the exact version is placed into a new intent draft, run `record-use --outcome selected` with a stable event ID. Retries with the same event ID are idempotent.
6. **Register confirmation.** After the user confirms a new or revised style memory, run `register`. Copy the returned persisted memory exactly into the contract so its locator and reuse metadata remain synchronized.
7. **Record success.** After the exact selected version passes Reference Gate A, run `record-use --outcome reference-pass` once. Do not count a generation attempt or user approval as a second success.
8. **Offer promotion when due.** If the command returns `promotion_status: offer_due`, ask once during the next intent clarification. Record `promotion-offered`, then `promotion-declined` or `promotion-accepted`. Skill creation remains a separate explicitly authorized task.
9. **Validate before handoff.** Run `validate`; any digest, alias, locator, or current-version error blocks reuse.

## Commands

```powershell
python -X utf8 scripts/style_registry.py search --query "minimal editorial zine"
python -X utf8 scripts/style_registry.py register --input style-memory.json --alias "minimal zine" --tag editorial --applicable-to poster
python -X utf8 scripts/style_registry.py get --style-id minimal-zine --version 1.0.0
python -X utf8 scripts/style_registry.py record-use --style-id minimal-zine --version 1.0.0 --outcome selected --event-id contract-42-style-selection
python -X utf8 scripts/style_registry.py validate
```

All commands return JSON. Mutating commands write atomically. Use `--root` in tests and project-specific registries; never point a test at the personal registry.

## Handoff

Return one of:

- `STYLE_CANDIDATES_FOUND`: compact search results only.
- `STYLE_MEMORY_LOADED`: exact verified memory and locator.
- `STYLE_MEMORY_REGISTERED`: exact persisted memory, semantic digest, and current version.
- `STYLE_USAGE_RECORDED`: idempotent event result and promotion status.
- `STYLE_REGISTRY_CONFLICT`: conflicting IDs, aliases, versions, or digests; do not reuse.
- `STYLE_REGISTRY_INVALID`: deterministic validation errors; do not reuse.
