#!/usr/bin/env python3
"""Measure deterministic bitmap or captured frontend visual evidence."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import statistics
import sys
import tempfile
from collections import Counter
from pathlib import Path
from typing import Any


PROFILE = "visual-measurement-mvp-v1"
SCHEMA_VERSION = "visual-measurement-1.0.0"


class MeasurementError(RuntimeError):
    pass


def canonical_bytes(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")


def object_digest(value: Any) -> str:
    return "sha256:" + hashlib.sha256(canonical_bytes(value)).hexdigest()


def file_digest(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(block)
    return "sha256:" + hasher.hexdigest()


def atomic_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, temp_name = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(handle, "w", encoding="utf-8", newline="\n") as stream:
            json.dump(value, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def percentile(sorted_values: list[float], fraction: float) -> float:
    if not sorted_values:
        return 0.0
    position = (len(sorted_values) - 1) * fraction
    lower = math.floor(position)
    upper = math.ceil(position)
    if lower == upper:
        return sorted_values[lower]
    return sorted_values[lower] * (upper - position) + sorted_values[upper] * (position - lower)


def rounded(value: float, digits: int = 4) -> float:
    return round(float(value), digits)


def measure_image(path: Path, max_dimension: int, tolerance: float, colors: int, matte: tuple[int, int, int]) -> dict[str, Any]:
    try:
        from PIL import Image, ImageOps
    except ImportError as exc:
        raise MeasurementError("Pillow is required for bitmap measurement: python -m pip install Pillow") from exc
    try:
        with Image.open(path) as opened:
            image = ImageOps.exif_transpose(opened).convert("RGBA")
    except Exception as exc:
        raise MeasurementError(f"Cannot decode bitmap {path}: {exc}") from exc

    original_width, original_height = image.size
    if original_width < 1 or original_height < 1:
        raise MeasurementError("Bitmap has invalid dimensions")
    work = image.copy()
    work.thumbnail((max_dimension, max_dimension), Image.Resampling.LANCZOS)
    width, height = work.size
    total = width * height
    alpha = work.getchannel("A")
    alpha_values = list(alpha.getdata())
    transparent_share = sum(value < 250 for value in alpha_values) / total
    matte_image = Image.new("RGBA", work.size, (*matte, 255))
    rgb = Image.alpha_composite(matte_image, work).convert("RGB")
    pixels = list(rgb.getdata())

    border: list[tuple[int, int, int]] = []
    pixel_access = rgb.load()
    for x in range(width):
        border.append(pixel_access[x, 0])
        if height > 1:
            border.append(pixel_access[x, height - 1])
    for y in range(1, max(1, height - 1)):
        border.append(pixel_access[0, y])
        if width > 1:
            border.append(pixel_access[width - 1, y])

    def bucket(pixel: tuple[int, int, int]) -> tuple[int, int, int]:
        return tuple(min(255, (channel // 8) * 8 + 4) for channel in pixel)  # type: ignore[return-value]

    background = Counter(bucket(pixel) for pixel in border).most_common(1)[0][0]
    tolerance_sq = tolerance * tolerance
    background_mask: list[bool] = []
    foreground_points: list[tuple[int, int]] = []
    luminance: list[float] = []
    chroma_sum = 0.0
    for index, (red, green, blue) in enumerate(pixels):
        distance_sq = (red - background[0]) ** 2 + (green - background[1]) ** 2 + (blue - background[2]) ** 2
        is_background = distance_sq <= tolerance_sq
        background_mask.append(is_background)
        if not is_background and alpha_values[index] > 10:
            foreground_points.append((index % width, index // width))
        luminance.append((0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255.0)
        chroma_sum += (max(red, green, blue) - min(red, green, blue)) / 255.0

    if foreground_points:
        xs = [point[0] for point in foreground_points]
        ys = [point[1] for point in foreground_points]
        left, top, right, bottom = min(xs), min(ys), max(xs) + 1, max(ys) + 1
        occupied_bbox = {
            "x_min": rounded(left / width),
            "y_min": rounded(top / height),
            "x_max": rounded(right / width),
            "y_max": rounded(bottom / height),
        }
        edge_clearance = {
            "left": rounded(left / width),
            "right": rounded((width - right) / width),
            "top": rounded(top / height),
            "bottom": rounded((height - bottom) / height),
        }
    else:
        occupied_bbox = None
        edge_clearance = None

    quantized = rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT)
    palette = quantized.getpalette() or []
    color_counts = sorted(quantized.getcolors(maxcolors=total) or [], reverse=True)
    distribution = []
    for count, palette_index in color_counts:
        offset = palette_index * 3
        color = tuple(palette[offset: offset + 3])
        distribution.append({"hex": "#%02x%02x%02x" % color, "share": rounded(count / total)})
    luminance.sort()
    metrics = {
        "canvas": {
            "width_px": original_width,
            "height_px": original_height,
            "aspect_ratio": rounded(original_width / original_height, 6),
            "working_width_px": width,
            "working_height_px": height,
        },
        "transparency_share": rounded(transparent_share),
        "matte_rgb": list(matte),
        "border_background_rgb": list(background),
        "background_tolerance_rgb_euclidean": tolerance,
        "background_like_share": rounded(sum(background_mask) / total),
        "occupied_proxy_share": rounded(len(foreground_points) / total),
        "occupied_proxy_bbox_normalized": occupied_bbox,
        "edge_clearance_normalized": edge_clearance,
        "quantized_color_distribution": distribution,
        "luminance": {
            "p05": rounded(percentile(luminance, 0.05)),
            "median": rounded(percentile(luminance, 0.5)),
            "p95": rounded(percentile(luminance, 0.95)),
            "p95_minus_p05": rounded(percentile(luminance, 0.95) - percentile(luminance, 0.05)),
        },
        "mean_rgb_chroma": rounded(chroma_sum / total),
    }
    source = {"locator": str(path.resolve()), "content_digest": file_digest(path)}
    compact = {
        "canvas": f"{original_width}x{original_height}",
        "background_like_share": metrics["background_like_share"],
        "occupied_proxy_share": metrics["occupied_proxy_share"],
        "edge_clearance_normalized": edge_clearance,
        "top_colors": distribution[:4],
        "luminance_span_p05_p95": metrics["luminance"]["p95_minus_p05"],
    }
    result = {
        "status": "VISUAL_MEASUREMENT_READY",
        "schema_version": SCHEMA_VERSION,
        "measurement_profile": PROFILE,
        "kind": "bitmap",
        "source_artifacts": [source],
        "metrics": metrics,
        "compact_summary": compact,
        "limitations": [
            "background_like_share is a border-color similarity proxy, not semantic negative space",
            "occupied_proxy is color distance, not object or salience segmentation",
            "no OCR, typography recognition, focus-quality, or semantic hierarchy measurement",
            f"analysis uses a downsampled working image capped at {max_dimension}px",
        ],
    }
    result["measurement_digest"] = object_digest(result)
    return result


def number(value: Any, field: str) -> float:
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        raise MeasurementError(f"Manifest field {field} must be numeric")
    return float(value)


def analyze_manifest(path: Path) -> tuple[dict[str, Any], dict[str, Any]]:
    try:
        manifest = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise MeasurementError(f"Cannot read frontend manifest {path}: {exc}") from exc
    if not isinstance(manifest, dict) or manifest.get("schema_version") != "frontend-capture-1.0.0":
        raise MeasurementError(f"Unsupported frontend manifest: {path}")
    viewport = manifest.get("viewport")
    document = manifest.get("document")
    elements = manifest.get("elements")
    if not isinstance(viewport, dict) or not isinstance(document, dict) or not isinstance(elements, list):
        raise MeasurementError(f"Manifest missing viewport, document, or elements: {path}")
    viewport_id = str(viewport.get("id") or "")
    state_id = str(viewport.get("state_id") or "default")
    width = number(viewport.get("width"), "viewport.width")
    height = number(viewport.get("height"), "viewport.height")
    if not viewport_id or width <= 0 or height <= 0:
        raise MeasurementError(f"Manifest has invalid viewport: {path}")
    client_width = number(document.get("client_width"), "document.client_width")
    scroll_width = number(document.get("scroll_width"), "document.scroll_width")

    grid_size = 50
    covered: set[tuple[int, int]] = set()
    visible_bounds: list[tuple[float, float, float, float]] = []
    font_families: set[str] = set()
    font_sizes: list[float] = []
    line_ratios: list[float] = []
    text_overflow_ids: list[str] = []
    horizontal_outside_ids: list[str] = []
    protected_ids: set[str] = set()
    unstable_protected_count = 0

    for index, element in enumerate(elements):
        if not isinstance(element, dict):
            raise MeasurementError(f"elements[{index}] must be an object in {path}")
        element_id = str(element.get("id") or f"element:{index + 1}")
        rect = element.get("rect") or {}
        x = number(rect.get("x"), f"elements[{index}].rect.x")
        y = number(rect.get("y"), f"elements[{index}].rect.y")
        rect_width = number(rect.get("width"), f"elements[{index}].rect.width")
        rect_height = number(rect.get("height"), f"elements[{index}].rect.height")
        if rect_width <= 0 or rect_height <= 0:
            continue
        x1, y1 = max(0.0, x), max(0.0, y)
        x2, y2 = min(width, x + rect_width), min(height, y + rect_height)
        if x2 > x1 and y2 > y1:
            visible_bounds.append((x1, y1, x2, y2))
            gx1 = max(0, min(grid_size - 1, int(x1 / width * grid_size)))
            gy1 = max(0, min(grid_size - 1, int(y1 / height * grid_size)))
            gx2 = max(0, min(grid_size - 1, int(math.ceil(x2 / width * grid_size) - 1)))
            gy2 = max(0, min(grid_size - 1, int(math.ceil(y2 / height * grid_size) - 1)))
            for gx in range(gx1, gx2 + 1):
                for gy in range(gy1, gy2 + 1):
                    covered.add((gx, gy))
        if x < -1 or x + rect_width > width + 1:
            horizontal_outside_ids.append(element_id)
        client_w = number(element.get("client_width", 0), f"elements[{index}].client_width")
        client_h = number(element.get("client_height", 0), f"elements[{index}].client_height")
        scroll_w = number(element.get("scroll_width", 0), f"elements[{index}].scroll_width")
        scroll_h = number(element.get("scroll_height", 0), f"elements[{index}].scroll_height")
        if int(element.get("text_length") or 0) > 0 and (scroll_w > client_w + 1 or scroll_h > client_h + 1):
            text_overflow_ids.append(element_id)
        styles = element.get("styles") or {}
        if int(element.get("text_length") or 0) > 0:
            family = str(styles.get("font_family") or "").strip()
            if family:
                font_families.add(family)
            size = styles.get("font_size_px")
            if isinstance(size, (int, float)) and not isinstance(size, bool) and size > 0:
                font_sizes.append(float(size))
                line_height = styles.get("line_height_px")
                if isinstance(line_height, (int, float)) and not isinstance(line_height, bool) and line_height > 0:
                    line_ratios.append(float(line_height) / float(size))
        if element.get("protected") is True:
            if element.get("stable_id") is True:
                protected_ids.add(element_id)
            else:
                unstable_protected_count += 1

    if visible_bounds:
        left = min(item[0] for item in visible_bounds)
        top = min(item[1] for item in visible_bounds)
        right = max(item[2] for item in visible_bounds)
        bottom = max(item[3] for item in visible_bounds)
        bbox = {"x_min": rounded(left / width), "y_min": rounded(top / height), "x_max": rounded(right / width), "y_max": rounded(bottom / height)}
        clearance = {"left": rounded(left / width), "right": rounded((width - right) / width), "top": rounded(top / height), "bottom": rounded((height - bottom) / height)}
    else:
        bbox = None
        clearance = None
    font_sizes.sort()
    line_ratios.sort()
    tiers = sorted({round(value * 2) / 2 for value in font_sizes})
    metrics = {
        "viewport_id": viewport_id,
        "state_id": state_id,
        "viewport": {"width_px": width, "height_px": height, "device_pixel_ratio": viewport.get("device_pixel_ratio")},
        "document_horizontal_overflow": scroll_width > client_width + 1,
        "document_widths": {"client_px": client_width, "scroll_px": scroll_width},
        "horizontal_outside_element_ids": sorted(set(horizontal_outside_ids)),
        "text_overflow_element_ids": sorted(set(text_overflow_ids)),
        "visible_box_grid_coverage_share": rounded(len(covered) / (grid_size * grid_size)),
        "visible_box_bbox_normalized": bbox,
        "edge_clearance_normalized": clearance,
        "typography": {
            "font_families": sorted(font_families),
            "font_family_count": len(font_families),
            "font_size_tiers_px": tiers,
            "font_size_tier_count": len(tiers),
            "font_size_min_px": rounded(font_sizes[0]) if font_sizes else None,
            "font_size_median_px": rounded(statistics.median(font_sizes)) if font_sizes else None,
            "font_size_max_px": rounded(font_sizes[-1]) if font_sizes else None,
            "line_height_ratio_min": rounded(line_ratios[0]) if line_ratios else None,
            "line_height_ratio_median": rounded(statistics.median(line_ratios)) if line_ratios else None,
            "line_height_ratio_max": rounded(line_ratios[-1]) if line_ratios else None,
        },
        "protected_element_ids": sorted(protected_ids),
        "unstable_protected_element_count": unstable_protected_count,
        "measured_element_count": len(elements),
        "collector_truncated": bool((manifest.get("collector") or {}).get("truncated")),
    }
    source = {
        "locator": str(path.resolve()),
        "content_digest": file_digest(path),
        "viewport_id": viewport_id,
        "state_id": state_id,
        "captured_at": manifest.get("captured_at"),
        "url": manifest.get("url"),
    }
    return metrics, source


def measure_frontend(paths: list[Path]) -> dict[str, Any]:
    if not paths:
        raise MeasurementError("At least one --manifest is required")
    per_viewport = []
    sources = []
    keys: set[tuple[str, str]] = set()
    for path in paths:
        metrics, source = analyze_manifest(path)
        key = (metrics["viewport_id"], metrics["state_id"])
        if key in keys:
            raise MeasurementError(f"Duplicate viewport/state manifest: {key[0]} / {key[1]}")
        keys.add(key)
        per_viewport.append(metrics)
        sources.append(source)
    per_viewport.sort(key=lambda item: (item["viewport_id"], item["state_id"]))
    sources.sort(key=lambda item: (item["viewport_id"], item["state_id"]))
    all_protected = set().union(*(set(item["protected_element_ids"]) for item in per_viewport))
    missing = {
        f"{item['viewport_id']}::{item['state_id']}": sorted(all_protected - set(item["protected_element_ids"]))
        for item in per_viewport
        if all_protected - set(item["protected_element_ids"])
    }
    cross = {
        "viewport_state_count": len(per_viewport),
        "document_horizontal_overflow_viewports": [f"{item['viewport_id']}::{item['state_id']}" for item in per_viewport if item["document_horizontal_overflow"]],
        "text_overflow_total": sum(len(item["text_overflow_element_ids"]) for item in per_viewport),
        "horizontal_outside_total": sum(len(item["horizontal_outside_element_ids"]) for item in per_viewport),
        "protected_ids_union": sorted(all_protected),
        "protected_missing_by_viewport_state": missing,
        "font_size_tier_count_range": [
            min(item["typography"]["font_size_tier_count"] for item in per_viewport),
            max(item["typography"]["font_size_tier_count"] for item in per_viewport),
        ],
    }
    compact = {
        "viewport_state_count": len(per_viewport),
        "horizontal_overflow_viewports": cross["document_horizontal_overflow_viewports"],
        "text_overflow_total": cross["text_overflow_total"],
        "protected_missing_by_viewport_state": missing,
        "viewports": [
            {
                "id": f"{item['viewport_id']}::{item['state_id']}",
                "font_families": item["typography"]["font_family_count"],
                "font_size_tiers": item["typography"]["font_size_tier_count"],
                "visible_box_coverage": item["visible_box_grid_coverage_share"],
                "edge_clearance": item["edge_clearance_normalized"],
            }
            for item in per_viewport
        ],
    }
    result = {
        "status": "VISUAL_MEASUREMENT_READY",
        "schema_version": SCHEMA_VERSION,
        "measurement_profile": PROFILE,
        "kind": "frontend_runtime",
        "source_artifacts": sources,
        "metrics": {"per_viewport_state": per_viewport, "cross_viewport": cross},
        "compact_summary": compact,
        "limitations": [
            "collector measures DOM boxes and computed typography, not semantic hierarchy or legibility quality",
            "normal vertical document scrolling is not treated as overflow",
            "protected-element continuity requires stable data-visual-id or element IDs",
            "no interaction, accessibility-tree, reduced-motion, or screen-reader verification",
            "visible-box coverage is a fixed 50x50 grid approximation",
        ],
    }
    result["measurement_digest"] = object_digest(result)
    return result


def parse_matte(value: str) -> tuple[int, int, int]:
    match = value.strip().lstrip("#")
    if not re_full_hex(match):
        raise MeasurementError("--matte must be a six-digit RGB hex value")
    return tuple(int(match[index:index + 2], 16) for index in (0, 2, 4))  # type: ignore[return-value]


def re_full_hex(value: str) -> bool:
    return len(value) == 6 and all(character in "0123456789abcdefABCDEF" for character in value)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="mode", required=True)
    image = sub.add_parser("image")
    image.add_argument("--input", required=True)
    image.add_argument("--output")
    image.add_argument("--max-dimension", type=int, default=512)
    image.add_argument("--background-tolerance", type=float, default=24.0)
    image.add_argument("--colors", type=int, default=8)
    image.add_argument("--matte", default="#ffffff")
    frontend = sub.add_parser("frontend")
    frontend.add_argument("--manifest", action="append", required=True)
    frontend.add_argument("--output")
    args = parser.parse_args(argv)
    try:
        if args.mode == "image":
            if not 32 <= args.max_dimension <= 4096:
                raise MeasurementError("--max-dimension must be between 32 and 4096")
            if not 1 <= args.colors <= 16:
                raise MeasurementError("--colors must be between 1 and 16")
            if not 0 <= args.background_tolerance <= 441.7:
                raise MeasurementError("--background-tolerance must be in [0, 441.7]")
            result = measure_image(Path(args.input).expanduser().resolve(), args.max_dimension, args.background_tolerance, args.colors, parse_matte(args.matte))
        else:
            result = measure_frontend([Path(item).expanduser().resolve() for item in args.manifest])
        if args.output:
            output = Path(args.output).expanduser().resolve()
            atomic_json(output, result)
            result["output_locator"] = str(output)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except MeasurementError as exc:
        print(json.dumps({"status": "VISUAL_MEASUREMENT_BLOCKED", "error": str(exc)}, ensure_ascii=False, indent=2), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
