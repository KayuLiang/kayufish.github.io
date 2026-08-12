# Contract Integrity Protocol

Use this protocol with canonical contract schema `4.0.0`. JSON Schema validates record shape; `scripts/validate_contract_integrity.py` validates identity, equality, lineage, coverage, and result derivation across records.

## Canonical digests

Serialize digest payloads as UTF-8 JSON with object keys sorted, no insignificant whitespace, and array order preserved unless this protocol explicitly says to sort. Prefix the lowercase SHA-256 hex digest with `sha256:`.

- **Evidence-set digest:** sort the selected artifacts by `evidence_id`, serialize only `[{"content_digest": ..., "evidence_id": ...}]`, then hash.
- **Visual-contract payload digest:** hash the complete current `visual_contract` except mutable `generation_evidence`; inside `acceptance_contract`, also exclude `reference_images` because candidate artifacts and mutable review status are frozen separately.
- **Reference-subject digest:** hash `subject_type`, governance profile, subject and contract versions, style-memory version, the visual-contract payload digest, and prompt/candidate artifact pairs sorted by evidence ID.
- **Implementation-contract payload digest:** hash the complete current `implementation_contract` except mutable `review_freeze` and append-only `evidence_manifest`.
- **Implementation-subject digest:** hash `subject_type`, governance profile, subject and contract versions, the implementation-contract payload digest, runtime locator, source and approved-reference artifact pairs sorted by evidence ID, plus token mapping, component mapping, state fixtures, transfer-fidelity profile, transfer-loss policy/register, and allowed deviations. These fields already participate through the complete implementation-contract payload and must never be excluded from it.
- **Approval-presentation digest:** hash the complete immutable `approval_presentation` except its own `presentation_digest`. Each facet `source_digest` hashes the ordered `{path, value}` pairs resolved from its JSON Pointer source paths.

Never include mutable audit evidence in a frozen-subject digest. Never change a digest payload definition within a schema version.

## Audit identity

Create exactly one `auditRun` per gate attempt. Reuse its ID across the current freeze, reviewer-source evidence, review binding, review record, append-only gate decision, and current workflow-gate projection. Because each stage contract carries only one current `review_freeze`, a historical released run is proven by its own stored `frozen_subject_digest`, evidence set, review, and gate-history decision; it must not resolve through or overwrite the current freeze.

- A preparing or frozen run has no decision record.
- A decided or released run has one review record and one gate-history decision.
- `workflow_gates` is only the current projection; it must equal the referenced append-only gate-history record.
- An older audit run, review, approval, or evidence set cannot satisfy a newer subject version.
- For the current Gate A/B freeze, `subject_version` and `contract_version` must both equal the current visual/implementation contract version. A same-version contract-body mutation changes `contract_payload_digest`, invalidates the freeze, and requires a new version.
- Every audit run records the governance profile active for that attempt. Current Gate A/B freezes and audits must match the selected profile; historical runs retain their original profile. `lite`/`standard` Gate A and `standard` Gate B use `embedded` mode, while `strict` Gate A/B use `strict_audit` mode.
- Every user-decision audit binds the latest exact `approval_presentation_id` and `approval_presentation_digest`. The user review and gate-history decision repeat that pair. The user-statement source must contain the card's confirmation token or an equivalent structured UI payload that records it exactly.

## Approval presentations

Before either user-approval question, append an immutable decision card following [the approval presentation protocol](approval-presentation-protocol.md).

- Bind the current subject version, governance profile, upstream Gate A/B decision, exact reviewer evidence pairs, required approval facets, limits, and approval effect.
- Use the immediately preceding card for the same gate as the version-comparison baseline. Compare facet source digests; do not choose an arbitrary older baseline.
- Re-resolve and verify JSON Pointer facet digests for the current subject. Historical cards retain their stored snapshots because older contract bodies may no longer be current.
- A user decision may bind only the latest card for that gate and exact current subject version.
- A bare affirmative without the current confirmation token is not approval.
- Preserve every prior card. A correction or any change to the decision surface creates a new card and token.

## Freeze and evidence

Freeze the exact subject before audit. Add reviewer evidence only to the append-only evidence segment.

- Gate A freezes governance profile, prompt, candidate, visual-contract version, style-memory version, artifact pairs, and reference-subject digest.
- Gate B freezes governance profile, transfer-fidelity profile, implementation version, mappings, fixtures, transfer-loss policy/register, deviations, runtime locator, source/reference artifact pairs, and implementation-subject digest.
- Every reviewer artifact must have the current `audit_run_id`, subject version, non-null capture time, locator, and content digest.
- Reviewer capture time must be at or after the audit start and freeze time.
- Recompute accessible local-file digests before deciding. A mismatch invalidates the audit subject.

## Coverage

Treat `required_coverage` as a matrix of viewport, state, and evidence kind. Each declared combination must be satisfied by current-run evidence. One screenshot cannot prove another state, viewport, interaction, accessibility, motion, or build result.

When normal coverage is impossible because build or runtime fails, record honest current-run negative evidence and return `FAIL`; never omit coverage and return a pass.

## Result derivation

Derive gate results from the current review instead of selecting them freely.

- `PASS`: no issues.
- `PASS_WITH_NOTES`: one or more open `minor` or `advisory` P3/P4 issues and no major/blocking issue.
- `FAIL`: at least one open major/blocking issue, including P0, unresolved P1/P2, stale/missing evidence, rights, inaccessible required state, or invalid freeze.
- `blocking_issue_ids` equals the current review's open major/blocking issue IDs.

Gate, audit run, review record, subject binding, evidence set, issue IDs, actor, subject version, and status must agree exactly.

For Gate B, derive the Compact/Standard/Forensic minimum deterministically from factors and reject a selected value below it. The current `frontend_reviewer_b` record must cover every current transfer-loss ID exactly once with fresh reviewer evidence. Forensic additionally requires every entry's bound coverage cells to be satisfied by its result evidence. A passing result requires all frozen entries and reviewer results within their individual budgets; planned, exceeded, unverifiable, undeclared, semantic, or defining identity loss blocks the gate. Transfer-loss records never authorize a deviation.

## P0–P3 enforcement

- Require exactly the four canonical P0 IDs with hard/block/never authority and no revision or promotion metadata.
- Resolve every P1 authority source to user or verified project authority. A P1 revision creates a new rule revision and `supersedes_rule_id`.
- Require every P2 rule to name the contract version and approval authority that made it binding. A promoted rule creates a new P2 record and retains `promoted_from_rule_id`.
- Mark every P3 rule as direct observation or inference, give it evidence sources and confidence, and never mutate it into P2.
- Resolve conflicts by priority; winner IDs must belong to the conflict, and a blocking/open P0–P2 conflict prevents a passing gate.

## Correction lineage

Record the failed decision before releasing its freeze. A correction must create a new subject version and audit run, name the superseded same-gate subject/run and the review that triggered correction. The trigger may be that gate's failed review or its downstream user-approval failure. List the exact subset of trigger-review issue IDs targeted by that correction. Preserve the decision's approval presentation; the corrected subject receives a new presentation and token after review. This list is lineage, not a waiver.

Before the corrected audit decides, add exactly one `origin_issue_disposition` for every open trigger-review issue: `fixed`, `still_open` with a new current issue ID, or `authorized_deviation` with user/project authority. Authorized deviations are limited to P3/P4. Every previously open issue is therefore re-evaluated; an omitted issue blocks the decision. Preserve every prior source, artifact, review, gate decision, user statement, and artifact still referenced by history. Current evidence arrays/manifests act as ledgers and must retain historically referenced artifacts even after the single current freeze advances.

Run the validator from the `visual-intent-compiler` skill root before every handoff and after every gate decision:

```powershell
python -X utf8 scripts/validate_contract_integrity.py <contract.json> --stage <gate-id> --verify-files
```

Any validator error blocks the handoff. Warnings may be carried only when the governing gate permits notes.
