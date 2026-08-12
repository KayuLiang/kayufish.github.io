# Visual-to-Runtime Transfer Loss Protocol

Use this protocol when an approved bitmap reference and visual contract are translated into a browser runtime. It makes predictable loss explicit, bounded, compensated, and reviewable without turning implementation difficulty into design authority.

## 1. Terms and authority

- **Transfer loss** is an observable difference introduced by translating an approved static visual target into a real runtime: font rasterization or substitution, responsive recomposition, image resampling, material simplification, color reproduction, motion timing, interaction-state expansion, accessibility adaptation, performance fallback, rights-safe asset replacement, or platform capability limits.
- **Compensation** is an implementation technique that reduces that difference while preserving the approved rule and its invariants.
- **Deviation** is explicit authority to depart from a rule. A transfer-loss entry never grants that authority. If the proposed compensation changes an approved P2 rule, set `requires_deviation: true` and resolve an approved deviation before implementation review.
- **Semantic loss** changes meaning, content truth, available action, state, hierarchy, or essential access. **Identity loss** removes or materially weakens a defining style trait or signature. Neither may be budgeted away. They require correction, contract revision, or explicit reapproval through the owning upstream stage.

Do not compute a synthetic total score. Different loss dimensions are not commensurable. Every declared loss is judged against its own evidence-backed limit.

## 2. Transfer-fidelity profile

`transfer_fidelity_profile` is independent of visual intervention depth and governance profile. Visual intervention describes how much the design changes; governance controls who audits; transfer fidelity controls how much runtime-translation detail is recorded and measured.

| Value | Use | Contract and evidence depth |
| --- | --- | --- |
| `compact` | Simple single-surface frontend with stable web assets and at most three material losses | Implicit all-domain scan, token-compact entry form, ordinal proxy implied when no precision is serialized, embedded or independent Gate B follows governance |
| `standard` | Normal multi-viewport or interactive frontend, custom type, crops, motion, accessibility adaptation, or several losses | Per-entry budget, compensation, executor evidence, and reviewer remeasurement |
| `forensic` | Identity-critical, cross-platform, regulated-reproduction, dense-state, rights-substitution, or uncertain-measurement work | No ordinal proxy; every loss binds one or more coverage cells and Reviewer B proves each bound cell |

Derive `minimum` from factors:

- any of `identity_critical_fidelity`, `cross_platform_reproduction`, `regulated_reproduction`, `forensic_measurement_requested`, `high_density_state_matrix`, `rights_driven_asset_substitution`, or `uncertain_measurement` sets a `forensic` floor;
- otherwise any of `multi_viewport_or_recomposition`, `custom_font_metrics`, `material_or_imagery_translation`, `motion_or_state_expansion`, `accessibility_adaptation`, `cross_browser_variance`, `performance_fallback`, or `multiple_material_losses` sets a `standard` floor;
- otherwise require `compact_default` and use a `compact` floor.

The selected `value` may exceed the derived floor but never fall below it. More than three registered material losses invalidates `compact` and requires `multiple_material_losses`. For automatic executor selection, serialize only `value`, `minimum`, `factors`, and `locked`; `executor` is implicit. Add `selected_by`, `authority_source_id`, and `decision_basis` only when user/project authority raises the selected value. Select and lock the profile before visual coding; if new facts raise the floor, update it before freeze or create a new implementation version.

The axes are independent, but project facts may raise both. In particular, `regulated_reproduction` requires Forensic fidelity and Strict governance. Return to `visual-intent-compiler` if implementation discovers that Strict trigger after intent approval.

The six valid frontend combinations are:

| Governance × fidelity | Typical project |
| --- | --- |
| Standard × Compact | Simple landing page, campaign page, small portfolio, or low-variance content surface |
| Standard × Standard | Typical product page, dashboard, editorial site, or responsive interactive frontend |
| Standard × Forensic | Brand- or typography-critical microsite needing deep fidelity evidence but not independent organizational review |
| Strict × Compact | Simple runtime translation whose rights, safety, policy, or user requirement still demands an independent reviewer |
| Strict × Standard | Complex business or public-facing interface requiring independent Gate B assurance |
| Strict × Forensic | Regulated, identity-critical, cross-platform, dense-state, or maximum-assurance visual product |

Frontend execution never uses Lite governance. A `static_artifact` finishes after Gate A and does not create a transfer-fidelity profile because no runtime translation occurs.

## 3. Required contract objects

Every frontend `implementation_contract` carries:

1. `transfer_loss_policy`
   - `semantic_loss_allowed: false`
   - `identity_loss_allowed: false`
   - `undeclared_loss_fails_gate: true`
   - `budget_exceedance_action: correction_or_reapproval`
   - `assessment_profile_id: web-runtime-core-v1`, which expands deterministically to typography, imagery, material/texture, color, composition, responsive recomposition, motion, interaction state, accessibility, performance, asset provenance, and platform rendering;
   - `assessment_method`, `assessed_by`, and `assessed_at`, so an empty register still proves an active all-domain assessment rather than omission.
2. `transfer_loss_register`
   - one entry for each predicted material translation difference;
   - an empty array is valid only when the executor has actively assessed every mapped domain and predicts no material difference;
   - every entry binds at least one current contract rule ID and one JSON Pointer into the current bundle.

Each entry records:

- category and loss kind;
- technical cause and expected visible difference;
- invariants that must survive translation;
- a normalized loss score from `0` (no observable loss) to `1` (complete loss of the bound quality), an evidence-based maximum, and whether the score is a direct measurement, bounded estimate, or ordinal proxy;
- compensation strategy and implementation owner;
- executor evidence kinds and exact evidence IDs;
- relevant `required_coverage_ids` from the implementation freeze; Forensic requires at least one per entry;
- semantic and identity impact flags;
- deviation dependency, if any;
- frozen status and residual risk.

The normalized score is a comparison aid, not fake physical precision. `measurement_method` must state how the score was obtained. Prefer direct metrics when meaningful—font metrics, crop retention, contrast, breakpoint geometry, Delta E, timing, payload or frame cost—and use a bounded estimate or ordinal proxy only when direct measurement is not credible.

This profile ID replaces repeating twelve domain strings in every contract. The register remains sparse: write only material differences. Compact uses `transferLossCompactEntry`, omitting full-entry cause/kind/owner/planned-kind/coverage/precision fields and permits at most three entries. Standard and Forensic use the full entry; they have no artificial count target.

## 4. Lifecycle

### Before coding

1. Derive and lock `transfer_fidelity_profile` from project facts; keep it independent from governance and design intervention.
2. Expand `web-runtime-core-v1` and walk the approved reference, `visual_contract`, style-memory metrics, acceptance rules, mappings, fixtures, responsive rules, accessibility requirements, and platform constraints.
3. Declare every predicted material translation difference. Do not add entries for ordinary exact mappings merely to make the register look complete.
4. Bind each entry to current rule IDs and JSON Pointers, set a maximum acceptable score, name preserved invariants, plan evidence and relevant coverage IDs, and choose a compensation.
5. If the compensation would change P2 rather than preserve it, stop with `DEVIATION_APPROVAL_REQUIRED` or return upstream for a contract revision.

### During implementation

1. Implement the compensation as part of the mapped solution, not as an optional polish pass.
2. Measure the actual residual loss in the exact required viewport/state matrix.
3. Attach executor evidence IDs and set one frozen status:
   - `verified_within_budget` when the observed score is at or below the declared maximum and no semantic/identity loss exists;
   - `exceeds_budget` when the score is above the maximum;
   - `requires_reapproval` when semantics, identity, or an approved rule would materially change;
   - `blocked` when the loss cannot be measured or compensated reliably.
4. A `planned` entry is never ready for implementation review. Resolve it before freezing.

### At freeze

The complete policy and register are part of the immutable implementation subject and implementation-contract payload digest. Gate B may append reviewer evidence and review results, but must not rewrite the register being judged.

## 5. Gate B review

The current `frontend_reviewer_b` record carries `transfer_loss_results`, exactly one result for each current register entry. Each result binds reviewer evidence and independently records whether the declared residual loss is confirmed within budget, exceeds budget, or cannot be verified.

Compact and Standard require evidence appropriate to each registered loss. Forensic additionally requires each result's reviewer evidence to satisfy every `required_coverage_id` bound by that loss. Fidelity depth never changes the audit actor: Standard governance remains embedded and Strict governance remains independent.

Gate B must also search for undeclared material loss. Record it as an atomic issue with rule `P2-TRANSFER-LOSS-UNDECLARED` or the higher affected P0/P1/P2 rule; do not invent a register entry during the frozen audit.

- `PASS` or `PASS_WITH_NOTES` requires every entry to be `verified_within_budget`, every reviewer result to be `confirmed_within_budget`, every cited reviewer score to be at or below the frozen maximum, and no undeclared, semantic, or identity loss.
- `FAIL` is mandatory for an exceeded or unverifiable budget, an unresolved/planned entry, an undeclared material loss, false evidence binding, semantic/identity loss, or an unapproved deviation.
- A within-budget transfer loss is not automatically a note. Use `PASS_WITH_NOTES` only when an independent active P3/P4 issue remains.

## 6. Correction and presentation

On Gate B failure, preserve the frozen register and review result in history. Create a new implementation version, correct only the authorized issue set, recompute the relevant loss entries and evidence, then freeze again. Never edit the failed version in place.

The final approval card must summarize all declared losses, compensation strategies, observed/max scores, Gate B confirmation results, approved deviations, and residual risks. It must distinguish “verified within budget” from “pixel-identical”; user acceptance binds the exact implementation version and its frozen transfer-loss register.

## 7. Minimal examples

Legitimate loss: an approved editorial display face is unavailable for web embedding. The entry binds the typography rule, measures cap-height and line-break drift, budgets a small normalized loss, compensates with a licensed metric-compatible face plus size/leading adjustment, and cites screenshots and computed font metrics.

Not a legitimate loss: the developer replaces a defining asymmetric composition with a centered card grid because it is easier to code. That is an unapproved design deviation and likely identity loss, not responsive transfer loss.
