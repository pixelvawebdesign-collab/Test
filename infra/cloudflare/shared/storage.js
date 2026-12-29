function validHttpsUrl(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}

/**
 * Read-only media adapter. It prefers a configured public CDN base for safe
 * storage keys, otherwise it accepts only verified HTTPS source URLs.
 * It never reads or writes the unreviewed legacy Supabase Storage bucket.
 */
export function createMediaStorageAdapter(env = {}) {
  let base = null;
  if (typeof env.MEDIA_PUBLIC_BASE_URL === "string") {
    try {
      const parsed = new URL(env.MEDIA_PUBLIC_BASE_URL);
      if (parsed.protocol === "https:" && !parsed.username && !parsed.password) base = parsed.toString().replace(/\/$/, "");
    } catch { /* Invalid optional CDN config is treated as unavailable. */ }
  }
  return {
    publicUrl(record) {
      if (record?.storage_key && /^[a-zA-Z0-9._/-]{1,512}$/.test(record.storage_key) && !record.storage_key.split("/").some((part) => !part || part === "." || part === "..")) {
        const path = record.storage_key.split("/").map(encodeURIComponent).join("/");
        if (base) return base + "/" + path;
        try {
          const supabase = new URL(env.SUPABASE_URL);
          if (supabase.protocol === "https:" && supabase.hostname.endsWith(".supabase.co")) {
            const bucket = typeof env.MEDIA_STORAGE_BUCKET === "string" && env.MEDIA_STORAGE_BUCKET.trim() ? env.MEDIA_STORAGE_BUCKET.trim() : "product-media P";
            return supabase.origin + "/storage/v1/object/public/" + encodeURIComponent(bucket) + "/" + path;
          }
        } catch { /* use only a valid external source URL */ }
      }
      return validHttpsUrl(record?.source_url);
    },
  };
}
