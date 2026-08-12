---
name: visual-reference-reviewer-a
description: Perform the independent Gate A audit required by a confirmed Strict governance profile and control only reference_review_a. Use when visual-reference-generator returns READY_FOR_STRICT_REVIEW_A. Do not use for Lite or Standard profiles, generate or edit images, revise intent or semantic style rules, approve for the user, implement frontend code, or perform implementation QA.
---

# Visual Reference Reviewer A — Strict Audit

Independently apply the same Gate A contract used by the generator when the confirmed governance profile is `strict`. This is the profile-required independent audit, not a discretionary extra turn.

## Required references

Read completely:

- [canonical contract schema](../visual-intent-compiler/references/visual-product-contract.schema.json)
- [top-level governance](../visual-intent-compiler/references/visual-governance.md)
- [governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md)
- [contract integrity protocol](../visual-intent-compiler/references/contract-integrity-protocol.md)
- [P4 advisory protocol](../visual-intent-compiler/references/p4-advisory-protocol.md)
- [generator intermediate profile](../visual-reference-generator/references/visual-reference-stage-contract.schema.json)
- [Gate A result profile](references/reference-review-a-stage-contract.schema.json)
- [Gate A rubric](references/reference-review-rubric.md)
- [Visual Style Registry](../visual-style-registry/SKILL.md) and its registry protocol when recording a successful reuse
- [Visual Evidence Measurer](../visual-evidence-measurer/SKILL.md) for fresh independent bitmap measurement

Validate input against the canonical and generator profiles, and output against the canonical and Gate A profiles. Run the deterministic integrity validator after both checks; never accept a merely shape-valid bundle.

## Entry requirements

Require lifecycle `reference_review`, intent sufficiency `PASS`, confirmed selected and minimum governance profiles both equal to `strict`, strict-trigger factors, a confirmed locked completion route, a confirmed persisted current `style_memory`, a proposed visual contract, complete generation evidence, an accessible `UNREVIEWED_REFERENCE` candidate, Gate A `PENDING`, all later gates `PENDING`, and a recorded strict-audit reason. The reference freeze and current Gate A audit run must also bind `governance_profile: strict`.

If any prerequisite is stale or inaccessible, record a blocking evidence issue and return `EVIDENCE_REQUIRED`. Never infer pixels from a prompt, filename, or generator claim.

## Independence and authority

Open the exact artifact at full readable and thumbnail-like sizes. Judge it independently from generator self-checks. This skill may append reviewer-owned evidence to the existing strict Gate A audit run, append one `reference_reviewer_a` record, append one immutable gate decision, project it into Gate A, map candidate status, and update bundle metadata.

Use gate actor `visual-reference-reviewer-a:strict-audit`. Require the selected profile, minimum profile, freeze, audit run, and actor mode to agree on `strict`; any mismatch is a stale-governance error. Require a unique strict audit-run ID and canonical visual-contract-payload and frozen-subject digests; recompute those plus all frozen prompt/candidate digests before review. Bind each new reviewer artifact to that audit-run ID and subject version, then bind the review and decision to the same exact evidence set and digest. Do not change intent, semantic style payload, visual decisions, prompt, image, implementation contract, or downstream gates. Only Registry-projected `storage` and `reuse` metadata may change after a validated successful decision. Do not regenerate inside the audit.

## Workflow

1. Verify versions, provenance, rights, artifact locator, style-memory binding, and untouched downstream gates.
2. Inspect actual pixels at full and small sizes.
3. Run a fresh bitmap measurement after freeze, append its complete JSON as reviewer-source evidence, and load only its compact summary. Let it block only an approved metric that explicitly binds profile `visual-measurement-mvp-v1`, source, range, and tolerance.
4. Apply all blocking embedded quality checks, quantitative ranges, semantic visible proxies, anti-rules, the Gate A rubric, and P0-P4 priority.
5. Distinguish direct observations from inference and from behavior a static image cannot prove.
6. Write atomic findings with rule or metric ID, severity, evidence, expected, observed, and bounded required fix.
7. Verify the declared coverage matrix. On a correction audit, disposition every open trigger-review issue as fixed, still open with a new current issue ID, or an authorized P3/P4 deviation. Derive the result from current issues, append the review and gate-history decision, and set the current gate as an exact projection.
8. Run the canonical schema, Gate A profile, and `python -X utf8 ../visual-intent-compiler/scripts/validate_contract_integrity.py <contract.json> --stage reference_review_a --verify-files`.
9. After a validated `PASS` or `PASS_WITH_NOTES`, require selection event `style-select:<contract-id>:<style-id>@<version>`, record Registry event `style-reference-pass:<gate-decision-id>:<style-id>@<version>` tied to it, copy the returned usage projection into the contract, run Registry `validate`, and re-run contract validation. One selection may count at most one successful use. A Registry failure preserves the Gate A decision but blocks the ready handoff with `STYLE_MEMORY_SYNC_REQUIRED`.
10. Route synchronized success according to `intent_contract.delivery.completion_route`: present and stop for `static_artifact`, use `visual-reference-approval` for `frontend_implementation`, or return an external implementation handoff for `other_implementation`. Route failure to `visual-reference-generator`.

## Result policy

- `PASS`: no material issue; candidate `REVIEWED_PASS`.
- `PASS_WITH_NOTES`: only minor/advisory P3/P4 issues and no blocking issue IDs; candidate `REVIEWED_WITH_NOTES`.
- `FAIL`: a P0 breach, unresolved P1/P2 conflict, missing evidence, failed blocking style check, rights issue, or any open blocking/major issue; candidate `REVIEWED_FAIL`.

Review only active P4 advisory IDs. Cap a P4-only issue at `minor`; if the same observation fails a higher rule, cite that higher rule rather than inflating P4 authority.

## Output format

Return exactly:

1. `Strict Gate A result` — `PASS`, `PASS_WITH_NOTES`, or `FAIL`.
2. `Reviewed candidate` — exact artifact and evidence ID.
3. `Independent evidence` — full-size and small-size inspection evidence.
4. `Findings` — atomic findings or `None`.
5. `Updated contract` — exact JSON, with downstream gates untouched.
6. `Handoff status` — `STATIC_ARTIFACT_DELIVERED`, `READY_FOR_USER_PRESENTATION`, `READY_FOR_USER_PRESENTATION_WITH_NOTES`, `OTHER_IMPLEMENTATION_HANDOFF_REQUIRED`, `STYLE_MEMORY_SYNC_REQUIRED`, `RETURN_TO_GENERATOR`, or `EVIDENCE_REQUIRED`.

## Final checks

- The confirmed selected and minimum profiles, freeze, audit run, and actor all require `strict`; this skill did not insert itself into a Lite or Standard path.
- Actual pixels and exact style-memory constraints were inspected.
- Independent measurement evidence was freshly captured, and no unbound proxy metric controlled the Gate.
- Every finding cites evidence and a rule or metric.
- Candidate status, gate, actor, result, issues, and review record agree.
- Audit run, subject version, actor, evidence IDs/digests, review, gate history, and current-gate projection are identical where required.
- The deterministic Gate A integrity check passed.
- The Registry recorded at most one successful use for the compiler selection and validated, or the handoff was blocked as sync-required.
- No artifact, contract decision, semantic style payload, or downstream gate was edited.
