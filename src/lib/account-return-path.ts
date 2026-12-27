const INTERNAL_ORIGIN = "https://nova.invalid";

/** Resolve a same-origin post-auth destination without permitting open redirects. */
export function getSafeAccountReturnPath(value: string | null, fallback = "/account"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }

  try {
    const target = new URL(value, INTERNAL_ORIGIN);
    if (target.origin !== INTERNAL_ORIGIN || target.pathname.startsWith("/auth/callback")) {
      return fallback;
    }
    return target.pathname + target.search + target.hash;
  } catch {
    return fallback;
  }
}
