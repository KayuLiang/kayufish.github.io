---
name: visual-reference-approval
description: Present an immutable frontend-reference decision card after Gate A, prefer button-based or concise natural-language approval, bind the explicit response to the unique current presentation in the backend, and record user_reference_approval. Use only for confirmed frontend_implementation contracts under Standard or Strict governance. Do not treat praise, silence, or ambiguous replies as approval, use a final static artifact, alter intent/style memory, or implement frontend code.
---

# Visual Reference Approval

Present the reviewed visual reference as an implementation target and preserve the user's sole authority to approve, conditionally approve, request changes, or reject it.

## Required references

Read all of these completely before acting:

- [the top-level governance policy](../visual-intent-compiler/references/visual-governance.md)
- [the governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md)
- [the contract integrity protocol](../visual-intent-compiler/references/contract-integrity-protocol.md)
- [the approval presentation protocol](../visual-intent-compiler/references/approval-presentation-protocol.md)
- [the Reviewer A stage profile](../visual-reference-reviewer-a/references/reference-review-a-stage-contract.schema.json)
- [the user-approval stage profile](references/user-reference-approval-stage-contract.schema.json)
- [the Visual Preference Tracker](../visual-preference-tracker/SKILL.md) when an exact user-requested change can be mapped to a governed contract path

Let the schema and deterministic validator enforce shape and cross-record equality; load the full canonical schema only if validation reports a schema-specific problem. Validate the Reviewer A input and, after each phase, the user-approval stage plus integrity validator.

## Entry requirements

Require lifecycle stage `reference_review`, a confirmed persisted current `style_memory`, a non-null visual contract, `implementation_contract: null`, and all of the following gates:

- confirmed locked `intent_contract.delivery.completion_route.value: frontend_implementation`;
- confirmed selected and minimum governance profiles of `standard` or `strict`, with consistent factors;

- `intent_sufficiency: PASS`;
- `reference_review_a: PASS` or `PASS_WITH_NOTES` with no blocking issue IDs;
- `user_reference_approval: PENDING` for a new presentation;
- implementation review and final approval both `PENDING`.

Require candidate status `REVIEWED_PASS` when Gate A passed and `REVIEWED_WITH_NOTES` when Gate A passed with notes. For `standard`, require the generator's embedded Gate A actor; for `strict`, require standalone Reviewer A. Require the selected profile, freeze, audit run, and actor mode to agree. Require the actual candidate artifact to remain accessible. If these conditions fail, do not present the candidate as approvable; return the artifact to the stage that owns the failed prerequisite.

If the route is `static_artifact`, this skill must not add an unnecessary approval turn; the generator already presents the Gate-A-reviewed deliverable and ends that workflow. If the route is `other_implementation`, return it to the implementation router rather than implying frontend authorization.

## Two-phase boundary

Operate in exactly one phase per user turn.

Run `../visual-intent-compiler/scripts/resolve_approval_action.py <contract> --gate user_reference_approval` before rendering or recording a decision. Use its button payloads and binding marker instead of reconstructing approval identity in prose.

### Phase 1: Present

Render the exact reviewed candidate tied to its evidence ID. Do not substitute, crop, edit, enhance, regenerate, or silently choose another image. Create the immutable `approval_presentation` defined by the approval-presentation protocol, or re-render the existing latest valid card for this exact subject without duplicating it.

Build the card's eight required reference facets from recorded JSON Pointer paths, compute every facet digest, compare them with the immediately preceding reference-approval card, and show every changed facet plus every unchanged binding facet. Summarize only the decisions the user is being asked to own:

- product and primary user job represented;
- visual thesis and signature element;
- composition and hierarchy;
- typography roles;
- palette roles;
- imagery and material system;
- design-intervention target and explicit dimensions;
- Gate A result, actor mode, and every carried note.
- selected governance profile and the evidence/reviewer rigor it authorizes.

State that approval binds the exact presentation ID/digest, confirmation token, `visual_contract.contract_version`, upstream Gate A decision, scope snapshot, and candidate evidence IDs as the frontend implementation target. Also state that a static reference does not prove interaction, motion, responsive behavior, accessibility mechanics, implementation conformance, or final product acceptance.

Append only the presentation record and update bundle metadata; leave every contract decision and workflow gate unchanged. Validate the awaiting-decision bundle. End with one concise decision question and, when supported, three structured buttons whose hidden payload binds the current card:

1. approve for frontend implementation;
2. approve with nonblocking implementation notes;
3. request changes or reject.

Do not require a copied token or fixed sentence. Show the token only as fallback detail. Accept clear contextual replies such as `批准`, `通过`, `可以`, or `可以，备注是……` when exactly one current card is pending. Do not interpret praise, silence, `收到`, emoji, a request for explanation, or an unrelated task as approval.

### Phase 2: Record

Enter this phase after a structured button decision binds the current card, or when natural language unambiguously answers the unique current pending card. For tokenless contextual decisions, add `approval-binding:v1:<presentation_id>:<presentation_digest>` as a deterministic source inference. If multiple cards could be intended, another version is named, or wording is merely positive but not decisional, leave the gate `PENDING` and ask one short three-choice clarification.

Record the exact structured payload or user text as a new `user_statement` source with user authority, stable message locator when available, SHA-256 content digest, and recorded timestamp. Create a new `user_reference_approval` audit run in `user_decision` mode for the exact visual-contract version and current governance profile. Bind its evidence set to that user source plus every exact upstream evidence pair shown by the presentation. Record the same `approval_presentation_id` and `approval_presentation_digest` on the audit run, `user_review`, immutable gate-history decision, and its current-gate projection. Use actor `visual-reference-approval:user-decision`. Never reuse Gate A's audit-run identity or fabricate user wording, tokens, differences, or approval evidence.

Before returning Phase 2, run `python -X utf8 ../visual-intent-compiler/scripts/validate_contract_integrity.py <contract.json> --stage user_reference_approval --verify-files`. Any stale version, evidence mismatch, missing authority digest, or projection mismatch leaves the gate unchanged and returns a contract-integrity error.

After a validated `FAIL`, record each atomic explicit user change in the Preference Tracker only when it maps uniquely to `/intent_contract/...`, `/style_memory/...`, or `/visual_contract/...`. Use event ID `pref-change:<user-review-id>:<issue-id>` and bind the exact contract/style versions, project key, direction, target path, and user source ID. Leave vague rejection or unmappable taste language only in the user review; do not guess a target. A tracking failure never rewrites or blocks the user gate; disclose it as deferred learning metadata.

After a validated `PASS` or `PASS_WITH_NOTES` on a correction version, resolve a prior tracked change as `kept` only when immutable correction lineage, the card diff, and the accepted version all show that exact requested direction. Mark a contradicted earlier direction `superseded`; otherwise leave it unresolved. Use a deterministic resolution event ID derived from the current user review and original change event.

## Decision mapping

- `PASS`: the user explicitly approves the candidate and exact visual contract. Require zero issues and zero blocking issue IDs. Advance lifecycle to `reference_approved`.
- `PASS_WITH_NOTES`: the user explicitly approves while adding only nonblocking implementation guidance that stays within the visual contract and its allowed deviations. Record one or more `minor` or `advisory` issues, zero blocking issue IDs, and advance to `reference_approved`.
- `FAIL`: the user requests any visible contract change, rejects the direction, or withholds approval. Record at least one open `major` or `blocking` issue and its ID in the gate. Keep lifecycle at `reference_review`.

Never use `PASS_WITH_NOTES` when the requested note changes composition, hierarchy, type roles, palette roles, imagery, material language, intervention dimensions, required content, or another acceptance rule. A requested visual change is not approval.

## Approval binding

On `PASS` or `PASS_WITH_NOTES`:

- bind the gate notes and user review record to the exact visual contract version and candidate evidence IDs;
- preserve style memory unchanged, the candidate status, and the Gate A result;
- leave `implementation_contract` exactly `null` for the frontend execution stage to populate;
- keep implementation review and final approval `PENDING`;
- treat any later change to the approved visual contract or candidate as invalidating this approval and requiring a new review and user decision.

Approval makes the reference an implementation target. It does not make the bitmap a finished website and does not authorize unrecorded deviations.

## Failure routing

Preserve the user's wording and classify the requested change without implementing it:

- Return to `visual-reference-generator` only when the user identifies a mismatch with an already approved intent or visual-contract rule.
- Return to `visual-intent-compiler` when the user introduces or changes product purpose, audience, content, emotional direction, style constraints, exclusions, or other P1/P2 decisions.
- Return `REFERENCE_DIRECTION_REJECTED` when the user rejects the direction without supplying enough information for a new contract. Ask one focused follow-up question for the missing direction.

Do not rewrite intent, visual decisions, rules, or the image in this stage.

## Output format

For Phase 1, default to a compact presentation:

1. Render the exact candidate with version and Gate A result.
2. Show material changes, important notes/limits, and approval effect.
3. Offer `批准`, `带备注批准`, and `要求修改` as buttons when possible; otherwise ask the same concise question.

Keep all facets, unchanged bindings, IDs, digests, and fallback token in the immutable record and expose them only on request or in details.

For Phase 2, return exactly:

1. `User decision` — `PASS`, `PASS_WITH_NOTES`, or `FAIL`, with the presentation ID/token and user evidence ID.
2. `Approval binding or requested changes` — identify the exact accepted tuple or every blocking request.
3. `Updated contract` — return the exact JSON bundle; do not omit downstream gates.
4. `Handoff status` — `READY_FOR_FRONTEND_EXECUTION`, `READY_FOR_FRONTEND_EXECUTION_WITH_NOTES`, `APPROVAL_CONFIRMATION_REQUIRED`, `RETURN_TO_GENERATOR`, `RETURN_TO_INTENT_COMPILER`, or `REFERENCE_DIRECTION_REJECTED`.

## Quality gate

Before returning, verify:

- Was the exact reviewed candidate rendered rather than a substitute?
- Did the card bind the current subject, upstream Gate A decision, all required facets, exact delta, evidence, scope, and token?
- Was the immediately preceding card used as the only version baseline?
- Did the presentation disclose Reviewer A notes and static-reference limitations?
- Did Phase 1 leave the contract unchanged and ask exactly one decision question?
- Does Phase 2 rely on an explicit user response tied to a source ID?
- Does Phase 2 bind the latest presentation ID/digest through a structured action, fallback token, or deterministic unique-current-card marker?
- Does `PASS_WITH_NOTES` contain only nonblocking implementation guidance?
- Does any requested visual or intent change produce `FAIL`?
- Do lifecycle, gate result, review record, and candidate status agree?
- Are the exact visual contract version and candidate evidence IDs bound in the approval record?
- Do the selected profile, minimum profile, Gate A actor mode, freeze, audit run, and approval audit profile agree?
- Do the user source, audit run, user review, gate history, current gate, subject version, and evidence-set digest agree exactly?
- Did the deterministic user-reference integrity check pass?
- Were only explicit, uniquely mapped user changes recorded, and were prior changes resolved only from accepted correction lineage?
- Are `implementation_contract` and later gates untouched?
- Did this stage avoid judging, redesigning, generating, implementing, or approving by proxy?
