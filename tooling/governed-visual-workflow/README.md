# Governed Visual Workflow snapshot

Version: `0.2.0`

This directory is the Git-tracked source snapshot of the personal Codex Skills used for the LayoutLab visual workflow. The installed copies live under `$CODEX_HOME/skills`; update this snapshot whenever those installed Skills change, validate each Skill with `skill-creator/scripts/quick_validate.py`, and commit both the workflow snapshot and any project contract changes together.

The workflow routes requests before loading governance:

- direct frontend implementation;
- reference-first governed implementation;
- analysis only;
- final static visual generation.

Image prompts follow the pixel-only rule: source images are passed as image inputs, while reference labels, style names, IDs, provenance, and workflow vocabulary stay outside the model prompt.

This snapshot excludes runtime caches and Python bytecode. It does not replace the installed copies automatically.

The bundled system ImageGen Skill itself is not vendored. Its local pixel-only extension is recorded under `system-overrides/`, while the canonical protocol and linter live in `skills/visual-reference-generator/`.
