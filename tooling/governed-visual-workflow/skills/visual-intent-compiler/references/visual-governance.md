# Visual Product Governance

Use this policy, owned by `visual-intent-compiler`, as the top-level limiter for intent discovery, quantified style-memory compilation, visual-reference generation, frontend execution, risk-scaled Gate A/B audits, and user approvals. Apply it before any style recipe, design system, framework convention, or aesthetic recommendation.

## Fixed priority order

Evaluate all applicable rules, then resolve contradictions in this order:

1. `P0 — Integrity invariants`
2. `P1 — Explicit project mandates`
3. `P2 — Approved contract`
4. `P3 — Reference evidence`
5. `P4 — Advisory heuristics`

A lower-priority rule never overrides a higher-priority rule. Absence of a conflict does not mean lower layers are ignored; apply every compatible rule.

## P0 — Integrity invariants

Seed every contract with at least these four hard rules. Set `priority: p0`, `strength: hard`, `effect: block`, and `waiver: never`.

- `P0-TRUTH`: Do not invent functionality, data, telemetry, interaction evidence, product capability, or provenance. A static reference may depict a representative state but may not claim the interaction was implemented or tested.
- `P0-ESSENTIAL-ACCESS`: Keep essential content, actions, states, focus, reading order, and required text perceivable and operable for the declared delivery surface. Decorative ambition never justifies clipped text, inaccessible contrast, unlabeled critical controls, or missing reduced-motion parity.
- `P0-RIGHTS`: Use only assets, fonts, code, marks, and references permitted by their recorded rights status. Analysis-only evidence may inform abstractions but may not be copied into deliverables.
- `P0-PRODUCT-INTEGRITY`: Preserve the approved meaning, required content, primary task, and truthful state model. Do not make a visual improvement by silently deleting, duplicating, or changing them.

If a request conflicts with P0, stop the affected gate and explain the conflict. Resolve it by changing the requested outcome or evidence; never create a waiver record for P0.

## P1 — Explicit project mandates

Put direct user requirements and verified project constraints here: must-keep content, brand locks, real functionality, target devices, framework constraints, performance budgets, delivery scope, and explicit prohibitions.

Set `priority: p1`, `effect: require_revision`, and `waiver: user_revision`. Record `rule_revision`, a resolvable user/project `authority_source_id`, `approved_in_contract_version`, and `supersedes_rule_id` when revised. Only the user or verified project authority may revise a P1 rule. A later casual preference does not silently replace an earlier locked mandate; record the revision.

## P2 — Approved contract

Put confirmed intent, confirmed style-memory rules, and approved visual decisions here after the relevant approval gate: quantitative ranges, semantic proxies, hierarchy, composition, typography roles, color strategy, imagery treatment, design intervention depth, component behavior, and acceptance criteria.

Set `priority: p2`, `effect: require_reapproval`, and `waiver: contract_revision`. Record `rule_revision`, the approving `authority_source_id`, `approved_in_contract_version`, and `promoted_from_rule_id` when a lower rule produced the approved rule. Changing P2 requires a new contract version, a rationale, and renewed approval for the affected gate.

## P3 — Reference evidence

Put observed stable traits from supplied or researched references here. Separate direct observation from inference and attach source IDs.

Set `priority: p3`, `effect: prefer`, and `waiver: recorded_deviation`. Record whether each claim is `direct_observation` or `inference`, plus numeric confidence. References guide the solution but do not override the user's project or an approved contract. Once the user approves a reference-derived decision, create a separately versioned P2 rule with explicit promotion lineage; do not mutate the P3 record or promote the source image itself.

## P4 — Advisory heuristics

Use [the P4 protocol](p4-advisory-protocol.md) and the validated advisory library. Put only explicitly selected, project-applicable abstractions here. General typography safeguards, design-system lessons, Ark UI-derived principles, platform guidance, and advice from Apple or other designers are candidates, not automatically active rules.

Set `priority: p4`, `strength: advisory`, `effect: suggest`, and `waiver: not_required`. Record the library advisory ID/version, domain, applicability, contraindications, source IDs, test method, and project-specific selection reason. P4 fills only delegated or unresolved craft space; it never imposes a house style.

- Default activation is none. An empty P4 set is valid.
- Select at most 12 active advisories and prefer the smallest nonredundant set.
- Do not copy source palettes, fonts, branded geometry, motifs, component anatomy, asset packs, naming, motion signatures, or photographic/illustration treatments into P4.
- A P4-only mismatch cannot create a blocking/major issue or fail Gate A/B. Cap it at `minor`; use `advisory` when no correction is required.
- Discard P4 when it conflicts with P0-P3. Source prestige and repetition do not raise priority.
- Promote a P4 idea only when the user explicitly names or unambiguously identifies it for adoption, followed by a new P2 rule and contract version. General brief approval is not promotion. Never mutate the library entry into P2.

## Conflict algorithm

1. Normalize each rule with an ID, priority, scope, source, test method, effect, and waiver policy.
2. Evaluate every rule whose scope intersects the current artifact, viewport, state, or workflow gate.
3. When rules are compatible, apply all of them.
4. When rules conflict, select the rule from the highest-priority layer and record both rule IDs.
5. For a same-priority conflict, do not average incompatible rules:
   - revise the design if either rule is P0;
   - request or use recorded project authority for P1;
   - version and reapprove for P2;
   - prefer stronger direct evidence for P3 and record the rejected inference;
   - choose contextually for P4 and record the rationale only when material.
6. Keep the conflict open until `winner_rule_id`, resolution, rationale, authority, and contract version are recorded.
7. Fail the current gate when a P0 rule is violated or a blocking P1/P2 conflict remains unresolved.

## Design intervention depth

Use `design_intervention_depth`, never “style depth,” as the cross-stage term. It measures transformation coverage and orchestration across shell, stage layers, components, real states, motion, responsive recomposition, and asset production.

Do not interpret a higher level as permission for more copy, cards, colors, decorative density, fake telemetry, smaller essential text, or weaker accessibility. Treat the named level as a summary; acceptance must inspect its explicit dimension values.

## Governance profile

Use [the governance profile protocol](governance-profile-protocol.md) to select `lite`, `standard`, or `strict`. Governance profile measures audit rigor and reviewer independence; it is independent from design-intervention depth and completion route.

- `lite` is eligible only for low-risk final static artifacts and still requires exact-pixel Gate A inspection.
- `standard` is the default when Lite eligibility is not proven and is the minimum for frontend or other implementation references. Use embedded Gate A/B.
- `strict` requires standalone Reviewer A/B when independent audit, P0-P2 separation, rights/safety, regulated/high-impact, external assurance, or unreliable self-audit conditions apply.

Record the selected profile, deterministic minimum, and selection factors before `intent_ready`. Never select below the derived floor, silently downgrade, or satisfy a strict profile with an embedded reviewer. Any later escalation creates a new intent-contract version and invalidates affected downstream reviews.

## Quantified style-memory enforcement

- Treat `style_memory` as reusable P2 design knowledge after combined user confirmation, not as a loose mood board.
- Never invent numeric precision. Every confirmed metric needs evidence, a measurement method, support count, confidence, tolerance, and applicability.
- A semantic style label never overrides its visible proxies or measured constraints.
- Downstream stages may choose among confirmed variation axes and update reuse metadata; they may not silently change fixed rules, anti-rules, metric ranges, or semantic proxies.
- A persisted-version conflict blocks generation until the compiler resolves it. Do not merge style memories by averaging incompatible ranges.
- Packaging a style memory as a standalone skill requires explicit user authorization and does not alter the governing contract automatically.

## Gate enforcement

- Governance routing: use the generator's embedded Gate A for `lite` and `standard`, and standalone Reviewer A for `strict`. Use the executor's embedded Gate B for `standard`, and standalone Reviewer B for `strict`; `lite` cannot enter frontend execution. If a later strict trigger appears, return to the compiler and version the profile before auditing.

- Intent sufficiency: block on unresolved P0/P1 conflicts, missing user-owned decisions, unsupported claimed style ranges, or an unpersisted/unsynchronized style memory.
- Embedded Reference Gate A: test the generated reference against P0–P4, the quantified style memory, and the explicit design-intervention dimensions. Use the standalone Reviewer A only when strict independent audit is required.
- Completion routing: require intent discovery to distinguish `static_artifact`, `frontend_implementation`, and `other_implementation`. A Gate-A-passing static artifact may be presented as the finished deliverable and stop without frontend approval or Gate B; this delivery must not be recorded as user acceptance unless the user explicitly says so.
- User reference approval: use only when the reviewed visual is an implementation reference that needs user authorization before frontend execution. First show an immutable version-diff decision card following [the approval presentation protocol](approval-presentation-protocol.md); bind the response to its exact token, presentation digest, visual version, and evidence. Promote approved visual decisions to P2 and increment the visual-contract version.
- Embedded Implementation Gate B: after freezing an implementation version, compare fresh reviewer-owned screenshots, states, interaction evidence, and responsive evidence against P0–P4. A generated reference image and executor preflight are not review evidence. Use the standalone Reviewer B only when strict independent audit is required.
- Final approval: first show an immutable implementation version-diff decision card and bind the response to its exact token, presentation digest, implementation version, and Gate B evidence. Permit `PASS_WITH_NOTES` only for non-blocking P3/P4 deviations. Never use it for P0 violations or unresolved P1/P2 conflicts.

## Cross-record integrity checks

JSON Schema validates shape but cannot prove equality across arbitrary arrays and versioned records. Every stage must also run these semantic checks and fail its gate on mismatch:

- every source, evidence, rule, metric, trait, gate, and review ID reference resolves to exactly one current record;
- a review `subject_binding.subject_version` equals the exact visual or implementation version being decided;
- every `{evidence_id, content_digest}` pair resolves to the same artifact and digest in the evidence manifest;
- the gate evidence IDs and current review evidence IDs describe the same decision evidence set; older records cannot satisfy the current version;
- style `support_count` does not exceed independently resolved supporting sources, and required prompt IDs resolve only to confirmed family-pattern or output-mandate items;
- frozen source digests remain unchanged while append-only audit evidence is collected;
- the selected governance profile equals its recorded floor or a higher profile, binds the current freeze and audit run, and matches the embedded/strict actor mode;
- every current user approval binds the latest decision card, whose facet source digests, immediate baseline, upstream decision, evidence, confirmation token, and presentation digest all validate;
- required viewport/state coverage is evaluated as a matrix, not satisfied by one unrelated screenshot;
- the latest applicable record, gate result, issue severities, blocking IDs, candidate status, and lifecycle stage agree.

Use [the contract integrity protocol](contract-integrity-protocol.md) as the canonical algorithm. Every non-pending gate decision requires one unique `audit_run`, one review, and one append-only `gate_history` decision. `workflow_gates` is only the exact current projection of that immutable decision; it is never the history itself. A correction creates a new subject version and audit-run ID with explicit supersession and issue lineage.

Before any ready handoff, run:

```text
python -X utf8 scripts/validate_contract_integrity.py <contract.json> --stage <gate-id> --verify-files
```

A nonzero result blocks the handoff even when every JSON Schema profile passes.
