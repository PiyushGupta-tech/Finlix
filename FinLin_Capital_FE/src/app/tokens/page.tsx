"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

import type { RootState } from "../store/store";

function TokensPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Track if component is mounted to prevent hydration mismatch
  const [isMounted, setIsMounted] = useState(false);

  // Get auth state
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  // Get clientCode from Redux/localStorage
  const angelOneCredentials = useSelector(
    (state: RootState) => state.angelOneCredentials
  );
  const [clientCode, setClientCode] = useState<string>("");

  // Set mounted flag after hydration
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Load clientCode from localStorage or Redux on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedClientCode =
        localStorage.getItem("angelOne_clientCode") ||
        angelOneCredentials.clientCode ||
        "";

      setClientCode(storedClientCode);

      console.log("🔍 Loaded Client Code:", {
        clientCode: storedClientCode
          ? `${storedClientCode.substring(0, 5)}...`
          : "empty",
        source: storedClientCode
          ? "localStorage"
          : angelOneCredentials.clientCode
          ? "Redux"
          : "none",
      });
    }
  }, [angelOneCredentials.clientCode]);

  const [status, setStatus] = useState<"processing" | "success" | "error">(
    "processing"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const isLoading = status === "processing";

  useEffect(() => {
    const processTokens = async () => {
      try {
        console.log("🔍 Processing tokens from URL...");
        console.log("📍 Current URL:", window.location.href);

        // Get tokens from URL (these come from AngelOne OAuth redirect)
        const authToken =
          searchParams.get("authToken") || searchParams.get("auth_token");
        const refreshToken =
          searchParams.get("refreshToken") || searchParams.get("refresh_token");
        const feedToken =
          searchParams.get("feedToken") || searchParams.get("feed_token");

        console.log("📦 Tokens from URL:", {
          authToken: authToken ? `${authToken.substring(0, 20)}...` : "missing",
          refreshToken: refreshToken
            ? `${refreshToken.substring(0, 20)}...`
            : "missing",
          feedToken: feedToken ? `${feedToken.substring(0, 20)}...` : "missing",
        });

        console.log("🔑 Client Code:", {
          clientCode: clientCode ? clientCode : "missing",
        });

        // Check if all required tokens are present
        if (!authToken || !refreshToken || !feedToken) {
          console.error("❌ Missing required tokens in URL");
          const missing: string[] = [];
          if (!authToken) missing.push("authToken");
          if (!refreshToken) missing.push("refreshToken");
          if (!feedToken) missing.push("feedToken");

          setStatus("error");
          setErrorMessage(
            `Missing required tokens in URL: ${missing.join(
              ", "
            )}. Please try authenticating again.`
          );
          toast.error("Missing required tokens. Please try again.");
          return;
        }

        // Check if clientCode is configured
       

        

        // Store tokens directly in cookies (no backend API call)
        // Store as plain strings (no JSON.stringify) to avoid %22 encoding issues
        const ONE_DAY_IN_SECONDS = 1 * 24 * 60 * 60;

        document.cookie = `authToken=${encodeURIComponent(
          authToken,
        )}; path=/; max-age=${ONE_DAY_IN_SECONDS}; secure; samesite=strict`;
        document.cookie = `refreshToken=${encodeURIComponent(
          refreshToken,
        )}; path=/; max-age=${ONE_DAY_IN_SECONDS}; secure; samesite=strict`;
        document.cookie = `feedToken=${encodeURIComponent(
          feedToken,
        )}; path=/; max-age=${ONE_DAY_IN_SECONDS}; secure; samesite=strict`;
        document.cookie = `clientCode=${encodeURIComponent(
          clientCode,
        )}; path=/; max-age=${ONE_DAY_IN_SECONDS}; secure; samesite=strict`;
        document.cookie = `isCurrent=YES; path=/;max-age=${ONE_DAY_IN_SECONDS}; secure; samesite=strict`;
        setStatus("success");

        toast.success(
          "🎉 AngelOne authentication successful! You are authenticated for the next 24 hours."
        );

        // Redirect to user dashboard after successful authentication
        console.log("🔄 Redirecting to /user in 2 seconds...");
        setTimeout(() => {
          router.push("/user");
        }, 2000);
      } catch (error: unknown) {
        console.error("❌ Error processing tokens:", error);
        const errorObj = error as {
          data?: { message?: string };
          message?: string;
          status?: number;
        };
        console.error("📋 Error details:", {
          message: errorObj.data?.message || errorObj.message,
          status: errorObj.status,
          data: errorObj.data,
        });

        setStatus("error");
        setErrorMessage(
          errorObj.data?.message ||
            errorObj.message ||
            "Failed to process authentication tokens"
        );

        toast.error("Authentication failed. Please try again.");
      }
    };

    processTokens();
  }, [searchParams, router, isAuthenticated, clientCode]);

  // Show loading while checking auth or before mount (to prevent hydration mismatch)
  if (!isMounted || !isAuthenticated) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-12">
        <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
          <div className="flex justify-center">
            <div className="h-16 w-16 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent"></div>
          </div>
          <div className="space-y-2 text-center">
            <h1
              className="text-2xl font-bold text-white"
              suppressHydrationWarning
            >
              Checking Authentication
            </h1>
            <p className="text-sm text-slate-200/80">Please wait...</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-12">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
        <div className="flex justify-center">
          {status === "processing" && (
            <div className="h-16 w-16 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent"></div>
          )}
          {status === "success" && (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/20">
              <svg
                className="h-8 w-8 text-emerald-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          )}
          {status === "error" && (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-400/20">
              <svg
                className="h-8 w-8 text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
          )}
        </div>

        <div className="space-y-2 text-center">
          <h1
            className="text-2xl font-bold text-white"
            suppressHydrationWarning
          >
            {status === "processing" && "Processing Authentication"}
            {status === "success" && "Authentication Successful!"}
            {status === "error" && "Authentication Failed"}
          </h1>
          <p className="text-sm text-slate-200/80" suppressHydrationWarning>
            {status === "processing" &&
              isLoading &&
              "Verifying your AngelOne credentials..."}
            {status === "processing" &&
              !isLoading &&
              "Extracting authentication tokens..."}
            {status === "success" &&
              "Your AngelOne account has been successfully linked. You are authenticated for the next 24 hours. Redirecting to dashboard..."}
            {status === "error" && errorMessage}
          </p>
        </div>

        {status === "success" && (
          <div className="space-y-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4">
            <div className="flex items-center gap-2 text-sm text-emerald-300">
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Tokens stored securely</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-emerald-300">
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Ready to execute trades</span>
            </div>
            <p className="text-xs text-emerald-300/70">
              Redirecting to dashboard in 2 seconds...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="flex justify-center">
            <button
              onClick={() => router.push("/user")}
              className="rounded-xl bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function TokensPage() {
  return (
    <Suspense
      fallback={
        <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-12">
          <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
            <div className="text-center">
              <p className="text-lg font-semibold text-white">Loading...</p>
            </div>
          </div>
        </section>
      }
    >
      <TokensPageContent />
    </Suspense>
  );
}
