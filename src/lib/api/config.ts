const PRIMARY_API_BASE_URL = "https://nova-test-api.pixelva-web-design.workers.dev";

function resolveApiBaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_NOVA_API_BASE_URL?.trim();
  const candidate = configured || PRIMARY_API_BASE_URL;

  try {
    const url = new URL(candidate);
    const isLocalDevelopment =
      process.env.NODE_ENV === "development" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");

    if (url.protocol !== "https:" && !isLocalDevelopment) return null;
    if (url.username || url.password || url.search || url.hash) return null;
    if (url.pathname !== "/" && url.pathname !== "") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Public Worker origin only. Never place Supabase keys or other credentials here.
 * Override at build time for staging; GitHub Pages uses the primary Worker.
 */
export const NOVA_API_BASE_URL = resolveApiBaseUrl();
export const NOVA_API_ENABLED = NOVA_API_BASE_URL !== null;
