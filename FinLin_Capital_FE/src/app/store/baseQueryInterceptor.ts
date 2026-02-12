import {
  fetchBaseQuery,
  FetchBaseQueryError,
  BaseQueryFn,
} from "@reduxjs/toolkit/query/react";
import type {
  BaseQueryApi,
  FetchArgs,
  FetchBaseQueryMeta,
} from "@reduxjs/toolkit/query/react";
import { clearAuthCookies, getAuthToken } from "@/lib/auth";
import { usePathname } from "next/navigation";

// Use relative URL that goes through Next.js rewrite proxy to avoid CORS
// This proxies requests from /api/v1/* to the backend server
const baseUrl = 
  typeof window !== "undefined" 
    ? "/api/v1" // Client-side: use relative URL (goes through Next.js rewrite)
    : process.env.NEXT_PUBLIC_BACKEND_URL 
      ? `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/v1` // Server-side: use env var if set
      : "http://localhost:4000/api/v1"; // Fallback for server-side rendering

const baseQuery = fetchBaseQuery({
  baseUrl,
  credentials: "include",
  prepareHeaders: (headers) => {
    const token = getAuthToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryInterceptor: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  Record<string, unknown>,
  FetchBaseQueryMeta
> = async (
  args: string | FetchArgs,
  api: BaseQueryApi,
  extraOptions: Record<string, unknown>,
) => {
  const result = await baseQuery(args, api, extraOptions);
  const rawStatus = result?.error?.status;
  const status =
    typeof rawStatus === "string" ? parseInt(rawStatus, 10) : rawStatus;

  if (status && status === 401 || status === 403) {
    clearAuthCookies();
    if (typeof window !== "undefined" && window.location.pathname !== "/") {
      window.location.href = "/";
    }
  }

  return result;
};

export default baseQueryInterceptor;
