import type { AuthUser } from "@/app/store/slices/user/authSlice";

const ONE_WEEK_IN_SECONDS = 7 * 24 * 60 * 60;

export const setAuthCookie = (token: string, userData?: AuthUser) => {
  // Only use 'secure' flag in production (HTTPS), not in development (HTTP)
  const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const secureFlag = isSecure ? 'secure;' : '';
  // Use 'lax' instead of 'strict' for better mobile compatibility and cross-site navigation
  const sameSiteFlag = 'samesite=lax';
  
  document.cookie = `token=${encodeURIComponent(
    token,
  )}; path=/; max-age=${ONE_WEEK_IN_SECONDS}; ${secureFlag}${sameSiteFlag}`;

  if (userData) {
    document.cookie = `userData=${encodeURIComponent(
      JSON.stringify(userData),
    )}; path=/; max-age=${ONE_WEEK_IN_SECONDS}; ${secureFlag}${sameSiteFlag}`;
  }
};

export const clearAuthCookies = () => {
  // Only use 'secure' flag in production (HTTPS), not in development (HTTP)
  const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const secureFlag = isSecure ? 'secure;' : '';
  const sameSiteFlag = 'samesite=lax';
  
  document.cookie =
    `token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; ${secureFlag}${sameSiteFlag}`;
  document.cookie =
    `userData=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; ${secureFlag}${sameSiteFlag}`;
};

export const getAuthToken = (): string | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const cookies = document.cookie.split(";");
  const authCookie = cookies.find((cookie) =>
    cookie.trim().startsWith("token="),
  );

  if (!authCookie) {
    return null;
  }

  const [, value] = authCookie.split("=");
  return value ? decodeURIComponent(value) : null;
};

export const getUserDataFromCookies = (): AuthUser | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const cookies = document.cookie.split(";");
  const sessionCookie = cookies.find((cookie) =>
    cookie.trim().startsWith("userData="),
  );

  if (!sessionCookie) {
    return null;
  }

  try {
    const [, value] = sessionCookie.split("=");
    return value ? (JSON.parse(decodeURIComponent(value)) as AuthUser) : null;
  } catch {
    return null;
  }
};
