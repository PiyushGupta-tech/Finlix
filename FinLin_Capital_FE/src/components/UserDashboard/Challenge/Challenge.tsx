"use client";

import { useMemo, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

import Accordion from "@/components/Accordion/Accordion";
import ProgressBar from "@/components/ProgressBar/ProgressBar";
import GenericTable, { type CustomColumnDef } from "@/components/admin/GenericTable/GenericTable";
import { getChallengeNameFromUuid } from "@/lib/challengeNames";
import { setActiveChallenge, type ActiveChallengeData } from "@/app/store/slices/user/activeChallengeSlice";
import type { AppDispatch } from "@/app/store/store";
import { formatCurrency, formatRupees, formatDecimal } from "@/utils/numberFormat";

import WithdrawFunds from "./WithdrawFunds";
import {
  CHALLENGE_TRADING_HISTORY_INTERFACE,
  CHALLENGES_CARDS_DATA,
  type ChallengesInterfaces,
} from "./Challenge.Data";

type ChallengeProps = {
  challengesData: ChallengesInterfaces[];
  isLoading: boolean;
  isMarketOpen?: boolean;
  onMarketClosedAttempt?: () => void;
};

const Challenge = ({
  challengesData,
  isLoading,
  isMarketOpen = true, // Default to true if not provided (commented out - not used yet)
  onMarketClosedAttempt, // Commented out - not used yet
}: ChallengeProps) => {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  const tradingHistoryColDefs = useMemo<
    CustomColumnDef<CHALLENGE_TRADING_HISTORY_INTERFACE>[]
  >(
    () => [
      { field: "stockSymbol", headerName: "Stock Symbol" },
      { field: "stockName", headerName: "Stock Name" },
      { field: "boughtOn", headerName: "Bought On" },
      { field: "soldOn", headerName: "Sold On" },
      { field: "totalPL", headerName: "Total P/L" },
      { field: "totalPLPercentage", headerName: "Total P/L Percentage" },
      { field: "marketType", headerName: "Market Type" },
    ],
    [],
  );

  // Sort challenges: active first, then inactive
  // Must be called before any early returns (React Hooks rules)
  const sortedChallenges = useMemo(() => {
    return [...challengesData].sort((a, b) => {
      // Active challenges come first (true > false)
      if (a.active && !b.active) return -1;
      if (!a.active && b.active) return 1;
      return 0; // Keep original order for same status
    });
  }, [challengesData]);

  if (isLoading) {
    return <ChallengeSkeleton />;
  }

  return (
    <div className="flex flex-col gap-2">
      {sortedChallenges.map((challenge) => {
        const progressBarProps = {
          maxLossAllowed: challenge.maxLossAllowed,
          targetAchieved: challenge.targetAchieved,
          target: challenge.target,
          totalLoss: challenge.totalLoss,
          drawdownToday: challenge.drawdownToday,
          maxDailyDrawdown: challenge.maxDailyDrawdown,
          targetRemaining: challenge.targetRemaining,
        };

        const handleStartTrading = (event: MouseEvent<HTMLDivElement>) => {
          event.stopPropagation();
          
          // Check if challenge is inactive
          if (!challenge.active) {
            toast.error("This challenge is inactive. You cannot trade on inactive challenges.", {
              position: "top-center",
              autoClose: 3000,
            });
            return;
          }
          
          // Check if market is open before navigating
          // if (!isMarketOpen) {
          //   toast.error("Market is currently closed. Trading is not available at this time.", {
          //     position: "top-center",
          //     autoClose: 5000,
          //   });
          //   if (onMarketClosedAttempt) {
          //     onMarketClosedAttempt();
          //   }
          //   return;
          // }
          
          // Dispatch active challenge to Redux store
          const activeChallengeData: ActiveChallengeData = {
            id: challenge.uuid, // Using uuid as id
            uuid: challenge.uuid,
            challengeId: challenge.uuid, // Use uuid as challengeId
            userId: "", // userId not available in ChallengesInterfaces, using empty string
            phase: challenge.phase,
            status: challenge.active ? "active" : "inactive",
            currentBalance: challenge.currentBalance,
            initialBalance: challenge.currentBalance, // Use currentBalance as initialBalance (not available in ChallengesInterfaces)
            totalPL: challenge.totalPL,
            totalPLPercentage: 0, // Not available in ChallengesInterfaces, defaulting to 0
            totalTrades: challenge.totalTrades,
            winRate: challenge.winRate,
            target: challenge.target,
            targetAchieved: challenge.targetAchieved,
            targetRemaining: challenge.targetRemaining,
            maxLossAllowed: challenge.maxLossAllowed,
            totalLoss: challenge.totalLoss,
            maxDailyDrawdown: challenge.maxDailyDrawdown,
            drawdownToday: challenge.drawdownToday,
            active: challenge.active,
          };
          
          console.log("💼 Setting active challenge:", activeChallengeData);
          dispatch(setActiveChallenge(activeChallengeData));
          
          router.push(`/user/trade/${challenge.uuid}`);
        };

        const showWithdrawButton = challenge.phase === "Three" && challenge.active;
        // Use index-based naming: first challenge = "Alpha", second = "Bravo", etc.
        const challengeName = getChallengeNameFromUuid(challenge.uuid, challengesData);

        return (
          <Accordion
            showStatusChip
            active={challenge.active}
            title={`${challengeName} (Phase ${challenge.phase})`}
            key={challenge.uuid}
            startTradingButton={
              challenge.active ? (
                <StartTradingButton onClick={handleStartTrading} />
              ) : (
                <InactiveChallengeButton />
              )
            }
          >
            <div className="py-5">
              {showWithdrawButton && <WithdrawFunds />}
              <div className="grid grid-cols-4 gap-5">
                {CHALLENGES_CARDS_DATA.map((item) => {
                  const cardValue = challenge[item.identifier];
                  let displayValue;
                  
                  if (item.convertToLocale && typeof cardValue === "number") {
                    displayValue = formatCurrency(cardValue, false);
                  } else if (item.percentage && typeof cardValue === "number") {
                    displayValue = formatDecimal(cardValue);
                  } else {
                    displayValue = cardValue;
                  }

                  return (
                    <div key={item.identifier} className="flex flex-col items-center">
                      <h1
                        className={`text-2xl ${
                          item.identifier === "currentBalance" ||
                          item.identifier === "totalPL"
                            ? "text-brand-100"
                            : "text-green-600"
                        } font-black`}
                      >
                        {item.convertToLocale ? "₹" : ""}
                        {displayValue}
                        {item.percentage ? "%" : ""}
                      </h1>
                      <h6 className="text-xs text-gray-400">{item.heading}</h6>
                    </div>
                  );
                })}
              </div>
              
              {/* Progress Lines Section */}
              <div className="mt-8 space-y-6">
                <h3 className="text-lg font-semibold text-emerald-300">Progress Metrics</h3>

                {/* Today's Loss Progress */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-300">Today&apos;s Loss</span>
                    <span className="font-semibold text-red-400">
                      {formatRupees(challenge.drawdownToday)}
                    </span>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-red-500 to-red-400 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          (challenge.drawdownToday / (challenge.maxDailyDrawdown || 1)) * 100,
                          100
                        )}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-end pr-2">
                      <span className="text-xs font-semibold text-slate-400">
                        Max: {formatRupees(challenge.maxDailyDrawdown)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Total Loss Progress */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-300">Total Loss</span>
                    <span className="font-semibold text-red-400">
                      {formatRupees(challenge.totalLoss)}
                    </span>
                  </div>
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          (challenge.totalLoss / (challenge.maxLossAllowed || 1)) * 100,
                          100
                        )}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-end pr-2">
                      <span className="text-xs font-semibold text-slate-400">
                        Max: {formatRupees(challenge.maxLossAllowed)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <ProgressBar {...progressBarProps} />
            </div>

            <Accordion title="Trading History">
              <div className="py-5">
                <GenericTable<CHALLENGE_TRADING_HISTORY_INTERFACE>
                  columnDefs={tradingHistoryColDefs}
                  rowData={challenge.tradingHistory}
                  searchText=""
                />
              </div>
            </Accordion>
          </Accordion>
        );
      })}
    </div>
  );
};

export default Challenge;

type StartTradingButtonProps = {
  onClick: (event: MouseEvent<HTMLDivElement>) => void;
};

function StartTradingButton({ onClick }: StartTradingButtonProps) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-xl bg-emerald-400 px-6 py-3 text-base font-bold text-slate-900 shadow-lg transition hover:bg-emerald-300 hover:shadow-emerald-500/50 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:px-8 sm:py-4 sm:text-lg"
    >
      Start Trading
    </div>
  );
}

function InactiveChallengeButton() {
  return (
    <div
      className="rounded-xl bg-gray-400 px-6 py-3 text-base font-bold text-gray-600 shadow-lg cursor-not-allowed opacity-60 sm:px-8 sm:py-4 sm:text-lg"
      title="This challenge is inactive"
    >
      Inactive
    </div>
  );
}

function ChallengeSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-24 bg-gray-300 rounded w-full" />
      <div className="h-24 bg-gray-300 rounded w-full" />
      <div className="h-24 bg-gray-300 rounded w-full" />
      <div className="h-24 bg-gray-300 rounded w-full" />
    </div>
  );
}
