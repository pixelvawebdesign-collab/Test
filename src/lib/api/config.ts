function resolveApiBaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_NOVA_API_BASE_URL?.trim();
  if (!configured) return null;

  try {
    const url = new URL(configured);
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
 * Public Worker origin only. Set to the primary Worker in the production
 * GitHub Pages build and to the staging Worker in a staging build.
 * An unset value deliberately keeps local development on its existing fixtures.
 * Never place Supabase keys or other credentials here.
 */
export const NOVA_API_BASE_URL = resolveApiBaseUrl();
export const NOVA_API_ENABLED = NOVA_API_BASE_URL !== null;
