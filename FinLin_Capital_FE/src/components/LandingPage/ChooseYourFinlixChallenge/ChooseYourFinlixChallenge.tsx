"use client";

import { useState } from "react";
import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";
import {
  Squares2X2Icon,
  RocketLaunchIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";

type ChallengeType = "2-step" | "1-step";

const ChooseYourFinlixChallenge = () => {
  const [selected, setSelected] = useState<ChallengeType>("2-step");

  const cardBase =
    "group relative flex h-full min-h-[120px] w-full items-center gap-5 rounded-2xl border p-6 text-left transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-[140px]";
  const cardSelected =
    "border-emerald-400/50 bg-gradient-to-br from-emerald-400/[0.08] to-transparent shadow-[0_0_0_1px_rgba(16,185,129,0.2),0_0_50px_-8px_rgba(16,185,129,0.35)]";
  const cardUnselected =
    "border-white/[0.08] bg-slate-900/40 backdrop-blur-md hover:border-white/20 hover:bg-slate-900/60";

  return (
    <section className="relative w-full overflow-hidden bg-slate-950 py-28 px-6 sm:px-12 lg:px-20">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:32px_32px]" />
        <div className="pointer-events-none absolute top-0 left-1/2 h-80 w-[700px] -translate-x-1/2 bg-gradient-to-b from-emerald-500/[0.06] via-transparent to-transparent blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-48 w-[500px] -translate-x-1/2 bg-emerald-500/[0.02] blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Header block */}
        <ScrollReveal variant="zoom-in" delay={0}>
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-400">
            Evaluation Paths
          </p>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
            Choose Your Finlix Challenge
          </h2>
          <p className="mt-6 max-w-2xl mx-auto text-[15px] leading-[1.7] text-slate-400 sm:text-base">
            Complete Finlix&apos;s Trading Objectives to become eligible to gain
            your demo Finlix Account.
          </p>
        </div>
        </ScrollReveal>

        {/* Divider */}
        <ScrollReveal variant="fade-up" delay={100}>
        <div className="mx-auto mt-14 h-px w-24 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </ScrollReveal>

        {/* Cards */}
        <ScrollReveal variant="zoom-in" delay={200}>
        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:max-w-[680px] sm:mx-auto sm:gap-8">
          <button
            type="button"
            onClick={() => setSelected("2-step")}
            className={`${cardBase} ${selected === "2-step" ? cardSelected : cardUnselected}`}
          >
            <div
              className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
                selected === "2-step"
                  ? "bg-emerald-400/25 text-emerald-300"
                  : "bg-white/[0.06] text-slate-400 group-hover:bg-white/10 group-hover:text-slate-300"
              }`}
            >
              <Squares2X2Icon className="h-6 w-6" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-semibold tracking-tight text-white">
                2-Step
              </p>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Standard 2-phase
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelected("1-step")}
            className={`${cardBase} ${selected === "1-step" ? cardSelected : cardUnselected}`}
          >
            <span className="absolute right-4 top-4 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-emerald-300">
              New
            </span>
            <div
              className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
                selected === "1-step"
                  ? "bg-emerald-400/25 text-emerald-300"
                  : "bg-white/[0.06] text-slate-400 group-hover:bg-white/10 group-hover:text-slate-300"
              }`}
            >
              <RocketLaunchIcon className="h-6 w-6" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1 pr-14">
              <p className="text-[17px] font-semibold tracking-tight text-white">
                1-Step
              </p>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Single step to Finlix Account
              </p>
            </div>
          </button>
        </div>
        </ScrollReveal>

        {/* CTA */}
        <ScrollReveal variant="zoom-in" delay={300}>
        <div className="mt-14 flex justify-center">
          <Link
            href="/services"
            className="group inline-flex items-center gap-2.5 rounded-full bg-emerald-400 px-10 py-4 text-[15px] font-semibold text-slate-900 transition-all duration-300 hover:bg-emerald-300 hover:shadow-[0_0_30px_-5px_rgba(16,185,129,0.4)] hover:shadow-emerald-400/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            View {selected === "2-step" ? "2-Step" : "1-Step"} Challenges
            <ArrowRightIcon className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default ChooseYourFinlixChallenge;
