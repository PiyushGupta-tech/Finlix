import { useCallback, useMemo, useState, useRef } from "react";
import { Button } from "@headlessui/react";

import GenericTable, { type CustomColumnDef } from "../admin/GenericTable/GenericTable";
import type { MarketCategory } from "./MarketLeaders.data";
import { formatRupees } from "@/utils/numberFormat";
import { MyLimits } from "@/app/user/trade/[slug]/components";

export type HoldingRow = {
  name: string; // Required by GenericTable, use symbol as name
  symbol: string;
  token?: string; // Token for WebSocket subscription
  quantity: number;
  boughtAtPrice: number; // Price at which stock was bought
  currentPrice: number; // Live price from WebSocket
  market: MarketCategory;
  stopLoss?: number; // Stop loss price
  target?: number; // Target price
  orderType?: "market" | "limit"; // To determine if stopLoss should be shown
  isQuick?: boolean; // Whether this is a quick sell (true) or buy (false)
  tradeId?: string; // Trade ID for the holding
  lotSize?: number; // Lot size for Futures and Options (if available from API)
  action?: unknown;
};

type MyHoldingsProps = {
  holdings: HoldingRow[];
  onSell: (holding: HoldingRow) => void;
};

const MyHoldings = ({ holdings, onSell }: MyHoldingsProps) => {
  const [pendingSellSymbol, setPendingSellSymbol] = useState<string | null>(null);

  const handleRequestSell = useCallback((holding: HoldingRow) => {
    setPendingSellSymbol(holding.symbol);
  }, []);

  const handleCancelSell = useCallback(() => {
    setPendingSellSymbol(null);
  }, []);

  const handleConfirmSell = useCallback(
    (holding: HoldingRow, event?: React.MouseEvent<HTMLButtonElement>) => {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      onSell(holding);
      setPendingSellSymbol(null);
    },
    [onSell],
  );

  const columnDefs = useMemo<CustomColumnDef<HoldingRow>[]>(
    () => [
      {
        field: "symbol",
        headerName: "Symbol / quantity",
        flex: 1.2,
        cellRenderer: (params: { value?: unknown; data?: HoldingRow }) => {
          const holding = params.data;
          if (!holding) {
            return <span className="text-white/40 text-xs">—</span>;
          }
          
          return (
            <span className="font-semibold text-white">
              {holding.symbol} / <span className="text-emerald-300">{holding.quantity}</span>
            </span>
          );
        },
      },
      {
        field: "type",
        headerName: "Type",
        flex: 0.8,
        cellRenderer: (params: { value?: unknown; data?: HoldingRow }) => {
          const holding = params.data;
          if (!holding) {
            return <span className="text-white/40 text-xs">—</span>;
          }
          
          // Handle both boolean true and string "true" cases
          const isQuickValue = holding.isQuick ?? false;
          // Explicitly check for true values (boolean true, string "true", or number 1)
          const isQuick = isQuickValue === true || 
            (typeof isQuickValue === "string" && isQuickValue === "true") || 
            (typeof isQuickValue === "number" && isQuickValue === 1);
          
          // If isQuick is true, show "Sell", otherwise show "Buy"
          const typeText = isQuick ? "Sell" : "Buy";
          const typeColor = isQuick 
            ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
          
          return (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${typeColor}`}>
              {typeText}
            </span>
          );
        },
      },
      {
        field: "boughtAtPrice",
        headerName: "BUY/SELL PRICE",
        flex: 1.2,
        cellRenderer: (params: { value?: unknown; data?: HoldingRow }) => {
          const value = (params.value as number | undefined) ?? 0;
          return (
            <span className="text-white/80 font-semibold">
              {formatRupees(value)}
            </span>
          );
        },
      },
      {
        field: "currentPrice",
        headerName: "CURRENT PRICE",
        flex: 1.2,
        cellRenderer: (params: { value?: unknown; data?: HoldingRow }) => {
          const value = (params.value as number | undefined) ?? 0;
          const holding = params.data;
          
          return (
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" title="Live from WebSocket (LTP)" />
              <span 
                key={`price-${value}-${holding?.token || holding?.symbol}`}
                className="font-semibold text-emerald-200 transition-all duration-200"
              >
                {formatRupees(value)}
              </span>
            </div>
          );
        },
      },
      {
        field: "profitLoss",
        headerName: "P/L",
        flex: 1.2,
        cellRenderer: (params: { value?: unknown; data?: HoldingRow }) => {
          const holding = params.data;
          if (!holding) {
            return <span className="text-white/40 text-xs">—</span>;
          }

          const currentPrice = holding.currentPrice || 0; // Per-share price
          const boughtAtPrice = holding.boughtAtPrice || 0; // Per-share price
          const quantity = holding.quantity || 0;
          const isFuturesOrOptions = holding.market === "Futures" || holding.market === "Options";
          
          // Handle both boolean true and string "true" cases for isQuick
          // isQuick=true means SNBL (Sell Now Buy Later), isQuick=false means BNSL (Buy Now Sell Later)
          const isQuickValue = holding.isQuick ?? false;
          const isQuick = isQuickValue === true || 
            (typeof isQuickValue === "string" && isQuickValue === "true") || 
            (typeof isQuickValue === "number" && isQuickValue === 1);
          
          // Determine executionType from isQuick
          const executionType: "BNSL" | "SNBL" = isQuick ? "SNBL" : "BNSL";
          
          // Calculate profit/loss based on executionType and marketType
          // Formulas:
          // 1. Equity & BNSL: (currentPrice - boughtAtPrice) * quantity
          // 2. Equity & SNBL: (soldAtPrice - currentPrice) * quantity (where soldAtPrice = boughtAtPrice for SNBL)
          // 3. Futures & BNSL: (currentPrice - boughtAtPrice) * lotSize * quantity
          // 4. Futures & SNBL: (soldAtPrice - currentPrice) * lotSize * quantity
          // 5. Options & BNSL: (currentPrice - boughtAtPrice) * lotSize * quantity
          // 6. Options & SNBL: (soldAtPrice - currentPrice) * lotSize * quantity
          const lotSize = isFuturesOrOptions && holding.lotSize ? holding.lotSize : 1;
          const multiplier = isFuturesOrOptions ? lotSize * quantity : quantity;
          
          let profitLoss = 0;
          let totalBoughtValue = 0; // For percentage calculation
          
          if (executionType === "BNSL") {
            // BNSL: (currentPrice - boughtAtPrice) * multiplier
            profitLoss = (currentPrice - boughtAtPrice) * multiplier;
            totalBoughtValue = boughtAtPrice * multiplier;
          } else {
            // SNBL: (soldAtPrice - currentPrice) * multiplier
            // For SNBL, boughtAtPrice in holdings represents the soldAtPrice (entry sell price)
            const soldAtPrice = boughtAtPrice; // In holdings, boughtAtPrice for SNBL is actually the soldAtPrice
            profitLoss = (soldAtPrice - currentPrice) * multiplier;
            totalBoughtValue = soldAtPrice * multiplier; // Use soldAtPrice as the investment base for SNBL
          }
          
          // Calculate percentage based on investment
          let profitLossPercent = 0;
          if (isFuturesOrOptions) {
            // For F&O: Investment is 30% margin of total value
            // P/L percentage = (P/L / Margin Invested) × 100
            // Margin Invested = 30% of total bought value
            const marginInvested = totalBoughtValue * 0.3;
            if (marginInvested > 0) {
              profitLossPercent = (profitLoss / marginInvested) * 100;
            }
          } else {
            // For Equity: Investment is full total cost
            // P/L percentage = (P/L / Total Cost) × 100
            if (totalBoughtValue > 0) {
              profitLossPercent = (profitLoss / totalBoughtValue) * 100;
            }
          }

          const isProfit = profitLoss >= 0;
          if (!currentPrice || currentPrice === 0) {
            return "-"
          }
          return (
            <div 
              key={`pl-${profitLoss}-${currentPrice}-${holding.token || holding.symbol}`}
              className="flex flex-col gap-1 transition-all duration-200"
            >
              <span className={isProfit ? "font-semibold text-emerald-300" : "font-semibold text-red-300"}>
                {isProfit ? "+" : ""}{formatRupees(profitLoss)}
              </span>
              <span className={`text-xs ${isProfit ? "text-emerald-400/80" : "text-red-400/80"}`}>
                {isProfit ? "+" : ""}{profitLossPercent.toFixed(2)}%
                {isFuturesOrOptions && (
                  <span className="ml-1 text-white/60" title="Return on margin (30%)">(on margin)</span>
                )}
              </span>
            </div>
          );
        },
      },
      {
        field: "stopLoss",
        headerName: "StopLoss/Target",
        flex: 1.2,
        cellRenderer: (params: { value?: number; data?: HoldingRow }) => {
          const holding = params.data;
          if (!holding) {
            return <span className="text-white/40 text-xs">—</span>;
          }
          const stopLoss = holding.stopLoss;
          const target = holding.target;
          
          // If neither stopLoss nor target exists, show "-"
          if (!stopLoss && !target) {
            return <span className="text-white/40 text-xs">—</span>;
          }
          
          // Display both stopLoss and target if they exist
          return (
            <div className="flex flex-col gap-1">
              {stopLoss && (
                <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-300 border border-red-500/30 inline-block w-fit">
                  SL: {formatRupees(stopLoss)}
                </span>
              )}
              {target && (
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 border border-emerald-500/30 inline-block w-fit">
                  T: {formatRupees(target)}
                </span>
              )}
            </div>
          );
        },
      },
      {
        field: "action",
        headerName: "ACTIONS",
        flex: 1,
        cellRenderer: (params: { value?: unknown; data?: HoldingRow }) => {
          const holding = params.data;
          if (!holding) {
            return null;
          }

          const isConfirming = pendingSellSymbol === holding.symbol;

          return (
            <div className="flex justify-end gap-3">
              {isConfirming ? (
                <>
                  <Button
                    type="button"
                    onClick={(e) => handleConfirmSell(holding, e)}
                    className="inline-flex items-center justify-center rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                  >
                    Confirm
                  </Button>
                  <Button
                    type="button"
                    onClick={handleCancelSell}
                    className="inline-flex items-center justify-center rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={() => handleRequestSell(holding)}
                  className="inline-flex items-center justify-center rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Square Off
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [handleCancelSell, handleConfirmSell, handleRequestSell, pendingSellSymbol],
  );

  // Function to get row background color based on profit/loss
  const getRowClassName = useCallback((holding: HoldingRow) => {
    const currentPrice = holding.currentPrice || 0;
    const boughtAtPrice = holding.boughtAtPrice || 0;
    const quantity = holding.quantity || 0;
    
    // Handle both boolean true and string "true" cases for isQuick
    // isQuick=true means SNBL (Sell Now Buy Later), isQuick=false means BNSL (Buy Now Sell Later)
    const isQuickValue = holding.isQuick ?? false;
    const isQuick = isQuickValue === true || 
      (typeof isQuickValue === "string" && isQuickValue === "true") || 
      (typeof isQuickValue === "number" && isQuickValue === 1);
    
    // Determine executionType from isQuick
    const executionType: "BNSL" | "SNBL" = isQuick ? "SNBL" : "BNSL";
    
    // Calculate profit/loss based on executionType and marketType
    const isFuturesOrOptions = holding.market === "Futures" || holding.market === "Options";
    const lotSize = isFuturesOrOptions && holding.lotSize ? holding.lotSize : 1;
    const multiplier = isFuturesOrOptions ? lotSize * quantity : quantity;
    
    let profitLoss = 0;
    if (executionType === "BNSL") {
      // BNSL: (currentPrice - boughtAtPrice) * multiplier
      profitLoss = (currentPrice - boughtAtPrice) * multiplier;
    } else {
      // SNBL: (soldAtPrice - currentPrice) * multiplier
      // For SNBL, boughtAtPrice in holdings represents the soldAtPrice (entry sell price)
      const soldAtPrice = boughtAtPrice; // In holdings, boughtAtPrice for SNBL is actually the soldAtPrice
      profitLoss = (soldAtPrice - currentPrice) * multiplier;
    }
    
    // If there's a profit, use green background; if loss, use red background
    if (profitLoss > 0) {
      return "bg-emerald-500/10"; // Green background for profit
    } else if (profitLoss < 0) {
      return "bg-red-500/10"; // Red background for loss
    } else {
      return ""; // No background color for break-even
    }
  }, []);

  // Filter and memoize market holdings
  // Always create a new array when holdings change to ensure React detects price updates
  // The GenericTable component preserves pagination using its internal logic
  const marketHoldings = useMemo(() => {
    const filtered = holdings.filter((holding) => holding.orderType === "market");
    
    // Always create new objects to ensure React detects changes
    // This is important for price updates from WebSocket
    const result = filtered.map(h => ({ ...h }));
    
    // Debug: Log when holdings are updated (especially price changes)
    if (result.length > 0) {
      const priceSummary = result.map(h => `${h.symbol}:₹${h.currentPrice?.toFixed(2) || '0.00'}`).join(', ');
      console.log("📊 MyHoldings: marketHoldings updated", {
        count: result.length,
        prices: priceSummary,
        timestamp: new Date().toISOString(),
      });
    }
    
    return result;
  }, [holdings]);

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-200">My Holdings</h1>
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
          Portfolio Snapshot
        </span>
      </div>
      {/* Legend */}
      <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2">
        <span className="text-xs font-semibold text-white/80">Legend:</span>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-emerald-500/20 border border-emerald-500/30"></div>
          <span className="text-xs text-emerald-300">Profit</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-red-500/20 border border-red-500/30"></div>
          <span className="text-xs text-red-300">Loss</span>
        </div>
      </div>
      {marketHoldings.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-12 shadow-lg backdrop-blur text-center">
          <p className="text-lg font-semibold text-white/60">Awaiting data</p>
        </div>
      ) : (
        <GenericTable 
          searchText="" 
          columnDefs={columnDefs} 
          rowData={marketHoldings} 
          getRowClassName={getRowClassName}
        />
      )}

<div className="flex items-center justify-between">
        {/* <h1 className="text-xl font-bold text-emerald-200">My Limits</h1>
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
          Portfolio Snapshot
        </span> */}
      </div>
      {/* Legend for My Limits */}
      {/* <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2">
        <span className="text-xs font-semibold text-white/80">Legend:</span>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-emerald-500/20 border border-emerald-500/30"></div>
          <span className="text-xs text-emerald-300">Profit</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-red-500/20 border border-red-500/30"></div>
          <span className="text-xs text-red-300">Loss</span>
        </div>
      </div>
      {(holdings.filter((holding) => holding.orderType === "limit")).length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-12 shadow-lg backdrop-blur text-center">
          <p className="text-lg font-semibold text-white/60">Awaiting data</p>
        </div>
      ) : (
        <GenericTable 
          searchText="" 
          columnDefs={columnDefs} 
          rowData={holdings.filter((holding) => holding.orderType === "limit")} 
          getRowClassName={getRowClassName}
        />
      )} */}
    </div>
  );
};

export default MyHoldings;
