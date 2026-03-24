"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@heroicons/react/20/solid";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

import TempCards from "./TempCards";

export default function ServicesPage() {
  return (
    <section className="min-h-screen bg-slate-950 rounded-2xl py-12">
      <div className="mx-auto max-w-6xl px-16 lg:px-24">
        {/* <div className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-8 sm:p-12 shadow-2xl">
          <div className="pointer-events-none absolute -top-40 right-1/2 h-80 w-80 translate-x-1/2 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-0 h-48 w-48 -translate-x-16 translate-y-16 rounded-full bg-emerald-500/10 blur-2xl" />

          <div className="relative space-y-10 text-white">
            <header className="max-w-3xl space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
                Challenge Marketplace
              </span>
              <h1 className="text-3xl font-black leading-tight sm:text-5xl">
                Choose your funded pathway{" "}
                <span className="block text-emerald-300">
                  tailored to how you trade.
                </span>
              </h1>
              <p className="text-sm text-slate-200/90 sm:text-lg">
                Every Finlix challenge replicates the exact risk controls of a
                professional prop desk. Progress through evaluations without
                risking capital, prove disciplined performance, and scale into a
                funded account with real profit sharing.
              </p>
              <ul className="space-y-3 text-sm text-slate-200/80 sm:text-base">
                {serviceHighlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl bg-white/5 p-3 backdrop-blur-sm"
                  >
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-4 pt-4">
                <Link
                  href="/user"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Go to dashboard
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  Talk to our team
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </header>

            <div className="grid gap-4 text-white sm:grid-cols-3">
              {serviceStats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center backdrop-blur-sm transition hover:border-emerald-300/70 hover:bg-white/10"
                >
                  <p className="text-3xl font-black text-emerald-300 sm:text-4xl">
                    {stat.value}
                  </p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200/70">
                    {stat.label}
                  </p>
                  <p className="mt-3 text-xs text-slate-200/80">
                    {stat.caption}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div> */}

        <ScrollReveal variant="zoom-in" delay={0}>
        <div className="mt-12 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl backdrop-blur-sm sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 text-white">
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">
                Select your evaluation tier
              </h2>
              <p className="text-sm text-slate-200/80 sm:text-base">
                Explore account sizes, drawdown rules, and phase targets. Pick the
                challenge that matches your strategy and risk appetite.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:border-emerald-300 hover:text-emerald-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80"
            >
              Need guidance?
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8">
            <TempCards />
          </div>
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
