# Frontend Reviewer B Rubric

Use only with the actual running implementation and fresh reviewer evidence.

## Evidence validity

- `EVIDENCE-B01`: Reviewed runtime matches the current implementation version and documented route.
- `EVIDENCE-B02`: Reviewer reproduces build or verification output independently.
- `EVIDENCE-B03`: Reviewer screenshots identify viewport and state and are inspected full-size and small-size.
- `EVIDENCE-B04`: Interaction claims have reviewer-owned logs from real controls and state changes.
- `EVIDENCE-B05`: Accessibility and reduced-motion claims have direct evidence.

## Governance and intent

- `P0-INTEGRITY`: No deception, unsafe dark pattern, fabricated authority, rights breach, or copied protected expression.
- `P1-PRODUCT`: Product purpose, required content, truthful behavior, usability, and accessibility remain intact.
- `P2-PROJECT`: User-approved visual direction, constraints, exclusions, and recorded deviations are honored.
- `P3-REFERENCE`: Reference traits are applied only in their declared roles and remain distinct from inference.
- `P4-CRAFT`: Evaluate only active advisory-library IDs. General craft guidance cannot override P0-P3; a P4-only issue is never above `minor`.
- `INTENT-JOB`: The primary job, audience, content ownership, and emotional direction remain evident in the product.

## Visual conformance

- `VISUAL-COMPOSITION`: Anchor, hierarchy, grid, rhythm, spatial ownership, and density match approved relationships.
- `VISUAL-TYPE`: Type roles, scale, weight, line length, fallback, and readability match the contract.
- `VISUAL-COLOR`: Semantic roles, contrast, dominant/support/accent balance, and state cues remain correct.
- `VISUAL-IMAGERY`: Subject, crop, rights, focal role, and fallback match the approved imagery system.
- `VISUAL-MATERIAL`: Surface, light, border, shadow, depth, and texture form the approved material system.
- `VISUAL-SIGNATURE`: The approved signature element is present and not diluted by generic decoration.

## Contract-to-code conformance

- `IMPL-TOKENS`: Locked token roles map to actual implementation values and fallbacks.
- `IMPL-COMPONENTS`: Components own the required content, states, decorative roles, and responsive behavior.
- `IMPL-STATES`: Fixtures reproduce truthful visible states with real triggers and available actions.
- `IMPL-DEVIATIONS`: Every implemented deviation is recorded and explicitly approved.
- `IMPL-TRACE`: Code, route, state, and evidence locators trace to the reviewed implementation version.

## Visual-to-runtime transfer loss

- `P2-TRANSFER-FIDELITY-PROFILE`: Selected Compact/Standard/Forensic depth is locked, equals or exceeds its factor-derived minimum, and remains independent from governance and visual intervention depth.
- `P2-TRANSFER-LOSS-POLICY`: The frozen implementation carries the canonical no-semantic-loss, no-identity-loss, fail-on-undeclared-loss policy.
- `P2-TRANSFER-LOSS-BINDING`: Every registered entry resolves current rule IDs, current JSON Pointers, executor evidence, and any required approved deviation.
- `P2-TRANSFER-LOSS-BUDGET`: Every entry is measured before freeze, uses a credible stated method, and its observed score is at or below its own maximum. Never average unrelated entries into an aggregate pass.
- `P2-TRANSFER-LOSS-COMPENSATION`: The implemented compensation preserves every named invariant and does not silently revise the approved rule.
- `P2-TRANSFER-LOSS-REVIEW`: The current Reviewer B record contains exactly one fresh reviewer-supported result for each frozen register ID; passing results independently confirm the budget.
- `P2-TRANSFER-LOSS-FORENSIC`: When Forensic is selected, no entry uses `ordinal_proxy`; every entry binds at least one current coverage ID and its reviewer evidence satisfies every bound cell.
- `P2-TRANSFER-LOSS-UNDECLARED`: Any material translation difference absent from the register fails Gate B. Semantic or defining identity loss always fails regardless of score.

Do not issue a note merely because a declared loss exists. A verified within-budget translation is part of correct implementation. Use `PASS_WITH_NOTES` only for a separate active P3/P4 issue.

## Behavior, responsive, and accessibility

- `BEHAVIOR-TRUTH`: Controls, navigation, feedback, persistence, and telemetry reflect real functionality.
- `RESPONSIVE-01`: Named viewport compositions preserve meaning, content priority, identity, and usable targets.
- `RESPONSIVE-02`: Breakpoint stress tests reveal no clipping, overflow, accidental hiding, or scale-only adaptation.
- `A11Y-KEYBOARD`: Keyboard order, operation, focus visibility, and escape behavior are usable.
- `A11Y-SEMANTICS`: Names, roles, labels, landmarks, headings, and errors are meaningful.
- `A11Y-VISUAL`: Contrast, readable type, non-color cues, and reduced-motion behavior satisfy P1 rules.

## Intervention coverage

Check `shell_transformation`, `stage_layers`, `component_coverage`, `state_instrumentation`, `motion_orchestration`, `responsive_recomposition`, and `asset_production` separately. A higher level means broader coordinated transformation, not more noise, colors, copy, cards, fake telemetry, small type, or accessibility loss.

## Severity and result

- `blocking`: P0 breach, invalid runtime/evidence, inaccessible required path, or unusable core task.
- `major`: Material P1/P2, intent, reference, implementation, responsive, behavior, or accessibility failure requiring correction.
- `minor`: Nonblocking P3/P4 mismatch that can be carried transparently.
- `advisory`: Optional craft improvement outside acceptance requirements.

Return `FAIL` for any open blocking or major issue. Return `PASS_WITH_NOTES` only when all issues are minor/advisory and the gate has no blocking issue IDs. Return `PASS` when there are no material issues.
