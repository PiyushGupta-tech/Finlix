"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, KeyIcon, ChartBarIcon } from "@heroicons/react/20/solid";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

const FinlixHeroBanner = () => {
  const accountData = {
    result: "Ongoing",
    balance: "₹2,19,999",
    equityGain: 48.27,
  };

  return (
    <section className="relative w-full overflow-hidden bg-slate-950">
      <div className="relative aspect-[21/9] min-h-[400px] w-full md:aspect-[3/1] md:min-h-[450px]">
        {/* Background image */}
        <Image
          src="/images/finlix-trading-hero.png"
          alt="Finlix traders with trading charts - Learn Trading, Trade Smart, Get Qualified"
          fill
          className="object-cover"
          priority
          sizes="100vw"
        />

        {/* Dark overlay for better text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/40 to-transparent" />

        {/* Finlix Account dashboard overlay - positioned similar to reference */}
        <ScrollReveal variant="zoom-in" delay={200} className="absolute right-[8%] top-1/2 z-10 w-[280px] -translate-y-1/2 sm:right-[12%] md:w-[320px]">
        <div className="rounded-xl border border-white/10 bg-slate-900/95 p-5 shadow-2xl backdrop-blur-sm">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white font-bold">
              FC
            </span>
            <span className="text-lg font-bold text-white">Finlix Account</span>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Result
              </p>
              <p className="text-base font-semibold text-emerald-400">
                {accountData.result}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Balance
              </p>
              <p className="text-lg font-bold text-white">{accountData.balance}</p>
            </div>
          </div>

          {/* Equity curve preview */}
          <div className="mb-4 h-16 rounded-lg bg-slate-800/50 p-2">
            <div className="flex h-full items-end gap-0.5">
              {[0.3, 0.45, 0.5, 0.6, 0.55, 0.7, 0.75, 0.85, 0.9, 1].map(
                (h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t bg-emerald-400/80 transition-all"
                    style={{ height: `${h * 100}%` }}
                  />
                )
              )}
            </div>
            <p className="mt-1 text-right text-xs font-semibold text-emerald-400">
              +{accountData.equityGain}%
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-600/80"
            >
              <KeyIcon className="h-4 w-4" />
              Credentials
            </button>
            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-600/80"
            >
              <ChartBarIcon className="h-4 w-4" />
              Account Metrics
            </button>
          </div>
        </div>
        </ScrollReveal>

        {/* Finlix headline overlay - bottom left */}
        <ScrollReveal variant="zoom-in" delay={0} className="absolute bottom-8 left-6 z-10 max-w-md sm:left-12 md:bottom-12 md:left-16">
          <h2 className="text-3xl font-black leading-tight text-white sm:text-4xl md:text-5xl">
            Learn Trading. Trade Smart. Get Qualified.
          </h2>
          <p className="mt-2 text-base font-medium text-white/90 sm:text-lg">
            Up to ₹1Cr simulated capital
          </p>
          <Link
            href="/services"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Start Your Challenge
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default FinlixHeroBanner;
