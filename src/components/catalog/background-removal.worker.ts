/// <reference lib="webworker" />

type WorkerRequest = { type: "process"; file: File };
type ProgressEvent = { status?: string; progress?: number; file?: string; loaded?: number; total?: number };
type CutoutPipeline = (input: string[], options?: { progress_callback?: (event: ProgressEvent) => void }) => Promise<Array<{
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}>>;

let pipelinePromise: Promise<CutoutPipeline> | null = null;
const scope = self as DedicatedWorkerGlobalScope;
const MAX_INPUT_EDGE = 1600;

function sendProgress(progress: number, label: string) {
  scope.postMessage({ type: "progress", progress: Math.max(0, Math.min(99, progress)), label });
}

async function getPipeline(): Promise<CutoutPipeline> {
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      sendProgress(3, "در حال بارگذاری موتور هوش مصنوعی…");
      const libraryUrl = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
      const library = await import(/* webpackIgnore: true */ libraryUrl) as {
        pipeline: (task: string, model: string, options?: Record<string, unknown>) => Promise<CutoutPipeline>;
      };
      return library.pipeline("background-removal", "onnx-community/ormbg-ONNX", {
        dtype: "q8",
        progress_callback: (event: ProgressEvent) => {
          const progress = typeof event.progress === "number" ? event.progress : 0;
          const label = event.status === "progress"
            ? "دریافت مدل هوش مصنوعی…"
            : event.status === "done"
              ? "مدل آماده شد؛ در حال جداسازی محصول…"
              : "آماده‌سازی مدل هوش مصنوعی…";
          sendProgress(5 + progress * 0.55, label);
        },
      });
    })();
    pipelinePromise.catch(() => { pipelinePromise = null; });
  }
  return pipelinePromise;
}

async function prepareInput(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, MAX_INPUT_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * ratio));
  const height = Math.max(1, Math.round(bitmap.height * ratio));
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("مرورگر امکان آماده‌سازی تصویر را فراهم نکرد.");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return canvas.convertToBlob({ type: "image/png" });
}

async function process(file: File) {
  let inputUrl = "";
  try {
    sendProgress(1, "در حال آماده‌سازی تصویر…");
    const prepared = await prepareInput(file);
    inputUrl = URL.createObjectURL(prepared);
    const remover = await getPipeline();
    sendProgress(65, "هوش مصنوعی در حال جداسازی محصول است…");
    const [output] = await remover([inputUrl], {
      progress_callback: (event) => {
        if (event.status === "progress" && typeof event.progress === "number") {
          sendProgress(65 + event.progress * 0.3, "در حال جداسازی سوژه از پس‌زمینه…");
        }
      },
    });
    if (!output?.data || !output.width || !output.height) {
      throw new Error("مدل هوش مصنوعی خروجی تصویری معتبری نداد.");
    }
    sendProgress(97, "در حال ساخت PNG شفاف باکیفیت…");
    const canvas = new OffscreenCanvas(output.width, output.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ساخت تصویر خروجی ممکن نیست.");
    const pixels = new Uint8ClampedArray(output.data.byteLength);
    pixels.set(output.data);
    context.putImageData(new ImageData(pixels, output.width, output.height), 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    scope.postMessage({ type: "done", blob });
  } catch (error) {
    scope.postMessage({ type: "error", error: error instanceof Error ? error.message : "حذف پس‌زمینه ناموفق بود." });
  } finally {
    if (inputUrl) URL.revokeObjectURL(inputUrl);
  }
}

scope.onmessage = (event: MessageEvent<WorkerRequest>) => {
  if (event.origin !== scope.location.origin) return;
  if (event.data?.type === "process" && event.data.file instanceof Blob) void process(event.data.file);
};

export {};
