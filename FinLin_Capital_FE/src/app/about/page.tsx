"use client";

import Image from "next/image";
import Link from "next/link";
import {
  SparklesIcon,
  UserGroupIcon,
  GlobeAltIcon,
  ChartBarIcon,
  AcademicCapIcon,
  RocketLaunchIcon,
  KeyIcon,
} from "@heroicons/react/24/outline";
import { ArrowRightIcon } from "@heroicons/react/20/solid";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

const whatsappLink = "https://wa.me/918368570384";

export default function AboutPage() {
  const accountData = {
    result: "Ongoing",
    balance: "₹2,19,999",
    equityGain: 48.27,
  };

  return (
    <section className="min-h-screen bg-slate-950 text-white">
      {/* Hero Section - Trading theme image with Finlix overlay */}
      <div className="relative overflow-hidden">
        <div className="relative aspect-[21/9] min-h-[420px] w-full md:aspect-[3/1] md:min-h-[480px]">
          <Image
            src="/images/about-trading-hero.png"
            alt="Finlix - Education-First Trading Platform"
            fill
            className="object-cover blur-2xl"
            priority
            sizes="100vw"
          />
          {/* Finlix gradient overlay - emerald/slate tint */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/50 to-transparent" />
          <div className="absolute inset-0 bg-emerald-950/20" />

          {/* Finlix Account card overlay */}
          <ScrollReveal variant="zoom-in" delay={200} className="absolute right-[8%] top-1/2 z-10 w-[280px] -translate-y-1/2 sm:right-[12%] md:w-[320px]">
            <div className="rounded-xl border border-emerald-400/20 bg-slate-900/95 p-5 shadow-2xl backdrop-blur-sm">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white font-bold">
                  FC
                </span>
                <span className="text-lg font-bold text-white">Finlix Account</span>
              </div>
              <div className="mb-4 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Result</p>
                  <p className="text-base font-semibold text-emerald-400">{accountData.result}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Balance</p>
                  <p className="text-lg font-bold text-white">{accountData.balance}</p>
                </div>
              </div>
              <div className="mb-4 h-14 rounded-lg bg-slate-800/50 p-2">
                <div className="flex h-full items-end gap-0.5">
                  {[0.3, 0.5, 0.6, 0.7, 0.85, 0.9, 1].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-emerald-400/80" style={{ height: `${h * 100}%` }} />
                  ))}
                </div>
                <p className="mt-1 text-right text-xs font-semibold text-emerald-400">+{accountData.equityGain}%</p>
              </div>
              <div className="flex gap-2">
                <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-2 text-xs font-semibold text-white">
                  <KeyIcon className="h-4 w-4" /> Credentials
                </span>
                <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-2 text-xs font-semibold text-white">
                  <ChartBarIcon className="h-4 w-4" /> Account Metrics
                </span>
              </div>
            </div>
          </ScrollReveal>

          {/* Headline overlay - bottom left, Finlix theme */}
          <ScrollReveal variant="zoom-in" delay={0} className="absolute bottom-10 left-6 z-10 max-w-md sm:left-12 md:bottom-14 md:left-16">
            <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl md:text-5xl">
              More Power, Less Risk.
            </h1>
            <p className="mt-3 text-base font-medium text-slate-200 sm:text-lg">
              Up to ₹1Cr simulated capital
            </p>
            <Link
              href="/services"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300"
            >
              Start Your Challenge
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 shadow-lg transition hover:bg-emerald-400"
              aria-label="WhatsApp"
            >
              <svg className="h-6 w-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </a>
          </ScrollReveal>
        </div>

        {/* About label above fold */}
        <div className="relative mx-auto max-w-7xl px-6 pt-8 sm:px-12 lg:px-20">
          <ScrollReveal variant="fade-up" delay={0}>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-400">
              About Finlix
            </p>
            <p className="mt-2 max-w-2xl text-slate-400">
              Making trading accessible through education, simulated environments, and funded accounts.
            </p>
          </ScrollReveal>
        </div>
      </div>

      {/* Who We Are - Mission */}
      <div className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-20">
          <ScrollReveal variant="zoom-in" delay={0}>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Who We Are
            </h2>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-slate-300">
              <span className="font-semibold text-white">
                Finlix started with a simple and powerful idea: to help talented traders unlock their potential.
              </span>{" "}
              Finlix is an education-first prop trading platform that makes trading accessible through simulated environments by empowering traders who are ready to perform but not yet backed by sufficient capital. We create a space where traders can learn, practice, test their skills in realistic market conditions, and if they meet the required criteria, become eligible for funded accounts and profit sharing.
            </p>
          </ScrollReveal>

          {/* Stats - Split containers */}
          <div className="mt-10 flex flex-wrap gap-4">
            <ScrollReveal variant="zoom-in" delay={100}>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-6 py-5 backdrop-blur-sm sm:gap-4 sm:px-8 sm:py-6">
                <SparklesIcon className="h-6 w-6 shrink-0 text-emerald-400" strokeWidth={2} />
                <div className="leading-tight">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Since</p>
                  <p className="text-xl font-bold text-emerald-400 sm:text-2xl">2024</p>
                </div>
              </div>
            </ScrollReveal>
            <ScrollReveal variant="zoom-in" delay={150}>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-6 py-5 backdrop-blur-sm sm:gap-4 sm:px-8 sm:py-6">
                <UserGroupIcon className="h-6 w-6 shrink-0 text-emerald-400" strokeWidth={2} />
                <div className="leading-tight">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Traders</p>
                  <p className="text-xl font-bold text-emerald-400 sm:text-2xl">India+</p>
                </div>
              </div>
            </ScrollReveal>
            <ScrollReveal variant="zoom-in" delay={200}>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-6 py-5 backdrop-blur-sm sm:gap-4 sm:px-8 sm:py-6">
                <GlobeAltIcon className="h-6 w-6 shrink-0 text-emerald-400" strokeWidth={2} />
                <div className="leading-tight">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Based In</p>
                  <p className="text-xl font-bold text-emerald-400 sm:text-2xl">Delhi</p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>

      {/* Our Vision + Feature Cards */}
      <div className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-20">
          <ScrollReveal variant="zoom-in" delay={0}>
            <h2 className="text-center text-3xl font-bold text-white sm:text-4xl">
              Our Vision
            </h2>
            <p className="mx-auto mt-6 max-w-3xl text-center text-lg text-slate-300">
              Our goal is to become India&apos;s leading education-first prop trading platform and the top choice for disciplined traders by supporting them with top-tier products, continuous innovation, and a clear path from learning to funding.
            </p>
          </ScrollReveal>

          <div className="mt-16 grid gap-6 md:grid-cols-3">
            <ScrollReveal variant="zoom-in" delay={100}>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition hover:border-emerald-400/30 hover:bg-white/[0.07]">
                <ChartBarIcon className="h-12 w-12 text-emerald-400" strokeWidth={1.5} />
                <h3 className="mt-6 text-xl font-bold text-white">Supporting Growth</h3>
                <p className="mt-3 text-slate-400">
                  We create an environment that helps traders grow and follow their trading passion via simulated environments towards a professional level.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal variant="zoom-in" delay={200}>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition hover:border-emerald-400/30 hover:bg-white/[0.07]">
                <AcademicCapIcon className="h-12 w-12 text-emerald-400" strokeWidth={1.5} />
                <h3 className="mt-6 text-xl font-bold text-white">Built on Fairness</h3>
                <p className="mt-3 text-slate-400">
                  Fairness is at the heart of everything we do, from setting the rules of the Finlix Challenge to how we reward success and qualify traders.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal variant="zoom-in" delay={300}>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition hover:border-emerald-400/30 hover:bg-white/[0.07]">
                <RocketLaunchIcon className="h-12 w-12 text-emerald-400" strokeWidth={1.5} />
                <h3 className="mt-6 text-xl font-bold text-white">Beyond Simulated Trading</h3>
                <p className="mt-3 text-slate-400">
                  Top performers progress through our evaluation phases to earn funded accounts with real profit-sharing and ongoing support.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>

      {/* Team / Community Section - unique visual, no repeated images */}
      <div className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-20">
          <ScrollReveal variant="zoom-in" delay={0}>
            <h2 className="text-center text-3xl font-bold text-white sm:text-4xl">
              The Finlix Team
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-slate-400">
              We&apos;re building India&apos;s education-first prop trading ecosystem with discipline, transparency, and trader success at the core.
            </p>
            <div className="relative mt-12 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-800/50 to-emerald-950/30">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:32px_32px]" />
              <div className="relative flex flex-col items-center justify-center gap-8 p-12 md:flex-row md:gap-16">
                <Image
                  src="/OurPromise.svg"
                  alt="Finlix promise - disciplined trading"
                  width={280}
                  height={200}
                  className="opacity-80"
                />
                <div className="flex-1 space-y-4 text-center md:text-left">
                  <p className="text-lg font-medium text-white">
                    Learn → Practice → Get Evaluated → Get Funded → Scale → Receive Payouts
                  </p>
                  <p className="text-slate-400">
                    Our ecosystem is designed for traders who want to grow — not gamble. Join a community focused on disciplined, rule-based trading.
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* Our Founders */}
      <div className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-20">
          <ScrollReveal variant="zoom-in" delay={0}>
            <h2 className="text-center text-3xl font-bold text-white sm:text-4xl">
              Our Founders
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-slate-400">
              Nikhil Anand (Founder) and Nancy Singh (Co-Founder)
            </p>
          </ScrollReveal>

          <div className="mt-12 grid gap-8 md:grid-cols-2 md:items-stretch">
            <ScrollReveal variant="zoom-in" delay={100} className="h-full">
              <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-2xl font-bold text-emerald-400">
                  NA
                </div>
                <h3 className="mt-6 text-xl font-bold text-white">Nikhil Anand</h3>
                <p className="text-emerald-400">Founder</p>
                <p className="mt-4 flex-1 text-slate-400 leading-relaxed">
                  Nikhil has professional experience in equity dealing, market execution, investment advisory, and research-based decision support. He has worked with live markets, trade execution, risk-management systems, and interpreting market data to provide structured insights to retail and high-net-worth traders.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal variant="zoom-in" delay={200} className="h-full">
              <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-2xl font-bold text-emerald-400">
                  NS
                </div>
                <h3 className="mt-6 text-xl font-bold text-white">Nancy Singh</h3>
                <p className="text-emerald-400">Co-Founder</p>
                <p className="mt-4 flex-1 text-slate-400 leading-relaxed">
                  Nancy is a finance professional with over 4 years of hands-on experience in the Indian and Forex markets. Her expertise spans price-action trading, market research, risk evaluation, and strategic trade execution.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="border-t border-white/10 py-12">
        <div className="mx-auto max-w-4xl px-6 sm:px-12 lg:px-20">
          <ScrollReveal variant="fade-up" delay={0}>
            <p className="text-center text-sm text-slate-500">
              Please note that all accounts we provide to our clients are demo accounts with fictitious funds and any trading is in a simulated environment only. For more information, feel free to visit our{" "}
              <Link href="/rules" className="text-emerald-400 hover:text-emerald-300">
                Rules
              </Link>{" "}
              section.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300"
              >
                Get Started
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
