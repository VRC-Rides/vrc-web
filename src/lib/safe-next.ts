/**
 * The page to open after logging in, from a `?next=` value, or null when it is not one of our own
 * pages. Only a plain path on this site is accepted: "/dashboard/bookings/7?tab=x". Anything a
 * browser could read as another site is refused: "//other.com", "/\other.com", "https://other.com",
 * "javascript:...", control characters, or a path that only becomes one of those once decoded.
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 2048) return null;
  if (!isSafePath(raw)) return null;
  // A value decoded once more must still be safe ("/%2F%2Fother.com" -> "//other.com").
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (!isSafePath(decoded)) return null;
  // Never send someone back to the login page itself.
  if (decoded === "/login" || decoded.startsWith("/login?") || decoded.startsWith("/login/"))
    return null;
  return raw;
}

function isSafePath(value: string): boolean {
  if (!value.startsWith("/")) return false;
  // Browsers treat "\" like "/", so "/\x" and "//x" both mean another host.
  if (value.length > 1 && (value[1] === "/" || value[1] === "\\")) return false;
  if (value.includes("\\")) return false;
  // Tabs, new lines and other control characters are stripped by browsers, hiding "//".
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  try {
    const url = new URL(value, "https://vrcrides.invalid");
    return url.origin === "https://vrcrides.invalid";
  } catch {
    return false;
  }
}
