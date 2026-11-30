/**
 * Checks if a JWT token has expired.
 * If the token is not a 3-part JWT (e.g. an opaque Sanctum token), returns false
 * so that backend API response validation (HTTP 401) will determine validity.
 */
export const isTokenExpired = (token: string | null | undefined): boolean => {
  if (!token) return true;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return false; // Not a JWT
    }
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const decoded = atob(padded);
    const payload = JSON.parse(decoded);
    if (payload?.exp && typeof payload.exp === "number") {
      // payload.exp is seconds since Unix epoch
      return Date.now() >= payload.exp * 1000;
    }
    return false;
  } catch {
    return false;
  }
};

/**
 * Returns remaining milliseconds until token expiration if JWT.
 * Returns null if token is not a JWT or has no exp claim.
 */
export const getTokenRemainingTimeMs = (
  token: string | null | undefined,
): number | null => {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const decoded = atob(padded);
    const payload = JSON.parse(decoded);
    if (payload?.exp && typeof payload.exp === "number") {
      return Math.max(0, payload.exp * 1000 - Date.now());
    }
    return null;
  } catch {
    return null;
  }
};
