# Visual Measurement MVP Protocol

## Profile

Use method profile `visual-measurement-mvp-v1`. A later algorithm change that affects values requires a new profile ID; never compare values from different profiles as if they used one method.

## Bitmap method

1. Apply EXIF orientation.
2. Retain original dimensions and downsample a working copy to at most 512 pixels on its longest edge.
3. Record transparent-pixel share before compositing on the selected matte (white by default).
4. Infer the background proxy as the most frequent 5-bit RGB bucket among border pixels.
5. Count pixels within the declared RGB Euclidean tolerance as `background_like_share`.
6. Treat other sufficiently opaque pixels as the occupied proxy; report its union bounding box and edge clearance in normalized coordinates.
7. Quantize the composited working image to at most eight colors and report shares.
8. Report luminance p05/p50/p95 and mean RGB chroma.

This is deterministic geometric/color evidence, not segmentation. Do not call occupied share content importance or background-like share negative space.

## Frontend capture manifest

Capture the exact reviewed route, viewport, and state. Each manifest must contain:

- schema version, capture time, URL, viewport ID/width/height/device-pixel ratio;
- document client/scroll dimensions;
- visible measured elements with stable ID, tag, protected flag, rectangle, client/scroll sizes, text length, and computed typography.

The collector selects governed/data-marked elements and common content/control elements, caps the list, and records no full text. It does not test interactions or accessibility semantics.

## Frontend metrics

- horizontal document overflow: `scroll_width > client_width + 1`;
- text overflow: measured element scroll size exceeds client size by more than 1 pixel;
- font-family set and rounded half-pixel font-size tiers;
- min/median/max font size and line-height ratio;
- visible-box coverage through a fixed 50x50 viewport grid;
- union visible bounding box and normalized edge clearance;
- protected IDs missing from any captured viewport.

Normal vertical page scrolling is not overflow failure. Report vertical text clipping, not document height, as the runtime risk.

## Gate binding

Measurement is advisory until an approved contract binds all of:

- metric name;
- profile ID;
- source viewport/state or image;
- allowed range and tolerance;
- blocking versus informational role.

Reviewer inspection remains mandatory. A metric cannot prove semantic hierarchy, legibility in context, imagery quality, interaction success, reduced-motion equivalence, accessibility-tree correctness, or product truthfulness.

## Token discipline

Keep full colors, per-viewport detail, and artifact digests in the output file. Load only the compact summary unless a failing bound requires the exact metric detail.
