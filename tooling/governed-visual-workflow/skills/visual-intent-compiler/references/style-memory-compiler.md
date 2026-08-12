# Quantified Style Memory Compiler

Compile a reusable style system together with product intent. Treat this as evidence-backed design memory, not a mood-board summary and not a new installed skill by default.

## Precision benchmark

Use `gc-minimal-zine-poster` as a structural precision benchmark, never as the default aesthetic. Its useful pattern is: fixed family rules, variable recipes, sample residue, numeric image-space constraints, prompt compilation, and an embedded quality gate. Its published system includes a 3:5 paper canvas, 70%-90% negative space, one small anchor, restrained typography, one chromatic anchor, and bounded print defects.

Reach comparable specificity for the user's actual references. Do not import its zine values when the evidence points elsewhere.

## Compilation sequence

1. Inspect every usable reference at actual size. Record dimensions, ratio, visible regions, text, marks, rights, and source role.
2. Separate direct observations from interpretation. A filename, style label, or remembered example is not measurement evidence.
3. Extract repeated traits into `fixed_rules`; place supported alternatives in `variable_rules`; put family-breaking traits in `anti_rules`; isolate sample-only words, subjects, dates, brands, and exact compositions in `sample_residue`; retain requested or inferred values that current evidence cannot support in `unsupported_claims`.
4. Measure every reliable image-space dimension. Use normalized or percentage units when the output size may vary.
5. Give every metric a target range, tolerance, basis, precision class, generality, measurement method, evidence IDs, support count, confidence, applicability, and maturity status.
6. Translate non-numeric identity or emotion into semantic traits with visible proxies and anti-proxies.
7. Build variation axes that change real visual grammar rather than moving the same ingredients.
8. Compile prompt constraints from metric and semantic IDs; never rely on a style name alone.
9. Compile embedded quality checks that inspect the actual artifact and cite the same metric or rule IDs.
10. Present the quantified memory with the intent summary. Lock it only after user confirmation.
11. Persist the exact confirmed JSON and record its locator before returning `INTENT_READY`.

## Measurement domains

- **Canvas:** aspect ratio, orientation, safe-area share, edge clearance.
- **Composition:** negative-space share, focal-cluster share, anchor bounding box, normalized x/y center, split ratio, balance.
- **Density:** element count, text-block count, occupied area, decorative-mark count per area.
- **Typography:** family count, hierarchy count, type-to-canvas scale, line length, line height, tracking, weight range.
- **Color:** role shares, hue range, chroma, luminance, contrast ratio, accent share.
- **Imagery:** count, area share, crop, preservation level, orientation, overlap.
- **Material:** grain scale, defect density, halftone size, reflectance, blur, shadow, contrast.
- **Decoration:** count, line width, area share, permitted zones, information role.
- **Motion:** duration, delay, concurrency, travel distance, repetition, reduced-motion equivalent.
- **Responsive:** protected elements, reflow thresholds, permissible scale change, hierarchy preservation.
- **Accessibility:** minimum contrast, minimum readable size, focus visibility, non-color cues.

## Range rules

- Use exact values only for verified invariants such as an explicitly required ratio or a locked brand token.
- Use ranges for observed family behavior. Do not turn one sample into a collection-wide range.
- Set `support_count` to the number of independent sources supporting the metric. A direct user mandate counts as one authoritative source, not a fabricated collection.
- Use `generality: sample_specific` for a measured property of one reference, `family_pattern` only with at least two independent supporting sources, and `output_mandate` for a user/project/delegated future-output target.
- Distinguish `basis: direct_measurement` from `user_mandate`. A user may define an exact future target, but that does not turn a low-resolution reference estimate into an exact measurement.
- Use `precision_class: exact` only for verified tokens, dimensions, ratios, or explicit mandates; otherwise use `bounded` or `approximate` with a defensible tolerance.
- Set confidence from evidence quality and consistency. High authority does not make an unmeasured visual estimate precise.
- Record a limitation when occlusion, crop, compression, missing files, or small sample size weakens measurement.
- Never claim lower/upper precision beyond the inspection method. Round approximate canvas percentages to defensible increments.
- Mark unsupported claims as blocking when downstream output depends on them. Nonblocking unsupported claims may remain in memory only when prompt constraints exclude them.
- Confirmed numeric metrics and semantic traits require confidence of at least `0.5`; this is a workflow acceptance floor, not a claim of statistical certainty.

## Integrity checks

Before confirmation and again after loading a persisted memory:

- require `minimum <= nominal <= maximum` for every populated three-point target and reject inverted or mutually inconsistent bounds;
- verify every metric, trait, rule, variation axis, and prompt constraint evidence ID resolves to a recorded source or artifact;
- verify `support_count` does not exceed the number of independently identified supporting sources;
- verify every required prompt metric/trait ID resolves to exactly one current confirmed item;
- detect contradictory occupied-area claims, color shares, count budgets, or breakpoint ranges instead of silently normalizing them;
- reject a family invariant supported only by sample residue unless the user explicitly converts it into a future-output mandate.

## Persistence and reuse

Use `visual-style-registry/scripts/style_registry.py` for every cross-project or project-scoped persisted memory. Let its root resolution use explicit `--root`, then `CODEX_STYLE_REGISTRY`, then `~/.codex/style-memory`. Do not hand-write a fallback file outside the index.

Search compact metadata before recompiling a style that the user names or recalls. Return at most three candidates; a score is retrieval relevance, not approval. Load a full record only after the user selects an exact `(style_id, version)`, then compare applicability, exclusions, evidence limitations, rights, delivery behavior, and P0-P2 constraints against the new brief.

On load, compare the persisted semantic and document digests with the registry index and compare the exact version with the contract copy. A mismatch sets `storage.sync_status: conflict` and blocks downstream use until resolved. Never silently merge two style versions. Any semantic change requires a new semantic version; usage and storage metadata may change without redefining the style.

After confirmation and registration, record exactly one `selected` event using `style-select:<contract-id>:<style-id>@<version>`. The Registry increments `reuse.use_count` idempotently. Whoever controls Gate A records one `reference-pass` event tied to that selection after `PASS` or `PASS_WITH_NOTES`; one selection can count at most one successful use. When successful uses reach `offer_after_successful_uses`, the Registry sets `promotion_status: offer_due`. During the next intent clarification, ask once whether to package the memory as a standalone Skill. Record `declined` to avoid repeated offers; create a Skill only after explicit authorization.

## Sufficiency

A confirmed style memory requires at least one fixed rule, one anti-rule, one quantitative metric, one semantic trait, one variation axis, one prompt constraint set, and one actual-artifact quality check. Every confirmed metric and semantic trait needs evidence. If references are too weak for a claimed style family, request more evidence or keep the affected item provisional or unsupported; never invent percentage ranges to make the database look complete and never delete the unsupported claim merely to pass the stage profile.
