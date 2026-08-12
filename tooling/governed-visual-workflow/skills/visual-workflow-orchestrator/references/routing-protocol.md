# Deterministic Routing Protocol

This protocol applies only after a schema-4 Visual Product Contract exists. For a raw request, use `request-routing-protocol.md`; never construct a contract just to enter this table.

## Precedence

Resolve in this order:

1. structural and integrity blockers;
2. superseded or accepted terminal state;
3. intent sufficiency;
4. style persistence and route/profile locks;
5. Reference Gate A;
6. route termination or reference user approval;
7. frontend implementation and Gate B;
8. final user approval.

Never select a downstream action while an earlier gate is `PENDING` or `FAIL`. Treat `WAIVED` as unsupported unless a later schema version defines a lawful waiver protocol.

## Stable route table

| Condition | Result |
|---|---|
| Draft, clarifying, intent gate pending/failed, or style storage invalid | `visual-intent-compiler` |
| Intent passed; no current visual candidate | `visual-reference-generator` |
| Lite/Standard Gate A pending or failed | `visual-reference-generator` |
| Strict Gate A pending with preparing/missing freeze | `visual-reference-generator` |
| Strict Gate A pending with exact frozen subject | `visual-reference-reviewer-a` |
| Gate A passed + `static_artifact` | `COMPLETE` |
| Gate A passed + `other_implementation` | `EXTERNAL_HANDOFF_REQUIRED` |
| Gate A passed + frontend user approval pending | `visual-reference-approval` |
| Frontend reference approved; implementation absent/in progress | `visual-frontend-executor` |
| Standard Gate B pending/failed | `visual-frontend-executor` |
| Strict Gate B pending with preparing/missing freeze | `visual-frontend-executor` |
| Strict Gate B pending with exact frozen subject | `visual-frontend-reviewer-b` |
| Gate B passed + final approval pending | `visual-final-approval` |
| Final approval passed | `COMPLETE` |

## Deliberate blockers

User-reference and user-final `FAIL` records describe requested changes in free-text issue fields. The canonical 4.0 schema does not encode a deterministic correction-owner field. Therefore return `CORRECTION_OWNER_REQUIRED`; do not guess between compiler, generator/reference workflow, and executor. The approval Skill or a future schema revision must record the owner explicitly before deterministic routing can continue.

Also block:

- a selected governance profile below its minimum;
- Lite governance on a frontend route;
- downstream PASS/FAIL while an upstream gate has not passed;
- inconsistent lifecycle and gate progress;
- missing or unsynchronized confirmed Style Memory after intent;
- a Strict reviewer route without an exact frozen subject;
- an unexpected implementation contract on a static or other-implementation route;
- an integrity-validator failure.

## Integrity validation

For real handoffs, select the latest reached gate and run the existing deterministic validator before emitting `NEXT_ACTION`, `COMPLETE`, or external handoff. A nonzero validator result becomes `CONTRACT_INTEGRITY_FAILED`. Keep diagnostic output bounded; the contract and validator remain the authoritative detail.

The resolver is not a second gate. It checks legal state transitions and delegates conformance to the existing stage validator.
