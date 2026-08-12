# Pixel-Only Prompt Protocol

The generation prompt is a rasterization instruction, not a workflow transcript. Include a fact only when changing it would predictably change visible pixels in the requested frame.

## Pixel relevance test

For every proposed phrase, ask: “If this phrase changed while every visible property stayed fixed, could the rendered image remain identical?” If yes, keep the phrase out of the prompt and retain it only in the contract, evidence, or tool attachment context.

## Include

- canvas, aspect ratio, crop, viewpoint, placement, scale, count, spacing, alignment, and reading order;
- visible subjects, shapes, text that must appear, typography properties, colors, contrast, surface, texture, lighting, and material behavior;
- visible state, hierarchy, density, edge clearance, and explicitly visible defects or exclusions;
- concise negative constraints describing an unwanted visible result.

## Exclude

- reference numbers, filenames, paths, URLs, attachment labels, source names, provenance, retrieval notes, and rights commentary;
- style-memory names, style-family names, project codenames, IDs, versions, digests, metric IDs, trait IDs, contract fields, and registry terminology;
- workflow language such as Visual Product Contract, Gate A/B, governance profile, P0–P4, approval state, reviewer, evidence, audit, or handoff;
- explanations such as “based on,” “inspired by,” “according to the approved reference,” or why a choice was made;
- model/tool instructions, validation steps, implementation details, frontend behavior that cannot appear in the single frame, and repeated restatements;
- broad style labels when their visible meaning can be stated directly. Replace a named style with its observable geometry, palette, typography, material, and density.

References still travel through the image tool's image-input mechanism. Do not mention them inside the text prompt. Their semantic role and provenance remain in structured workflow records.

## Compression

Use one clause per visible decision and state each decision once. Prefer concrete nouns, spatial relations, measurements, and visible adjectives. Remove introductions, headings, justifications, examples, and synonymous restatements.

For the governed four-paragraph prompt, keep the complete prompt at or below 1,600 Unicode characters unless exact required in-image copy alone makes that impossible. A justified exception must be recorded outside the prompt.

## Preflight

Before generation:

1. build a forbidden-term list from active reference labels, filenames, source names, style-memory display name/ID, contract ID, and workflow identifiers;
2. run `scripts/lint_pixel_prompt.py <prompt.txt> --forbid <term>` for each project-specific label;
3. remove every metadata hit rather than paraphrasing it;
4. pass the prompt to the image tool only after the linter returns `valid: true`.
