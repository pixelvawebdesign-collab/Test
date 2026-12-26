import type {
  ApiError,
  ApiErrorCode,
  ApiFailure,
  ApiResponse,
  ApiSuccess,
  ApiTransport,
} from "@/contracts/api";
import { NOVA_API_BASE_URL } from "./config";

const REQUEST_TIMEOUT_MS = 10_000;
const ERROR_CODES = new Set<ApiErrorCode>([
  "BAD_REQUEST",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "VALIDATION_FAILED",
  "INTERNAL",
  "DEPENDENCY_UNAVAILABLE",
  "REQUEST_ABORTED",
  "REQUEST_TIMEOUT",
]);

type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeError(value: unknown, status: number): ApiError {
  const raw = isRecord(value) && isRecord(value.error) ? value.error : {};
  const rawCode = typeof raw.code === "string" ? raw.code : "";
  const code = ERROR_CODES.has(rawCode as ApiErrorCode)
    ? (rawCode as ApiErrorCode)
    : status === 401
      ? "UNAUTHENTICATED"
      : status === 403
        ? "FORBIDDEN"
        : status === 404
          ? "NOT_FOUND"
          : status === 409
            ? "CONFLICT"
            : status === 429
              ? "RATE_LIMITED"
              : status >= 500
                ? "DEPENDENCY_UNAVAILABLE"
                : "INTERNAL";

  return {
    code,
    message: typeof raw.message === "string" ? raw.message : "ارتباط با سرویس با خطا مواجه شد.",
    ...(typeof raw.requestId === "string" ? { requestId: raw.requestId } : {}),
    ...(Array.isArray(raw.fieldErrors)
      ? {
          fieldErrors: raw.fieldErrors.filter(
            (item): item is { field: string; message: string } =>
              isRecord(item) && typeof item.field === "string" && typeof item.message === "string",
          ),
        }
      : {}),
  };
}

function failure(error: ApiError): ApiFailure {
  return { error };
}

function isSuccessEnvelope<T>(value: unknown): value is ApiSuccess<T> {
  return isRecord(value) && "data" in value;
}

function isFailureEnvelope(value: unknown): value is ApiFailure {
  return isRecord(value) && isRecord(value.error);
}

export function createApiTransport(
  baseUrl: string | null = NOVA_API_BASE_URL,
  timeoutMs = REQUEST_TIMEOUT_MS,
): ApiTransport {
  return {
    async request<T>(path, init = {}): Promise<ApiResponse<T>> {
      if (!baseUrl) {
        return failure({
          code: "DEPENDENCY_UNAVAILABLE",
          message: "نشانی سرویس NOVA تنظیم نشده است.",
        });
      }

      const controller = new AbortController();
      let timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
      const abortFromCaller = () => controller.abort();

      if (init.signal?.aborted) controller.abort();
      else init.signal?.addEventListener("abort", abortFromCaller, { once: true });

      try {
        const headers = new Headers({ accept: "application/json" });
        if (init.headers) {
          for (const [key, value] of Object.entries(init.headers)) headers.set(key, value);
        }
        if (init.body !== undefined) headers.set("content-type", "application/json");
        if (init.idempotencyKey) headers.set("idempotency-key", init.idempotencyKey);

        const response = await fetch(new URL(path, baseUrl), {
          method: init.method ?? "GET",
          headers,
          ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
          signal: controller.signal,
          credentials: "omit",
          mode: "cors",
        });

        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          return failure({
            code: "INTERNAL",
            message: "پاسخ سرویس معتبر نیست.",
          });
        }

        if (!response.ok) return failure(normalizeError(payload, response.status));
        if (isFailureEnvelope(payload)) return failure(normalizeError(payload, response.status));
        if (!isSuccessEnvelope<T>(payload)) {
          return failure({ code: "INTERNAL", message: "ساختار پاسخ سرویس معتبر نیست." });
        }

        return payload;
      } catch {
        if (timedOut) {
          return failure({ code: "REQUEST_TIMEOUT", message: "زمان پاسخ‌گویی سرویس به پایان رسید." });
        }
        if (controller.signal.aborted) {
          return failure({ code: "REQUEST_ABORTED", message: "درخواست لغو شد." });
        }
        return failure({
          code: "DEPENDENCY_UNAVAILABLE",
          message: "اتصال به سرویس برقرار نشد. اتصال اینترنت را بررسی کنید.",
        });
      } finally {
        clearTimeout(timeout);
        init.signal?.removeEventListener("abort", abortFromCaller);
      }
    },
  };
}

export const novaApi = createApiTransport();
