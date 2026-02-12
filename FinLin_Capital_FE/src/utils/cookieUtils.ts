/**
 * Utility functions for reading cookies
 */

/**
 * Get a cookie value by name
 */
export function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const cookies = document.cookie.split(";");
  const cookie = cookies
    .map((c) => c.trim())
    .find((c) => c.startsWith(name + "="));

  return cookie ? decodeURIComponent(cookie.split("=")[1]) : null;
}

/**
 * Delete a cookie by name
 */
export function deleteCookie(name: string): void {
  if (typeof document === "undefined") {
    return;
  }
  
  // Only use 'secure' flag in production (HTTPS), not in development (HTTP)
  const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const secureFlag = isSecure ? 'secure;' : '';
  const sameSiteFlag = 'samesite=lax';
  
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; ${secureFlag}${sameSiteFlag}`;
}

/**
 * Check if all required AngelOne cookies are present
 * Returns true if all cookies (clientCode, feedToken, authToken) exist
 */
export function hasAngelOneCookies(): boolean {
  const clientCode = getCookieValue("clientCode");
  const feedToken = getCookieValue("feedToken");
  const authToken = getCookieValue("authToken");

  const hasAllCookies = !!(clientCode && feedToken && authToken);


  return hasAllCookies;
}

/**
 * Check the "isCurrent" cookie and delete auth cookies if not set to 'YES'
 * Deletes: authToken, clientCode, feedToken, and refreshToken
 */
export function checkIsCurrentAndCleanupAuthCookies(): void {
  if (typeof document === "undefined") {
    return;
  }

  const isCurrent = getCookieValue("isCurrent");
  
  if (isCurrent !== 'YES') {
    // Delete all auth-related cookies
    deleteCookie("authToken");
    deleteCookie("clientCode");
    deleteCookie("feedToken");
    deleteCookie("refreshToken");
    
  }
}


