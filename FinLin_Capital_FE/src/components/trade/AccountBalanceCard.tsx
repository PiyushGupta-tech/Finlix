"use client";

import type { ChallengesInterfaces } from "@/components/UserDashboard/Challenge/Challenge.Data";

type AccountBalanceCardProps = {
  availableBalance: number;
  activeChallenge: ChallengesInterfaces | null;
  challengeName: string;
};

export default function AccountBalanceCard({
  availableBalance,
  activeChallenge,
  challengeName,
}: AccountBalanceCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-white shadow-2xl backdrop-blur-sm">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200">
            Account Balance
          </p>
          {activeChallenge && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Phase {activeChallenge.phase}
            </span>
          )}
        </div>
        <p className="text-3xl font-bold text-emerald-300">
          ₹{availableBalance.toLocaleString("en-IN")}
        </p>
        <div className="flex items-center justify-between">
          <p className="text-sm text-white/80">
            {activeChallenge
              ? `${challengeName} • ${activeChallenge.totalTrades} trades`
              : "Balance updates when executions settle or P/L accrues intraday."}
          </p>
          {activeChallenge && (
            <p
              className={`text-sm font-semibold ${
                activeChallenge.totalPL >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {activeChallenge.totalPL >= 0 ? "+" : ""}₹
              {activeChallenge.totalPL.toLocaleString("en-IN")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

