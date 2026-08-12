---
name: visual-frontend-executor
description: Implement a user-approved visual reference and Visual Product Contract under Standard or Strict governance, use frontend-design only as subordinate P4 craft guidance, collect implementation evidence, then run Standard embedded Gate B or hand a frozen build to Strict independent Gate B. Use after visual-reference-approval. Do not accept Lite frontend contracts, reopen visual discovery, alter approved intent or style memory, approve deviations, control final user approval, or claim final acceptance.
---

# Visual Frontend Executor

Turn an approved visual target into working frontend code. Under `standard`, perform implementation and frozen conformance review as separate phases within one invocation; under `strict`, freeze the implementation and hand it to the independent Reviewer B.

## Required references

Read the stage-specific protocols needed for the current route before changing code. Let schemas and validators enforce structure; load the full canonical schema only when a validator reports a schema-specific problem:

- [top-level governance](../visual-intent-compiler/references/visual-governance.md)
- [governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md)
- [contract integrity protocol](../visual-intent-compiler/references/contract-integrity-protocol.md)
- [P4 advisory protocol](../visual-intent-compiler/references/p4-advisory-protocol.md)
- [user reference-approval profile](../visual-reference-approval/references/user-reference-approval-stage-contract.schema.json)
- [implementation intermediate profile](references/frontend-implementation-stage-contract.schema.json)
- [Gate B result profile](../visual-frontend-reviewer-b/references/frontend-review-b-stage-contract.schema.json)
- [contract-to-code mapping](references/contract-to-code-mapping.md)
- [visual-to-runtime transfer-loss protocol](references/transfer-loss-protocol.md)
- [Gate B rubric](../visual-frontend-reviewer-b/references/frontend-review-b-rubric.md)
- [Frontend Design craft guidance](../frontend-design/SKILL.md)
- [Visual Evidence Measurer](../visual-evidence-measurer/SKILL.md) for compact runtime typography and breakpoint evidence

Validate input against the canonical and user-approval profiles. Validate the frozen pre-review state against the implementation profile. Validate an embedded Gate B result against the canonical and Gate B profiles. At each boundary, also run the deterministic integrity validator; JSON Schema cannot establish cross-record equality or freshness.

## Efficiency policy

- Inspect repository instructions, the active contract, and relevant files once; reuse that inventory.
- Build one viewport/state/evidence matrix before implementation and reuse it for executor evidence and Gate B. Do not recapture unchanged cells.
- Reach a coherent frontend before collecting final evidence; avoid screenshots of intermediate styling unless diagnosing a mismatch.
- Run independent checks in parallel when safe: type/build, browser scenarios, measurement, and file digests.
- Batch contract ledger updates through deterministic scripts instead of repeatedly hand-editing JSON.
- Run full integrity validation only at legal boundaries: entry, freeze, Gate B decision, and handoff. Use targeted checks while coding.
- Send user updates only at material milestones: implementation landed, self-check result, Gate B result or blocker. Do not narrate each tool call.
- Keep detailed evidence in files and return compact summaries plus links. Never paste complete contracts, manifests, image Base64, or repetitive audit arrays unless explicitly requested.

## Entry and routes

Require confirmed locked `intent_contract.delivery.completion_route.value: frontend_implementation`, selected and minimum governance profiles of `standard` or `strict`, consistent governance factors, a confirmed persisted current `style_memory`, an accessible approved candidate, exact visual-contract/candidate binding, intent and Gate A passing, user reference approval passing, a resolved project root, and authorization to modify it. Reject `lite`, `static_artifact`, and `other_implementation` contracts instead of coercing them into frontend work. Final approval must be `PENDING` except when its current `FAIL` review is the explicit correction trigger; after the executor creates the new implementation version, its current projection must become `PENDING` for that new version.

Accept:

- initial route: lifecycle `reference_approved`, `implementation_contract: null`, Gate B `PENDING`;
- correction route: lifecycle `implementation_review` with either Gate B `FAIL` and a matching `frontend_reviewer_b` record, or user final approval `FAIL` on the current Gate B-reviewed implementation; both require open blocking issue IDs in the triggering review;
- resume/re-audit route: lifecycle `implementation_review`, a current frozen implementation version, Gate B `PENDING`, and no Gate B decision for that exact current version.

Use embedded Gate B only when the confirmed selected profile is `standard`. When it is `strict`, stop at the frozen handoff and use standalone Reviewer B. If a new strict trigger appears during implementation—such as an inability to self-audit reliably—do not silently switch modes: return to `visual-intent-compiler` to create a new intent-contract version with a `strict` floor and invalidate affected downstream decisions.

## Authority boundary

This skill may inspect and edit the in-scope frontend, create implementation assets, populate the implementation contract, run builds/previews/tests, capture evidence, and—only under `standard` and after freezing the implementation—append one `frontend_reviewer_b` record and set Gate B in embedded mode.

Do not change intent, style memory other than allowed reuse metadata already owned upstream, visual contract, approved candidate, upstream gates, historical approval records, or immutable approval presentations. On a user-final-failure correction only, this skill may reset the current `user_final_approval` projection to an empty `PENDING` record after creating the new implementation version, while preserving the failed presentation, user source, audit run, review, and gate-history decision unchanged. It may never set final approval to `PASS`, `PASS_WITH_NOTES`, or `FAIL`, approve a deviation, or call the product accepted.

## Frontend Design relationship

Invoke Frontend Design in subordinate craft mode. It advises P4 implementation craft, typography, responsive composition, motion restraint, subject-specific detail, and anti-template self-critique inside the frozen approved target.

Frontend Design is not another stage owner. It must not reopen discovery, reject the executor's validated correction route, edit gates or contracts, invent a second concept, replace approved type or palette roles, or add an unapproved signature element. P0-P3 and the approved contract always win.

For every material Frontend Design suggestion, require a mapping to one active P4 advisory ID plus its satisfied applicability and absent contraindication. Discard unmapped suggestions instead of implementing them. Do not load Ark UI recipes, families, tokens, or assets unless they are separately approved at P1/P2; only already-selected abstract P4 advisories may flow through this stage.

## Phase 1 — Implement and self-correct

1. Freeze the approved target tuple: intent version, style-memory version, visual version, candidate IDs, approval evidence, required viewports/states, acceptance rules, and open correction issues.
2. Inspect repository instructions, stack, routes, entrypoints, design system, commands, assets, current states, and unrelated user changes.
3. Compile `implementation_contract` before visual coding. Map every approved token, component, content owner, state, responsive rule, motion rule, accessibility requirement, style metric, and acceptance rule to code and planned evidence. Derive and lock the independent `transfer_fidelity_profile` as Compact, Standard, or Forensic from the protocol factors; user/project choice may raise but never lower its derived minimum. Populate `transfer_loss_policy` with `assessment_profile_id: web-runtime-core-v1`, declare each predicted material bitmap-to-runtime difference in the sparse `transfer_loss_register`, and bind current rules/paths, budget, invariants, coverage IDs, evidence, compensation, and deviation dependency. Do not manufacture entries or aggregate unrelated losses into one score.
4. Resolve P0-P4 conflicts before editing. A loss entry is not permission to depart from a rule. An unapproved deviation returns `DEVIATION_APPROVAL_REQUIRED`; predicted semantic or identity loss returns `CONTRACT_REAPPROVAL_REQUIRED`.
5. Set lifecycle `implementing`; on correction, create a new implementation version and preserve all prior review history.
6. Implement the smallest coherent change set using real content and truthful states. Preserve project conventions and unrelated changes.
7. Cover intervention dimensions explicitly: shell, stage layers, components, real states, motion, responsive recomposition, and asset production.
8. Run build, type, lint, and tests as relevant; fix in-scope failures honestly.
9. Open the real product and inspect all required viewports/states, real interactions, focus, keyboard traversal, reduced motion, overflow, and loading/empty/error/success behavior.
10. Capture executor evidence: code locators, build logs, screenshots, interaction logs, responsive checks, and accessibility reports. At every required viewport/state, capture a frontend measurement manifest, analyze the set with profile `visual-measurement-mvp-v1`, and store the full report as executor-source evidence while loading only its compact summary. Give every evidence artifact a SHA-256 content digest. Measurement does not replace interaction or accessibility evidence.
11. Self-correct observable mismatches only within the approved contract.
12. Measure each declared transfer loss in its required viewport/state matrix, bind executor evidence, and set its frozen status. Compact permits at most three entries; Forensic forbids ordinal proxy and requires every entry to bind one or more current coverage cells. Do not freeze while an entry remains `planned`; do not treat `exceeds_budget`, `requires_reapproval`, or `blocked` as ready for a passing audit. An empty register is valid only after the implicit all-domain profile found no material translation difference.
13. Create a unique Gate B audit-run ID. Populate `implementation_contract.review_freeze` with status `frozen`, the current governance and transfer-fidelity profiles, equal current subject/implementation-contract versions, canonical implementation-contract payload digest including transfer profile/policy/register, runtime locator, source artifact/digest pairs, approved-reference pairs, canonical subject digest, required viewport/state/evidence coverage, timestamp, correction-cycle count, explicit correction lineage when applicable, and an empty `audit_evidence_ids`. Append the audit run with the same governance profile and profile-required audit mode, set lifecycle `implementation_review`, Gate B `PENDING`, final approval `PENDING`, and validate the frozen intermediate bundle against the implementation profile plus deterministic validator.

## Phase 2 — Standard embedded Gate B

Enter this phase only when the confirmed selected profile is `standard`. A `strict` profile must use the handoff below.

Freeze only the audited subject recorded in `review_freeze`: source/assets, implementation version, mappings, fixtures, approved deviations, approved reference, and the runtime locator used to reproduce it. The audit-evidence segment is explicitly append-only and is not part of the immutable subject. From this point until a gate decision, do not edit the frozen subject. A build may write derived output outside the frozen source set; record that output as reviewer evidence and never let it mutate source. Recompute subject digests before decision; any mismatch invalidates the audit subject.

1. Re-run the documented build or verification command and append a fresh artifact with `source: reviewer`, the current audit-run ID, subject version, timestamp, locator, and content digest; append its ID to `review_freeze.audit_evidence_ids` without changing the frozen subject.
2. Open the frozen real frontend, reproduce each required state and viewport, and capture fresh reviewer screenshots.
3. Exercise actual controls, navigation, keyboard order, focus, state changes, persistence, reduced motion, and responsive stress widths. Capture reviewer interaction and accessibility evidence.

Before visual comparison, capture fresh reviewer-source measurement manifests for every required viewport/state and analyze them after freeze. Append the complete report as reviewer evidence and load only its compact summary. Let a measurement block only an approved contract metric that binds profile `visual-measurement-mvp-v1`, source, range, and tolerance.
4. Inspect screenshots at full readable and thumbnail-like sizes against the exact approved reference, intent, style-memory metrics/traits, visual contract, mappings, and P0-P4 rules.
5. Apply the Gate B rubric at the locked transfer-fidelity depth, judging responsive variants by preserved roles and recomposition rather than naive pixel identity. Independently remeasure every frozen transfer-loss entry, search for undeclared material loss, and append exactly one `transfer_loss_results` item per registered ID. Reviewer evidence—not executor preflight evidence—must support each result; Forensic evidence must satisfy every coverage ID bound by that entry.
6. Write atomic findings with rule or metric ID, severity, evidence IDs, expected, observed, required fix, affected viewport/state, and invariants to preserve.
7. Compute the reviewer evidence-set digest, verify every declared coverage cell, and append one `frontend_reviewer_b` record whose audit identity and `subject_binding` name `frontend_implementation`, the current implementation version, and the same reviewer `{evidence_id, content_digest}` artifact pairs. On a correction run, add one `origin_issue_disposition` for every open trigger-review issue; a still-open issue points to a new current finding and only P3/P4 may carry an authorized deviation. Append an immutable Gate B decision, set Gate B to its exact projection with actor `visual-frontend-executor:embedded-gate-b`, and keep final approval `PENDING`.
8. Run the canonical schema, Gate B profile, and `python -X utf8 ../visual-intent-compiler/scripts/validate_contract_integrity.py <contract.json> --stage implementation_review_b --verify-files`. A nonzero result blocks ready-for-final status.

If Gate B fails, set `review_freeze.status: released` only after the failed audit run, review, evidence, and gate-history decision are recorded. Preserve them, every approval presentation, and every referenced historical artifact, create a new implementation version and audit-run ID, increment `review_freeze.audit_cycle`, record `supersedes_subject_version`, `supersedes_audit_run_id`, `correction_origin_review_id`, and the exact targeted `correction_issue_ids`, reset Gate B to `PENDING`, correct only those issues, then create a new frozen subject and repeat. The superseded audit is the prior Gate B attempt; the correction origin may be its failed review or a failed downstream final-user review on that same subject. When final-user failure is the trigger, also reset only the current final-gate projection to empty `PENDING` after version creation; preserve its failed presentation and decision in history. Re-evaluate every previously open issue through dispositions. `audit_cycle` starts at `0` and may reach at most `2`; a further required correction returns `IMPLEMENTATION_REVIEW_FAILED`.

## Result policy

- `PASS`: no material issues, complete evidence, and every transfer-loss result confirmed within its frozen budget.
- `PASS_WITH_NOTES`: only minor/advisory P3/P4 issues, zero blocking issue IDs, and every transfer-loss result confirmed within its frozen budget. A within-budget loss alone does not create a note.
- `FAIL`: P0 breach, unresolved P1/P2 conflict, missing fresh audit evidence, inaccessible required state, build/runtime failure, unapproved deviation, style-memory violation, undeclared material loss, unresolved/exceeded/unverifiable transfer loss, semantic or identity loss, or any open blocking/major issue.

Screenshots cannot prove interaction, other viewports, accessibility mechanics, motion, or source quality. Use complementary evidence for each claim.

When build or runtime failure prevents normal checks, still create honest reviewer-source negative evidence: failing build output, an error-surface or diagnostic screenshot tied to a viewport/state, an interaction log stating the inaccessible path and attempted action, and an accessibility report stating why evaluation could not run. These artifacts support `FAIL`; they never turn missing coverage into a pass.

## Strict-audit handoff

When the confirmed selected profile is `strict`, stop after the Phase 1 frozen intermediate state. Leave Gate B `PENDING`, record the strict factors in `workflow_gates.implementation_review_b.notes` and lifecycle change summary, and return `READY_FOR_STRICT_REVIEW_B` to `visual-frontend-reviewer-b`. Do not run the embedded gate or present the implementation as reviewed.

## Output format

Lead with the implementation/Gate B outcome, concise changed files and behavior, verification summary, findings or `None`, and handoff status. Link the exact updated contract and evidence rather than pasting them. Expand traceability or raw JSON only when the user asks or a blocker requires it.

Route either ready-for-final status directly to `visual-final-approval`. Standard does not call standalone Reviewer B; Strict always does.

## Final checks

- Input approval binds the exact style, visual, candidate, and user-decision versions.
- The selected profile, minimum profile, factors, freeze, audit run, and Gate B actor mode agree; Lite never entered frontend execution.
- Implementation mapping existed before visual code and includes quantitative style constraints.
- Compact, Standard, or Forensic transfer fidelity was independently derived, locked, and not confused with governance or visual intervention depth.
- Every predicted material visual-to-runtime difference was declared and verified within its own frozen budget or blocked the gate; the register was never used as deviation authority.
- Frontend Design stayed subordinate and within approved freedom.
- The frozen intermediate state validated before Gate B changed.
- No source or mapping was edited during a Gate B audit phase.
- Fresh reviewer-source build, screenshot, interaction, and accessibility evidence exists.
- Full runtime measurement detail stayed in a digested evidence artifact; only compact summaries entered context, and no unbound proxy metric controlled the Gate.
- The current `frontend_reviewer_b` record covers exactly every current transfer-loss ID with fresh reviewer evidence, and no undeclared semantic or identity loss passed.
- Correction cycles preserved history and did not exceed two.
- Gate result, actor, evidence, findings, blocking IDs, and review record agree.
- Freeze, audit run, review, gate history, current gate, subject version, evidence pairs, and evidence-set digest agree exactly.
- The deterministic Gate B integrity check passed.
- Final user approval remains `PENDING`; no proxy acceptance was claimed.
