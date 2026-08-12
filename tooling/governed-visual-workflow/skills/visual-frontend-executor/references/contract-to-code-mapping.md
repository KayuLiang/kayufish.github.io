# Contract-to-Code Mapping

Build the implementation contract before editing visual code. Give every approved decision one implementation owner and at least one planned evidence route.

## Mapping matrix

| Approved input | Implementation owner | Required evidence |
| --- | --- | --- |
| Product job and required content | Route, content model, component `content_owner` | Code locator, default-state screenshot |
| Composition, grid, hierarchy, anchor | Shell and layout components | Screenshots at every required viewport |
| Typography roles and fallbacks | Semantic type tokens and font loading | Code locator, computed/rendered screenshot |
| Color roles and contrast | Semantic color tokens, state tokens | Code locator, screenshots, accessibility report |
| Imagery, crop, provenance | Asset manifest and media component | Asset locator, provenance record, screenshots |
| Material, light, texture, depth | Surface, border, shadow, texture tokens | Code locator and screenshots |
| Components and visual grammar | Component mapping and required content | Code locator, state screenshots |
| Motion rules | Transition state fixtures and reduced-motion override | Interaction log or video, reduced-motion evidence |
| Responsive behavior | Responsive fixtures and recomposition rules | Screenshots at named viewports, overflow check |
| Accessibility requirements | Semantics, keyboard order, focus, contrast, motion | Accessibility report and interaction log |
| Acceptance rules | QA command or reproducible inspection step | Matching evidence IDs |

## Intervention coverage

Map each `design_intervention_depth` dimension explicitly:

- `shell_transformation`: application shell, navigation, canvas, and persistent chrome owners;
- `stage_layers`: named visual layers and their coherent depth behavior;
- `component_coverage`: the exact shared and state-specific component set;
- `state_instrumentation`: truthful product states and their visible owners;
- `motion_orchestration`: motion families, triggers, timing roles, and reduced-motion behavior;
- `responsive_recomposition`: named breakpoint transformations, not only scaled spacing;
- `asset_production`: existing, generated, or bespoke assets plus rights and fallbacks.

Do not satisfy a higher intervention level with more decorations, colors, cards, copy, fake telemetry, small text, or weaker accessibility.

## Minimum state fixtures

Always provide reproducible fixtures for the representative default state, responsive recomposition, and reduced motion. Add hover, focus, active, selected, loading, empty, error, success, dialog, and transition fixtures whenever the approved contract or implemented controls require them.

Each fixture must state its trigger, visible truth, available actions, visual owner, persistence, QA entry, and whether reference comparison is required.

## Evidence boundary

At implementation-review handoff, include at least:

- a code artifact identifying the implemented entrypoints;
- a successful or honestly failing build log;
- actual product screenshots for required viewports and representative states;
- an interaction log covering real controls, keyboard traversal, and state changes;
- an accessibility report covering semantics, focus visibility, contrast, and reduced motion.

A screenshot cannot prove interaction, responsiveness beyond its viewport, source-code quality, or accessibility mechanics. A build log cannot prove visual fidelity. Use complementary evidence.

## Review-freeze boundary

Before Gate B, populate `review_freeze` with the exact implementation version, runtime locator, frozen source/asset artifact pairs, approved-reference pairs, timestamp, and correction-cycle count. Freeze the subject, not the append-only audit ledger.

- Source, assets, mappings, fixtures, deviations, and their digests cannot change during an audit.
- Reviewer build outputs must be written outside the frozen source set and recorded as new evidence artifacts.
- Each reviewer artifact ID is appended to `audit_evidence_ids`; it does not rewrite the frozen subject.
- A digest mismatch invalidates the audit. Record failure before releasing the freeze.
- Every correction creates a new implementation version and increments `audit_cycle`; never overwrite the failed subject or evidence.

## Deviation handling

Never treat technical inconvenience as permission to change the approved target. Record the affected rule, reason, visible and functional impact, proposed resolution, and approval owner. Stop before implementing an unapproved deviation. At Reviewer B handoff, `allowed_deviations` may contain only explicitly approved deviations.

## Visual-to-runtime transfer loss

Before coding, assess every mapping domain above for a material translation difference between the approved bitmap/reference rule and the runtime implementation. Follow [the transfer-loss protocol](transfer-loss-protocol.md).

First derive and lock `transfer_fidelity_profile`. Governance decides embedded versus independent audit; fidelity decides Compact, Standard, or Forensic measurement depth. For automatic selection record only value, minimum, factors, and lock; add selector, authority source, and decision basis only for a user/project-raised value. Use `assessment_profile_id: web-runtime-core-v1` instead of serializing all twelve scan domains.

| Transfer-loss field | Implementation responsibility | Evidence |
| --- | --- | --- |
| `source_rule_ids` + `source_paths` | Exact approved rule and current contract location being translated | Resolvable current IDs and JSON Pointers |
| `expected_difference` + cause | Observable runtime effect and its actual technical cause | Reproduction note, platform/font/asset facts |
| `invariants_to_preserve` | Meaning, hierarchy, signature traits, and behavior that compensation cannot change | Cross-viewport/state comparison |
| `measurement.maximum_acceptable_score` | Per-loss boundary; never a cross-domain aggregate | Method rationale and baseline |
| `compensation_strategy` | Concrete code, asset, or tuning response that preserves the rule | Source, computed metrics, screenshots, or logs |
| `observed_score` + status | Residual result before freeze | Executor evidence in the exact matrix |
| `required_coverage_ids` | Relevant frozen viewport/state/evidence cells; mandatory per entry under Forensic | Resolvable `review_freeze.required_coverage` IDs |
| `requires_deviation` + `deviation_id` | Separate approval dependency when compensation changes a rule | Resolvable approved deviation |

A missing material loss is not an empty-register success. Compact allows no more than three material entries; add `multiple_material_losses` and raise the floor when the fourth appears. Forensic forbids ordinal proxies and requires per-entry coverage. A loss that changes semantics or style identity is not budgetable. A layout simplification made for coding convenience is a deviation, not transfer loss.
