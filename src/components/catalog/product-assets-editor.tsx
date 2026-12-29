"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import type { Product3DModel } from "@/types/product";
import { NOVA_API_BASE_URL } from "@/lib/api/config";
import { ProductModelPreview } from "./product-model-preview";
import styles from "./product-assets-editor.module.css";

type ProductMediaAsset = {
  id: string;
  storage_key: string | null;
  source_url: string | null;
  alt_text: string;
  verification_status: "pending" | "verified" | "rejected";
  sort_order: number;
  url: string | null;
};

type ProductModelAsset = {
  id: string;
  storage_key: string | null;
  external_url: string | null;
  source_url: string;
  license: string;
  accuracy: "exact" | "illustrative";
  model_format: "glb" | "gltf";
  verification_status: "pending" | "verified" | "rejected";
  file_size_bytes: number | null;
  url: string;
};

type AssetData = { media: ProductMediaAsset[]; model: ProductModelAsset | null };


function runCutoutWorker(
  worker: Worker,
  file: File,
  onProgress: (progress: number, label: string) => void,
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
    };
    const onError = () => {
      cleanup();
      reject(new Error("موتور پردازش تصویر متوقف شد. دوباره تلاش کنید."));
    };
    const onMessage = (event: MessageEvent<{ type: string; progress?: number; label?: string; blob?: Blob; error?: string }>) => {
      const data = event.data;
      if (data.type === "progress") {
        onProgress(Math.max(1, Math.min(99, Math.round(data.progress || 0))), data.label || "در حال پردازش…");
        return;
      }
      if (data.type === "error") {
        cleanup();
        reject(new Error(data.error || "حذف پس‌زمینه ناموفق بود."));
        return;
      }
      if (data.type !== "done" || !data.blob) return;
      const url = URL.createObjectURL(data.blob);
      const image = new window.Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        URL.revokeObjectURL(url);
        cleanup();
        if (!context) {
          reject(new Error("مرورگر امکان ساخت خروجی شفاف را فراهم نکرد."));
          return;
        }
        context.drawImage(image, 0, 0);
        resolve(canvas);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        cleanup();
        reject(new Error("خواندن خروجی شفاف ناموفق بود."));
      };
      image.src = url;
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.postMessage({ type: "process", file });
  });
}

function canvasFromImage(file: File): Promise<HTMLCanvasElement> {
  return createImageBitmap(file).then((bitmap) => {
    const ratio = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("مرورگر امکان پردازش تصویر را فراهم نکرد.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
  });
}

function hasTransparentPixels(canvas: HTMLCanvasElement): boolean {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return false;
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = Math.max(4, Math.floor((canvas.width * canvas.height) / 30000) * 4);
  for (let index = 3; index < pixels.length; index += step) {
    if (pixels[index] < 245) return true;
  }
  return false;
}

function exportProductCanvas(source: HTMLCanvasElement, zoom: number, offsetX: number, offsetY: number): Promise<Blob> {
  const context = source.getContext("2d", { willReadFrequently: true });
  if (!context) return Promise.reject(new Error("خواندن تصویر امکان‌پذیر نیست."));
  const frame = context.getImageData(0, 0, source.width, source.height);
  const { data } = frame;
  let left = source.width, top = source.height, right = -1, bottom = -1;
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      if (data[(y * source.width + x) * 4 + 3] > 18) {
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
    }
  }
  if (right < left || bottom < top) throw new Error("سوژه‌ای برای خروجی پیدا نشد.");
  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;
  const target = document.createElement("canvas");
  target.width = 1200;
  target.height = 1200;
  const targetContext = target.getContext("2d");
  if (!targetContext) throw new Error("ساخت تصویر خروجی ممکن نیست.");
  const scale = Math.min(1040 / cropWidth, 1040 / cropHeight) * zoom;
  const width = cropWidth * scale;
  const height = cropHeight * scale;
  targetContext.drawImage(source, left, top, cropWidth, cropHeight,
    (1200 - width) / 2 + offsetX * 4, (1200 - height) / 2 + offsetY * 4, width, height);
  return new Promise((resolve, reject) => target.toBlob((blob) => blob ? resolve(blob) : reject(new Error("تبدیل تصویر به PNG ناموفق بود.")), "image/png"));
}

async function requestJson<T>(token: string, path: string, method = "GET", body?: unknown): Promise<T> {
  if (!NOVA_API_BASE_URL) throw new Error("آدرس API فروشگاه تنظیم نشده است.");
  const response = await fetch(NOVA_API_BASE_URL + path, {
    method,
    headers: {
      authorization: "Bearer " + token,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json() as { data?: T; error?: { message?: string } };
  if (!response.ok || !result.data) throw new Error(result.error?.message || "درخواست رسانه انجام نشد.");
  return result.data;
}

async function uploadBinary(token: string, productId: string, file: File, kind: "image" | "model3d") {
  if (!NOVA_API_BASE_URL) throw new Error("آدرس API فروشگاه تنظیم نشده است.");
  const query = new URLSearchParams({ kind, filename: file.name });
  const response = await fetch(NOVA_API_BASE_URL + "/api/v1/admin/catalog/products/" + productId + "/assets/upload?" + query, {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": file.type || "application/octet-stream" },
    body: file,
  });
  const result = await response.json() as { data?: Record<string, unknown>; error?: { message?: string } };
  if (!response.ok || !result.data) throw new Error(result.error?.message || "بارگذاری فایل انجام نشد.");
  return result.data;
}

function modelViewerData(model: { url: string; source_url: string; license: string; accuracy: "exact" | "illustrative" }): Product3DModel {
  return {
    url: model.url,
    sourceUrl: model.source_url,
    license: model.license,
    accuracy: model.accuracy,
  };
}

function statusText(status: ProductMediaAsset["verification_status"] | ProductModelAsset["verification_status"]) {
  return status === "verified" ? "تأییدشده" : status === "rejected" ? "ردشده" : "در انتظار بررسی";
}

export function ProductAssetsEditor({
  productId,
  productName,
  accessToken,
}: {
  productId: string;
  productName: string;
  accessToken: string;
}) {
  const [assets, setAssets] = useState<AssetData>({ media: [], model: null });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [cutoutCanvas, setCutoutCanvas] = useState<HTMLCanvasElement | null>(null);
  const [cutoutFile, setCutoutFile] = useState<File | null>(null);
  const [imageSourceUrl, setImageSourceUrl] = useState("");
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isCutout, setIsCutout] = useState(false);
  const [removingBackground, setRemovingBackground] = useState(false);
  const [cutoutProgress, setCutoutProgress] = useState({ percent: 0, label: "" });
  const workerRef = useRef<Worker | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [storedModelKey, setStoredModelKey] = useState("");
  const [modelUrl, setModelUrl] = useState("");
  const [modelSourceUrl, setModelSourceUrl] = useState("");
  const [modelLicense, setModelLicense] = useState("");
  const [modelAccuracy, setModelAccuracy] = useState<"exact" | "illustrative">("exact");
  const [modelFormat, setModelFormat] = useState<"glb" | "gltf">("glb");
  const [modelBusy, setModelBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyAssetId, setBusyAssetId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const imagePreviewUrl = useMemo(() => cutoutFile ? URL.createObjectURL(cutoutFile) : null, [cutoutFile]);
  useEffect(() => () => { if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl); }, [imagePreviewUrl]);

  useEffect(() => () => { workerRef.current?.terminate(); workerRef.current = null; }, []);

  useEffect(() => {
    if (!cutoutCanvas || !isCutout) return;
    let cancelled = false;
    void exportProductCanvas(cutoutCanvas, zoom, offsetX, offsetY)
      .then((blob) => {
        if (!cancelled) setCutoutFile(new File([blob], (selectedImage?.name || "product-image").replace(/.[^.]+$/, "") + "-cutout.png", { type: "image/png" }));
      })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "خروجی تصویر ساخته نشد."); });
    return () => { cancelled = true; };
  }, [cutoutCanvas, zoom, offsetX, offsetY, isCutout, selectedImage]);

  const refreshAssets = useCallback(async () => {
    try {
      const result = await requestJson<AssetData>(accessToken, "/api/v1/admin/catalog/products/" + productId + "/assets");
      setAssets({ media: result.media || [], model: result.model || null });
      if (result.model) {
        setModelUrl(result.model.url || "");
        setModelSourceUrl(result.model.source_url || "");
        setModelLicense(result.model.license || "");
        setModelAccuracy(result.model.accuracy || "exact");
        setModelFormat(result.model.model_format || "glb");
        setStoredModelKey(result.model.storage_key || "");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "دریافت رسانه‌ها ناموفق بود.");
    } finally { setLoading(false); }
  }, [accessToken, productId]);

  useEffect(() => {
    let cancelled = false;
    requestJson<AssetData>(accessToken, "/api/v1/admin/catalog/products/" + productId + "/assets")
      .then((result) => {
        if (cancelled) return;
        setAssets({ media: result.media || [], model: result.model || null });
        if (result.model) {
          setModelUrl(result.model.url || "");
          setModelSourceUrl(result.model.source_url || "");
          setModelLicense(result.model.license || "");
          setModelAccuracy(result.model.accuracy || "exact");
          setModelFormat(result.model.model_format || "glb");
          setStoredModelKey(result.model.storage_key || "");
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "دریافت رسانه‌ها ناموفق بود.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [accessToken, productId]);

  async function chooseImage(file: File | null) {
    setSelectedImage(file);
    setCutoutCanvas(null);
    setCutoutFile(null);
    setIsCutout(false);
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("لطفاً یک فایل تصویری انتخاب کنید."); return; }
    try {
      const canvas = await canvasFromImage(file);
      if (hasTransparentPixels(canvas)) {
        setCutoutCanvas(canvas);
        setIsCutout(true);
        setMessage("شفافیت تصویر شناسایی شد؛ کادر محصول به‌صورت خودکار تنظیم می‌شود.");
      } else {
        setMessage("تصویر پس‌زمینه دارد. برای ساخت تصویر کات‌خورده، حذف پس‌زمینه هوشمند را اجرا کنید.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن تصویر ناموفق بود.");
    }
  }

  async function removeBackground() {
    if (!selectedImage || removingBackground) return;
    setRemovingBackground(true);
    setCutoutProgress({ percent: 1, label: "آماده‌سازی تصویر برای پردازش…" });
    setError("");
    setMessage("");
    const worker = workerRef.current || new Worker(new URL("./background-removal.worker.ts", import.meta.url), { type: "module", name: "nova-background-removal" });
    workerRef.current = worker;
    try {
      const canvas = await runCutoutWorker(worker, selectedImage, (percent, label) => setCutoutProgress({ percent, label }));
      setCutoutCanvas(canvas);
      setIsCutout(true);
      setMessage("پس‌زمینه حذف شد. اندازه و موقعیت سوژه را تنظیم و تصویر را ذخیره کنید.");
      setCutoutProgress({ percent: 100, label: "جداسازی کامل شد" });
    } catch (cause) {
      if (workerRef.current === worker) {
        worker.terminate();
        workerRef.current = null;
      }
      setError(cause instanceof Error ? cause.message : "حذف پس‌زمینه ناموفق بود.");
      setCutoutProgress({ percent: 0, label: "" });
    } finally {
      setRemovingBackground(false);
    }
  }

  function cancelBackgroundRemoval() {
    workerRef.current?.terminate();
    workerRef.current = null;
    setRemovingBackground(false);
    setCutoutProgress({ percent: 0, label: "پردازش لغو شد" });
    setMessage("پردازش تصویر لغو شد؛ می‌توانید دوباره تلاش کنید.");
  }

  async function uploadImage() {
    if (!cutoutFile) return;
    setUploadingImage(true);
    setError(""); setMessage("");
    try {
      const uploaded = await uploadBinary(accessToken, productId, cutoutFile, "image");
      const media = uploaded.media as ProductMediaAsset;
      if (imageSourceUrl.trim()) {
        await requestJson(accessToken, "/api/v1/admin/catalog/products/" + productId + "/assets/media/" + media.id, "PATCH", {
          verification_status: "pending",
          source_url: imageSourceUrl.trim(),
        });
      }
      setMessage("تصویر شفاف محصول بارگذاری شد و تا تأیید شما در حالت پیش‌نویس رسانه می‌ماند.");
      setSelectedImage(null); setCutoutCanvas(null); setCutoutFile(null); setIsCutout(false); setImageSourceUrl("");
      await refreshAssets();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "بارگذاری تصویر ناموفق بود.");
    } finally { setUploadingImage(false); }
  }

  function inferModelFormat(value: string): "glb" | "gltf" {
    return /\.gltf(?:$|[?#])/i.test(value) ? "gltf" : "glb";
  }

  async function uploadModelFile(file: File | null) {
    setModelFile(file);
    setStoredModelKey("");
    setModelUrl("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) {
      setError("برای آپلود مستقیم، فایل GLB نسخه ۲ انتخاب کنید. فایل GLTF دارای منابع جانبی را از طریق لینک مستقیم معرفی کنید.");
      return;
    }
    setModelBusy(true);
    setError(""); setMessage("");
    try {
      const uploaded = await uploadBinary(accessToken, productId, file, "model3d");
      setStoredModelKey(String(uploaded.storage_key || ""));
      setModelUrl(String(uploaded.url || ""));
      setModelFormat("glb");
      setMessage("فایل GLB ذخیره شد؛ منبع و مجوز را وارد و مدل را ثبت کنید.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "بارگذاری مدل سه‌بعدی ناموفق بود.");
    } finally { setModelBusy(false); }
  }

  async function saveModel(verification_status: "pending" | "verified" = "pending") {
    const external = modelUrl.trim() && !storedModelKey ? modelUrl.trim() : "";
    if (!storedModelKey && !external) { setError("ابتدا فایل مدل را آپلود یا لینک مستقیم GLB/GLTF را وارد کنید."); return; }
    if (!modelSourceUrl.trim() || !modelLicense.trim()) { setError("نشانی منبع اصلی و مجوز استفاده از مدل الزامی است."); return; }
    setModelBusy(true); setError(""); setMessage("");
    try {
      const result = await requestJson<ProductModelAsset>(
        accessToken,
        "/api/v1/admin/catalog/products/" + productId + "/assets/model",
        "PATCH",
        {
          ...(storedModelKey ? { storage_key: storedModelKey } : { external_url: external }),
          source_url: modelSourceUrl.trim(),
          license: modelLicense.trim(),
          accuracy: modelAccuracy,
          model_format: storedModelKey ? "glb" : modelFormat,
          verification_status,
          ...(modelFile && storedModelKey ? { file_size_bytes: modelFile.size } : {}),
        },
      );
      setAssets((current) => ({ ...current, model: result }));
      setModelUrl(result.url);
      setStoredModelKey(result.storage_key || "");
      setMessage(verification_status === "verified" ? "مدل تأیید و برای نمایش عمومی فعال شد." : "مدل ذخیره شد و پس از بررسی برای انتشار آماده است.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ثبت مدل ناموفق بود.");
    } finally { setModelBusy(false); }
  }

  async function reviewMedia(media: ProductMediaAsset, verification_status: "verified" | "rejected") {
    setBusyAssetId(media.id); setError(""); setMessage("");
    try {
      await requestJson(accessToken, "/api/v1/admin/catalog/products/" + productId + "/assets/media/" + media.id, "PATCH", { verification_status });
      await refreshAssets();
      setMessage(verification_status === "verified" ? "تصویر تأیید و در کاتالوگ عمومی قابل نمایش شد." : "تصویر رد شد و در کاتالوگ عمومی نمایش داده نمی‌شود.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ثبت وضعیت تصویر انجام نشد.");
    } finally { setBusyAssetId(""); }
  }

  async function deleteMedia(media: ProductMediaAsset) {
    setBusyAssetId(media.id); setError(""); setMessage("");
    try {
      await requestJson(accessToken, "/api/v1/admin/catalog/products/" + productId + "/assets/media/" + media.id, "DELETE");
      await refreshAssets();
      setMessage("تصویر حذف شد.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حذف تصویر ناموفق بود.");
    } finally { setBusyAssetId(""); }
  }

  async function deleteModel() {
    setModelBusy(true); setError(""); setMessage("");
    try {
      await requestJson(accessToken, "/api/v1/admin/catalog/products/" + productId + "/assets/model", "DELETE");
      setAssets((current) => ({ ...current, model: null }));
      setModelUrl(""); setStoredModelKey(""); setModelFile(null);
      setMessage("مدل سه‌بعدی حذف شد.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حذف مدل ناموفق بود.");
    } finally { setModelBusy(false); }
  }

  const modelPreview = modelUrl && modelSourceUrl && modelLicense
    ? modelViewerData({ url: modelUrl, source_url: modelSourceUrl, license: modelLicense, accuracy: modelAccuracy })
    : null;

  return (
    <section className={styles.assets} aria-label={"رسانه‌های " + productName}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>PRODUCT ASSETS / MEDIA STUDIO</p><h3>تصاویر و مدل سه‌بعدی</h3></div>
        <span>{assets.media.length.toLocaleString("fa-IR")} تصویر · {assets.model ? "مدل ثبت‌شده" : "بدون مدل"}</span>
      </div>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {message ? <p className={styles.message} role="status">{message}</p> : null}
      <div className={styles.columns}>
        <section className={styles.assetPanel}>
          <div className={styles.panelTitle}><strong>گالری تصاویر محصول</strong><small>خروجی PNG شفاف و آماده کاتالوگ</small></div>
          <label className={styles.filePick}>انتخاب تصویر محصول
            <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(event) => void chooseImage(event.target.files?.[0] || null)} />
          </label>
          {selectedImage ? <div className={styles.imageWorkflow}>
            <p className={styles.fileInfo}>{selectedImage.name} · {(selectedImage.size / 1024 / 1024).toFixed(2)} MB</p>
            {imagePreviewUrl ? <div className={styles.imagePreview}><Image src={imagePreviewUrl} alt="پیش‌نمایش تصویر کات‌خورده محصول" width={1200} height={1200} unoptimized /></div> : null}
            {!isCutout ? <div className={styles.cutoutActions}>
              <button className={styles.secondary} type="button" disabled={removingBackground} onClick={() => void removeBackground()}>{removingBackground ? "در حال پردازش هوش مصنوعی…" : "✦ حذف خودکار پس‌زمینه و کات تصویر"}</button>
              {removingBackground ? <div className={styles.progressPanel} role="status" aria-live="polite">
                <div className={styles.progressMeta}><span>{cutoutProgress.label}</span><strong>{cutoutProgress.percent.toLocaleString("fa-IR")}%</strong></div>
                <div className={styles.progressTrack}><span style={{ width: cutoutProgress.percent + "%" }} /></div>
                <button className={styles.cancelButton} type="button" onClick={cancelBackgroundRemoval}>لغو پردازش</button>
              </div> : null}
            </div> : null}
            {isCutout ? <>
              <div className={styles.adjustments}>
                <label>اندازه سوژه <input type="range" min="0.75" max="1.15" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
                <label>جابجایی افقی <input type="range" min="-35" max="35" step="1" value={offsetX} onChange={(event) => setOffsetX(Number(event.target.value))} /></label>
                <label>جابجایی عمودی <input type="range" min="-35" max="35" step="1" value={offsetY} onChange={(event) => setOffsetY(Number(event.target.value))} /></label>
              </div>
              <label className={styles.field}>منبع تصویر (اختیاری)<input type="url" dir="ltr" value={imageSourceUrl} onChange={(event) => setImageSourceUrl(event.target.value)} placeholder="https://..." /></label>
              <button className={styles.primary} type="button" disabled={uploadingImage || !cutoutFile} onClick={() => void uploadImage()}>{uploadingImage ? "در حال ذخیره…" : "ذخیره PNG شفاف در گالری محصول"}</button>
            </> : <p className={styles.hint}>فایل شفاف شناسایی نشد؛ از دکمه حذف هوشمند برای برش سوژه استفاده کنید.</p>}
          </div> : <p className={styles.hint}>تصویر PNG شفاف را مستقیم انتخاب کنید یا تصویر معمولی را انتخاب و پس‌زمینه آن را حذف کنید.</p>}
          <div className={styles.mediaList}>
            {loading ? <p className={styles.hint}>در حال دریافت رسانه‌ها…</p> : assets.media.map((media) => <article className={styles.mediaItem} key={media.id}>
              {media.url ? <Image src={media.url} alt={media.alt_text || productName} width={104} height={104} unoptimized /> : null}
              <div><strong>{media.alt_text || productName}</strong><small>{statusText(media.verification_status)}</small></div>
              <div className={styles.mediaActions}>
                {media.verification_status !== "verified" ? <button type="button" disabled={busyAssetId === media.id} onClick={() => void reviewMedia(media, "verified")}>تأیید</button> : null}
                <button type="button" className={styles.danger} disabled={busyAssetId === media.id} onClick={() => void deleteMedia(media)}>حذف</button>
              </div>
            </article>)}
          </div>
        </section>

        <section className={styles.assetPanel}>
          <div className={styles.panelTitle}><strong>مدل سه‌بعدی محصول</strong><small>آپلود GLB یا لینک مستقیم GLB / GLTF</small></div>
          <label className={styles.field}>آپلود فایل GLB (حداکثر ۵۰ مگابایت)
            <input type="file" accept=".glb,model/gltf-binary" onChange={(event) => void uploadModelFile(event.target.files?.[0] || null)} />
          </label>
          <div className={styles.or}><span>یا لینک مستقیم فایل مدل</span></div>
          <label className={styles.field}>نشانی فایل سه‌بعدی<input type="url" dir="ltr" value={storedModelKey ? "" : modelUrl} onChange={(event) => { setModelUrl(event.target.value); setStoredModelKey(""); setModelFormat(inferModelFormat(event.target.value)); }} placeholder="https://cdn.example.com/product.glb" /></label>
          <label className={styles.field}>صفحه منبع اصلی مدل (الزامی)<input type="url" dir="ltr" value={modelSourceUrl} onChange={(event) => setModelSourceUrl(event.target.value)} placeholder="https://source-or-authorisation-page" /></label>
          <label className={styles.field}>مجوز استفاده / اجازه بازنشر<input value={modelLicense} onChange={(event) => setModelLicense(event.target.value)} placeholder="CC BY 4.0 / Commercial permission..." /></label>
          <label className={styles.field}>نوع مدل
            <select value={modelAccuracy} onChange={(event) => setModelAccuracy(event.target.value as "exact" | "illustrative")}>
              <option value="exact">مدل دقیق همین محصول</option>
              <option value="illustrative">مدل مرجع / نمایشی</option>
            </select>
          </label>
          <div className={styles.modelActions}>
            <button type="button" className={styles.primary} disabled={modelBusy || !modelUrl} onClick={() => void saveModel("pending")}>{modelBusy ? "در حال ذخیره…" : "ثبت مدل و مشخصات"}</button>
            <button type="button" className={styles.secondary} disabled={modelBusy || !modelUrl || !modelSourceUrl || !modelLicense} onClick={() => void saveModel("verified")}>تأیید و نمایش در سایت</button>
            {assets.model ? <button type="button" className={styles.danger} disabled={modelBusy} onClick={() => void deleteModel()}>حذف مدل قبلی</button> : null}
          </div>
          {assets.model ? <p className={styles.hint}>وضعیت فعلی: {statusText(assets.model.verification_status)} · {assets.model.model_format.toUpperCase()}</p> : null}
          {modelPreview ? <div className={styles.viewerWrap}>
            <p className={styles.viewerTitle}>پیش‌نمایش واقعی مدل در موتور NOVA</p>
            <ProductModelPreview model={modelPreview} />
          </div> : null}
          <p className={styles.hint}>لینک خارجی باید فایل مستقیم و قابل دسترس با HTTPS و CORS مناسب باشد. فایل‌های GLTF با منابع جانبی را از لینک مستقیم معرفی کنید؛ آپلود مستقیم فعلاً GLB یک‌فایلی است.</p>
        </section>
      </div>
    </section>
  );
}
