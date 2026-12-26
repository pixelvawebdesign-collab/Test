const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function config(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_ANON_KEY !== "string") return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
    return { base: url.toString().replace(/\/$/, ""), key: env.SUPABASE_ANON_KEY };
  } catch { return null; }
}

/** Validate a bearer token with Supabase Auth; never authorize from user_metadata. */
export async function resolveSupabaseUser(request, env) {
  const match = /^Bearer\s+([^\s]+)$/i.exec(request.headers.get("authorization") ?? "");
  if (!match || match[1].length > 8192) return null;
  const settings = config(env);
  if (!settings) return null;
  try {
    const response = await fetch(`${settings.base}/auth/v1/user`, {
      headers: { apikey: settings.key, authorization: `Bearer ${match[1]}`, accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (!user || typeof user.id !== "string" || !UUID.test(user.id)) return null;
    return { id: user.id };
  } catch { return null; }
}
