# Style Registry Protocol

## Storage layout

The registry root contains only machine-managed artifacts:

```text
registry.json
events.jsonl
styles/<style-id>/<version>/style-memory.json
```

`registry.json` is a compact index. A style-memory file remains the authoritative full payload. `events.jsonl` is append-only and supplies idempotent usage counting.

When first registering a pre-Registry memory, preserve its existing reuse metadata as `usage_baseline`. New events add to that baseline. This migrates earlier counts without inventing synthetic event IDs; the baseline never changes for that style entry.

## Identity and versions

- Use `(style_id, version)` as the public identity.
- Compute `semantic_digest` from canonical JSON after removing `storage` and `reuse`. This represents the visual system.
- Compute `document_digest` from the complete persisted file. This detects storage or usage metadata drift.
- Reject a registration when an existing `(style_id, version)` has a different semantic digest.
- Permit metadata-only updates for the same semantic digest through the script. Do not treat them as a new visual version.
- Increment the semantic version when any rule, metric, trait, variation axis, prompt constraint, quality check, unsupported claim, evidence binding, or family meaning changes.
- Select the highest registered semantic version as current unless `--make-current` selects another registered version explicitly.

## Discovery

Search the compact fields `style_id`, `name`, aliases, tags, applicable uses, and exclusions. Search ranking is a retrieval aid, not a fitness or approval score. Return at most three results to the compiler by default. Load no full style payload until an exact version is selected.

The compiler must compare a retrieved memory against:

- current product job and audience;
- delivery route and surfaces;
- rights and provenance limitations;
- applicable and excluded uses;
- current P0-P2 constraints;
- required content, language, accessibility, and responsive behavior.

Any material mismatch requires clarification or a new version. Never average memories.

## Usage counting

Require a stable unique `event_id` for every event. A repeated identical event is a no-op; reusing an event ID for a different style, version, or outcome is a conflict.

- `selected`: increment `use_count` when an exact stored version enters a new intent draft.
- `reference-pass`: increment `successful_use_count` only after Reference Gate A passes for that selection.
- `promotion-offered`: mark that the threshold prompt was shown.
- `promotion-declined`: suppress repeat offers until a later explicit reset or new style version.
- `promotion-accepted`: record authorization intent, but do not create a Skill.
- `skill-created`: record the exact installed Skill name only after separate creation succeeds.

Keep usage metadata monotonic. Never decrement counts because a later project is rejected.

## Promotion rule

When `successful_use_count >= offer_after_successful_uses` and status is `not_offered`, set `offer_due`. Ask once during the next intent clarification. Do not let a threshold create or install a Skill automatically.

## Failure behavior

Fail closed on:

- same-version semantic mutation;
- ambiguous alias ownership;
- missing or modified stored files;
- digest mismatch;
- an index current version that is absent or not marked current;
- duplicate event IDs with different content;
- a selected version that is deprecated or excluded for the current use.

Do not repair a conflict by overwriting history. Register a corrected version or resolve the authority conflict explicitly.
