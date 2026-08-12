---
name: visual-evidence-measurer
description: Produce compact deterministic measurement evidence from a bitmap or one or more captured frontend viewport manifests, covering color shares, luminance, background-like area, occupied bounds, edge clearance, font families and size tiers, text/page overflow, visible-box coverage, and protected-element continuity. Use when Style Memory ranges need measured support, Gate A needs objective bitmap evidence, or Gate B needs runtime typography and breakpoint evidence. Do not perform OCR, infer semantic whitespace, judge aesthetics, replace actual visual inspection, or fail a gate unless the approved contract explicitly binds a measured metric and tolerance.
---

# Visual Evidence Measurer

Measure a deliberately small set of reproducible properties and keep detailed evidence on disk instead of in the prompt.

## Required reference

Read [references/measurement-protocol.md](references/measurement-protocol.md). Use `scripts/measure_visual.py`; use `scripts/collect_frontend_metrics.js` inside each reviewed browser viewport to produce frontend manifests.

## Modes

### Bitmap

```powershell
python -X utf8 scripts/measure_visual.py image --input candidate.png --output candidate.measurement.json
```

Measure canvas, quantized color shares, transparency, luminance distribution, mean chroma, border-derived background color, background-like share, non-background occupied bounds, and normalized edge clearance.

Call the result `background_like_share`, never semantic negative space. A background-colored empty region and a background-colored meaningful object are indistinguishable to this MVP.

### Frontend manifests

At every required viewport/state, run the collector in the actual reviewed runtime, save its returned JSON, then analyze all manifests together:

```powershell
python -X utf8 scripts/measure_visual.py frontend --manifest desktop.json --manifest mobile.json --output runtime.measurement.json
```

Measure document horizontal overflow, text-box overflow, font families, font-size tiers, line-height ratios, visible-box coverage, edge clearance, and protected-element presence across viewports.

## Evidence use

- Store the full measurement JSON as an evidence artifact with its SHA-256 digest.
- Pass only `compact_summary`, relevant metric IDs, and the artifact locator into model context.
- Cite the measurement alongside actual-pixel/runtime inspection; never substitute it for Gate A/B reviewer evidence.
- Fail a governed check only when the contract names the exact metric, method profile `visual-measurement-mvp-v1`, threshold, and tolerance.
- Treat missing OCR, semantic whitespace, perceptual salience, focus quality, motion quality, and screen-reader behavior as explicit limitations.

## Handoff

Return `VISUAL_MEASUREMENT_READY` with the output locator, measurement digest, compact summary, and limitations, or `VISUAL_MEASUREMENT_BLOCKED` with an input/manifest error. Do not edit the source image, runtime, contract, or Gate result.
