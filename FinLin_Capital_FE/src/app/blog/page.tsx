"use client";

import { BookOpenIcon } from "@heroicons/react/24/outline";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

export default function BlogPage() {
  return (
    <section className="min-h-screen bg-slate-950 py-16 px-6 sm:px-12 lg:px-20">
      <div className="mx-auto max-w-4xl">
        <ScrollReveal variant="zoom-in" delay={0}>
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-white sm:text-5xl">Blog</h1>
          <p className="mt-4 text-lg text-slate-300">
            Trading insights, market analysis, and tips to help you trade smarter.
          </p>
        </div>
        </ScrollReveal>

        <ScrollReveal variant="zoom-in" delay={100}>
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-12 text-center backdrop-blur-sm">
          <BookOpenIcon className="mx-auto h-16 w-16 text-emerald-400/60" />
          <h2 className="mt-6 text-xl font-semibold text-white">
            Coming Soon
          </h2>
          <p className="mt-3 max-w-md mx-auto text-slate-400">
            We&apos;re working on valuable content to help you learn trading, manage risk, and stay updated with market trends. Check back soon!
          </p>
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
