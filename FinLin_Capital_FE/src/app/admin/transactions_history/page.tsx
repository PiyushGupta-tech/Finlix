"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";

import { useGetWithdrawalHistoryQuery } from "@/app/store/apis/admin/withdrawalsHistory";
import { useGetTransactionsForChallengesQuery } from "@/app/store/apis/admin/transactionsHistory";
import ChallengesHistoryTable from "@/components/ChallengesHistoryTable/ChallengesHistoryTable";
import {
  challengesHistoryState,
  type ChallengeApprovalStatus,
} from "@/components/ChallengesHistoryTable/ChallengesHistoryTable.data";
import TransactionHistoryTable from "@/components/admin/TransactionHistoryTable/TransactionHistoryTable";
import {
  WITHDRAWAL_STATUS_ORDER,
  type WithdrawalHistoryByStatus,
  type WithdrawalStatus,
} from "@/components/admin/TransactionHistoryTable/TransactionHistoryTable.data";

const WITHDRAWAL_STATUS_LABEL: Record<WithdrawalStatus, string> = {
  Pending: "Pending",
  Approved: "Approved",
  Rejected: "Rejected",
};

type ApiError = {
  status?: number;
  data?: unknown;
  error?: string;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (!error) {
    return null;
  }

  const typedError = error as ApiError;

  if (typeof typedError?.error === "string") {
    return typedError.error;
  }

  if (typedError?.data && typeof typedError.data === "object") {
    if ("message" in typedError.data && typeof typedError.data.message === "string") {
      return typedError.data.message;
    }
  }

  return fallback;
};

const buildWithdrawalSummary = (withdrawals?: WithdrawalHistoryByStatus) => {
  return WITHDRAWAL_STATUS_ORDER.map((status) => ({
    status,
    count: withdrawals?.[status]?.length ?? 0,
  }));
};

export default function TransactionsHistoryPage() {
  const [searchText, setSearchText] = useState("");
  const [activeTransactionState, setActiveTransactionState] =
    useState<WithdrawalStatus>("Pending");
  const [activeChallengeState, setActiveChallengeState] =
    useState<ChallengeApprovalStatus>(challengesHistoryState.Pending);

  const {
    data: withdrawalHistory,
    isLoading: isWithdrawalLoading,
    isFetching: isWithdrawalFetching,
    error: withdrawalError,
  } = useGetWithdrawalHistoryQuery();

  const {
    isLoading: transactionsForChallengesLoading,
    isFetching: isChallengesFetching,
    data: transactionsForChallenges,
    error: transactionsForChallengesError,
  } = useGetTransactionsForChallengesQuery();

  const withdrawalSummary = useMemo(
    () => buildWithdrawalSummary(withdrawalHistory),
    [withdrawalHistory],
  );

  const totalWithdrawals = useMemo(
    () =>
      withdrawalSummary.reduce((acc, item) => {
        return acc + item.count;
      }, 0),
    [withdrawalSummary],
  );

  const isWithdrawalBusy = isWithdrawalLoading || isWithdrawalFetching;
  const isChallengesBusy =
    transactionsForChallengesLoading || isChallengesFetching;

  const withdrawalErrorMessage = getErrorMessage(
    withdrawalError,
    "We couldn’t load withdrawal history right now.",
  );
  const challengeErrorMessage = getErrorMessage(
    transactionsForChallengesError,
    "We couldn’t load challenge history right now.",
  );

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-10 text-white">
      <div className="mx-auto max-w-6xl space-y-10 px-6 lg:px-8">
        <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
          <div className="pointer-events-none absolute -top-32 right-0 h-72 w-72 translate-x-10 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-0 h-60 w-60 -translate-x-10 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-8">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
                  Withdrawal Operations
                </span>
                <h1 className="text-3xl font-black leading-tight sm:text-5xl">
                  Track capital outflows and approvals in real time
                </h1>
                <p className="max-w-2xl text-sm text-slate-200/90 sm:text-base">
                  Monitor pending cash-outs, confirm recently settled payouts, and stay ahead of
                  accounts requiring action. Search traders globally and drill into their challenge
                  journeys — all in one console.
                </p>
              </div>
              <div className="grid gap-4 rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-sm text-slate-200/80">
                <MetricPill label="Total requests" value={totalWithdrawals} />
                <MetricPill
                  label="Pending approvals"
                  value={withdrawalSummary.find((item) => item.status === "Pending")?.count ?? 0}
                />
                <MetricPill
                  label="Settled payouts"
                  value={withdrawalSummary.find((item) => item.status === "Approved")?.count ?? 0}
                />
              </div>
            </div>
            <div className="relative flex items-center">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-4 h-5 w-5 text-emerald-200/70" />
              <input
                className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-12 py-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by trader name or transaction reference"
                aria-label="Search withdrawal history"
              />
            </div>
          </div>
        </header>

        {withdrawalErrorMessage && (
          <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center text-red-100 shadow-2xl">
            <p className="text-sm font-medium">{withdrawalErrorMessage}</p>
          </div>
        )}

        <div className="grid gap-10 grid-cols-1">
          <div className="space-y-10 lg:col-span-3">
            <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
                <div>
                  <h2 className="text-xl font-semibold text-emerald-200 sm:text-2xl">
                    Withdrawal requests
                  </h2>
                  <p className="text-sm text-slate-300">
                    Approve or reject capital withdrawals with full audit visibility.
                  </p>
                </div>
                {isWithdrawalBusy && (
                  <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                    Refreshing…
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pb-6">
                {withdrawalSummary.map(({ status, count }) => {
                  const isActive = activeTransactionState === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setActiveTransactionState(status)}
                      className={`inline-flex items-center gap-3 rounded-full border px-5 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                        isActive
                          ? "border-emerald-400 bg-emerald-400/10 text-emerald-100 shadow-inner"
                          : "border-white/10 bg-white/5 text-slate-200 hover:border-emerald-300/40 hover:text-emerald-100"
                      }`}
                    >
                      <span>{WITHDRAWAL_STATUS_LABEL[status]}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-emerald-200">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <TransactionHistoryTable
                searchText={searchText}
                activeTransactionState={activeTransactionState}
                withdrawalsByStatus={withdrawalHistory}
                isLoading={isWithdrawalBusy}
              />
            </section>
          </div>

          <div className="space-y-10 lg:col-span-2">
            <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
                <div>
                  <h2 className="text-xl font-semibold text-indigo-200 sm:text-2xl">
                    Challenge approvals
                  </h2>
                  <p className="text-sm text-slate-300">
                    Review challenge purchases and approve upgrades instantly.
                  </p>
                </div>
                {isChallengesBusy && (
                  <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-200/80">
                    Syncing…
                  </span>
                )}
              </div>

              {challengeErrorMessage ? (
                <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-100">
                  <p className="text-sm font-medium">{challengeErrorMessage}</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-3 pb-6">
                    {Object.values(challengesHistoryState).map((status) => {
                      const isActive = activeChallengeState === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setActiveChallengeState(status)}
                          className={`inline-flex items-center gap-3 rounded-full border px-5 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                            isActive
                              ? "border-indigo-400 bg-indigo-400/10 text-indigo-100 shadow-inner"
                              : "border-white/10 bg-white/5 text-slate-200 hover:border-indigo-300/40 hover:text-indigo-100"
                          }`}
                        >
                          <span>{status}</span>
                        </button>
                      );
                    })}
                  </div>

                  <ChallengesHistoryTable
                    searchText={searchText}
                    activeChallengeState={activeChallengeState}
                    transactionsForChallenges={transactionsForChallenges}
                    isLoading={isChallengesBusy}
                  />
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}

type MetricPillProps = {
  label: string;
  value: number;
};

function MetricPill({ label, value }: MetricPillProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
        {label}
      </span>
      <span className="text-lg font-semibold text-white">{value}</span>
    </div>
  );
}
