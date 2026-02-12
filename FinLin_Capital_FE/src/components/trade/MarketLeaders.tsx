"use client";

import { useMemo } from "react";
import { Button } from "@headlessui/react";

import GenericTable, { type CustomColumnDef } from "../admin/GenericTable/GenericTable";
import type { MarketLeadersInterface } from "./MarketLeaders.data";
import TableSkeletonLoading from "../SkeletonLoading/TableSkeletonLoading";
import { formatRupees } from "@/utils/numberFormat";
import { formatPercentage } from "@/utils/numberFormat";
import { formatExpiryDate } from "@/utils/futuresOptionsUtils";

type MarketLeadersProps = {
  instruments: MarketLeadersInterface[];
  onBuy: (instrument: MarketLeadersInterface) => void;
  isLoading?: boolean;
};

const MarketLeaders = ({ instruments, onBuy, isLoading }: MarketLeadersProps) => {
  const columnDefs = useMemo<CustomColumnDef<MarketLeadersInterface>[]>(
    () => [
      {
        field: "symbol",
        headerName: "CONTRACT",
        flex: 1.2,
        cellRenderer: (params: { value?: string; data?: MarketLeadersInterface }) => {
          const instrument = params.data;
          if (!instrument) return <span className="font-semibold text-white">{params.value ?? "—"}</span>;
          
          // For F&O, show formatted contract name
          if (instrument.market === "Futures" || instrument.market === "Options") {
            const contractName = instrument.expiry 
              ? `${instrument.symbol} ${formatExpiryDate(instrument.expiry)}${instrument.strike ? ` ${(parseFloat(instrument.strike) / 100).toLocaleString()}` : ""}${instrument.optionType ? ` ${instrument.optionType}` : ""}`
              : instrument.symbol;
            
            return (
              <div className="space-y-1">
                <span className="font-semibold text-white">{contractName}</span>
                {instrument.optionType && (
                  <span className={`inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${
                    instrument.optionType === "CE" 
                      ? "bg-green-500/20 text-green-300" 
                      : "bg-red-500/20 text-red-300"
                  }`}>
                    {instrument.optionType}
                  </span>
                )}
              </div>
            );
          }
          
          return <span className="font-semibold text-white">{params.value ?? "—"}</span>;
        },
      },
      {
        field: "name",
        headerName: "UNDERLYING",
        flex: 1.4,
        cellRenderer: (params: { value?: string; data?: MarketLeadersInterface }) => (
          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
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
        field: "price",
        headerName: "LAST TRADED",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: MarketLeadersInterface }) => (
          <span className="font-semibold text-emerald-200">
            {formatRupees(params.value ?? 0)}
          </span>
        ),
      },
      {
        field: "percentageChange",
        headerName: "24H CHANGE",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: MarketLeadersInterface }) => {
          const value = params.value ?? 0;
          const isPositive = value >= 0;
          return (
            <span
              className={`font-semibold ${isPositive ? "text-emerald-300" : "text-red-300"}`}
            >
              {isPositive ? "+" : ""}
              {formatPercentage(value)}
            </span>
          );
        },
      },
      // F&O specific columns - only show for Futures and Options
      {
        field: "expiry",
        headerName: "EXPIRY",
        flex: 0.8,
        cellRenderer: (params: { value?: string; data?: MarketLeadersInterface }) => {
          const instrument = params.data;
          if (!instrument || (instrument.market !== "Futures" && instrument.market !== "Options")) {
            return <span className="text-slate-500">—</span>;
          }
          const expiry = instrument.expiry ? formatExpiryDate(instrument.expiry) : "—";
          return <span className="text-xs font-medium text-orange-300">{expiry}</span>;
        },
      },
      {
        field: "strike",
        headerName: "STRIKE",
        flex: 0.8,
        cellRenderer: (params: { value?: string; data?: MarketLeadersInterface }) => {
          const instrument = params.data;
          if (!instrument || instrument.market !== "Options" || !instrument.strike) {
            return <span className="text-slate-500">—</span>;
          }
          return <span className="text-xs font-medium text-blue-300">₹{(parseFloat(instrument.strike) / 100).toLocaleString()}</span>;
        },
      },
      {
        field: "lotSize",
        headerName: "LOT SIZE",
        flex: 0.7,
        cellRenderer: (params: { value?: string; data?: MarketLeadersInterface }) => {
          const instrument = params.data;
          if (!instrument || (instrument.market !== "Futures" && instrument.market !== "Options")) {
            return <span className="text-slate-500">—</span>;
          }
          const lotSize = instrument.lotSize || "—";
          return <span className="text-xs font-semibold text-purple-300">{lotSize}</span>;
        },
      },
      {
        field: "action",
        headerName: "ACTIONS",
        flex: 0.8,
        cellRenderer: (params: { value?: unknown; data?: MarketLeadersInterface }) => {
          const instrument = params.data;
          if (!instrument) {
            return null;
          }

          return (
            <Button
              type="button"
              onClick={() => onBuy(instrument)}
              className="inline-flex items-center justify-center rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Buy
            </Button>
          );
        },
      },
    ],
    [onBuy],
  );

  // Show skeleton loading while data is being fetched
  // Also show loading if instruments are empty (likely still loading initial data)
  if (isLoading || instruments.length === 0) {
    return (
      <div className="min-w-0 mb-7 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-emerald-200">Recommended Stocks</h1>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            Loading...
          </span>
        </div>
        <TableSkeletonLoading rows={8} columns={5} />
      </div>
    );
  }
  
  return (
    <div className="min-w-0 mb-7 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-200">Recommended Stocks</h1>
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
          Top Movers
        </span>
      </div>

      <GenericTable searchText="" columnDefs={columnDefs} rowData={instruments} enableGrouping={false} />
    </div>
  );
};

export default MarketLeaders;
