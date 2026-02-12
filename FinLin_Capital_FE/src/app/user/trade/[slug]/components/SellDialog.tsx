"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";
import { Button, Field, Input, Label } from "@headlessui/react";
import clsx from "clsx";
import { toast } from "react-toastify";

import CustomDialog from "@/components/CustomDialog/CustomDialog";
import type { HoldingRow } from "@/components/trade/MyHoldings";
import type { MarketLeadersInterface } from "@/components/trade/MarketLeaders.data";
import { 
  useExecuteTradeMutation,
  useExecuteEquityTradeMutation,
  useExecuteFuturesTradeMutation,
  useExecuteOptionsTradeMutation,
  type ExecuteTradeByTypePayload,
} from "@/app/store/apis/user/tradeApi";
import { formatRupees } from "@/utils/numberFormat";
import { useSelector } from "react-redux";
import type { RootState } from "@/app/store/store";

import type { MarketInstrument } from "../types";

type SellTarget =
  | { kind: "leader"; instrument: MarketLeadersInterface }
  | { kind: "holding"; holding: HoldingRow };

export type SellDialogHandle = {
  openWithHolding: (holding: HoldingRow) => void;
  openWithInstrument: (instrument: MarketLeadersInterface) => void;
  close: () => void;
};

type SellDialogProps = {
  wsInstruments: MarketInstrument[]; // WebSocket instruments for live prices
  challengeParticipationId: string; // Challenge ID
  onSellComplete?: () => void; // Callback to trigger refetch after sell
};

const SellDialog = forwardRef<SellDialogHandle, SellDialogProps>(
  ({ wsInstruments, challengeParticipationId, onSellComplete }, ref) => {
    const [sellTarget, setSellTarget] = useState<SellTarget | null>(null);
    const [sellQuantity, setSellQuantity] = useState<number>(0);

    const [executeTrade, { isLoading: isExecuting }] = useExecuteTradeMutation();
    const [executeEquityTrade] = useExecuteEquityTradeMutation();
    const [executeFuturesTrade] = useExecuteFuturesTradeMutation();
    const [executeOptionsTrade] = useExecuteOptionsTradeMutation();
    
    // Get user from Redux store for userId
    const user = useSelector((state: RootState) => state.auth.user);

    // Get live price from WebSocket
    const livePrice = useMemo(() => {
      if (!sellTarget) return 0;

      const symbol =
        sellTarget.kind === "holding" ? sellTarget.holding.symbol : sellTarget.instrument.symbol;

      const wsInstrument = wsInstruments.find((inst) => inst.symbol === symbol);
      return wsInstrument?.price ?? 0;
    }, [sellTarget, wsInstruments]);

    // Update live price when WebSocket data changes (no longer needed for Limit price)

    const closeDialog = useCallback(() => {
      setSellTarget(null);
      setSellQuantity(0);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        openWithHolding: (holding: HoldingRow) => {
          setSellTarget({ kind: "holding", holding });
          setSellQuantity(holding.quantity);
        },
        openWithInstrument: (instrument: MarketLeadersInterface) => {
          setSellTarget({ kind: "leader", instrument });
          setSellQuantity(1);
        },
        close: closeDialog,
      }),
      [closeDialog],
    );

  const handleSellQuantityChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);

    if (Number.isNaN(value) || value < 0) {
      setSellQuantity(0);
      return;
    }

    if (sellTarget?.kind === "holding" && value > sellTarget.holding.quantity) {
      setSellQuantity(sellTarget.holding.quantity);
      return;
    }

    setSellQuantity(value);
  };

  const handleSellQuantityFocus = () => {
    // Clear the quantity when user focuses on the input
    if (sellQuantity === 0) {
      // Don't actually clear it, but the value prop will show empty string
    }
  };


    const handleConfirmSell = async () => {
      if (!sellTarget) {
        return;
      }

      // Only allow selling from holdings (not from Market Leaders)
      if (sellTarget.kind !== "holding") {
        toast.error("You can only sell stocks from your holdings");
        return;
      }

      const executionPrice = livePrice || basePrice;

      if (sellQuantity <= 0 || executionPrice <= 0) {
        toast.error("Please enter valid quantity and price");
        return;
      }

      const symbol = sellTarget.holding.symbol;
      const market = sellTarget.holding.market;

      // Get token from holding
      const token = sellTarget.holding.token || symbol;

      // Get lotSize from holding (for Futures and Options)
      const lotSize = (market === "Options" || market === "Futures") 
        ? (sellTarget.holding.lotSize || 1)
        : undefined;

      // Get entry price (original bought price) - required for sell orders
      const entryPrice = sellTarget.holding.boughtAtPrice;

      // Get current price from live price (WebSocket) or holding's currentPrice
      const currentPrice = livePrice > 0 ? livePrice : (sellTarget.holding.currentPrice || 0);

      // Get tradeId from holding
      const tradeId = sellTarget.holding.tradeId;

      // Determine executionType from isQuick
      // isQuick=true means SNBL (Sell Now Buy Later), isQuick=false means BNSL (Buy Now Sell Later)
      const isQuickValue = sellTarget.holding.isQuick ?? false;
      const isQuick = isQuickValue === true || 
        (typeof isQuickValue === "string" && isQuickValue === "true") || 
        (typeof isQuickValue === "number" && isQuickValue === 1);
      const executionType: "BNSL" | "SNBL" = isQuick ? "SNBL" : "BNSL";
      
      // Determine side based on executionType
      // BNSL: when squaring off, you Sell (side = "Sell")
      // SNBL: when squaring off, you Buy back (side = "Buy")
      const side: "Buy" | "Sell" = executionType === "BNSL" ? "Sell" : "Buy";
      
      // Always use Market order type for sell operations
      const orderType: "Market" | "Limit" = "Market";
      
      // Check if this is Futures BNSL Sell (don't send lotSize for this case)
      const isFuturesBNSLSell = market === "Futures" && executionType === "BNSL" && side === "Sell";

      // Validate entryPrice
      if (!entryPrice || entryPrice <= 0 || isNaN(entryPrice)) {
        console.error("❌ Invalid entry price:", entryPrice);
        toast.error("Cannot determine original purchase price. Entry price is invalid.");
        return;
      }

      // Validate executionPrice
      if (!executionPrice || executionPrice <= 0 || isNaN(executionPrice)) {
        console.error("❌ Invalid execution price:", executionPrice);
        toast.error("Invalid selling price");
        return;
      }

      // Validate quantity
      if (!sellQuantity || sellQuantity <= 0 || isNaN(sellQuantity)) {
        console.error("❌ Invalid quantity:", sellQuantity);
        toast.error("Invalid quantity");
        return;
      }

      // Send quantity as-is, matching buy flow
      // For F&O: backend expects lots (same as buy flow)
      // For Equity: backend expects quantity
      // Note: The incorrect 0.3 multiplication has been removed
      const quantityToSend = sellQuantity;

      // Calculate profit/loss based on executionType and marketType
      // Formulas:
      // 1. Equity & BNSL: (currentPrice - boughtAtPrice) * quantity
      // 2. Equity & SNBL: (soldAtPrice - currentPrice) * quantity
      // 3. Futures & BNSL: (currentPrice - boughtAtPrice) * lotSize * quantity
      // 4. Futures & SNBL: (soldAtPrice - currentPrice) * lotSize * quantity
      // 5. Options & BNSL: (currentPrice - boughtAtPrice) * lotSize * quantity
      // 6. Options & SNBL: (soldAtPrice - currentPrice) * lotSize * quantity
      const isFuturesOrOptions = market === "Futures" || market === "Options";
      const effectiveLotSize = isFuturesOrOptions && lotSize ? lotSize : 1;
      const multiplier = isFuturesOrOptions ? effectiveLotSize * sellQuantity : sellQuantity;
      
      let profitLoss = 0;
      if (executionType === "BNSL") {
        // BNSL: (currentPrice - boughtAtPrice) * multiplier
        // currentPrice = executionPrice (sell price when squaring off)
        // boughtAtPrice = entryPrice
        profitLoss = (executionPrice - entryPrice) * multiplier;
        console.log("Pradumna")
console.log(profitLoss)
      } else {
        // SNBL: (soldAtPrice - currentPrice) * multiplier
        // soldAtPrice = entryPrice (the price at which you sold initially)
        // currentPrice = executionPrice (the price at which you're buying back)
        profitLoss = (entryPrice - executionPrice) * multiplier;
        console.log("Pradumna")
console.log(profitLoss)
      }
      
      profitLoss = Number(profitLoss.toFixed(2));

      // Commission per order
      const COMMISSION = 15;

      // Calculate totalAmount based on market type
      // Equity: (price * quantity) + 15
      // Futures: (quantity * price * 0.3) + 15 (quantity is already total quantity for F&O)
      // Options: (quantity * price * 0.3) + 15 (quantity is already total quantity for F&O)
      let totalAmount = 0;
      if (market === "Futures") {
        // Futures: (quantity * price * 0.3) + 15
        // Note: quantity in holdings for F&O is already total quantity (lots * lotSize)
        totalAmount = Number(((sellQuantity * executionPrice * 0.3) + COMMISSION).toFixed(2));
      } else if (market === "Options") {
        // Options: (quantity * price * 0.3) + 15
        // Note: quantity in holdings for F&O is already total quantity (lots * lotSize)
        totalAmount = Number(((sellQuantity * executionPrice * 0.3) + COMMISSION).toFixed(2));
      } else {
        // Equity: (price * quantity) + 15
        totalAmount = Number(((executionPrice * sellQuantity) + COMMISSION).toFixed(2));
      }

      // Note: profitLoss is calculated without commission deduction
      // Commission is handled separately in totalAmount calculation
      totalAmount = Number((totalAmount - COMMISSION).toFixed(2));

      // Final validation of calculated values
      if (isNaN(profitLoss)) {
        console.error("❌ profitLoss is NaN:", {
          executionPrice,
          entryPrice,
          sellQuantity,
          calculation: `(${executionPrice} - ${entryPrice}) * ${sellQuantity}`,
        });
        toast.error("Error calculating profit/loss");
        return;
      }

      if (isNaN(totalAmount)) {
        console.error("❌ totalAmount is NaN:", {
          executionPrice,
          sellQuantity,
          calculation: `${executionPrice} * ${sellQuantity}`,
        });
        toast.error("Error calculating total amount");
        return;
      }
console.log("Pradumna")
console.log(profitLoss<0)

      try {
        // Build ExecuteTradeByTypePayload
        // Send both stockSymbol and symbol, and both challengeId and challengeParticipationId
        const executionPayload: ExecuteTradeByTypePayload = {
          // Include both challengeId and challengeParticipationId
          ...(side === "Sell" 
            ? { 
                challengeParticipationId: challengeParticipationId, // Required for sell operations
              }
            : {
                challengeId: challengeParticipationId, // Required for buy operations (SNBL second order)
              }
          ),
          // Include both stockSymbol and symbol
          stockSymbol: symbol.toUpperCase(),
          symbol: symbol.toUpperCase(),
          quantity: quantityToSend,
          price: executionPrice, // Execution price (sell price for BNSL, buy price for SNBL)
          token: token,
          // Include profitLoss (required for all sell operations and SNBL buy operations)
          // Subtract 30 from profitLoss before sending to backend
          profitLoss: profitLoss !== undefined ? ( profitLoss - 30) : undefined,
          // Include lotSize for Futures and Options, but NOT for Futures BNSL Sell
          ...(market === "Options" || (market === "Futures" && !isFuturesBNSLSell) ? { lotSize: lotSize || 1 } : {}),
          // Include currentPrice (required for Options Buy SNBL, optional for Options Sell SNBL)
          ...(currentPrice > 0 ? { currentPrice } : {}),
          // Include tradeId if available
          ...(tradeId ? { tradeId } : {}),
          // Exclude time field for BNSL + Equity + Sell operations
          ...(!(executionType === "BNSL" && market === "Equity" && side === "Sell") ? { time: new Date().toISOString() } : {}),
          userId: user?.id,
        };

        // Execution parameters for the API endpoint
        const executionParams: {
          side: "Buy" | "Sell";
          orderType: "Market" | "Limit";
        } = {
          side,
          orderType,
        };

        // Call the appropriate RTK mutation based on market type
        if (market === "Equity") {
          await executeEquityTrade({
            executionType,
            payload: executionPayload,
            executionParams,
          }).unwrap();
        } else if (market === "Futures") {
          await executeFuturesTrade({
            executionType,
            payload: executionPayload,
            executionParams,
          }).unwrap();
        } else if (market === "Options") {
          await executeOptionsTrade({
            executionType,
            payload: executionPayload,
            executionParams,
          }).unwrap();
        } else {
          // Fallback to old endpoint if market type doesn't match
          const fallbackPayload = {
            challengeParticipationId,
            marketType: market,
            stockSymbol: symbol,
            symbol: symbol,
            quantity: quantityToSend,
            orderType: "Market" as const,
            side: side,
            soldAtPrice: executionPrice,
            entryPrice,
            token,
            profitLoss,
            ...(market === "Options" || market === "Futures" ? { lotSize: lotSize || 1 } : {}),
            currentPrice,
          };
          await executeTrade(fallbackPayload).unwrap();
        }

        toast.success(
          `Square off order placed successfully for ${sellQuantity} units of ${symbol}`
        );

        // Trigger refetch of holdings and challenges
        if (onSellComplete) {
          console.log("🔄 Triggering refetch after square off order...");
          onSellComplete();
        }
        
        closeDialog();
      } catch (error: unknown) {
        console.error("❌ Square off order failed:", error);
        const errorMessage =
          error && typeof error === "object" && "data" in error
            ? (error.data as { message?: string })?.message || "Failed to place square off order"
            : "Failed to place square off order";
        toast.error(errorMessage);
      }
    };

  const dialogSymbol = useMemo(() => {
    if (sellTarget?.kind === "holding") {
      return sellTarget.holding.symbol;
    }
    if (sellTarget?.kind === "leader") {
      return sellTarget.instrument.symbol;
    }
    return null;
  }, [sellTarget]);

  const dialogName = useMemo(() => {
    if (sellTarget?.kind === "holding") {
      return sellTarget.holding.name;
    }
    if (sellTarget?.kind === "leader") {
      return sellTarget.instrument.name;
    }
    return null;
  }, [sellTarget]);

  const dialogMarket = useMemo(() => {
    if (sellTarget?.kind === "holding") {
      return sellTarget.holding.market;
    }
    if (sellTarget?.kind === "leader") {
      return sellTarget.instrument.market;
    }
    return null;
  }, [sellTarget]);

    const basePrice = useMemo(() => {
      // Prefer live WebSocket price, fallback to stored price
      if (livePrice > 0) {
        return livePrice;
      }
      if (sellTarget?.kind === "holding") {
        return sellTarget.holding.currentPrice; // Changed from lastPrice to currentPrice
      }
      if (sellTarget?.kind === "leader") {
        return sellTarget.instrument.price;
      }
      return 0;
    }, [sellTarget, livePrice]);

    const sellExecutionPrice = basePrice;
    
    // Calculate total value based on market type
    const sellTotalValue = useMemo(() => {
      if (sellQuantity <= 0 || sellExecutionPrice <= 0) {
        return 0;
      }
      
      const market = sellTarget?.kind === "holding" 
        ? sellTarget.holding.market 
        : sellTarget?.kind === "leader" 
          ? sellTarget.instrument.market 
          : null;
      
      let calculatedValue = 0;
      
      // For Futures: (currentPrice * lotSize * quantity) * 0.3
      if (market === "Futures" && sellTarget?.kind === "holding") {
        const lotSize = sellTarget.holding.lotSize || 1;
        calculatedValue = Number(((sellExecutionPrice * lotSize * sellQuantity) * 0.3).toFixed(2));
      }
      // For Options (both BNSL and SNBL): (currentPrice * lotSize * quantity)
      else if (market === "Options" && sellTarget?.kind === "holding") {
        const lotSize = sellTarget.holding.lotSize || 1;
        calculatedValue = Number((sellExecutionPrice * lotSize * sellQuantity).toFixed(2));
      }
      // For Equity: quantity * price
      else {
        calculatedValue = Number((sellQuantity * sellExecutionPrice).toFixed(2));
      }
      
      // Subtract 15 from the total value (commission)
      return calculatedValue - 15;
    }, [sellQuantity, sellExecutionPrice, sellTarget]);

  return (
    <CustomDialog
      showDialog={Boolean(sellTarget)}
      onCloseFn={closeDialog}
      mainHeader={dialogSymbol ? `Sell ${dialogSymbol}` : "Sell Position"}
    >
      {sellTarget ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-emerald-200">Instrument</p>
              <p className="text-lg font-semibold text-white">{dialogName}</p>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-300/70">
                {dialogMarket}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
              <div className="flex items-center justify-between">
                <span>Live Price</span>
                <div className="flex items-center gap-2">
                  {livePrice > 0 && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  <span className="font-semibold text-emerald-200">
                    {formatRupees(basePrice)}
                  </span>
                </div>
              </div>
              {sellTarget.kind === "holding" && (
                <>
                  <div className="mt-2 flex items-center justify-between">
                    <span>Available Qty</span>
                    <span className="font-semibold text-white">{sellTarget.holding.quantity}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span>Bought At</span>
                    <span className="font-semibold text-slate-300">
                      {formatRupees(sellTarget.holding.boughtAtPrice)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <Field>
              <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-200/70">
                Quantity to Sell
              </Label>
              <Input
                placeholder="Enter quantity"
                value={sellQuantity === 0 ? "" : sellQuantity}
                onChange={handleSellQuantityChange}
                onFocus={handleSellQuantityFocus}
                type="number"
                min={0}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              />
            </Field>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-200">
              <div className="flex items-center justify-between">
                <span>Execution Price</span>
                <span className="font-semibold text-white">
                  {sellExecutionPrice > 0 ? formatRupees(sellExecutionPrice) : "—"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span>Total Value</span>
                <span className="font-semibold text-emerald-200">
                  {sellTotalValue > 0 ? formatRupees(sellTotalValue) : "—"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span>Commission</span>
                <span className="font-semibold text-slate-300">
                  15 INR
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              onClick={closeDialog}
              className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmSell}
              disabled={sellQuantity <= 0 || sellExecutionPrice <= 0 || isExecuting}
              className={clsx(
                "rounded-xl px-5 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300",
                sellQuantity > 0 && sellExecutionPrice > 0 && !isExecuting
                  ? "bg-red-500 text-white hover:bg-red-400"
                  : "cursor-not-allowed bg-white/10 text-slate-400",
              )}
            >
              {isExecuting ? "Processing..." : "Square off"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-200/80">Select a position to configure your sell order.</p>
      )}
    </CustomDialog>
  );
});

SellDialog.displayName = "SellDialog";

export default SellDialog;


