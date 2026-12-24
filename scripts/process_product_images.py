#!/usr/bin/env python3
"""Download approved official product imagery, create transparent cutouts and link them to products.

This script runs in GitHub Actions because the agent runtime cannot fetch external image bytes.
It deliberately skips assets that fail download, decoding, segmentation or alpha validation.
"""
from __future__ import annotations

import io
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import cairosvg
from PIL import Image
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "docs" / "product-image-sources.json"
PRODUCTS_PATH = ROOT / "src" / "data" / "products.ts"
IPHONE_PRODUCTS_PATH = ROOT / "src" / "data" / "iphone-products.ts"
PRODUCT_PATHS = (PRODUCTS_PATH, IPHONE_PRODUCTS_PATH)
OUTPUT_DIR = ROOT / "public" / "images" / "products"
CANVAS = 1200
MAX_OBJECT_EDGE = 1040
ALPHA_THRESHOLD = 12
USER_AGENT = "NOVA-Product-Media-Pipeline/1.0 (+https://github.com/pixelvawebdesign-collab/Test)"


def download_image(url: str, referer: str) -> bytes:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "image/png,image/jpeg,image/webp,*/*;q=0.8",
        "Referer": referer,
    }
    last_error: Exception | None = None
    for attempt in range(1, 4):
        try:
            request = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(request, timeout=45) as response:
                content_type = response.headers.get("Content-Type", "")
                payload = response.read(30 * 1024 * 1024 + 1)
            if len(payload) > 30 * 1024 * 1024:
                raise ValueError("source image exceeds 30 MB")
            if content_type.lower().startswith(("text/", "application/json")):
                raise ValueError(f"source did not return image bytes (Content-Type: {content_type})")
            return payload
        except Exception as exc:  # noqa: BLE001 - individual source failures are recorded
            last_error = exc
            if attempt < 3:
                time.sleep(attempt * 2)
    raise RuntimeError(f"download failed after 3 attempts: {last_error}")


def make_cutout(source_bytes: bytes, session: Any) -> Image.Image:
    if b"<svg" in source_bytes[:2048].lower():
        source_bytes = cairosvg.svg2png(bytestring=source_bytes)

    with Image.open(io.BytesIO(source_bytes)) as source:
        source.load()
        if source.width < 320 or source.height < 320:
            raise ValueError(f"source too small: {source.width}x{source.height}")
        if source.width * source.height > 50_000_000:
            raise ValueError(f"source dimensions too large: {source.width}x{source.height}")
        source_format = source.format
    if source_format not in {"PNG", "JPEG", "WEBP"}:
        raise ValueError(f"unsupported source format: {source_format}")

    result_bytes = remove(source_bytes, session=session)
    with Image.open(io.BytesIO(result_bytes)) as result:
        result.load()
        cutout = result.convert("RGBA")

    alpha = cutout.getchannel("A")
    alpha_min, alpha_max = alpha.getextrema()
    if alpha_min == 255:
        raise ValueError("background removal produced no transparent pixels")

    hard_mask = alpha.point(lambda value: 255 if value > ALPHA_THRESHOLD else 0)
    bbox = hard_mask.getbbox()
    if not bbox:
        raise ValueError("no foreground object detected")

    left, top, right, bottom = bbox
    box_width = right - left
    box_height = bottom - top
    if box_width < cutout.width * 0.08 or box_height < cutout.height * 0.08:
        raise ValueError("detected foreground is implausibly small")
    occupied_ratio = (box_width * box_height) / (cutout.width * cutout.height)
    if occupied_ratio > 0.985:
        raise ValueError("foreground fills nearly the entire source; background removal may have failed")

    foreground_pixels = sum(hard_mask.histogram()[1:])
    foreground_ratio = foreground_pixels / (cutout.width * cutout.height)
    if foreground_ratio < 0.025:
        raise ValueError(f"foreground coverage too small ({foreground_ratio:.1%})")

    # Crop to the real foreground bounds and retain a little breathing room.
    pad_x = max(12, round(box_width * 0.055))
    pad_y = max(12, round(box_height * 0.055))
    left = max(0, left - pad_x)
    top = max(0, top - pad_y)
    right = min(cutout.width, right + pad_x)
    bottom = min(cutout.height, bottom + pad_y)
    cropped = cutout.crop((left, top, right, bottom))

    scale = min(MAX_OBJECT_EDGE / cropped.width, MAX_OBJECT_EDGE / cropped.height)
    new_size = (
        max(1, round(cropped.width * scale)),
        max(1, round(cropped.height * scale)),
    )
    resized = cropped.resize(new_size, Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    position = ((CANVAS - resized.width) // 2, (CANVAS - resized.height) // 2)
    canvas.alpha_composite(resized, dest=position)

    final_alpha = canvas.getchannel("A")
    final_min, final_max = final_alpha.getextrema()
    transparent_pixels = sum(final_alpha.histogram()[:255])
    if final_min != 0 or transparent_pixels < CANVAS * CANVAS * 0.08 or final_max < 200:
        raise ValueError("final PNG failed transparent-alpha validation")
    return canvas


def get_product_segment(product_text: str, product_id: str) -> tuple[int, int, str]:
    marker = f'id: "{product_id}"'
    start = product_text.find(marker)
    if start < 0:
        raise ValueError(f"product id not found in products.ts: {product_id}")
    object_start = product_text.rfind("{", 0, start)
    object_end = product_text.find("\n  },", start)
    if object_start < 0 or object_end < 0:
        raise ValueError(f"could not isolate product object: {product_id}")
    return object_start, object_end, product_text[object_start:object_end]


def product_is_registered(product_text: str, asset: dict[str, Any], filename: str) -> bool:
    _, _, segment = get_product_segment(product_text, asset["id"])
    local_path = f"/images/products/{filename}"
    image_match = re.search(r'\bimage:\s*"([^"]+)"', segment)
    gallery_match = re.search(r'\bgallery:\s*\[([^\]]*)\]', segment)
    return bool(
        image_match
        and image_match.group(1) == local_path
        and gallery_match
        and f'"{local_path}"' in gallery_match.group(1)
        and 'imageKind: "brand-product-cutout"' in segment
        and f'url: "{asset["source_image_url"]}"' in segment
    )


def validate_saved_png(path: Path) -> None:
    with Image.open(path) as saved:
        saved.load()
        if saved.mode != "RGBA" or saved.size != (CANVAS, CANVAS):
            raise ValueError(f"existing asset has invalid mode or dimensions: {saved.mode} {saved.size}")
        alpha = saved.getchannel("A")
        alpha_min, alpha_max = alpha.getextrema()
        transparent_pixels = sum(alpha.histogram()[:255])
        if alpha_min != 0 or transparent_pixels < CANVAS * CANVAS * 0.08 or alpha_max < 200:
            raise ValueError("existing asset failed transparent-alpha validation")


def register_product(product_text: str, asset: dict[str, Any], filename: str) -> str:
    product_id = asset["id"]
    object_start, object_end, segment = get_product_segment(product_text, product_id)
    local_path = f"/images/products/{filename}"

    # Be idempotent: a previous valid registration is preserved when rebuilding a missing binary.
    if product_is_registered(product_text, asset, filename):
        return product_text

    image_field = re.compile(r'(\bimage:\s*)(?:null|"[^"]+")')
    if image_field.search(segment) is None:
        raise ValueError(f"product image field could not be safely updated: {product_id}")

    # Keep the manufacturer-sourced gallery intact. Only the card/hero image is
    # replaced by the locally validated transparent cutout.
    segment = image_field.sub(lambda match: f'{match.group(1)}"{local_path}"', segment, count=1)
    model3d_pattern = re.compile(r"(\n\s*)model3d:\s*null,")
    if model3d_pattern.search(segment) is None:
        raise ValueError(f"model3d anchor not found: {product_id}")

    license_note = (
        "The linked manufacturer or retailer page is the source of this product image. "
        "The project owner confirms NOVA has the required reuse authorization for this project; "
        "any source-specific conditions still apply."
    )
    image_kind_pattern = re.compile(r'\bimageKind:\s*"[^"]+",')
    if image_kind_pattern.search(segment):
        segment = image_kind_pattern.sub('imageKind: "brand-product-cutout",', segment, count=1)

    image_source = (
        '\n    imageSource: {'
        f'\n      label: "{asset["brand"]} {asset["model"]} — product image",'
        f'\n      url: "{asset["source_image_url"]}",'
        f'\n      license: "{license_note}",'
        '\n      dimensions: "1200 × 1200 px; RGBA PNG; transparent alpha verified; cropped to foreground bounds",'
        '\n    },'
    )
    if re.search(r'\bimageSource:\s*\{', segment):
        segment = re.sub(r'\bimageSource:\s*\{[\s\S]*?\n\s*\},', image_source.strip(), segment, count=1)
    else:
        segment = model3d_pattern.sub(lambda match: image_source + match.group(0), segment, count=1)
    # Normalize generated metadata defensively: older runs may have inserted
    # the same imageKind field more than once into a product object.
    segment = re.sub(
        r'(\n\s*imageKind:\s*"[^"]+",)(?:\n\s*imageKind:\s*"[^"]+",)+',
        r'\1',
        segment,
    )
    if not re.search(r'\bimageKind:\s*"[^"]+",', segment):
        segment = re.sub(r'(\n\s*)model3d:\s*null,', r'\1imageKind: "brand-product-cutout",\1model3d: null,', segment, count=1)
    return product_text[:object_start] + segment + product_text[object_end:]


def main() -> int:
    manifest_data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    assets = manifest_data["assets"]
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    session = new_session("u2net")
    product_texts = {path: path.read_text(encoding="utf-8") for path in PRODUCT_PATHS}
    successes: list[str] = []
    failures: list[str] = []

    for asset in assets:
        product_id = asset["id"]
        filename = f"{product_id}.png"
        target = OUTPUT_DIR / filename
        target_existed_before = target.exists()
        try:
            product_path = next((path for path, content in product_texts.items() if f'id: "{product_id}"' in content), None)
            if product_path is None:
                raise ValueError(f"product id not found in catalog files: {product_id}")
            already_registered = product_is_registered(product_texts[product_path], asset, filename)

            # Preserve a previously committed valid image rather than deleting it on reruns.
            if target_existed_before and already_registered:
                validate_saved_png(target)
                successes.append(product_id)
                print(f"KEEP {product_id}: existing verified asset retained")
                continue

            payload = download_image(asset["source_image_url"], asset["source_page"])
            cutout = make_cutout(payload, session)
            cutout.save(target, format="PNG", optimize=True, compress_level=9)
            validate_saved_png(target)
            product_texts[product_path] = register_product(product_texts[product_path], asset, filename)
            successes.append(product_id)
            print(f"OK {product_id}: {target.relative_to(ROOT)}")
        except Exception as exc:  # noqa: BLE001 - keep processing independent assets
            failures.append(f"{product_id}: {type(exc).__name__}: {exc}")
            # Never delete a file that existed before this attempt.
            if not target_existed_before and target.exists():
                target.unlink()
            print(f"SKIP {product_id}: {type(exc).__name__}: {exc}")

    if not successes:
        print("ERROR: no valid product image assets were available or generated.")
        return 1

    for path, content in product_texts.items():
        path.write_text(content, encoding="utf-8")
    print(f"\nProcessed or retained {len(successes)}/{len(assets)} product images.")
    if failures:
        print("Skipped assets:")
        for failure in failures:
            print(f" - {failure}")
    print("Every committed PNG was checked for RGBA mode, a transparent alpha channel and 1200x1200 dimensions.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
