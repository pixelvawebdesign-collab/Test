import json
import tempfile
import unittest
from pathlib import Path

from audit_product_images import audit, inspect_png

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def png_header(width: int = 1200, height: int = 1200, color_type: int = 6) -> bytes:
    import struct
    return (
        PNG_SIGNATURE
        + struct.pack(">I", 13)
        + b"IHDR"
        + struct.pack(">IIBBBBB", width, height, 8, color_type, 0, 0, 0)
        + struct.pack(">I", 0)
    )


class ProductImageAuditTests(unittest.TestCase):
    def test_accepts_1200px_rgba_png_header(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "asset.png"
            image.write_bytes(png_header())
            result = inspect_png(image)
            self.assertEqual((result["width"], result["height"]), (1200, 1200))
            self.assertEqual(result["colorType"], 6)

    def test_rejects_png_without_alpha(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "asset.png"
            image.write_bytes(png_header(color_type=2))
            with self.assertRaisesRegex(ValueError, "no alpha"):
                inspect_png(image)

    def test_rejects_wrong_dimensions(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "asset.png"
            image.write_bytes(png_header(width=800))
            with self.assertRaisesRegex(ValueError, "1200x1200"):
                inspect_png(image)

    def test_audit_reports_manifest_and_local_asset_states(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "docs").mkdir()
            (root / "src/data").mkdir(parents=True)
            (root / "public/images/products").mkdir(parents=True)
            manifest = {
                "schemaVersion": 1,
                "generatedOn": "2026-12-23",
                "assets": [{
                    "id": "test-device",
                    "brand": "Example",
                    "model": "Device 1",
                    "source_page": "https://example.com/device",
                    "source_image_url": "https://cdn.example.com/device.png",
                    "gallery_image_urls": [],
                    "gallery_image_count": 0
                }]
            }
            (root / "docs/product-image-sources.json").write_text(json.dumps(manifest), encoding="utf-8")
            (root / "src/data/products.ts").write_text(
                'const products = [{ id: "test-device", model: "Device 1", name: "Example Device"\n  },];',
                encoding="utf-8"
            )
            result = audit(root)
            self.assertEqual(result["summary"]["manifestAssets"], 1)
            self.assertEqual(result["summary"]["pendingLocalPngs"], 1)
            self.assertEqual(result["summary"]["errors"], 0)


if __name__ == "__main__":
    unittest.main()
