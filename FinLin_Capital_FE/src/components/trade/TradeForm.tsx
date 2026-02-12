"use client";

import { useState, type ChangeEvent } from "react";
import { Button, Field, Input, Label } from "@headlessui/react";
import clsx from "clsx";
import StockSearchAutocomplete from "./StockSearchAutocomplete";
import type { ScripMasterEntry } from "@/services/scripMasterService";
import type { TradeState } from "@/app/store/slices/user/tradeSlice";
import type { MarketInstrument } from "@/app/user/trade/[slug]/types";

type TradeFormProps = {
  stockSymbol: string;
  selectedScrip: ScripMasterEntry | null;
  onStockSelect: (symbol: string, scrip: ScripMasterEntry | null) => void;
  onPriceUpdate: (price: number) => void;
  exchange: string;
  instrumentType: string | undefined;
  marketType: TradeState["marketType"];
  tradeType: TradeState["tradeType"];
  quantity: number;
  onQuantityChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onTradeTypeChange: (type: TradeState["tradeType"]) => void;
  availableBalance: number;
  effectivePrice: number;
  limitPrice: number;
  onLimitPriceChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onLimitPriceSet: (price: number) => void;
  buyMultiplier: 1 | 2 | 3;
  onBuyMultiplierChange: (mult: 1 | 2 | 3) => void;
  stopLoss: number;
  onStopLossChange: (value: number) => void;
  target: number;
  onTargetChange: (value: number) => void;
  trailingStopLoss: number;
  onTrailingStopLossChange: (value: number) => void;
  orderValidity: "DAY" | "IOC" | "FOK";
  onOrderValidityChange: (validity: "DAY" | "IOC" | "FOK") => void;
  canExecute: boolean;
  isExecutingTrade: boolean;
  onExecuteTrade: () => void;
  onQuickSell: () => void;
  selectedStock: MarketInstrument | undefined;
  totalCost: number;
};

export default function TradeForm({
  stockSymbol,
  selectedScrip,
  onStockSelect,
  onPriceUpdate,
  exchange,
  instrumentType,
  marketType,
  tradeType,
  quantity,
  onQuantityChange,
  onTradeTypeChange,
  availableBalance,
  effectivePrice,
  limitPrice,
  onLimitPriceChange,
  onLimitPriceSet,
  buyMultiplier,
  onBuyMultiplierChange,
  stopLoss,
  onStopLossChange,
  target,
  onTargetChange,
  trailingStopLoss,
  onTrailingStopLossChange,
  orderValidity,
  onOrderValidityChange,
  canExecute,
  isExecutingTrade,
  onExecuteTrade,
  onQuickSell,
  selectedStock,
  totalCost,
}: TradeFormProps) {
  const [showSmartOrders, setShowSmartOrders] = useState(false);

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-white shadow-2xl backdrop-blur-sm">
      {/* Stock Search */}
      <Field className="mb-6">
        <div className="mt-2">
          <StockSearchAutocomplete
            value={stockSymbol}
            onChange={onStockSelect}
            onPriceUpdate={onPriceUpdate}
            exchange={exchange}
            instrumentType={instrumentType}
            placeholder={`Search ${marketType.toLowerCase()} symbol (e.g. ${marketType === "Equity" ? "RELIANCE" : marketType === "Futures" ? "NIFTY" : "NIFTY CE"})`}
          />
          {selectedScrip && (
            <p className="mt-2 text-xs text-slate-400">
              {selectedScrip.name} • Token: {selectedScrip.token} • {selectedScrip.exch_seg}
            </p>
          )}
        </div>
      </Field>

      {/* Trade Type and Buy Multiplier */}
      <div className="mb-6 flex gap-3">
        <div className="flex-1">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/60">
            Order Type
          </label>
          <div className="flex gap-2 rounded-xl bg-slate-900/60 p-1">
            {["Market", "Limit"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => onTradeTypeChange(type as TradeState["tradeType"])}
                className={clsx(
                  "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition",
                  tradeType === type
                    ? "bg-white/10 text-white ring-1 ring-white/20"
                    : "text-slate-400 hover:text-white",
                )}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/60">
            Buy
          </label>
          <div className="flex gap-2 rounded-xl bg-slate-900/60 p-1">
            {[1, 2, 3].map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => onBuyMultiplierChange(mult as 1 | 2 | 3)}
                className={clsx(
                  "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition",
                  buyMultiplier === mult
                    ? "bg-white/10 text-white ring-1 ring-white/20"
                    : "text-slate-400 hover:text-white",
                )}
              >
                {mult}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quantity Input */}
      <Field className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-white/60">
            No. of Shares
          </Label>
          <span className="text-xs text-emerald-400">
            Max Qty {Math.floor(availableBalance / effectivePrice)}
          </span>
        </div>
        <Input
          placeholder="Enter quantity"
          value={quantity}
          onChange={onQuantityChange}
          type="number"
          min={0}
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-2xl font-bold text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        />
      </Field>

      {/* Limit Price (if Limit order) */}
      {tradeType === "Limit" && (
        <Field className="mb-6">
          <Label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/60">
            Limit Price
          </Label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLimitPriceSet(Math.max(0, limitPrice - 0.05))}
              className="rounded-xl bg-slate-900/60 p-3 text-white hover:bg-slate-800/60 transition"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
            <Input
              value={limitPrice > 0 ? limitPrice.toFixed(2) : ""}
              onChange={onLimitPriceChange}
              type="number"
              step="0.05"
              min={0}
              className="flex-1 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-center text-2xl font-bold text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            />
            <button
              type="button"
              onClick={() => onLimitPriceSet(limitPrice + 0.05)}
              className="rounded-xl bg-emerald-500 p-3 text-white hover:bg-emerald-400 transition"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
          <div className="mt-3 flex justify-between">
            <button
              type="button"
              onClick={() => onLimitPriceSet(effectivePrice)}
              className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition"
            >
              LIMIT
            </button>
            <button
              type="button"
              onClick={() => onLimitPriceSet(effectivePrice)}
              className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition"
            >
              MARKET
            </button>
          </div>
        </Field>
      )}

      {/* Smart Orders */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => setShowSmartOrders(!showSmartOrders)}
          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-slate-900/40 px-4 py-3 text-white hover:bg-slate-900/60 transition"
        >
          <span className="text-sm font-medium">Smart Orders (Stop Loss & Target)</span>
          <svg
            className={clsx("h-5 w-5 transition-transform", showSmartOrders && "rotate-180")}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showSmartOrders && (
          <div className="mt-3 space-y-4 rounded-xl border border-white/10 bg-slate-900/60 p-4">
            {/* Stop Loss */}
            <Field>
              <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-200/70">
                Stop Loss (₹)
              </Label>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  placeholder="Set stop loss price"
                  value={stopLoss > 0 ? stopLoss.toFixed(2) : ""}
                  onChange={(e) => onStopLossChange(Number(e.target.value) || 0)}
                  type="number"
                  step="0.05"
                  min={0}
                  className="flex-1 rounded-xl border border-white/10 bg-slate-800/60 px-4 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                />
                <button
                  type="button"
                  onClick={() => onStopLossChange(Math.max(0, effectivePrice * 0.95))}
                  className="rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition"
                >
                  -5%
                </button>
              </div>
              {stopLoss > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  Loss: ₹{((effectivePrice - stopLoss) * quantity * buyMultiplier).toFixed(2)}
                </p>
              )}
            </Field>

            {/* Target */}
            <Field>
              <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-200/70">
                Target (₹)
              </Label>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  placeholder="Set target price"
                  value={target > 0 ? target.toFixed(2) : ""}
                  onChange={(e) => onTargetChange(Number(e.target.value) || 0)}
                  type="number"
                  step="0.05"
                  min={0}
                  className="flex-1 rounded-xl border border-white/10 bg-slate-800/60 px-4 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                />
                <button
                  type="button"
                  onClick={() => onTargetChange(effectivePrice * 1.05)}
                  className="rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition"
                >
                  +5%
                </button>
              </div>
              {target > 0 && (
                <p className="mt-1 text-xs text-emerald-400">
                  Profit: ₹{((target - effectivePrice) * quantity * buyMultiplier).toFixed(2)}
                </p>
              )}
            </Field>

            {/* Trailing Stop Loss */}
            <Field>
              <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-200/70">
                Trailing Stop Loss (%)
              </Label>
              <Input
                placeholder="Set trailing stop %"
                value={trailingStopLoss > 0 ? trailingStopLoss.toFixed(2) : ""}
                onChange={(e) => onTrailingStopLossChange(Number(e.target.value) || 0)}
                type="number"
                step="0.1"
                min={0}
                max={100}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800/60 px-4 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              />
              {trailingStopLoss > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  Will trail at {trailingStopLoss}% below highest price
                </p>
              )}
            </Field>

            {/* Order Validity */}
            <Field>
              <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-200/70">
                Order Validity
              </Label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { value: "DAY", label: "DAY" },
                  { value: "IOC", label: "IOC" },
                  { value: "FOK", label: "FOK" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onOrderValidityChange(option.value as typeof orderValidity)}
                    className={clsx(
                      "rounded-lg px-3 py-2 text-xs font-semibold transition",
                      orderValidity === option.value
                        ? "bg-emerald-500 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {orderValidity === "DAY" && "Valid for the entire trading day"}
                {orderValidity === "IOC" && "Immediate or Cancel - Partial fill allowed"}
                {orderValidity === "FOK" && "Fill or Kill - Complete fill required"}
              </p>
            </Field>
          </div>
        )}
      </div>

      {/* Cost Summary */}
      <div className="mb-6 space-y-2 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
        <div className="flex items-center justify-between text-sm text-white/80">
          <span>Margin Required (Approx)</span>
          <span className="font-semibold text-white">
            ₹{(effectivePrice * quantity * buyMultiplier).toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-white/80">Available Cash</span>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">₹{availableBalance.toFixed(2)}</span>
            <button type="button" className="text-white/60 hover:text-white">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-3">
        <Button
          onClick={onExecuteTrade}
          disabled={!canExecute || isExecutingTrade}
          className={clsx(
            "w-full rounded-xl py-3.5 text-base font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300",
            canExecute && !isExecutingTrade
              ? "bg-emerald-500 text-white hover:bg-emerald-400"
              : "cursor-not-allowed bg-white/10 text-slate-400",
          )}
        >
          {isExecutingTrade ? "Processing..." : `BUY ${quantity * buyMultiplier} shares`}
        </Button>

        <Button
          type="button"
          onClick={onQuickSell}
          className="w-full rounded-xl border border-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          Quick Sell
        </Button>
      </div>

      {!canExecute && (
        <p className="mt-3 text-center text-xs text-red-300">
          {!selectedStock
            ? "Select a stock to continue"
            : quantity <= 0
              ? "Enter a valid quantity"
              : effectivePrice <= 0
                ? "Price not available - waiting for market data"
                : totalCost > availableBalance
                  ? `Insufficient balance (₹${totalCost.toLocaleString("en-IN")} required, ₹${availableBalance.toLocaleString("en-IN")} available)`
                  : "Complete all fields to proceed"}
        </p>
      )}
    </div>
  );
}

