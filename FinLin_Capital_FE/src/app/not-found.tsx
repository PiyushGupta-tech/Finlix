"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { HomeIcon, WifiIcon } from "@heroicons/react/24/outline";
import { ArrowRightIcon } from "@heroicons/react/20/solid";

export default function NotFound() {
  const router = useRouter();
  return (
    <section className="relative flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      {/* Subtle grid / ambient background */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#80808006_1px,transparent_1px),linear-gradient(to_bottom,#80808006_1px,transparent_1px)] bg-[size:32px_32px]"
        aria-hidden
      />
      <div className="relative">
        {/* Big 404 */}
        <p className="text-8xl font-black tracking-tighter text-slate-800 sm:text-9xl md:text-[10rem]">
          404
        </p>
        <p className="mt-2 text-lg font-semibold uppercase tracking-[0.35em] text-emerald-400 sm:text-xl">
          Page not found
        </p>
        <p className="mx-auto mt-4 max-w-md text-slate-400">
          When the internet won&apos;t work or the page doesn&apos;t exist, you land here. Check your
          connection or head back home.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
          >
            <HomeIcon className="h-5 w-5" />
            Back to Home
          </Link>
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-200 backdrop-blur transition hover:border-emerald-400/30 hover:bg-emerald-400/10 hover:text-emerald-300"
          >
            <ArrowRightIcon className="h-5 w-5 rotate-180" />
            Go back
          </button>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-500">
          <WifiIcon className="h-4 w-4" />
          If you&apos;re offline, reconnect and try again.
        </p>
      </div>
    </section>
  );
}
