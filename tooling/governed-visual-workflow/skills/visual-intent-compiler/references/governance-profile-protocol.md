# Governance Profile Protocol

Use this protocol to select audit rigor independently from `design_intervention_depth` and `completion_route`. A governance profile controls evidence breadth and reviewer independence; it never changes the visual style, product scope, P0-P4 priority, or user decision ownership.

## Profiles

| Profile | Eligible work | Gate ownership | Minimum evidence policy |
| --- | --- | --- | --- |
| `lite` | Low-risk `static_artifact` only | Generator runs embedded Gate A | Inspect the exact final frame at readable and thumbnail-like sizes; cover its declared primary viewport/state and provenance. |
| `standard` | Default static work and all ordinary implementation references | Generator runs embedded Gate A; frontend executor runs embedded Gate B | Cover every declared representative viewport/state. Gate B requires fresh build, screenshot, interaction, and accessibility evidence. |
| `strict` | Independent assurance, separation-of-duties, regulated/high-impact, rights/safety, or unreliable self-audit cases | Standalone Reviewer A and, when frontend applies, standalone Reviewer B | Independently reproduce the complete declared coverage matrix with fresh reviewer evidence. |

All profiles enforce P0-P4, exact artifact inspection, immutable audit identity, result derivation, correction lineage, and deterministic integrity validation. `lite` is not a waiver and does not permit guessed evidence, inaccessible artifacts, rights uncertainty, unreadable content, or a passing result with missing required coverage.

## Selection

Record all three fields in `intent_contract` before `intent_ready`:

- `governance_profile`: the selected `lite`, `standard`, or `strict` decision;
- `governance_minimum_profile`: the deterministically required floor;
- `governance_factors`: the factors used to derive that floor.

Derive the floor in this order:

1. Use `strict` when any strict trigger is present: `independent_audit_requested`, `p0_p2_separation_required`, `rights_or_safety_risk`, `regulated_or_high_impact`, `self_audit_unreliable`, or `external_assurance_required`.
2. Otherwise use `standard` for `frontend_implementation`, `other_implementation`, `multi_viewport_or_state`, `interactive_behavior`, or `standard_default`.
3. Use `lite` only for a low-risk `static_artifact` with `low_risk_static` and no higher trigger.
4. When evidence is insufficient to establish Lite eligibility, use `standard_default`; do not infer low risk from silence.

The selected profile may exceed the floor but may never fall below it. Both decisions must be confirmed and locked before intent sufficiency passes.

## Escalation and downgrade

- Escalate immediately when a later stage discovers a strict trigger. Return to `visual-intent-compiler`, create a new intent-contract version, update the profile decision and factors, and invalidate affected downstream review projections.
- Carry the selected profile into each Gate A/B freeze and audit run. A profile mismatch invalidates the current audit subject.
- A correction inherits the current profile. It may escalate, but it cannot downgrade inside the same frozen subject or audit run.
- Downgrade only through a new intent-contract version after the triggering condition is resolved and a user or verified project authority confirms the revision. Preserve the superseded decision and all earlier audits.
- Never satisfy `strict` with an embedded actor. Never insert standalone Reviewer A/B into `lite` or `standard`; escalate the contract to `strict` first.

## Approval and route boundaries

- Governance profile does not remove user approval. A frontend reference still requires `visual-reference-approval`, and a reviewed frontend still requires `visual-final-approval`.
- A `static_artifact` still stops after passing Gate A and presentation, regardless of profile; under `strict`, standalone Reviewer A supplies that Gate A decision.
- `other_implementation` does not use the frontend executor or Gate B unless a future discipline-specific contract explicitly defines its own review gate.

## Integrity requirements

Include `governance_profile` in Gate A/B review freezes, audit runs, and frozen-subject digest payloads. Before a ready handoff, verify:

- the selected profile and minimum are confirmed, locked, and supported by recorded sources;
- the declared minimum equals the floor derived from route and factors;
- the selected profile is not below the minimum;
- the current Gate A/B audit and freeze use the selected profile;
- `lite` and `standard` use embedded Gate A; `standard` uses embedded Gate B when frontend applies; `strict` uses standalone strict-audit actors for every applicable Gate A/B;
- no previously passing gate is projected through a changed governance profile without a new audit.
