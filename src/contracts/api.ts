/**
 * Stable transport-level contracts for a future NOVA API.
 * These types do not perform requests and are safe for the current static export.
 */

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "VALIDATION_FAILED"
  | "INTERNAL"
  | "DEPENDENCY_UNAVAILABLE"
  | "REQUEST_ABORTED"
  | "REQUEST_TIMEOUT";

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  requestId?: string;
  fieldErrors?: readonly ApiFieldError[];
}

export interface ApiSuccess<T> {
  data: T;
  meta?: {
    requestId?: string;
    version: "v1";
  };
}

export interface ApiFailure {
  error: ApiError;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PageRequest {
  /** Zero-based page index. */
  page?: number;
  /** Requested page size; server must enforce its own maximum. */
  pageSize?: number;
}

export interface PageResult<T> {
  items: readonly T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  /** Unique per logical mutation; required by the future checkout contract. */
  idempotencyKey?: string;
}

export type ApiRequestPath = `/api/v1/${string}`;

export interface ApiTransport {
  request<T>(
    path: ApiRequestPath,
    init?: {
      method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
      body?: unknown;
      headers?: Readonly<Record<string, string>>;
      signal?: AbortSignal;
      idempotencyKey?: string;
    },
  ): Promise<ApiResponse<T>>;
}
