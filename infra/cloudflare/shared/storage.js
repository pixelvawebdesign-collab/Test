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
      if (record?.storage_key && base && /^[a-zA-Z0-9._/-]{1,512}$/.test(record.storage_key) && !record.storage_key.split("/").some((part) => part === "." || part === "..")) {
        return `${base}/${record.storage_key.split("/").map(encodeURIComponent).join("/")}`;
      }
      return validHttpsUrl(record?.source_url);
    },
  };
}
