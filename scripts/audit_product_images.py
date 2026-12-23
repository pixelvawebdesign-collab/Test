#!/usr/bin/env python3
"""Audit NOVA product-image provenance, exact product mapping and local PNG assets.

The audit is intentionally conservative: file presence and technical validity do not
constitute visual model verification. Every generated/local asset remains pending
human visual review until that review is recorded separately.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import struct
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = Path("docs/product-image-sources.json")
PRODUCT_FILES = (Path("src/data/products.ts"), Path("src/data/iphone-products.ts"))
IMAGE_DIR = Path("public/images/products")
REPORT = Path("docs/product-image-audit.json")
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def product_segments(text: str) -> dict[str, str]:
    segments: dict[str, str] = {}
    pattern = re.compile(r'\{\s*id:\s*"([^"]+)"[\s\S]*?\n  \},')
    for match in pattern.finditer(text):
        segments[match.group(1)] = match.group(0)
    return segments


def inspect_png(path: Path) -> dict[str, Any]:
    payload = path.read_bytes()
    if len(payload) < 33 or payload[:8] != PNG_SIGNATURE or payload[12:16] != b"IHDR":
        raise ValueError("not a valid PNG with an IHDR header")
    width, height, bit_depth, color_type, compression, filtering, interlace = struct.unpack(
        ">IIBBBBB", payload[16:29]
    )
    if width != 1200 or height != 1200:
        raise ValueError(f"expected 1200x1200, found {width}x{height}")
    if color_type not in (4, 6):
        raise ValueError("PNG has no alpha channel")
    if bit_depth not in (8, 16):
        raise ValueError(f"unsupported PNG bit depth: {bit_depth}")
    return {
        "width": width,
        "height": height,
        "bitDepth": bit_depth,
        "colorType": color_type,
        "sha256": hashlib.sha256(payload).hexdigest(),
        "bytes": len(payload),
    }


def audit(root: Path = ROOT) -> dict[str, Any]:
    manifest_path = root / MANIFEST
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assets = manifest.get("assets", [])
    all_products: dict[str, str] = {}
    for relative in PRODUCT_FILES:
        path = root / relative
        if path.exists():
            all_products.update(product_segments(path.read_text(encoding="utf-8")))

    errors: list[str] = []
    warnings: list[str] = []
    seen_ids: set[str] = set()
    seen_source_urls: dict[str, str] = {}
    seen_hashes: dict[str, str] = {}
    rows: list[dict[str, Any]] = []

    for asset in assets:
        asset_id = str(asset.get("id", ""))
        if not asset_id:
            errors.append("manifest contains an asset without an id")
            continue
        if asset_id in seen_ids:
            errors.append(f"duplicate manifest id: {asset_id}")
        seen_ids.add(asset_id)

        source_page = str(asset.get("source_page", ""))
        source_image = str(asset.get("source_image_url", ""))
        if not source_page.startswith("https://") or not source_image.startswith("https://"):
            errors.append(f"{asset_id}: source page and image must use HTTPS")

        previous = seen_source_urls.get(source_image)
        if previous and previous != asset_id:
            errors.append(f"{asset_id}: source image URL is also assigned to {previous}")
        seen_source_urls[source_image] = asset_id

        gallery = asset.get("gallery_image_urls", [])
        if len(gallery) != len(set(gallery)):
            errors.append(f"{asset_id}: duplicate URLs in gallery_image_urls")
        if "gallery_image_count" in asset and asset["gallery_image_count"] != len(gallery):
            errors.append(f"{asset_id}: gallery_image_count does not match URL count")
        for url in [source_page, source_image, *gallery]:
            if not isinstance(url, str) or not url.startswith("https://"):
                errors.append(f"{asset_id}: invalid or non-HTTPS image/source URL")

        segment = all_products.get(asset_id)
        if segment is None:
            errors.append(f"{asset_id}: no matching product record")
        else:
            model_match = re.search(r'\bmodel:\s*"([^"]+)"', segment)
            if model_match and model_match.group(1).casefold() != str(asset.get("model", "")).casefold():
                errors.append(
                    f"{asset_id}: manifest model {asset.get('model')!r} does not match catalog model {model_match.group(1)!r}"
                )

        local_path = root / IMAGE_DIR / f"{asset_id}.png"
        row: dict[str, Any] = {
            "id": asset_id,
            "brand": asset.get("brand"),
            "model": asset.get("model"),
            "sourcePage": source_page,
            "sourceImageUrl": source_image,
            "galleryImageCount": len(gallery),
            "localPath": f"/images/products/{asset_id}.png",
            "assetStatus": "pending-local-asset",
            "visualReviewStatus": "not-reviewed",
        }
        if local_path.exists():
            try:
                image_info = inspect_png(local_path)
                digest = image_info["sha256"]
                duplicate = seen_hashes.get(digest)
                if duplicate:
                    errors.append(f"{asset_id}: byte-identical image asset duplicates {duplicate}")
                else:
                    seen_hashes[digest] = asset_id
                row.update(image_info)
                row["assetStatus"] = "local-png-present"
                warnings.append(f"{asset_id}: local image still requires human visual model/finish review")
            except (OSError, ValueError) as exc:
                errors.append(f"{asset_id}: local image failed validation: {exc}")
                row["assetStatus"] = "invalid-local-asset"
        else:
            warnings.append(f"{asset_id}: official source registered but local PNG is not present")

        rows.append(row)

    return {
        "schemaVersion": 1,
        "generatedOn": manifest.get("generatedOn"),
        "summary": {
            "manifestAssets": len(assets),
            "localPngs": sum(row["assetStatus"] == "local-png-present" for row in rows),
            "pendingLocalPngs": sum(row["assetStatus"] == "pending-local-asset" for row in rows),
            "invalidLocalPngs": sum(row["assetStatus"] == "invalid-local-asset" for row in rows),
            "humanVisualReviewRequired": len(rows),
            "errors": len(errors),
            "warnings": len(warnings),
        },
        "assets": rows,
        "errors": errors,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--write-report", action="store_true")
    parser.add_argument("--require-all-local", action="store_true")
    args = parser.parse_args()
    result = audit(args.root)
    print(json.dumps(result["summary"], ensure_ascii=False, indent=2))
    for error in result["errors"]:
        print(f"ERROR: {error}", file=sys.stderr)
    for warning in result["warnings"]:
        print(f"WARNING: {warning}")
    if args.write_report:
        report_path = args.root / REPORT
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {report_path.relative_to(args.root)}")
    if args.require_all_local and result["summary"]["pendingLocalPngs"]:
        print("ERROR: one or more manifest images have no committed local PNG.", file=sys.stderr)
        return 1
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
