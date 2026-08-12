# Controlled Preference Learning Protocol

## Eligible evidence

Count a change only when all are true:

1. the user explicitly requested the direction;
2. the request binds an exact contract ID/version and style ID/version;
3. the target is a concrete JSON-style path or governed design variable;
4. a later explicit user source confirms that the change was kept.

Do not count model self-correction, Gate A/B findings, inferred taste, passive acceptance, executor implementation, or an unresolved experiment. Mark a later rejection `reverted`; mark a replacement by a different direction `superseded`.

## Direction normalization

Use one of:

- `increase` / `decrease` for ordered numeric or intensity changes;
- `set` for a specific target value;
- `add` / `remove` for elements or rules;
- `replace` for categorical substitution;
- `preserve` for an explicit request to lock an existing property.

Do not group different target paths or directions. Normalize synonymous user wording into one direction only when the meaning is unambiguous; retain the original reason.

Count at most one occurrence per user authority source for the same grouping key. Splitting one message into multiple atomic review issues must not inflate a preference count.

## Suggestion thresholds

Default thresholds intentionally favor low overhead:

- `current_contract`: at least 2 retained changes sharing contract ID/version, style ID/version, target path, and direction.
- `new_style_version`: at least 3 retained changes sharing style ID/version, target path, and direction, across at least 2 project keys and 2 contract IDs.

The current-contract suggestion takes no authority. It asks whether a repeated correction should become a confirmed constraint in a new contract version. The cross-project suggestion asks whether it should become a new Style Memory version. Neither can mutate the existing version in place.

For numeric targets, report count, minimum, median, and maximum. For categorical targets, report the most common canonical JSON values and their counts. Never invent a precise target from direction counts alone.

## Decisions and re-offers

Bind every decision to a stable `suggestion_key` and the evidence count shown:

- `accept_current_contract`: authorize the compiler to propose a new contract version for confirmation;
- `accept_new_style_version`: authorize the compiler to propose a new Style Memory version for confirmation;
- `decline`: close that suggestion key;
- `defer`: suppress it until additional retained evidence exists.

Acceptance authorizes compilation, not approval. The compiler must still show the exact change and obtain normal confirmation. A new contract or style version produces a new grouping key, preventing a decision for an old version from silently governing the new one.

## Token discipline

Keep the append-only journal on disk. Pass only compact open suggestions, counts, numeric summaries, and evidence IDs into the model context. Do not paste raw historical user messages; store authority source IDs and optional concise reasons.
