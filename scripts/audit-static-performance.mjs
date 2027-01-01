#!/usr/bin/env node
import { brotliCompressSync, constants as zlibConstants } from "node:zlib";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(process.argv[2] ?? "out");
const jsonOutput = process.argv.includes("--json");
const extensions = {
  html: new Set([".html"]),
  javascript: new Set([".js", ".mjs", ".cjs"]),
  css: new Set([".css"]),
  images: new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg", ".ico"]),
  fonts: new Set([".woff", ".woff2", ".ttf", ".otf"]),
  models: new Set([".glb", ".gltf", ".bin"]),
  media: new Set([".mp4", ".webm", ".mp3", ".wav", ".ogg"]),
};

function categoryFor(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  return Object.entries(extensions).find(([, values]) => values.has(extension))?.[0] ?? "other";
}

async function walk(directory, relative = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = path.posix.join(relative, entry.name);
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(absolutePath, relativePath));
    else if (entry.isFile()) {
      const metadata = await stat(absolutePath);
      files.push({ path: relativePath, absolutePath, bytes: metadata.size, category: categoryFor(entry.name) });
    }
  }
  return files;
}

export async function collectStaticMetrics(outputDirectory = root) {
  const resolved = path.resolve(outputDirectory);
  const files = await walk(resolved);
  const groups = {};
  for (const file of files) {
    const group = groups[file.category] ??= { count: 0, bytes: 0, brotliBytes: 0 };
    group.count += 1;
    group.bytes += file.bytes;
    if (file.category === "javascript" || file.category === "css" || file.category === "html") {
      const source = await readFile(file.absolutePath);
      group.brotliBytes += brotliCompressSync(source, {
        params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
      }).byteLength;
    }
  }
  return {
    outputDirectory: resolved,
    fileCount: files.length,
    totalBytes: files.reduce((sum, file) => sum + file.bytes, 0),
    groups,
    largestAssets: [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 15)
      .map(({ path: filePath, bytes, category }) => ({ path: filePath, bytes, category })),
  };
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MiB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${bytes} B`;
}

export function formatReport(metrics) {
  const lines = [
    "NOVA STATIC PERFORMANCE AUDIT",
    `Output: ${metrics.outputDirectory}`,
    `Files: ${metrics.fileCount} | Total: ${formatBytes(metrics.totalBytes)}`,
    "",
    "CATEGORY              FILES       RAW SIZE       BROTLI (HTML/JS/CSS)",
  ];
  for (const category of ["html", "javascript", "css", "images", "fonts", "models", "media", "other"]) {
    const group = metrics.groups[category];
    if (!group) continue;
    lines.push(`${category.padEnd(21)} ${String(group.count).padStart(5)} ${formatBytes(group.bytes).padStart(14)} ${group.brotliBytes ? formatBytes(group.brotliBytes).padStart(19) : "—".padStart(19)}`);
  }
  lines.push("", "LARGEST ASSETS");
  for (const asset of metrics.largestAssets) lines.push(`${formatBytes(asset.bytes).padStart(10)}  ${asset.path}`);
  lines.push("", "Note: Brotli values are local estimates, not measured GitHub Pages transfer sizes.");
  return lines.join("\n");
}

function checkBudgets(metrics) {
  const checks = [
    ["NOVA_PERF_MAX_TOTAL_KB", metrics.totalBytes],
    ["NOVA_PERF_MAX_JS_KB", metrics.groups.javascript?.bytes ?? 0],
    ["NOVA_PERF_MAX_CSS_KB", metrics.groups.css?.bytes ?? 0],
    ["NOVA_PERF_MAX_IMAGES_KB", metrics.groups.images?.bytes ?? 0],
    ["NOVA_PERF_MAX_MODELS_KB", metrics.groups.models?.bytes ?? 0],
  ];
  const failures = [];
  for (const [name, actualBytes] of checks) {
    const configured = process.env[name];
    if (!configured) continue;
    const limitBytes = Number(configured) * 1024;
    if (!Number.isFinite(limitBytes) || limitBytes <= 0) {
      failures.push(`${name} must be a positive number of KiB`);
    } else if (actualBytes > limitBytes) {
      failures.push(`${name}: ${formatBytes(actualBytes)} exceeds ${configured} KiB`);
    }
  }
  return failures;
}

async function main() {
  const metrics = await collectStaticMetrics(root);
  if (jsonOutput) console.log(JSON.stringify(metrics, null, 2));
  else console.log(formatReport(metrics));
  const failures = checkBudgets(metrics);
  if (failures.length) {
    console.error("\nPERFORMANCE BUDGET FAILURES");
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((error) => {
    console.error(`Static performance audit failed: ${error.message}`);
    process.exitCode = 1;
  });
}
