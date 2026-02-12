"use client";

import clsx from "clsx";
import type { MarketDataUpdate } from "@/services/WebSocketService";
import type { ScripMasterEntry } from "@/services/scripMasterService";
import type { MarketInstrument } from "@/app/user/trade/[slug]/types";
import type { TradeState } from "@/app/store/slices/user/tradeSlice";

type StockHeaderProps = {
  selectedMarketData: MarketDataUpdate | null;
  selectedScrip: ScripMasterEntry | null;
  selectedStock: MarketInstrument | undefined;
  stockSymbol: string;
  marketType: TradeState["marketType"];
  effectivePrice: number;
  selectedDataStatus: "idle" | "loading" | "success" | "error";
};

export default function StockHeader({
  selectedMarketData,
  selectedScrip,
  selectedStock,
  stockSymbol,
  marketType,
  effectivePrice,
  selectedDataStatus,
}: StockHeaderProps) {
  return (
    <div className="mb-6 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-white">
            {selectedMarketData?.name ||
              selectedScrip?.name ||
              selectedMarketData?.symbol ||
              selectedStock?.name ||
              stockSymbol ||
              "SELECT STOCK"}
          </h3>
          <p className="text-xs font-medium text-slate-300 mt-1">
            {selectedMarketData?.symbol ||
              selectedScrip?.symbol ||
              selectedStock?.symbol ||
              stockSymbol ||
              "—"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-400">
            {marketType === "Equity" ? "NSE" : "NFO"}
          </span>
          <span className="rounded-md bg-white/10 px-2 py-1 text-xs font-semibold text-white/80">
            {marketType === "Equity" ? "BSE" : "BSE"}
          </span>
        </div>
      </div>
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-bold text-white">
          {selectedDataStatus === "loading" && selectedScrip ? (
            "Loading..."
          ) : selectedDataStatus === "error" && selectedScrip ? (
            "—"
          ) : (
            <>₹{effectivePrice.toFixed(2)}</>
          )}
        </span>
        {selectedMarketData && selectedMarketData.currentPrice > 0 ? (
          <span
            className={clsx(
              "flex items-center text-sm font-semibold",
              (selectedMarketData.changePercent ?? 0) >= 0
                ? "text-emerald-400"
                : "text-red-400",
            )}
          >
            {(selectedMarketData.changePercent ?? 0) >= 0 ? "▲" : "▼"}
            ₹{Math.abs(selectedMarketData.change ?? 0).toFixed(2)} (
            {`${(selectedMarketData.changePercent ?? 0) >= 0 ? "+" : ""}${(selectedMarketData.changePercent ?? 0).toFixed(2)}%`}
            )
          </span>
        ) : selectedDataStatus === "error" && selectedScrip ? (
          <span className="text-sm font-semibold text-red-400">
            No live data available for this stock
          </span>
        ) : null}
      </div>
    </div>
  );
}

