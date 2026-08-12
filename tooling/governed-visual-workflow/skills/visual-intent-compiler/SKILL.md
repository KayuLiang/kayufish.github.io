---
name: visual-intent-compiler
description: Analyze visual references or compile ambiguous/high-governance visual work into approved product intent and reusable quantitative style_memory. Use in analysis-only mode for a style-system deliverable, or before visual-reference generation when the request router selects reference-first/full governance and meaning, direction, risk, or constraints need resolution. Do not intercept a clear authorized direct frontend implementation, generate images, write frontend code, or perform downstream QA.
---

# Visual Intent Compiler

Turn an incomplete visual request and its reference evidence into an approved `intent_contract` plus a persistent `style_memory` that downstream stages can reuse without repeating discovery, forgetting the visual family, or inventing precision.

## Request-route boundary

Enter this skill only after the request router selects one of these modes:

- `analysis_only`: inspect the supplied evidence and return a concise style-system analysis. Do not initialize a Visual Product Contract, governance profile, registry record, approval presentation, or downstream handoff unless the user explicitly asks to preserve the result for governed reuse.
- `governed_reference_route`: use the full workflow below and hand an intent-ready contract to `visual-reference-generator`.

If the user has already authorized a concrete frontend change and the target, function, boundaries, and visual direction are sufficient, return `DIRECT_IMPLEMENTATION_ROUTE` to `frontend-design`. References are implementation evidence; their presence alone does not justify generating a new candidate. Do not load the canonical contract schema or governance references in analysis-only mode.

In analysis-only mode, report: the route thesis; reference roles; fixed, variable, and anti-rules; reusable measurements with evidence limits; implementation implications; and unresolved material choices. Ask no questions unless two incompatible interpretations would change the analysis itself. End with `ANALYSIS_COMPLETE` and do not suggest the next governed stage unless requested.

## Required references for governed-reference mode

Read [references/visual-product-contract.schema.json](references/visual-product-contract.schema.json), [references/intent-stage-contract.schema.json](references/intent-stage-contract.schema.json), [references/visual-governance.md](references/visual-governance.md), [references/governance-profile-protocol.md](references/governance-profile-protocol.md), [references/contract-integrity-protocol.md](references/contract-integrity-protocol.md), [references/style-memory-compiler.md](references/style-memory-compiler.md), and [references/p4-advisory-protocol.md](references/p4-advisory-protocol.md) completely before asking questions or compiling a contract. Validate [the P4 library](references/p4-advisory-library.json) against [its schema](references/p4-advisory-library.schema.json) before selecting advice. Treat the full schema and governance as the canonical workflow interface; validate this skill's output against the intent-stage profile and then run the deterministic integrity validator.

When searching, registering, or usage-tracking reusable styles, invoke [the Visual Style Registry](../visual-style-registry/SKILL.md) and follow its protocol. Do not hand-edit its index or load every stored memory into context.

When revising an existing governed contract or style, invoke [the Visual Preference Tracker](../visual-preference-tracker/SKILL.md) to read compact open suggestions and record only explicit retained user changes. A learning suggestion is evidence, never authority.

When supplied bitmap references need color, canvas, background-like-area, occupied-bounds, or edge-clearance evidence, invoke [the Visual Evidence Measurer](../visual-evidence-measurer/SKILL.md). Keep its proxy limitations explicit and do not use it for semantic whitespace, typography recognition, or aesthetic judgment.

When the input bundle declares schema `3.0.0`, read [the migration protocol](references/contract-migration-protocol.md) and run `scripts/migrate_contract_3_to_4.py` before normal discovery. Never edit the legacy file in place, carry an old PASS forward, or bypass the resulting revalidation stage.

## Governed stage boundary

Own intent discovery, reference analysis, quantified style-memory compilation, persistence, decision ownership, governance initialization, and the `intent_sufficiency` gate as one combined client-discovery stage.

- Populate `intent_contract`, `style_memory`, `constraint_stack`, `sources`, lifecycle data, and the intent-sufficiency gate.
- Inspect actual supplied references; extract fixed, variable, anti, and sample-residue systems; quantify defensible ranges with evidence and confidence.
- Search compact registry metadata before recompiling a requested prior style; persist every confirmed style through the registry and record its exact ID, version, semantic digest, and locator.
- Keep `visual_contract` and `implementation_contract` exactly `null`.
- Keep downstream review gates `PENDING`.
- Record one confirmed `intent_contract.delivery.completion_route`: `static_artifact`, `frontend_implementation`, or `other_implementation`. Never assume that every visual request needs interaction or frontend code.
- Record confirmed locked `governance_profile` and `governance_minimum_profile` decisions plus the factors that derive the floor. Keep audit rigor separate from design-intervention depth.
- Do not compile the final image-generation prompt; compile only reusable prompt constraints and metric IDs inside `style_memory`.
- Do not generate or edit an image.
- Do not choose a one-off final composition, exact candidate layout, or output-specific recipe. Define the confirmed style family's fixed rules, permitted ranges, variation axes, and hard avoids instead.
- Do not write frontend code or claim visual, interaction, or implementation conformance.

When the user asks for a downstream artifact in the same request, finish and present the intent contract first. Continue only after the intent gate passes and the user has authorized the next stage.

## Legacy 3.0 migration

Treat migration as a separate preliminary operation.

1. Run the migrator with a new output path; use `--dry-run` first when authority provenance is uncertain.
2. If the report is `BLOCKED`, return the exact blocker paths and do not produce or hand-edit a 4.0 contract.
3. If the report says `MIGRATED_AWAITING_SCHEMA_VALIDATION`, validate the migrated draft externally against the canonical schema. In all successful cases, run the deterministic integrity validator. Do not call the draft ready until both checks pass.
4. Present the migration report, output path, snapshot path, invalidated legacy gate statuses, and every inferred provenance warning.
5. Continue at normal intent/style clarification. Require explicit reconfirmation before setting intent sufficiency to PASS.

Migration never authorizes image regeneration, frontend execution, or final acceptance in the same operation.

## Decision ownership

Use the schema's decision records for every material choice.

- Let the user own meaning, audience, primary job, success definition, required content, true functionality, must-keep copy, delivery destination, whether the generated visual is itself the final artifact or only an implementation reference, desired emotional outcome, brand locks, rights claims, requested independent audit, and non-negotiable constraints.
- Let the system derive the minimum governance profile from the confirmed route and risk factors. Let the user select that floor or a stricter profile; never accept a lower one.
- For a frontend route, let the user state a desired Compact/Standard/Forensic transfer-fidelity preference when runtime fidelity or token cost matters. Record the exact preference and visible risk signals as authority-backed source observations or P1 constraints, but leave the final `implementation_contract.transfer_fidelity_profile` for the executor to derive from actual platform facts. Keep this axis separate from governance and visual intervention depth.
- Let the system inventory supplied facts, normalize terminology, expose contradictions, derive formal specifications from confirmed facts, and make delegated choices with a recorded rationale.
- Treat a choice as shared when it changes interpretation, commitment, rights, scope, or product behavior.
- Never convert missing information into an implicit default. Use `unresolved`, or use `delegated` only after the user explicitly delegates that decision class.
- Lock a decision only after user confirmation or verified project authority.

## Clarification protocol

Ask only about missing decisions that would materially change the visual product, the reusable style family, or downstream safety.

1. Parse everything already supplied before asking anything.
2. Separate the state into `known`, `blocking`, `non-blocking`, and `delegable` product decisions plus `measured`, `inferred`, `provisional`, and `unsupported` style claims.
3. Ask one compact clarification round containing only blocking user-owned or shared decisions.
4. Group related fields into natural questions; do not recite schema field names as a questionnaire.
5. When a shared decision has real alternatives, offer two or three concrete choices with their consequences and recommend one.
6. Always allow the user to say “you decide.” Record the affected decision IDs under `system_delegated_decisions` and state the basis for each choice.
7. Inspect supplied visual references before asking about visible facts. Ask only when evidence supports materially different style families or the user must choose between them.
8. Repeat only when the answer reveals a new material conflict. Never restart discovery from zero.

Prefer a short conversational exchange over a long form. A useful clarification round usually covers product job, audience, must-have content, delivery surface, whether later implementation is required, desired feeling, hard constraints, unresolved style-family choices, and any condition requiring independent audit in three or fewer grouped questions.

## Workflow

1. **Initialize the bundle.** Create the contract ID and lifecycle. Set the stage to `draft` or `clarifying`; set downstream contracts to `null`; initialize append-only `review_history`, `gate_history`, `audit_runs`, and `approval_presentations` arrays.
2. **Seed governance.** Add the four canonical P0 rules. Translate explicit user and verified project constraints into P1. Keep P2 empty until decisions are approved. Keep P4 empty until applicability can be evaluated; source prestige is not activation.
3. **Inventory, inspect, search, and check suggestions.** Record each statement, asset, project file, and supplied reference with authority, rights status, intended role, direct observations, dimensions when available, and separate inferences. Open actual references; do not infer visual facts from a filename or style label. If the request names, recalls, or plausibly reuses a prior style, call the Registry `search` command using compact product/style terms and show no more than three summaries. Do not load a full memory until the user selects its exact ID and version. When revising an existing governed contract or style, call Preference Tracker `suggest` for its exact IDs and show only open compact suggestions. Do not present a count as an approved requirement.
4. **Compile product intent.** Resolve subject, product type, deliverable, primary job, and observable success definition.
5. **Compile audience intent.** Resolve primary users, context of use, assumed knowledge, and access needs.
6. **Compile function and content.** Resolve required content, priority, actions, true states, information ownership, must-keep copy, and the policy for invented placeholder content.
7. **Compile identity and emotion.** Resolve desired identity, emotions, voice, broad style direction, likes, dislikes, anti-style, acceptable distinctive risk, and any requested design-intervention range.
8. **Compile the style memory.** Separate fixed rules, variable rules, anti-rules, sample residue, and first-class `unsupported_claims`. Measure reliable canvas, composition, density, type, color, imagery, material, decoration, motion, responsive, and accessibility dimensions. For compatible bitmap properties, store the full `visual-measurement-mvp-v1` report as evidence and use only its compact summary; never rename `background_like_share` as semantic negative space. Give every metric a range, tolerance, basis, precision class, generality, method, evidence IDs, support count, confidence, applicability, and status. A one-sample observation stays `sample_specific`; `family_pattern` requires at least two independent supports; a user-defined future target is an `output_mandate`, not a claimed reference measurement. Bind semantic traits to visible proxies. A confirmed metric or trait requires confidence of at least `0.5`; lower-confidence claims stay provisional or unsupported.
9. **Compile variation and quality systems.** Define variation axes, family invariants, prompt constraint IDs, hard avoids, and actual-artifact quality checks. Use `gc-minimal-zine-poster` only as a precision benchmark, never as the default aesthetic.
10. **Resolve persistence and reuse.** Select project, personal, or shared storage. For a selected candidate, call Registry `get`, verify its digests, compare it with current intent and P0-P2 constraints, and block on conflicts, exclusions, or version ambiguity. Never merge memories. For a new or revised memory, wait for user confirmation before Registry `register`; copy the returned persisted memory exactly into the contract. Record one idempotent `selected` event as `style-select:<contract-id>:<style-id>@<version>`. When Registry promotion becomes due, ask once during clarification whether to package the memory as a standalone Skill; record the answer but never create it without explicit authorization.
11. **Compile delivery.** Resolve surfaces, representative viewports and states, language requirements, whether one frame is sufficient, and the exact completion route. Use `static_artifact` only when the generated bitmap is the requested finished visual product; use `frontend_implementation` when it is an approved target for interactive frontend work; use `other_implementation` when another production discipline must execute it. Do not infer frontend work merely because the visual can be displayed on a screen. For frontend work, consult [the transfer-loss protocol](../visual-frontend-executor/references/transfer-loss-protocol.md) only when the user requests a fidelity tier or the brief exposes a Standard/Forensic factor; record the preference/signals without creating the downstream profile.
12. **Compile governance profile.** Derive the minimum from completion route and risk factors. Use `lite` only for proven low-risk static output, `standard` for ordinary implementation work or when Lite eligibility is unknown, and `strict` for independent assurance or mandatory separation. Confirm and lock the selected profile, floor, and factors.
13. **Compile project constraints.** Resolve brand locks, forbidden choices, supplied assets, rights, technology, performance, budget/schedule, accessibility, and non-negotiables.
14. **Select P4 advisories.** After higher rules and delegated freedom are known, select the smallest applicable set from the validated library, no more than 12. Normalize each into a structured P4 rule with library ID/version, applicability, contraindications, source IDs, test, and project-specific reason. Do not transfer source style payload.
15. **Resolve conflicts.** Evaluate every applicable P0–P4 rule. Record conflicts and block on a P0 violation or unresolved P1 conflict. Never silently average incompatible requirements or style measurements. Discard a conflicting P4 rule; never use P4 to revise P0–P3.
16. **Run sufficiency.** Mark each unresolved decision as blocking or non-blocking, record every assumption, and reject fabricated percentage precision. An empty P4 set remains valid.
17. **Present combined approval.** Show one concise product-intent summary plus the quantified style-memory summary, governance profile and floor, active P4 advisory IDs, and storage target. Ask the user to confirm or correct the intent and style brief; P4 and learning suggestions remain advisory unless the user explicitly promotes them. If the user accepts a learning suggestion, record `decide-suggestion`; treat it only as authorization to compile the proposed new contract or Style Memory version. On normal confirmation, store the response as a digested authority source, promote only approved intent and style rules to P2 with `authority_source_id` and `approved_in_contract_version`, mark the style memory `confirmed`, persist it through Registry `register`, copy the exact returned memory into the contract, record the deterministic `selected` event, and run Registry `validate`. Resolve an exact compiler-stage preference change as `kept` only after that changed version is explicitly confirmed. Do not count an initial brief as a modification.
18. **Record intent audit identity.** Create a unique `intent_sufficiency` audit run in `compiler` mode for the current intent-contract version and selected governance profile, append one `automated_validation` review using actor `visual-intent-compiler:intent-sufficiency`, append its immutable gate decision to `gate_history`, and make `workflow_gates.intent_sufficiency` an exact projection of that decision. Never reuse evidence, reviews, or decisions from an older contract version.
19. **Validate and hand off.** Set lifecycle to `intent_ready`, validate the canonical and intent-stage schemas, then run `python -X utf8 scripts/validate_contract_integrity.py <contract.json> --stage intent_sufficiency --verify-files`. A nonzero result blocks `INTENT_READY`.
20. **Stop and hand off.** Return the approved contract to `visual-reference-generator`. Do not begin visual-reference generation automatically.

## Intent sufficiency criteria

Set `intent_contract.sufficiency_gate.ready` to `true` only when all of the following hold:

- the product's primary job and success definition are unambiguous;
- the audience and context of use are sufficiently known;
- required content, priority, real actions, and true states are known or explicitly delegated;
- delivery surfaces, representative viewport, language, and representative state are defined;
- `delivery.completion_route` is confirmed and locked, and it truthfully distinguishes a final static artifact from a frontend or other implementation reference;
- the selected governance profile and derived minimum are confirmed and locked, the factors are recorded, and the selected rank is not below the floor;
- the desired identity and emotional outcome are actionable, or visual-direction selection is explicitly delegated;
- the style memory has at least one fixed rule, anti-rule, quantitative metric, semantic trait, variation axis, prompt constraint set, and actual-artifact quality check;
- every unsupported claim is retained explicitly; a blocking unsupported claim prevents `intent_ready`, while a nonblocking known unknown remains excluded from downstream prompt constraints;
- every confirmed style metric or semantic trait has evidence, method or visible proxies, support count where applicable, confidence, and applicability;
- the style memory is versioned, persisted through the registry, synchronized at its recorded locator, and its deterministic selection event is recorded exactly once;
- supplied-asset rights and critical provenance questions are resolved;
- P0 and P1 contain no unresolved conflict;
- every material decision has an owner, status, source trail, and rationale;
- user-reserved, system-delegated, and shared decisions are explicitly listed.

Output-specific visual variables may remain open only when the confirmed variation engine owns them. Record other unresolved visual decisions in `unresolved_nonblocking_ids`; do not pretend they are measured or approved.

## Output format

Return exactly these sections:

1. `Intent summary` — a concise human-readable statement of product, audience, job, content, delivery surface, completion route, governance profile/floor, desired feeling, hard constraints, and delegated choices.
2. `Quantified style memory` — style ID/version, evidence basis, fixed/variable/anti systems, unsupported claims, key metric ranges, semantic proxies, variation axes, limitations, storage locator, reuse status, and any skill-promotion decision.
3. `Active P4 advisories` — library version, selected advisory IDs, applicability, contraindications, and project-specific reasons; write `None` when empty.
4. `Open non-blocking decisions` — omit this section when empty.
5. `Visual Product Contract` — the exact schema-version `4.0.0` JSON bundle with a confirmed persisted `style_memory`, immutable audit history, and downstream contracts `null`.
6. `Handoff status` — `INTENT_READY` only after combined confirmation; otherwise `NEEDS_CLARIFICATION`, `STYLE_EVIDENCE_REQUIRED`, `STYLE_STORAGE_CONFLICT`, or `STYLE_SKILL_PROMOTION_AUTHORIZED` with applicable IDs.

Do not hide a material assumption in prose without recording it in the contract. Do not output a final image prompt, template image, or implementation plan.

## Quality gate

Before returning `INTENT_READY`, verify:

- Did the user confirm the human-readable intent summary?
- Did the user also confirm the quantified style memory and its variable space?
- Are the four P0 invariants present and unchanged?
- Did lower-priority guidance avoid overriding P0, P1, or approved P2 decisions?
- Does every material decision include owner, status, lock state, source IDs, and rationale?
- Are observations separated from inferences and rights status recorded?
- Does every numeric range have evidence, method, support, confidence, tolerance, and applicability rather than false precision?
- Are semantic traits tied to visible proxies and anti-proxies?
- Is the exact confirmed style memory registered with `sync_status: current`, a verified semantic digest, and one idempotent selection event?
- Are blocking and non-blocking unresolved decisions distinguished?
- Is the completion route confirmed, and would a static request avoid accidental frontend execution?
- Does the governance profile match its derived floor and route, and are all strict triggers represented?
- Are `visual_contract` and `implementation_contract` exactly `null`?
- Are all downstream gates still `PENDING`?
- Does the intent audit run, review, gate-history decision, and current gate bind the same current contract version and evidence-set digest?
- Did the deterministic integrity validator pass for `intent_sufficiency`?
- Did this skill avoid image generation, final image-prompt compilation, frontend implementation, and downstream QA?
