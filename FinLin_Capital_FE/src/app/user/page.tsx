"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { ArrowRightIcon } from "@heroicons/react/20/solid";
import { toast } from "react-toastify";

import Challenge from "@/components/UserDashboard/Challenge/Challenge";
import SkeletonLoader from "@/components/SkeletonLoading/SkeletonLoading";
import AngelOneAuthDialog from "@/components/AngelOneAuthDialog/AngelOneAuthDialog";
import { useMarketStatus } from "@/hooks/useMarketStatus";
import { formatCurrency } from "@/utils/numberFormat";
import { hasAngelOneCookies } from "@/utils/cookieUtils";

import { useGetUserDashboardCardsDataQuery } from "../store/apis/user/userDashboard";
import type { RootState } from "../store/store";
import { USER_DASHBOARD_CARDS_KEYS, cardsDataForTrade } from "./UserDashboard.data";

type CardConfig = (typeof cardsDataForTrade)[number];
const heroHighlights = [
  "Live metrics that mirror institutional prop-desk dashboards.",
  "Drawdown guardrails so you focus on consistency, not guesswork.",
  "Funded tiers that scale with your discipline and trade data.",
];

export default function UserDashboardPage() {
  const { data, isLoading, isError } = useGetUserDashboardCardsDataQuery(undefined,{refetchOnFocus:true});
  const userDetails = useSelector((state: RootState) => state.auth.user);
  const showChallengesDialog = useSelector(
    (state: RootState) => state.tradeReducer.showChallengesDialog
  );
  const [showMetrics, setShowMetrics] = useState(false);
  const [showAngelOneDialog, setShowAngelOneDialog] = useState(false);
  const [hasCheckedCookies, setHasCheckedCookies] = useState(false);



  // Check market status and show toast if closed
  const { isMarketOpen, checkAndNotify } = useMarketStatus({
    showToastOnClosed: true,
    toastMessage:
      "Market is currently closed. You can view your portfolio but cannot trade.",
  });

  // Check if cookies exist and show dialog if missing
  useEffect(() => {
    if (!hasCheckedCookies) {
      // Check if cookies exist
      const hasCookies = hasAngelOneCookies();
      
      if (!hasCookies) {
        console.log("⚠️ Missing AngelOne cookies - showing authentication dialog");
        setShowAngelOneDialog(true);
      }
      
      setHasCheckedCookies(true);
    }
  }, [hasCheckedCookies]);

  // Delay showing metrics for animation effect
  useEffect(() => {
    const timer = setTimeout(() => setShowMetrics(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleAngelOneAuthComplete = () => {
    setShowAngelOneDialog(false);
    toast.success(
      "🎉 Successfully authenticated! You are now authenticated for the next 24 hours. You will need to authenticate again tomorrow.",
      {
        position: "top-center",
        autoClose: 8000,
      }
    );
  };

  const handleAngelOneSkip = () => {
    setShowAngelOneDialog(false);
    toast.info(
      "Skipped Angel One authentication. You can authenticate later from your profile.",
      {
        position: "top-right",
        autoClose: 5000,
      }
    );
  };

  // Prepare cards with formatted values
  const formattedCards = useMemo(() => {
    if (!data) return [];
    const metricLookup: Record<CardConfig["identifier"], number> = {
      activeChallenges: data.activeChallenges,
      totalPL: data.totalPL,
      totalTrades: data.totalTrades,
      totalPLPercentage: data.totalPLPercentage,
    };

    return cardsDataForTrade.map((card) => {
      const rawValue = metricLookup[card.identifier];
      const displayValue =
        card.identifier === USER_DASHBOARD_CARDS_KEYS.totalPL
          ? `₹${formatCurrency(rawValue)}`
          : formatCurrency(rawValue, false);

      return { ...card, displayValue };
    });
  }, [data]);

  if (isLoading || !data) {
    return (
      <div className={showChallengesDialog ? "blur-sm" : undefined}>
        <SkeletonLoader />
      </div>
    );
  }

  if (isError) {
    return (
      <div className={showChallengesDialog ? "blur-sm" : undefined}>
        <div className="mt-20 text-center text-red-400">
          Unable to load your dashboard right now. Please try again later.
        </div>
      </div>
    );
  }

  const userName = userDetails?.firstName ?? "Trader";

  return (
    <>
      <AngelOneAuthDialog
        showDialog={showAngelOneDialog}
        onClose={handleAngelOneAuthComplete}
        onSkip={handleAngelOneSkip}
      />

      <div className={showChallengesDialog ? "blur-sm" : undefined}>
        <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
        <div className="mx-auto px-16 lg:px-24">
          <div className="space-y-12">
            <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
              <div className="pointer-events-none absolute -top-36 right-0 h-72 w-72 translate-x-12 rounded-full bg-emerald-400/15 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 left-0 h-60 w-60 -translate-x-12 rounded-full bg-indigo-500/10 blur-3xl" />
              <div className="relative space-y-6">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
                  Trader Command Center
                </span>
                <h1 className="text-3xl font-black leading-tight sm:text-5xl">
                  Welcome back, <span className="text-emerald-300">{userName}</span>
                </h1>
                <p className="max-w-2xl text-sm text-slate-200/90 sm:text-lg">
                  Monitor your funded journey with clear profit, trade-count, and drawdown visibility—precisely how a professional prop desk expects.
                </p>
                <ul className="space-y-3 text-sm text-slate-200/80 sm:text-base">
                  {heroHighlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-2xl bg-white/5 p-3 backdrop-blur-sm"
                    >
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </header>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-emerald-200 sm:text-2xl">
                  Performance snapshot
                </h2>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                  Updates in real time
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {formattedCards.map((card, index) =>
                  showMetrics ? (
                    <DashboardCard key={card.identifier} card={card} />
                  ) : (
                    <SkeletonLoader key={card.identifier ?? index} />
                  ),
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold sm:text-3xl">
                    Active challenges
                  </h2>
                  <p className="text-sm text-slate-200/80 sm:text-base">
                    Drill into evaluation phases, monitor drawdowns, and review your trade history.
                  </p>
                </div>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:border-emerald-300 hover:text-emerald-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80"
                >
                  Explore new tiers
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/40 p-4 sm:p-6">
                <Challenge
                  challengesData={
                    // Sort challenges by createdAt (oldest first) to ensure proper naming
                    [...(data.challenges ?? [])].sort((a, b) => {
                      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                      return dateA - dateB;
                    })
                  }
                  isLoading={isLoading}
                  isMarketOpen={isMarketOpen}
                  onMarketClosedAttempt={checkAndNotify}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
    </>
  );
}

type DashboardCardProps = {
  card: CardConfig & { displayValue: string };
};

function DashboardCard({ card }: DashboardCardProps) {
  return (
    <div className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/70 via-slate-900/40 to-slate-900/70 p-6 shadow-lg transition hover:border-emerald-300/70 hover:shadow-emerald-500/20">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
          {card.mainTitle}
        </p>
        <span className="h-2 w-2 rounded-full bg-emerald-300/70 transition group-hover:bg-emerald-200" />
      </div>
      <p className="text-3xl font-bold text-white sm:text-4xl">
        {card.displayValue}
      </p>
      <p className="text-sm text-slate-200/70">{card.subText}</p>
    </div>
  );
}
