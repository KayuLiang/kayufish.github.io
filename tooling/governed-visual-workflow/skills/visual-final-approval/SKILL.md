---
name: visual-final-approval
description: Present an immutable final decision card after Gate B, prefer button-based or concise natural-language approval, bind the explicit response to the unique current presentation in the backend, and record user_final_approval. Use after the profile-appropriate Gate B returns ready-for-final. Do not treat praise, silence, or ambiguous replies as acceptance, perform visual QA, edit the frontend/contracts, waive P0-P2 violations, or approve on the user's behalf.
---

# Visual Final Approval

Present the exact Gate B-reviewed frontend and preserve the user's sole authority to accept it, accept it with narrowly bounded notes, request correction, or reject it.

## Required references

Read all of these completely before acting:

- [the top-level governance policy](../visual-intent-compiler/references/visual-governance.md)
- [the governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md)
- [the contract integrity protocol](../visual-intent-compiler/references/contract-integrity-protocol.md)
- [the approval presentation protocol](../visual-intent-compiler/references/approval-presentation-protocol.md)
- [the visual-to-runtime transfer-loss protocol](../visual-frontend-executor/references/transfer-loss-protocol.md)
- [the Reviewer B stage profile](../visual-frontend-reviewer-b/references/frontend-review-b-stage-contract.schema.json)
- [the final-approval stage profile](references/user-final-approval-stage-contract.schema.json)
- [the Visual Preference Tracker](../visual-preference-tracker/SKILL.md) when an exact user-requested change can be mapped to a governed contract path

Let the schema and deterministic validator enforce shape and cross-record equality; load the full canonical schema only if validation reports a schema-specific problem. Validate the Reviewer B input and, after each phase, the final-approval stage plus integrity validator.

## Entry requirements

Require lifecycle stage `implementation_review`, confirmed persisted current style memory, complete intent, visual, and implementation contracts, and these gates:

- selected and minimum governance profiles are `standard` or `strict`, with consistent factors;
- intent sufficiency `PASS`;
- Reviewer A and user reference approval each `PASS` or `PASS_WITH_NOTES`, with no blocking issue IDs;
- implementation Review B `PASS` or `PASS_WITH_NOTES`, with no blocking issue IDs and a matching review record;
- user final approval `PENDING` for a new presentation.

Require the exact reviewed implementation version, approved reference ID, accessible product route or preview, and Gate B reviewer-source evidence containing at least a build log, screenshot, interaction log, and accessibility report. For `standard`, require the executor's embedded Gate B actor; for `strict`, require standalone Reviewer B. Require the selected profile, freeze, audit run, and actor mode to agree. If the reviewed product or evidence cannot be shown, leave every gate unchanged and return `PRESENTATION_EVIDENCE_REQUIRED`.

## Two-phase boundary

Operate in exactly one phase per user turn.

Run `../visual-intent-compiler/scripts/resolve_approval_action.py <contract> --gate user_final_approval` before rendering or recording a decision. Use its button payloads and binding marker instead of reconstructing approval identity in prose.

### Phase 1: Present

Show the exact implementation Reviewer B reviewed. Render reviewer-owned screenshots at readable size and provide the reviewed route or preview when accessible. Do not substitute executor screenshots, a newer build, the static reference image, or another implementation version. Create the immutable `approval_presentation` defined by the approval-presentation protocol, or re-render the existing latest valid card for this exact subject without duplicating it.

Build the card's eight required final-approval facets from recorded JSON Pointer paths, compute every facet digest, compare them with the immediately preceding final-approval card, and show every changed facet plus every unchanged binding facet.

Summarize only what the user needs to make the final decision:

- product and primary user job;
- implementation version, route, and approved visual contract version;
- approved reference and representative viewport/state evidence;
- material interactions, responsive behavior, reduced-motion behavior, and accessibility evidence;
- Reviewer B result and every carried note;
- selected governance profile and whether Gate B was embedded or independent;
- the selected/minimum Compact, Standard, or Forensic transfer-fidelity profile and factors; every declared transfer loss with compensation, observed/max score, Gate B confirmation result, and residual risk; plus any approved deviations and other known risks. State explicitly that `verified_within_budget` means governed runtime fidelity, not pixel identity.

State that acceptance binds the exact presentation ID/digest, confirmation token, implementation version, upstream Gate B decision, scope snapshot, and cited Reviewer B evidence. It does not certify deployment, hosting, analytics, backend behavior, content freshness, security, or production operations unless those were explicitly included and evidenced in the approved contract.

Append only the presentation record and update bundle metadata; leave every contract decision and workflow gate unchanged. Validate the awaiting-decision bundle. End with one concise decision question and, when supported, three structured buttons whose hidden payload binds the current card:

1. approve the exact implementation as final;
2. approve with only nonblocking P3/P4 notes or optional improvements;
3. request corrections or reject.

Do not require a copied token or fixed sentence. Show the token only as fallback detail. Accept clear contextual replies such as `批准`, `通过`, `可以`, or `可以，备注是……` when exactly one current card is pending. Do not interpret praise, silence, `收到`, emoji, a request for explanation, or an unrelated task as acceptance.

### Phase 2: Record

Enter this phase after a structured button decision binds the current card, or when natural language unambiguously answers the unique current pending card. For tokenless contextual decisions, add `approval-binding:v1:<presentation_id>:<presentation_digest>` as a deterministic source inference. If multiple cards could be intended, another version is named, or wording is merely positive but not decisional, leave the gate `PENDING` and ask one short three-choice clarification.

Record the exact structured payload or user text as a new `user_statement` source with user authority, an ID beginning `user-final-decision-`, stable message locator when available, SHA-256 content digest, and recorded timestamp. Create a new `user_final_approval` audit run in `user_decision` mode for the exact implementation version and current governance profile. Bind that source ID and every exact Gate B evidence pair shown by the presentation to the audit run and a new `user_review` record whose ID begins `user-final-review-`; record the same `approval_presentation_id` and `approval_presentation_digest` on the audit run, user review, immutable gate-history decision, and its current-gate projection. Its `subject_binding` must name `user_final_decision`, the current implementation version, current audit-run ID, and the same cited artifact IDs/digests. Use actor `visual-final-approval:user-decision`. Never reuse Gate B's audit identity or fabricate wording, tokens, differences, evidence, or authority.

Before returning Phase 2, run `python -X utf8 ../visual-intent-compiler/scripts/validate_contract_integrity.py <contract.json> --stage user_final_approval --verify-files`. Any stale implementation version, evidence mismatch, missing authority digest, or projection mismatch leaves the gate unchanged and returns a contract-integrity error.

After a validated `FAIL`, record each atomic explicit user change in the Preference Tracker only when it maps uniquely to `/intent_contract/...`, `/style_memory/...`, `/visual_contract/...`, or `/implementation_contract/...`. Use event ID `pref-change:<user-final-review-id>:<issue-id>` and bind the exact contract/style versions, project key, direction, target path, and user source ID. Do not count a Gate B finding, optional note, model correction, or vague rejection. A tracking failure never rewrites or blocks the user gate; disclose it as deferred learning metadata.

After a validated `PASS` or `PASS_WITH_NOTES` on a correction version, resolve a prior tracked change as `kept` only when immutable correction lineage, the card diff, and the accepted implementation all show that exact requested direction. Mark a contradicted earlier direction `superseded`; otherwise leave it unresolved. Use a deterministic resolution event ID derived from the current user review and original change event.

## Decision mapping

- `PASS`: the user explicitly accepts the exact implementation. Require zero issues and zero blocking issue IDs. Advance lifecycle to `accepted`.
- `PASS_WITH_NOTES`: the user accepts the exact implementation while recording only optional improvements or accepted nonblocking P3/P4 deviations. Require one or more `minor` or `advisory` issues and zero blocking issue IDs. Advance lifecycle to `accepted`.
- `FAIL`: the user requests a required code, visual, interaction, responsive, accessibility, content, or contract change; rejects the version; or withholds acceptance. Require at least one open `major` or `blocking` issue and its ID in the gate. Keep lifecycle at `implementation_review`.

Never use `PASS_WITH_NOTES` for a required fix, missing evidence, P0 violation, unresolved P1/P2 conflict, or a change that must be implemented before acceptance. A request phrased politely is still `FAIL` when acceptance depends on the change.

## Acceptance binding

On `PASS` or `PASS_WITH_NOTES`:

- bind the final gate and user review to the exact implementation contract version, approved visual contract version, user response source ID, and Reviewer B evidence IDs;
- preserve style memory and all upstream gate results, review records, evidence, mappings, and approved decisions;
- record an optional improvement in the review record without turning it into a hidden requirement;
- record an accepted P3/P4 deviation only when the user explicitly accepts the observed variance and governance permits it;
- treat any later source, asset, content, behavior, contract, or implementation change as a new version requiring the affected review and approval gates again.

Final approval accepts the reviewed visual product. It does not silently approve an unreviewed deployment or later revision.

## Failure routing

Preserve the user's wording and classify the requested change without implementing it:

- Return to `visual-frontend-executor` for implementation corrections that remain inside approved intent and visual contracts.
- Return to the reference workflow when the user changes the desired composition, hierarchy, typography, palette, imagery, material language, signature element, or design-intervention dimensions.
- Return to `visual-intent-compiler` when the user changes product purpose, audience, required content, delivery surface, constraints, exclusions, or another P1 decision.
- Return `FINAL_VERSION_REJECTED` when the user rejects the version without enough direction for a revision; ask one focused follow-up question.

Do not edit code, regenerate references, revise contracts, or run a new review inside this stage.

## Authority boundary

This skill may only:

- present exact reviewed routes and evidence;
- explain approval scope and carried Reviewer B notes;
- append one user-response source and one final `user_review` record;
- set only `workflow_gates.user_final_approval`;
- set lifecycle to `accepted` on approval or keep it at `implementation_review` on failure;
- update bundle version, timestamp, and change summary without changing approved decisions.
- journal or resolve an exact explicit user-change direction in the external Preference Tracker without mutating the governed bundle.

Do not judge conformance, produce new QA evidence, edit project files, alter implementation mappings, change Reviewer B's result, or infer the user's decision.

## Output format

For Phase 1, default to a compact presentation:

1. Show the exact reviewer-owned screenshots with implementation version and Gate B result.
2. Show material changes, verified behavior, important notes/limits, and approval effect.
3. Offer `批准`, `带备注批准`, and `要求修改` as buttons when possible; otherwise ask the same concise question.

Keep all facets, unchanged bindings, IDs, digests, evidence list, and fallback token in the immutable record and expose them only on request or in details.

For Phase 2, return exactly:

1. `User decision` — `PASS`, `PASS_WITH_NOTES`, or `FAIL`, with the presentation ID/token and user-response source ID.
2. `Acceptance binding or requested changes` — identify the exact accepted tuple or every blocking request.
3. `Updated contract` — return the exact JSON bundle; preserve every upstream gate and review record.
4. `Handoff status` — `VISUAL_PRODUCT_ACCEPTED`, `VISUAL_PRODUCT_ACCEPTED_WITH_NOTES`, `APPROVAL_CONFIRMATION_REQUIRED`, `RETURN_TO_EXECUTOR`, `RETURN_TO_REFERENCE_WORKFLOW`, `RETURN_TO_INTENT_COMPILER`, or `FINAL_VERSION_REJECTED`.

## Quality gate

Before returning, verify:

- Was the exact Reviewer B-reviewed implementation shown rather than a substitute or newer build?
- Did the card bind the current implementation, upstream Gate B decision, all required facets, exact delta, evidence, scope, and token?
- Was the immediately preceding card used as the only version baseline?
- Were the implementation version, visual version, reference ID, route, and evidence IDs explicit?
- Were Reviewer B notes and out-of-scope operational claims disclosed?
- Were the transfer-fidelity value/minimum/factors and every frozen loss, compensation, observed/max score, Reviewer B result, and residual risk disclosed without claiming pixel identity?
- Did Phase 1 leave the contract unchanged and ask exactly one decision question?
- Does Phase 2 rely on a new explicit user response tied to a source ID?
- Does Phase 2 bind the latest presentation ID/digest through a structured action, fallback token, or deterministic unique-current-card marker?
- Does `PASS_WITH_NOTES` contain only optional or accepted P3/P4 matters?
- Does every required change produce `FAIL` and the correct return route?
- Do lifecycle, final gate, final user review, issue severities, and evidence agree?
- Do the user source, audit run, user review, gate history, current gate, implementation version, and evidence-set digest agree exactly?
- Do the selected profile, minimum profile, Gate B actor mode, freeze, audit run, and final-approval audit profile agree?
- Did the deterministic final-approval integrity check pass?
- Were only explicit, uniquely mapped user changes recorded, and were prior changes resolved only from accepted correction lineage?
- Are Reviewer B and every upstream contract, gate, record, and artifact unchanged?
- Did this stage avoid testing, redesigning, implementing, approving by proxy, or claiming unreviewed production readiness?
