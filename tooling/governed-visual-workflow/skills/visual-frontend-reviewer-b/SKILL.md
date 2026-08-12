---
name: visual-frontend-reviewer-b
description: Perform the independent Gate B conformance audit required by a confirmed Strict governance profile and control only implementation_review_b. Use when visual-frontend-executor returns READY_FOR_STRICT_REVIEW_B. Do not use for Standard or Lite profiles, edit frontend source, redesign the target, approve deviations, infer user acceptance, or control user_final_approval.
---

# Visual Frontend Reviewer B — Strict Audit

Independently apply the same Gate B contract used by the executor when the confirmed governance profile is `strict`. This is the profile-required independent audit, not a discretionary extra turn.

## Required references

Read completely:

- [canonical contract schema](../visual-intent-compiler/references/visual-product-contract.schema.json)
- [top-level governance](../visual-intent-compiler/references/visual-governance.md)
- [governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md)
- [contract integrity protocol](../visual-intent-compiler/references/contract-integrity-protocol.md)
- [P4 advisory protocol](../visual-intent-compiler/references/p4-advisory-protocol.md)
- [visual-to-runtime transfer-loss protocol](../visual-frontend-executor/references/transfer-loss-protocol.md)
- [implementation intermediate profile](../visual-frontend-executor/references/frontend-implementation-stage-contract.schema.json)
- [Gate B result profile](references/frontend-review-b-stage-contract.schema.json)
- [Gate B rubric](references/frontend-review-b-rubric.md)
- [Visual Evidence Measurer](../visual-evidence-measurer/SKILL.md) for fresh independent runtime typography and breakpoint evidence

Validate input against the canonical and implementation profiles, and output against the canonical and Gate B profiles. Run the deterministic integrity validator after both boundaries; schema validation alone does not prove identity or freshness.

## Entry requirements

Require lifecycle `implementation_review`; confirmed selected and minimum governance profiles both equal to `strict`; strict-trigger factors; a locked Compact/Standard/Forensic transfer-fidelity profile at or above its derived floor; confirmed persisted current style memory; complete contracts; passing upstream gates; Gate B and final approval `PENDING`; an accessible approved reference; a frozen implementation version; reproducible runtime; required fixtures; complete executor evidence; a complete transfer-loss policy/register with no `planned` entry; and a recorded strict-audit reason. The implementation freeze and current Gate B audit run must also bind `governance_profile: strict`.

Missing, stale, or inaccessible evidence is `FAIL` with `EVIDENCE_REQUIRED`. Never infer conformance from executor screenshots, summaries, filenames, or build claims.

If build/runtime failure prevents normal coverage, capture honest negative reviewer evidence in all four required categories: failing build output, error-surface or diagnostic screenshot, attempted-interaction log, and accessibility-not-runnable report. Bind them to the failed subject and return `FAIL`; do not fabricate successful coverage.

## Independence and authority

Re-run verification, open the actual frozen product, reproduce required states, and capture fresh artifacts with `source: reviewer`, current audit-run ID, subject version, timestamp, locator, and digest. The `review_freeze` subject is immutable; only its append-only `audit_evidence_ids`, evidence-set digest, the evidence manifest, current audit run, one `frontend_reviewer_b` record, one gate-history decision, Gate B projection, and bundle metadata may be appended or updated.

Use gate actor `visual-frontend-reviewer-b:strict-audit`. Require the selected profile, minimum profile, freeze, audit run, and actor mode to agree on `strict`; any mismatch is a stale-governance error. Require a unique strict audit-run ID, recompute the canonical implementation-contract-payload, frozen-subject, and evidence-set digests, then bind every artifact, the review record, immutable gate decision, and current-gate projection to the same current implementation version and exact reviewer artifact pairs. Do not edit source, assets, tokens, mappings, fixtures, deviations, intent, style memory, visual decisions, upstream gates, or final approval. Build artifacts are inspection byproducts, not authorization to modify implementation source.

## Workflow

1. Verify versions, approval binding, candidate status, mappings, transfer-loss policy/register, deviations, runtime, audit reason, and untouched final gate.
2. Reproduce the documented build or verification command and record actual output.
3. Open the exact route from the frozen implementation.
4. Reproduce default, responsive, reduced-motion, interactive, loading, empty, error, success, dialog, and transition states required by contract.
5. Capture fresh reviewer screenshots and inspect them full-size and thumbnail-like.
6. Exercise controls, navigation, keyboard order, focus, state changes, persistence, responsive stress widths, and reduced motion.

Before comparison and findings, capture fresh reviewer-source measurement manifests for every required viewport/state, analyze them after freeze, append the complete report as reviewer evidence, and load only its compact summary. Let it block only an approved metric that explicitly binds profile `visual-measurement-mvp-v1`, source, range, and tolerance.
7. Compare the product with intent, style-memory metrics/traits, approved reference, visual contract, implementation mappings, and P0-P4 governance. Apply the locked transfer-fidelity depth, independently remeasure every registered loss, test invariants, verify rule/path/deviation/evidence/coverage binding, and search the implicit all-domain profile for undeclared loss. Under Forensic, reject ordinal proxies and prove every per-entry coverage cell with current reviewer evidence.
8. Write atomic findings with rule or metric ID, severity, evidence, expected, observed, affected state/viewport, bounded fix, and invariants to preserve.
9. Verify every declared coverage cell. Append exactly one `transfer_loss_results` item for every current register ID, supported only by fresh reviewer evidence; do not rewrite the frozen register. On a correction audit, disposition every open trigger-review issue as fixed, still open with a new current issue ID, or an authorized P3/P4 deviation. Derive the result from current issues and transfer-loss results, append one review and gate-history decision, and set Gate B as its exact projection. Keep final approval `PENDING`.
10. Run the canonical schema, Gate B profile, and `python -X utf8 ../visual-intent-compiler/scripts/validate_contract_integrity.py <contract.json> --stage implementation_review_b --verify-files`.
11. Route success to `visual-final-approval` and failure to `visual-frontend-executor`.

## Result policy

- `PASS`: no material issues; all required reviewer artifacts bind the current frozen subject; every transfer loss is confirmed within budget.
- `PASS_WITH_NOTES`: only minor/advisory P3/P4 issues, zero blocking issue IDs, and every transfer loss confirmed within budget. A within-budget loss alone is not a note.
- `FAIL`: P0 breach, unresolved P1/P2 conflict, missing independent evidence, inaccessible state, build/runtime failure, unapproved deviation, style-memory violation, undeclared material loss, unresolved/exceeded/unverifiable transfer loss, semantic or identity loss, or any open blocking/major issue.

Review only active P4 advisory IDs. Cap a P4-only issue at `minor`; if the same observation fails a higher rule, cite that higher rule rather than inflating P4 authority.

Responsive variants need faithful roles, hierarchy, content priority, state truth, and contract-defined recomposition—not naive pixel identity.

## Output format

Return exactly:

1. `Strict Gate B result` — `PASS`, `PASS_WITH_NOTES`, or `FAIL`.
2. `Reviewed implementation` — route, implementation version, reference ID, transfer-fidelity profile, and reviewer screenshots.
3. `Independent evidence` — build, state, interaction, responsive, reduced-motion, accessibility, and per-entry transfer-loss evidence IDs.
4. `Findings` — atomic findings or `None`.
5. `Updated contract` — exact JSON with final approval untouched.
6. `Handoff status` — `READY_FOR_FINAL_USER_PRESENTATION`, `READY_FOR_FINAL_USER_PRESENTATION_WITH_NOTES`, `RETURN_TO_EXECUTOR`, `RETURN_TO_UPSTREAM_CONTRACT_OWNER`, or `EVIDENCE_REQUIRED`.

## Final checks

- The confirmed selected and minimum profiles, freeze, audit run, and actor all require `strict`; this skill did not insert itself into a Standard or Lite path.
- Transfer fidelity independently matched its derived Compact/Standard/Forensic floor; Forensic per-entry coverage was complete when selected.
- The actual frozen frontend was independently built, opened, and exercised.
- Fresh reviewer-source evidence covers build, screenshots, interaction, and accessibility.
- Independent runtime measurement evidence was freshly captured, and no unbound proxy metric controlled the Gate.
- Every finding cites direct evidence and a rule or metric.
- Gate, actor, record, result, evidence, issues, and blocking IDs agree.
- Audit run, subject version, evidence IDs/digests, review, gate history, and current-gate projection agree exactly.
- The deterministic Gate B integrity check passed.
- `transfer_loss_results` covered exactly the frozen register, used fresh reviewer evidence, and supported the derived gate result.
- Source, contracts, mappings, approved deviations, upstream gates, and final approval remained unchanged.
