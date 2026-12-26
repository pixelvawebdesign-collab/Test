import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiTransport } from "./client";

describe("NOVA API transport", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("requests the Worker with credentials omitted and unwraps a success envelope", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ data: { status: "ok" }, meta: { version: "v1" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await createApiTransport("https://api.example").request<{ status: string }>(
      "/api/v1/health",
    );

    expect(result).toEqual({ data: { status: "ok" }, meta: { version: "v1" } });
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("/api/v1/health", "https://api.example"),
      expect.objectContaining({ credentials: "omit", mode: "cors" }),
    );
  });

  it("normalizes Worker errors without exposing response internals", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { error: { code: "RATE_LIMITED", message: "Too many requests", requestId: "req-1" } },
          { status: 429 },
        ),
      ),
    );

    const result = await createApiTransport("https://api.example").request("/api/v1/catalog/products");
    expect("error" in result && result.error).toMatchObject({
      code: "RATE_LIMITED",
      message: "Too many requests",
      requestId: "req-1",
    });
  });

  it("rejects malformed JSON envelopes", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not-json", { status: 200 })));
    const result = await createApiTransport("https://api.example").request("/api/v1/health");
    expect("error" in result && result.error.code).toBe("INTERNAL");
  });

  it("returns a safe failure when the network is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("private network detail")));
    const result = await createApiTransport("https://api.example").request("/api/v1/health");
    expect("error" in result && result.error).toMatchObject({
      code: "DEPENDENCY_UNAVAILABLE",
      message: expect.not.stringContaining("private network detail"),
    });
  });

  it("rejects an unconfigured endpoint without making a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const result = await createApiTransport(null).request("/api/v1/health");
    expect("error" in result && result.error.code).toBe("DEPENDENCY_UNAVAILABLE");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
