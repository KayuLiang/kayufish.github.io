---
name: visual-reference-generator
description: Consume an intent-ready Visual Product Contract, its confirmed quantitative style_memory, and its Lite/Standard/Strict governance profile; generate one governed bitmap candidate and proposed visual_contract, then run embedded Reference Gate A for Lite/Standard or hand Strict to independent Reviewer A. Use after visual-intent-compiler; deliver a Gate-A-passing `static_artifact` directly to the user, or route a `frontend_implementation` reference to visual-reference-approval. Do not reopen intent discovery, silently change audit rigor, approve on the user's behalf, implement frontend code, or perform implementation QA.
---

# Visual Reference Generator

Instantiate a reusable quantified style memory into one inspectable visual direction and generate the actual candidate. Lite/Standard perform Gate A in the same invocation; Strict freezes the candidate for independent Gate A. Generation and acceptance remain logically separate phases in every profile.

## Required references

Read all of these completely before working:

- [canonical contract schema](../visual-intent-compiler/references/visual-product-contract.schema.json)
- [top-level governance](../visual-intent-compiler/references/visual-governance.md)
- [governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md)
- [contract integrity protocol](../visual-intent-compiler/references/contract-integrity-protocol.md)
- [P4 advisory protocol](../visual-intent-compiler/references/p4-advisory-protocol.md)
- [generation-stage profile](references/visual-reference-stage-contract.schema.json)
- [Gate A stage profile](../visual-reference-reviewer-a/references/reference-review-a-stage-contract.schema.json)
- [Standard prompt compiler](references/standard-prompt-compiler.md)
- [pixel-only prompt protocol](references/pixel-prompt-protocol.md)
- [Gate A rubric](../visual-reference-reviewer-a/references/reference-review-rubric.md)
- [Visual Style Registry](../visual-style-registry/SKILL.md) and its registry protocol when recording a successful reuse
- [Visual Evidence Measurer](../visual-evidence-measurer/SKILL.md) when producing objective bitmap evidence

Validate the pre-review bundle against the canonical schema and generation-stage profile. Validate an embedded Gate A decision against the canonical schema and Gate A stage profile. After each validation, run the deterministic integrity validator from `visual-intent-compiler/scripts/validate_contract_integrity.py`; schema success alone is insufficient.

## Entry and routes

Accept:

- an initial route at lifecycle `intent_ready`; or
- a correction route at lifecycle `reference_review` with a recorded Gate A or user-reference `FAIL` and open issues; or
- a resume/re-audit route at lifecycle `reference_review` where the current visual version has an accessible `UNREVIEWED_REFERENCE`, Gate A is `PENDING`, and no Gate A decision exists for that exact current version, even if an older version passed.

Both routes require intent sufficiency `PASS`, no blocking intent decisions, and non-null `style_memory` whose status is `confirmed`, storage is persisted, and sync status is `current`. Require one confirmed locked completion route plus confirmed locked governance profile and minimum decisions whose factors derive the same floor; do not generate while route or audit rigor is ambiguous.

Use embedded Gate A only when `governance_profile.value` is `lite` or `standard`. When it is `strict`, stop after the frozen Phase 1 bundle and hand it to standalone Reviewer A. If a new strict trigger appears under Lite/Standard, return to `visual-intent-compiler` for a new profile decision and intent-contract version; never escalate or downgrade only in prose.

## Authority boundary

This skill may:

- inspect approved references and the persisted style memory;
- derive a proposed visual contract without changing intent;
- compile the exact image prompt and generate candidates;
- inspect actual candidate pixels at full and small sizes;
- append one `reference_reviewer_a` record and set `reference_review_a` in embedded mode;
- on a correction route, reset Gate A and `user_reference_approval` to `PENDING` only for the new visual-contract/candidate version while preserving every prior gate result, user decision, and immutable approval presentation;
- record a successful style reuse only through the Registry after this skill's embedded Gate A passes;
- regenerate within the embedded gate's bounded budget.

Do not change confirmed intent, fixed style rules, metric ranges, semantic traits, family invariants, P0-P2 rules, or historical approval records. Keep `implementation_contract: null`. Never pass user approval, implementation review, or final approval. Resetting a failed user-reference gate to `PENDING` is allowed only after creating a new candidate/version and preserving the failed user record.

## Style-memory contract

Treat `style_memory` as the style database, not as inspiration prose.

- Resolve every required metric and semantic-trait ID before prompt compilation.
- Use fixed rules and family invariants as hard constraints.
- Select variable values only through the variation engine.
- Exclude sample residue and every anti-rule.
- Preserve numerical ranges and tolerances; do not substitute adjectives for measurable requirements.
- Do not infer false precision. Unsupported measurements remain explicitly uncertain or block a required constraint.
- Require the compiler's deterministic selection event `style-select:<contract-id>:<style-id>@<version>`; do not increment `reuse.use_count` again in this stage.
- After embedded Gate A returns `PASS` or `PASS_WITH_NOTES` and its decision validates, call Registry `record-use --outcome reference-pass` with event ID `style-reference-pass:<gate-decision-id>:<style-id>@<version>` and bind it to that selection event. One selection may count at most one successful use, including correction passes.
- Accept Registry projection of `promotion_status: offer_due`; do not interrupt this stage to ask about Skill packaging.
- Copy the Registry-updated persisted memory exactly back into the contract and re-run contract validation. If Registry persistence or validation fails, set `storage.sync_status` to `pending` or `unavailable`, do not emit a ready handoff, and return `STYLE_MEMORY_SYNC_REQUIRED` with the failed locator and unchanged semantic version.

## P4 boundary

Consume only the active structured rules in `constraint_stack.p4_advisory_heuristics`. Do not load the whole P4 library into the image prompt and do not invoke Ark UI as a style source unless the user separately approved that family at P1/P2. Use an active P4 rule only for a delegated candidate variable, cite its advisory ID in the visual decision, and discard it on any P0-P3 conflict. A P4-only mismatch cannot make Gate A fail or create a major/blocking issue.

## Two-phase workflow

### Phase 1 — Generate

1. Validate the route, versions, rights, intent gate, style-memory integrity, persistence, and unresolved issues.
2. Bind the prompt compiler to the exact metric IDs, trait IDs, fixed rules, variation axes, hard avoids, and quality checks.
3. Inspect references only to verify the memory or choose permitted candidate variables. A conflicting new reference requires version reconciliation, not silent averaging.
4. Derive `visual_contract` from the exact intent and style-memory versions. Keep generated decisions `proposed` unless already confirmed upstream.
5. Compile exactly four compact, pixel-producing prompt paragraphs. Strip all reference labels, filenames, style names/IDs, contract vocabulary, provenance, workflow terms, and rationale; pass source images separately through the image-input mechanism.
6. Build the project-specific forbidden-term list, run `scripts/lint_pixel_prompt.py`, and generate only after it returns `valid: true`. Generate one candidate. Generate alternatives only when explicitly required.
7. Record exact prompt, artifact locator, SHA-256 content digest, viewport, state, timestamp, notes, regeneration count, and generation self-checks. Run the bitmap measurer once and store its complete JSON as generator-source evidence; pass only its compact summary into prompt context. These self-checks and measurements establish generation evidence only; they are not Gate A acceptance and do not conflict with a later strict audit.
8. Create a new Gate A audit-run ID. Populate `generation_evidence.review_freeze` with the selected governance profile, current prompt/candidate artifact pairs, equal subject/visual-contract versions, style-memory version, the canonical visual-contract payload digest, canonical subject digest, audit cycle, profile-appropriate required coverage matrix, and explicit correction lineage when applicable. Record the same profile on the audit run. Set lifecycle to `reference_review`, candidate status to `UNREVIEWED_REFERENCE`, and keep Gate A plus all later gates `PENDING`.
9. Append the preparing/frozen audit run, preserve prior runs and decisions, and validate this intermediate state against the generation-stage profile plus the deterministic validator. On correction, a new subject version and audit-run ID must supersede—not overwrite—the failed subject.

### Phase 2 — Embedded Gate A (`lite` or `standard` only)

Freeze the prompt, candidate, complete visual-contract payload, evidence IDs, and content digests before judging them. During this phase, do not edit the image or its contract. Recompute the canonical contract-payload and subject digests before decision; any mismatch sets the audit run and freeze to `invalidated` and blocks a decision for that subject.

1. Open the exact artifact at full readable size and thumbnail-like size.
2. Run a fresh bitmap measurement after the freeze and append it as reviewer-source evidence for this audit run. Use it as blocking evidence only for an approved metric that binds profile `visual-measurement-mvp-v1`, source, range, and tolerance; otherwise keep it informational.
3. Apply every blocking check in `style_memory.embedded_quality_gate`, then the Gate A rubric and P0-P4 priority.
4. Compare visible pixels with intent, quantitative ranges, semantic proxies, composition, type, color, imagery, material, truthful state, feasibility, distinctiveness, anti-rules, and intervention dimensions.
5. Write atomic findings with rule or metric ID, severity, evidence IDs, expected range/condition, observed value/condition, and bounded fix.
6. Append fresh Gate A evidence to the audit run, compute its evidence-set digest, and verify the required full-size and thumbnail coverage matrix.
7. Append one `reference_reviewer_a` record whose audit/run identity and subject binding name `visual_reference`, the current visual-contract version, and the same exact `{evidence_id, content_digest}` pairs. Use gate actor `visual-reference-generator:embedded-gate-a`.
8. On a correction run, add one `origin_issue_disposition` for every open trigger-review issue; a still-open issue must point to a new current-run finding, and only P3/P4 may carry an authorized deviation. Append an immutable Gate A decision to `gate_history`; make the current Gate A record its exact projection. Apply the result policy and matching candidate status, then run the Gate A schema profile and deterministic validator before handoff.
9. After a validated `PASS` or `PASS_WITH_NOTES`, record the idempotent Registry `reference-pass` event tied to the compiler's selection event, copy the returned usage projection into the contract, run Registry `validate`, and re-run the contract validator. A Registry failure does not rewrite the Gate A decision; it blocks the ready handoff with `STYLE_MEMORY_SYNC_REQUIRED`.

If Gate A fails and the regeneration budget is not exhausted, release only after the failed review and gate decision are durably recorded. Preserve the failed audit run, evidence, review, decision, every approval presentation, and every referenced historical artifact; create new visual-contract and candidate versions with `supersedes_subject_version`, a new audit run with `supersedes_audit_run_id`, the `correction_origin_review_id`, and the exact targeted `correction_issue_ids`; then run a fresh frozen audit. The superseded audit is the prior Gate A attempt, while the correction origin may be its failed review or a failed downstream user-reference review on that same subject. Re-evaluate every previously open issue through dispositions. Never erase failed history. If the budget is exhausted, return failure without another prompt turn.

## Result policy

- `PASS`: no material issues; set candidate `REVIEWED_PASS`.
- `PASS_WITH_NOTES`: only minor or advisory P3/P4 issues, zero blocking issue IDs; set `REVIEWED_WITH_NOTES`.
- `FAIL`: any P0 breach, unresolved P1/P2 conflict, missing or stale evidence, rights problem, open blocking/major issue, or failed blocking style-memory check; set `REVIEWED_FAIL`.

Static pixels cannot prove interaction, animation, responsiveness, accessibility mechanics, or implementation quality. Never pass those as image evidence.

## Completion-route handoff

- `static_artifact`: after Gate A returns `PASS` or `PASS_WITH_NOTES`, render the exact reviewed candidate as the requested final static deliverable, disclose any carried notes and the limits of static evidence, and stop with `STATIC_ARTIFACT_DELIVERED`. Do not call `visual-reference-approval`, `visual-frontend-executor`, Gate B, or final frontend approval. Keep unneeded downstream gates `PENDING`; delivery is not proxy user acceptance. If the user later requests changes, route intent changes back to `visual-intent-compiler` and in-contract visual corrections back through a new versioned generator review.
- `frontend_implementation`: return the normal ready-for-user status to `visual-reference-approval`; only explicit user approval may unlock `visual-frontend-executor`.
- `other_implementation`: present the reviewed candidate as an implementation reference and return `OTHER_IMPLEMENTATION_HANDOFF_REQUIRED`; do not substitute the frontend executor for an unspecified production discipline.

## Strict-audit handoff

When the confirmed profile is `strict`, stop after Phase 1. Leave Gate A `PENDING`, record the strict factors in `workflow_gates.reference_review_a.notes` and lifecycle change summary, and return `READY_FOR_STRICT_REVIEW_A` to `visual-reference-reviewer-a`. Do not present the candidate as reviewed. Lite/Standard cannot call Reviewer A without first versioning an escalation through the compiler.

## Output format

Return exactly:

1. `Reference candidate` — render or link the exact image, status, and evidence ID.
2. `Prompt record` — report its content digest, character count, paragraph count, and pixel-only lint result. Keep the exact prompt in contract evidence and reproduce it only when the user asks.
3. `Style-memory and governance binding` — identify style ID/version, selected metric ranges, traits, variation values, governance profile/floor, factors, and persistence result.
4. `Visual contract and evidence` — return the exact updated JSON bundle and evidence summary.
5. `Gate A result` — `PASS`, `PASS_WITH_NOTES`, `FAIL`, or `PENDING_FOR_STRICT_AUDIT`, with atomic findings.
6. `Handoff status` — one of `STATIC_ARTIFACT_DELIVERED`, `READY_FOR_USER_PRESENTATION`, `READY_FOR_USER_PRESENTATION_WITH_NOTES`, `OTHER_IMPLEMENTATION_HANDOFF_REQUIRED`, `READY_FOR_STRICT_REVIEW_A`, `REFERENCE_GATE_FAILED`, `STYLE_MEMORY_SYNC_REQUIRED`, `GENERATION_BLOCKED`, or `INTENT_HANDOFF_REQUIRED`.

Route either ready-for-user status to `visual-reference-approval` only for `frontend_implementation`. A successful `static_artifact` run ends in this skill after presenting the reviewed image. Lite and Standard do not call standalone Reviewer A; Strict always does.

## Final checks

- The exact confirmed and persisted style memory was consumed without recompilation.
- Every important number traces to a metric, approved rule, direct measurement, or labeled bounded inference.
- The generation prompt contains only pixel-producing clauses, names no reference or style source, passes the pixel-only linter, and stays within its compact length limit or records an external exception.
- The intermediate pre-review state validates before Gate A is changed.
- Actual pixels were inspected in a frozen review phase.
- Full measurement detail stayed in a digested evidence artifact; only its compact summary entered context, and no unbound proxy metric controlled the Gate.
- Regeneration stayed within `embedded_quality_gate.max_regenerations` and preserved audit history.
- Gate result, candidate status, findings, actor, and review record agree.
- Freeze, audit run, review, gate history, current gate, evidence pairs, and evidence-set digest bind the same current visual version.
- `python -X utf8 ../visual-intent-compiler/scripts/validate_contract_integrity.py <contract.json> --stage reference_review_a --verify-files` passed before a ready handoff.
- The Registry recorded at most one successful use for the compiler selection, projected its metadata back into the contract, and validated; otherwise the run returned sync-required.
- The confirmed completion route controlled whether the candidate was delivered, approved for frontend execution, or handed to another implementation workflow.
- The governance profile controlled embedded versus strict Gate A, and the freeze/audit digest bound that exact profile.
- User approval and all implementation/final gates remain `PENDING`.
- No frontend code, proxy user approval, or unsupported behavior claim was produced.
