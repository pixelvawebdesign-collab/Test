import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { collectStaticMetrics, formatReport } from "./audit-static-performance.mjs";

test("collects exported HTML, JavaScript, CSS, image and model sizes", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "nova-perf-"));
  try {
    await mkdir(path.join(directory, "_next", "static"), { recursive: true });
    await mkdir(path.join(directory, "images"), { recursive: true });
    await writeFile(path.join(directory, "index.html"), "<main>NOVA</main>");
    await writeFile(path.join(directory, "_next", "static", "app.js"), "console.log('nova');");
    await writeFile(path.join(directory, "_next", "static", "app.css"), "body{margin:0}");
    await writeFile(path.join(directory, "images", "product.webp"), Buffer.alloc(128, 1));
    await writeFile(path.join(directory, "scene.glb"), Buffer.alloc(256, 2));

    const metrics = await collectStaticMetrics(directory);
    assert.equal(metrics.fileCount, 5);
    assert.equal(metrics.groups.html.count, 1);
    assert.equal(metrics.groups.javascript.bytes, Buffer.byteLength("console.log('nova');"));
    assert.equal(metrics.groups.css.count, 1);
    assert.equal(metrics.groups.images.bytes, 128);
    assert.equal(metrics.groups.models.bytes, 256);
    assert.ok(metrics.groups.javascript.brotliBytes > 0);
    assert.equal(metrics.largestAssets[0].path, "scene.glb");
    assert.match(formatReport(metrics), /NOVA STATIC PERFORMANCE AUDIT/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("returns an empty report for an empty export directory", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "nova-perf-empty-"));
  try {
    const metrics = await collectStaticMetrics(directory);
    assert.equal(metrics.fileCount, 0);
    assert.equal(metrics.totalBytes, 0);
    assert.match(formatReport(metrics), /Files: 0/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
