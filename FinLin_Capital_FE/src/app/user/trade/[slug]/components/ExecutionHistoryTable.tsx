"use client";

import { useState, useMemo } from "react";
import clsx from "clsx";

import type { OrderHistoryRow } from "../types";
import { formatRupees } from "@/utils/numberFormat";

type ExecutionHistoryTableProps = {
  orders: OrderHistoryRow[];
};

const ITEMS_PER_PAGE = 10;

const ExecutionHistoryTable = ({ orders }: ExecutionHistoryTableProps) => {
  const [currentPage, setCurrentPage] = useState(1);

  // Calculate pagination
  const totalPages = Math.ceil(orders.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedOrders = useMemo(
    () => orders.slice(startIndex, endIndex),
    [orders, startIndex, endIndex]
  );

  // Calculate P/L based on market type and execution type
  const calculateProfitLoss = (order: OrderHistoryRow): number | undefined => {
    // If backend has provided a total P/L, always prefer that
    if (typeof order.totalPLFromBackend === "number") {
      return order.totalPLFromBackend;
    }

    // If not Futures or Options, use the existing profitLoss
    if (order.marketType !== "Futures" && order.marketType !== "Options") {
      return order.profitLoss;
    }

    // Need executionType, lotSize, and prices to calculate
    if (!order.executionType || !order.lotSize) {
      return order.profitLoss; // Fallback to existing value if data is missing
    }

    const lotSize = order.lotSize || 1;
    const quantity = order.quantity;
    const executionType = order.executionType;

    // For Futures
    if (order.marketType === "Futures") {
      if (executionType === "BNSL") {
        // BNSL: (currentPrice - boughtAtPrice) * quantity * lotSize * 0.3
        // currentPrice = soldAtPrice (when squaring off by selling)
        if (order.soldAtPrice && order.boughtAtPrice) {
          return (order.soldAtPrice - order.boughtAtPrice) * quantity * lotSize * 0.3;
        }
      } else if (executionType === "SNBL") {
        // SNBL: (soldAtPrice - currentPrice) * quantity * lotSize * 0.3
        // currentPrice = boughtAtPrice (when squaring off by buying back)
        if (order.soldAtPrice && order.boughtAtPrice) {
          return (order.soldAtPrice - order.boughtAtPrice) * quantity * lotSize * 0.3;
        }
      }
    }

    // For Options
    if (order.marketType === "Options") {
      if (executionType === "BNSL") {
        // BNSL: (currentPrice - boughtAtPrice) * quantity * lotSize
        // currentPrice = soldAtPrice (when squaring off by selling)
        if (order.soldAtPrice && order.boughtAtPrice) {
          return (order.soldAtPrice - order.boughtAtPrice) * quantity * lotSize;
        }
      } else if (executionType === "SNBL") {
        // SNBL: (soldAtPrice - currentPrice) * quantity * lotSize
        // currentPrice = boughtAtPrice (when squaring off by buying back)
        if (order.soldAtPrice && order.boughtAtPrice) {
          return (order.soldAtPrice - order.boughtAtPrice) * quantity * lotSize;
        }
      }
    }

    // Fallback to existing profitLoss if calculation can't be performed
    return order.profitLoss;
  };

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  const handlePageClick = (page: number) => {
    setCurrentPage(page);
  };

  return (
  <section className="min-w-0 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 className="text-2xl font-semibold text-emerald-200 sm:text-3xl">Execution history</h2>
      <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
        {orders.length} orders
      </span>
    </div>
    {orders.length === 0 ? (
      <p className="mt-4 text-sm text-slate-200/80">
        You haven&apos;t executed any trades yet. Fill in the order details and click Execute to
        populate your history.
      </p>
    ) : (
      <div className="mt-6 w-full overflow-hidden rounded-2xl border border-white/10">
        <div className="w-full overflow-x-auto">
          <table className="w-full divide-y divide-white/10 text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-[0.3em] text-emerald-300/80">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 text-left">Date & Time</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Symbol</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Side</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Order Type</th>
                <th className="whitespace-nowrap px-4 py-3 text-left">Market</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Qty</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Bought At/Sold At</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Squared off at</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">P/L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 bg-slate-950/40 text-slate-200/90">
              {paginatedOrders.map((order) => (
                <tr key={order.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">{order.time}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-white">{order.symbol}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={clsx(
                        "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
                        (order.executionType === "BNSL")
                          ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-300/40"
                          : "bg-red-400/10 text-red-200 ring-1 ring-red-300/40",
                      )}
                    >
                      {order.executionType === "BNSL" ? "Buy" : "Sell"}
                      {/* order.isQuick === false ? "Buy" : order.side} */}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{order.tradeType}</td>
                  <td className="whitespace-nowrap px-4 py-3">{order.marketType}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{order.quantity}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-emerald-300">
                    {order.boughtAtPrice ? formatRupees(order.boughtAtPrice) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-red-300">
                    {order.soldAtPrice ? formatRupees(order.soldAtPrice) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {(() => {
                      const calculatedPL = calculateProfitLoss(order);
                      if (calculatedPL !== undefined) {
                        // If P/L is coming from backend, display it as-is.
                        // Otherwise, preserve the previous behavior of subtracting 30.
                        const displayPL =
                          typeof order.totalPLFromBackend === "number"
                            ? order.totalPLFromBackend
                            : calculatedPL - 30;
                        return (
                          <span
                            className={clsx(
                              "font-semibold",
                              displayPL >= 0
                                ? "text-emerald-300"
                                : "text-red-300",
                            )}
                          >
                            {formatRupees(displayPL)}
                          </span>
                        );
                      }
                      return <span className="text-slate-400">—</span>;
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination Controls */}
        {orders.length > ITEMS_PER_PAGE && (
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              <button
                onClick={handlePreviousPage}
                disabled={currentPage === 1}
                className={clsx(
                  "rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition",
                  currentPage === 1
                    ? "cursor-not-allowed opacity-50"
                    : "hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                )}
              >
                Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => handlePageClick(page)}
                    className={clsx(
                      "rounded-lg border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300",
                      currentPage === page
                        ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
                        : "border-white/20 bg-white/5 text-white hover:bg-white/10"
                    )}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className={clsx(
                  "rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition",
                  currentPage === totalPages
                    ? "cursor-not-allowed opacity-50"
                    : "hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                )}
              >
                Next
              </button>
            </div>
            <div className="text-xs text-slate-300/70">
              Showing {startIndex + 1} to {Math.min(endIndex, orders.length)} of {orders.length} orders
            </div>
          </div>
        )}
      </div>
    )}
  </section>
  );
};

export default ExecutionHistoryTable;


