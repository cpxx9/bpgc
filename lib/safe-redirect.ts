const BASE = "http://localhost";

export function safeCallbackUrl(
  value: string | string[] | null | undefined,
  fallback = "/",
): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    if (url.pathname.startsWith("/sign-in")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
