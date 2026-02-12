"use client";

import { useMemo } from "react";
import { CheckIcon, XMarkIcon } from "@heroicons/react/20/solid";

import GenericTable, { type CustomColumnDef } from "../GenericTable/GenericTable";
import type {
  WithdrawalHistoryByStatus,
  WithdrawalHistoryRow,
  WithdrawalStatus,
} from "./TransactionHistoryTable.data";

const STATUS_BADGE_STYLES: Record<WithdrawalStatus, string> = {
  Pending:
    "bg-yellow-400/10 text-amber-200 ring-1 ring-amber-300/40",
  Approved:
    "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-300/40",
  Rejected:
    "bg-red-400/10 text-red-200 ring-1 ring-red-300/40",
};

// Local currency formatter for transactions
const formatTransactionCurrency = (amount: number, currency?: string | null) => {
  const normalizedCurrency = currency ?? "INR";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: normalizedCurrency,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

interface TransactionHistoryTableProps {
  activeTransactionState: WithdrawalStatus;
  searchText: string;
  withdrawalsByStatus?: WithdrawalHistoryByStatus;
  isLoading?: boolean;
}

const TransactionHistoryTable = ({
  activeTransactionState,
  searchText,
  withdrawalsByStatus,
  isLoading = false,
}: TransactionHistoryTableProps) => {
  const rowData = useMemo<WithdrawalHistoryRow[]>(() => {
    if (!withdrawalsByStatus) {
      return [];
    }

    const rows = withdrawalsByStatus[activeTransactionState] ?? [];

    return rows.map((row) => ({
      ...row,
      status: row.status ?? activeTransactionState,
    }));
  }, [withdrawalsByStatus, activeTransactionState]);

  const transactionHistoryColumnDefs = useMemo<
    CustomColumnDef<WithdrawalHistoryRow>[]
  >(
    () => [
      {
        field: "name",
        headerName: "TRADER",
        flex: 1.4,
        cellRenderer: (params: { value?: string; data?: WithdrawalHistoryRow }) => (
          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
              title={params.value ?? ""}
            >
              <span className="truncate">{params.value ?? "—"}</span>
            </button>
            {params.value && (
              <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
                {params.value}
                <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
              </div>
            )}
          </div>
        ),
      },
      {
        field: "requestedAmount",
        headerName: "REQUESTED AMOUNT",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: WithdrawalHistoryRow }) => {
          const value = params.data?.requestedAmount ?? params.value ?? 0;
          return (
            <span className="font-semibold text-emerald-200">
              {formatTransactionCurrency(value, params.data?.currency)}
            </span>
          );
        },
      },
      {
        field: "paymentMethod",
        headerName: "PAYOUT METHOD",
        flex: 1,
        cellRenderer: (params: { value?: string | null; data?: WithdrawalHistoryRow }) => (
          <span className="text-sm text-slate-200">
            {params.value ?? "—"}
          </span>
        ),
      },
      {
        field: "requestedAt",
        headerName: "REQUESTED ON",
        flex: 1,
        cellRenderer: (params: { value?: string | null; data?: WithdrawalHistoryRow }) => (
          <span className="text-sm text-slate-200">{formatDate(params.value)}</span>
        ),
      },
      {
        field: "processedAt",
        headerName: "LAST UPDATED",
        flex: 1,
        cellRenderer: (params: { value?: string | null; data?: WithdrawalHistoryRow }) => (
          <span className="text-sm text-slate-200">{formatDate(params.value)}</span>
        ),
      },
      {
        field: "transactionId",
        headerName: "REFERENCE",
        flex: 1,
        cellRenderer: (params: { value?: string | null; data?: WithdrawalHistoryRow }) => {
          const transactionId = params.value ?? "—";
          return (
            <div className="relative group">
              <button
                type="button"
                className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-400/10 px-3 py-1.5 text-xs font-semibold text-indigo-100 transition hover:border-indigo-300 hover:text-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 min-h-[32px] max-w-full"
                title={transactionId}
              >
                <span className="truncate font-mono">{transactionId}</span>
              </button>
              {params.value && (
                <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
                  {params.value}
                  <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                </div>
              )}
            </div>
          );
        },
      },
      {
        field: "status",
        headerName: "STATUS",
        flex: 0.8,
        cellRenderer: (params: { value?: WithdrawalStatus; data?: WithdrawalHistoryRow }) => {
          const status = params.value ?? "Pending";
          return (
            <div className="relative group">
              <button
                type="button"
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide min-h-[32px] ${STATUS_BADGE_STYLES[status] ?? STATUS_BADGE_STYLES.Pending}`}
                title={status}
              >
                {status}
              </button>
              <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
                {status}
                <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
              </div>
            </div>
          );
        },
      },
      {
        field: "id",
        headerName: "ACTION",
        flex: 0.7,
        cellRenderer: (params: { value?: string; data?: WithdrawalHistoryRow }) => {
          if (activeTransactionState !== "Pending") {
            return <span className="text-xs text-slate-400">—</span>;
          }

          return (
            <div className="flex gap-3">
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/40 text-emerald-200 transition hover:border-emerald-300 hover:text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                aria-label={`Approve withdrawal ${params.value}`}
              >
                <CheckIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-400/40 text-red-200 transition hover:border-red-300 hover:text-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                aria-label={`Reject withdrawal ${params.value}`}
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            </div>
          );
        },
      },
    ],
    [activeTransactionState],
  );

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-2xl border border-white/10 bg-white/5 p-6"
          >
            <div className="h-4 w-3/4 rounded-full bg-white/10" />
            <div className="mt-4 h-3 w-2/4 rounded-full bg-white/10" />
            <div className="mt-6 h-4 w-1/3 rounded-full bg-white/10" />
          </div>
        ))}
      </div>
    );
  }

  if (!rowData.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-10 text-center text-slate-200">
        <p className="text-sm font-medium">
          No {activeTransactionState.toLowerCase()} withdrawal requests found right now.
        </p>
        {searchText && (
          <p className="mt-3 text-xs text-slate-400">
            Try adjusting your search for{" "}
            <span className="text-emerald-300">“{searchText}”</span>.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="ag-theme-quartz-dark">
      <GenericTable
        searchText={searchText}
        columnDefs={transactionHistoryColumnDefs}
        rowData={rowData}
      />
    </div>
  );
};

export default TransactionHistoryTable;
