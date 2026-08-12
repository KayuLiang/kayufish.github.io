import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw


SCRIPT = Path(__file__).with_name("measure_visual.py")


def element(element_id, x, y, width, height, *, text=10, protected=False, stable=True, client_width=None, scroll_width=None):
    return {
        "id": element_id,
        "stable_id": stable,
        "tag": "p",
        "protected": protected,
        "text_length": text,
        "rect": {"x": x, "y": y, "width": width, "height": height},
        "client_width": width if client_width is None else client_width,
        "client_height": height,
        "scroll_width": width if scroll_width is None else scroll_width,
        "scroll_height": height,
        "styles": {
            "font_family": "Inter, sans-serif",
            "font_size_px": 16,
            "line_height_px": 24,
            "font_weight": "400",
            "letter_spacing_px": 0,
            "text_align": "left",
            "display": "block",
            "visibility": "visible",
        },
    }


def manifest(viewport_id="desktop", width=1000, height=800, elements=None, scroll_width=None):
    return {
        "schema_version": "frontend-capture-1.0.0",
        "captured_at": "2026-08-11T00:00:00Z",
        "url": "https://example.test/page",
        "viewport": {"id": viewport_id, "state_id": "default", "width": width, "height": height, "device_pixel_ratio": 1},
        "document": {"client_width": width, "client_height": height, "scroll_width": width if scroll_width is None else scroll_width, "scroll_height": height * 2},
        "elements": elements or [],
        "collector": {"profile": "visual-measurement-mvp-v1", "truncated": False},
    }


class MeasurementTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)

    def tearDown(self):
        self.temp.cleanup()

    def cli(self, *args, expected=0):
        proc = subprocess.run([sys.executable, "-X", "utf8", str(SCRIPT), *args], text=True, encoding="utf-8", capture_output=True)
        self.assertEqual(expected, proc.returncode, proc.stdout + proc.stderr)
        return json.loads(proc.stdout if proc.stdout.strip() else proc.stderr)

    def write_manifest(self, value, name):
        path = self.root / name
        path.write_text(json.dumps(value), encoding="utf-8")
        return path

    def test_bitmap_background_and_bbox_metrics(self):
        path = self.root / "poster.png"
        image = Image.new("RGB", (100, 100), "white")
        ImageDraw.Draw(image).rectangle((20, 20, 79, 79), fill="black")
        image.save(path)
        result = self.cli("image", "--input", str(path))
        self.assertEqual("VISUAL_MEASUREMENT_READY", result["status"])
        self.assertEqual("bitmap", result["kind"])
        self.assertAlmostEqual(0.64, result["metrics"]["background_like_share"], places=2)
        bbox = result["metrics"]["occupied_proxy_bbox_normalized"]
        self.assertEqual({"x_min": 0.2, "y_min": 0.2, "x_max": 0.8, "y_max": 0.8}, bbox)
        self.assertIn("background_like_share", result["compact_summary"])

    def test_bitmap_transparency_and_output_file(self):
        path = self.root / "transparent.png"
        image = Image.new("RGBA", (50, 50), (0, 0, 0, 0))
        ImageDraw.Draw(image).rectangle((10, 10, 39, 39), fill=(255, 0, 0, 255))
        image.save(path)
        output = self.root / "measurement.json"
        result = self.cli("image", "--input", str(path), "--output", str(output))
        self.assertTrue(output.exists())
        self.assertGreater(result["metrics"]["transparency_share"], 0.5)
        stored = json.loads(output.read_text(encoding="utf-8"))
        self.assertEqual(result["measurement_digest"], stored["measurement_digest"])

    def test_bitmap_measurement_is_deterministic(self):
        path = self.root / "solid.png"
        Image.new("RGB", (40, 30), "#336699").save(path)
        first = self.cli("image", "--input", str(path))
        second = self.cli("image", "--input", str(path))
        self.assertEqual(first["measurement_digest"], second["measurement_digest"])

    def test_frontend_typography_and_overflow(self):
        item = element("body-copy", 20, 20, 300, 40, client_width=300, scroll_width=360)
        path = self.write_manifest(manifest(elements=[item], scroll_width=1100), "desktop.json")
        result = self.cli("frontend", "--manifest", str(path))
        metrics = result["metrics"]["per_viewport_state"][0]
        self.assertTrue(metrics["document_horizontal_overflow"])
        self.assertEqual(["body-copy"], metrics["text_overflow_element_ids"])
        self.assertEqual(1, metrics["typography"]["font_family_count"])
        self.assertEqual(1, metrics["typography"]["font_size_tier_count"])

    def test_multi_viewport_protected_continuity(self):
        desktop = self.write_manifest(
            manifest("desktop", 1000, 800, [element("brand", 20, 20, 100, 40, protected=True)]),
            "desktop.json",
        )
        mobile = self.write_manifest(
            manifest("mobile", 320, 700, [element("body", 16, 80, 280, 100)], scroll_width=320),
            "mobile.json",
        )
        result = self.cli("frontend", "--manifest", str(desktop), "--manifest", str(mobile))
        missing = result["metrics"]["cross_viewport"]["protected_missing_by_viewport_state"]
        self.assertEqual(["brand"], missing["mobile::default"])
        self.assertEqual(2, result["compact_summary"]["viewport_state_count"])

    def test_unstable_protected_element_is_reported_not_compared(self):
        item = element("p:1", 10, 10, 100, 40, protected=True, stable=False)
        path = self.write_manifest(manifest(elements=[item]), "unstable.json")
        result = self.cli("frontend", "--manifest", str(path))
        metrics = result["metrics"]["per_viewport_state"][0]
        self.assertEqual(1, metrics["unstable_protected_element_count"])
        self.assertEqual([], metrics["protected_element_ids"])

    def test_duplicate_viewport_state_is_rejected(self):
        first = self.write_manifest(manifest(), "a.json")
        second = self.write_manifest(manifest(), "b.json")
        result = self.cli("frontend", "--manifest", str(first), "--manifest", str(second), expected=2)
        self.assertIn("Duplicate viewport/state", result["error"])

    def test_invalid_manifest_is_blocked(self):
        path = self.write_manifest({"schema_version": "wrong"}, "bad.json")
        result = self.cli("frontend", "--manifest", str(path), expected=2)
        self.assertEqual("VISUAL_MEASUREMENT_BLOCKED", result["status"])

    def test_full_element_text_is_not_copied_to_measurement(self):
        value = manifest(elements=[element("copy", 10, 10, 200, 40)])
        value["elements"][0]["secret_text"] = "do not copy"
        path = self.write_manifest(value, "privacy.json")
        result = self.cli("frontend", "--manifest", str(path))
        self.assertNotIn("do not copy", json.dumps(result))


if __name__ == "__main__":
    unittest.main()
