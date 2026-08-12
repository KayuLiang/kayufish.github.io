# ImageGen pixel-only override

The installed system `imagegen` Skill has one project-specific behavioral extension:

- send only facts that can change visible pixels to the image model;
- pass source images through image inputs, without naming reference numbers or files in prompt text;
- keep style names, source/provenance data, project and contract IDs, workflow terminology, rationales, and approval history outside the prompt;
- translate useful style evidence into observable composition, geometry, palette, typography, material, light, texture, and density;
- state each visible decision once and reproduce the exact prompt to the user only on request.

The canonical detailed protocol and deterministic linter are versioned under `skills/visual-reference-generator/`.
