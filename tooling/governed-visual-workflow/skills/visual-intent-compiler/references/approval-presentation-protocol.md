# Approval Presentation Protocol

Use this protocol for `user_reference_approval` and `user_final_approval`. It makes the exact decision surface an immutable, versioned contract record instead of relying on conversational memory.

## Decision card

Before asking for approval, append one `approval_presentation`. Keep all required facets and digests in the contract, but render a compact user-facing card by default:

1. **Identity** — subject/version, upstream result, and preview.
2. **Material changes** — changed facets only, or `First presentation`.
3. **Evidence and limits** — reviewer result, material notes, risks, and the approval boundary.
4. **Decision** — three actions: approve, approve with notes, request changes/reject.

Show the full facet list, unchanged facets, artifact IDs, digests, presentation ID, and confirmation token only in a details section or when the user asks. Never require the user to read or repeat internal record text. Do not encode meaning by color alone. Render the exact candidate or reviewer-owned screenshots adjacent to the card when the app supports media.

## Required facets

Use only the smallest human-readable snapshot needed for the decision. Every facet records one or more JSON Pointer `source_paths`; compute `source_digest` over the ordered list of `{path, value}` pairs resolved from the current bundle.

Reference approval requires these binding facet IDs:

- `product_job`
- `visual_identity`
- `composition`
- `typography`
- `color`
- `imagery_material`
- `intervention_depth`
- `acceptance_rules`

Final approval requires these binding facet IDs:

- `product_job`
- `implementation_route`
- `approved_reference`
- `implemented_scope`
- `interaction_states`
- `responsive_behavior`
- `accessibility`
- `deviations_risks`

For final approval, `deviations_risks.source_paths` must include `/implementation_contract/transfer_fidelity_profile`, `/implementation_contract/transfer_loss_policy`, `/implementation_contract/transfer_loss_register`, `/implementation_contract/allowed_deviations`, `/implementation_contract/known_risks`, and the exact `/review_history/{current_index}/transfer_loss_results` pointer for the current Gate B review. Its display summary must distinguish governance from Compact/Standard/Forensic fidelity, distinguish verified within-budget translation from pixel identity, and disclose each compensation, observed/max score, Reviewer B result, and residual risk.

The display summary is explanatory; the source paths and digest are authoritative. Do not omit a required facet because it is unchanged.

## Version comparison

Use the immediately preceding `approval_presentation` for the same gate as the baseline. Do not choose a friendlier older version and do not compare only screenshots.

- `baseline_presentation_id` and `baseline_subject_version` are null only for the first card at that gate.
- Compare facets by `facet_id` and `source_digest`.
- List every added, removed, or modified facet exactly once in `changed_items`.
- List every unchanged binding facet ID in `unchanged_binding_facet_ids`.
- An evidence-only re-review may have no changed facets, but the card must explain why a new decision is requested.
- A newer card supersedes the earlier conversational decision surface but never edits or deletes it.

## Immutable binding

Compute `presentation_digest` from the complete presentation record except `presentation_digest`. Bind the same presentation ID and digest into the user-decision audit run, user review, and gate-history decision.

The presentation must also bind:

- the current subject and contract versions;
- the selected governance profile;
- the exact upstream Gate A or Gate B decision identity;
- the exact upstream reviewer evidence artifact pairs;
- the approval scope, exclusions, consequences, carried notes, and known limits.

Any change to subject version, upstream decision, facet source values, evidence, scope, limits, or decision wording requires a new presentation record and confirmation token.

## Decision interaction and binding

Use a short token formatted `REF-XXXXXX` or `FINAL-XXXXXX` as a visible fallback identifier, not as a mandatory user ritual.

Prefer button or structured actions. Render three buttons when the client supports them: `批准`, `带备注批准`, and `要求修改`. Their payload carries `presentation_id`, `presentation_digest`, subject version, and decision value; the user does not need to see or repeat those fields.

Natural-language decisions are also valid without a token when all of these are true:

- exactly one latest valid presentation is pending for that gate and current subject version;
- the message directly answers that card or explicitly identifies the subject/version;
- the wording unambiguously means approve, approve with nonblocking notes, request changes, or reject;
- no newer presentation exists and the message contains no contradictory required change.

Contextual short replies such as `批准`, `通过`, `可以`, `就这样`, or `可以，备注是……` count when they directly answer the unique pending decision question. Praise, silence, an emoji, `收到`, a request for explanation, or an unrelated task does not.

For a tokenless natural-language decision, preserve the exact user text in `observations` and add this deterministic system inference to the same user source:

`approval-binding:v1:<presentation_id>:<presentation_digest>`

This marker records backend binding; it is not user wording. The audit, review, and gate still bind the exact card and evidence. If context is ambiguous, ask one short clarification with the three choices; do not demand a fixed sentence. The token remains accepted for delayed, cross-thread, or otherwise ambiguous decisions.

## Phase boundary

- Phase 1 may append only the immutable presentation record and update bundle metadata. It must not change a workflow gate or any approved contract decision.
- If a valid current card already exists, re-render it without appending a duplicate.
- Phase 2 may record a decision only for the latest presentation of that gate and exact current subject version.
- A decided presentation remains immutable history. A correction creates a new subject version, review, presentation, token, and user decision.
