# Standard Visual Reference Prompt Compiler

Use this reference only after the upstream intent gate passes and `style_memory` is `confirmed`, persisted, and current. The style memory is the reusable style source of truth; this compiler instantiates it for one candidate and must not rediscover or silently reinterpret the style.

Apply [the pixel-only prompt protocol](pixel-prompt-protocol.md) before every generation. Contract data selects the visible decisions, but contract vocabulary does not belong in the prompt.

## Style-memory binding

Before visual-contract or prompt work:

1. resolve every ID in `style_memory.prompt_constraints.required_numeric_metric_ids` to a confirmed quantitative metric;
2. resolve every required semantic trait ID to its visible proxies, anti-proxies, evidence, and confidence;
3. copy fixed rules and hard avoids into enforceable visual-contract acceptance rules;
4. choose variable values only through `variation_engine.axes` and its combination policy;
5. preserve every family invariant and meet `adjacent_output_difference_minimum` when producing alternatives;
6. carry unsupported or weakly evidenced claims as uncertainty, never as invented percentages.

Never compile an `unsupported_claims` entry into the image prompt or visual contract unless `visual-intent-compiler` has resolved it into a confirmed metric or rule in a new style-memory version.

A required numeric prompt metric must have `generality: family_pattern` or `output_mandate`. A `sample_specific` measurement may guide comparison evidence but cannot silently become a reusable prompt constraint.

Every number in the prompt or proposed visual contract must trace to a style metric, an approved intent rule, a directly measured reference observation, or an explicitly labeled bounded implementation inference. Do not replace a confirmed range with a vague adjective. Do not promote a one-sample residue into a style invariant.

## Candidate-specific reference analysis

Inspect every supplied visual reference only to verify the selected style memory and resolve candidate-specific variables. Record:

- visual identity: micro-anchors, typography, focal color behavior, atmosphere, composition, material, and image treatment;
- stable commonality: repeated traits that become must-have visual rules;
- replaceable variables: position, crop, hue, surface tone, anchor type, text amount, mask, or defect that may change this run;
- anti-identity: traits whose presence would break the reference family;
- provenance: source, authority, rights status, retrieval date, direct observations, and separate inferences.

When a reference conflicts with the persisted style memory, stop for contract reconciliation unless the reference was explicitly supplied to replace or version that memory. Higher-priority contract rules win. Do not copy sample-specific signatures, dates, captions, logos, objects, characters, or exact text unless the user owns them and explicitly requires them.

## Visual-contract fields

Resolve these fields before writing a prompt:

1. visual identity, stable/variable/anti traits, signature element, and genericity test;
2. design intervention depth across its explicit dimensions;
3. canvas, focal point, reading path, negative space, focal cluster, grid, split, zones, alignment, edge clearance, crop, and content ownership;
4. typography roles, hierarchy, scale, weight, line height, tracking, language pairing, fallback, licensing, and hard avoids;
5. dominant/support/accent/semantic color roles, shares, contrast hierarchy, and material behavior;
6. primary anchor, metaphor, count, crop, scale, orientation, treatment, integration processes, asset requirements, and alt-text policy;
7. surface, reproduction process, grain, defects, reflectance, lighting, contrast, shadow, and global/local effects;
8. component purposes, content ownership, required states, responsive behavior, accessibility requirements, and decorative roles;
9. motion purpose, families, direct feedback, reveal, attention loops, transitions, timing, reduced-motion equivalent, and offscreen policy;
10. representative truthful states, responsive recomposition, feasibility, provenance, risks, fallbacks, and acceptance rules.

## Nine first-principles prompt fields

Answer internally in this order. Use explicit ranges from the bound metric IDs; use qualitative language only where the style memory marks measurement unavailable:

1. **Canvas:** exact frame, orientation, aspect ratio, surface, safe area, and viewing context.
2. **Attention geometry:** first focal point, negative-space share, focal-cluster share, location, balance, edge clearance, and split ratio.
3. **Image anchor:** one primary imageable subject or relationship, count, crop, scale, orientation, and visual owner.
4. **Anchor treatment:** one to three material or reproduction processes that integrate the anchor.
5. **Typography:** family count, hierarchy levels, alignment, reading order, case, line height, tracking, scale contrast, and anchor relationship.
6. **Color logic:** dominant, supporting, accent, and semantic roles with hues, approximate shares, and contrast hierarchy.
7. **Reproduction texture:** surface, process, grain scale, defect density, contrast, reflectance, and light behavior.
8. **Emotional temperature:** two or three precise feelings tied to visible causes.
9. **Hard avoids:** universal failures plus three to eight evidence-specific anti-traits.

Reduce complex source content to one central visual relationship rather than illustrating every idea. Keep exact in-image text short. Invent text only when the contract permits it, and use one short phrase consistent with the approved voice.

## Color engine

Resolve:

1. the dominant hue or neutral and its canvas share;
2. one or two support colors and their functions;
3. zero, one, or an evidence-required accent set;
4. exact accent hue, approximate hex reference, form, canvas share, and focal-cluster share;
5. whether the first contrast comes from value, hue, temperature, saturation, or simultaneous contrast;
6. how grain, absorption, halftone, fading, glow, transparency, or misregistration affects each role;
7. which color relationship is stable and which hue, placement, or proportion may vary.

Do not invent a high-chroma accent for a monochrome or subdued contract. Do not let texture or grading erase the intended accent hierarchy.

## Prompt shape

Write exactly four compact paragraphs:

1. canvas, base surface, negative space, and focal-cluster size/location;
2. subject metaphor, anchor type, and anchor treatment;
3. typography, color/accent strategy, and reproduction behavior;
4. emotional temperature, lighting/flatness, and hard avoids.

Write imageable prose, not a checklist. Include only pixel-producing instructions.

Never include reference labels or numbers, filenames, source names, style-memory/style-family names, project codenames, IDs, versions, governance terms, approval history, or explanations of provenance. Pass actual images through the tool's image-input mechanism and express only their required visible effects in text. Replace every named style with observable pixel properties.

After drafting, run `scripts/lint_pixel_prompt.py` with project-specific reference and style names supplied through repeated `--forbid` arguments. Generation is blocked until the report is valid.

## Universal hard avoids

- no more than three font families or arbitrary mixing of unrelated type personalities;
- no default typography without deliberate scale, weight, line-height, and tracking hierarchy;
- no stretched glyphs, clipped text, collisions, unreadable tracking, false vertical Chinese, or careless Chinese/Latin spacing;
- no inverted hierarchy where captions overpower essential titles or actions;
- no second primary focal subject unless the approved contract requires it;
- no decorative density added merely to fill negative space;
- no fake functionality, telemetry, browser chrome, code annotations, or implementation labels;
- no generic template look, unsupported stock polish, arbitrary 3D, gratuitous glow, or random geometry;
- no texture stack that muddies essential content;
- no extra accent colors that weaken the approved hierarchy;
- no copied protected marks, characters, key art, screenshots, proprietary fonts, or analysis-only assets.
