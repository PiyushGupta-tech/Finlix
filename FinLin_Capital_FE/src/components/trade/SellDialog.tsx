"use client";

import { Button, Field, Input, Label } from "@headlessui/react";
import clsx from "clsx";
import CustomDialog from "@/components/CustomDialog/CustomDialog";
import type { SellTarget } from "@/app/user/trade/[slug]/types";
import type { ChangeEvent } from "react";

type SellDialogProps = {
  sellTarget: SellTarget | null;
  sellQuantity: number;
  sellExecutionPrice: number;
  sellTotalValue: number;
  onClose: () => void;
  onQuantityChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onConfirm: () => void;
};

export default function SellDialog({
  sellTarget,
  sellQuantity,
  sellExecutionPrice,
  sellTotalValue,
  onClose,
  onQuantityChange,
  onConfirm,
}: SellDialogProps) {
  const sellDialogSymbol =
    sellTarget?.kind === "holding"
      ? sellTarget.holding.symbol
      : sellTarget?.kind === "leader"
        ? sellTarget.instrument.symbol
        : null;

  const sellDialogName =
    sellTarget?.kind === "holding"
      ? sellTarget.holding.name
      : sellTarget?.kind === "leader"
        ? sellTarget.instrument.name
        : null;

  const sellDialogMarket =
    sellTarget?.kind === "holding"
      ? sellTarget.holding.market
      : sellTarget?.kind === "leader"
        ? sellTarget.instrument.market
        : null;

  const sellDialogBasePrice =
    sellTarget?.kind === "holding"
      ? sellTarget.holding.currentPrice
      : sellTarget?.kind === "leader"
        ? sellTarget.instrument.price
        : 0;

  return (
    <CustomDialog
      showDialog={Boolean(sellTarget)}
      onCloseFn={onClose}
      mainHeader={sellDialogSymbol ? `Sell ${sellDialogSymbol}` : "Sell Position"}
    >
      {sellTarget ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-emerald-200">Instrument</p>
              <p className="text-lg font-semibold text-white">{sellDialogName}</p>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-300/70">
                {sellDialogMarket}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
              <div className="flex items-center justify-between">
                <span>Last Price</span>
                <span className="font-semibold text-emerald-200">
                  ₹{sellDialogBasePrice.toLocaleString("en-IN")}
                </span>
              </div>
              {sellTarget.kind === "holding" && (
                <div className="mt-2 flex items-center justify-between">
                  <span>Available Qty</span>
                  <span className="font-semibold text-white">
                    {sellTarget.holding.quantity}
                  </span>
                </div>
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
                value={sellQuantity}
                onChange={onQuantityChange}
                type="number"
                min={0}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              />
            </Field>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-200">
              <div className="flex items-center justify-between">
                <span>Execution Price</span>
                <span className="font-semibold text-white">
                  {sellExecutionPrice > 0
                    ? `₹${sellExecutionPrice.toLocaleString("en-IN")}`
                    : "—"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span>Total Value</span>
                <span className="font-semibold text-emerald-200">
                  {sellTotalValue > 0 ? `₹${sellTotalValue.toLocaleString("en-IN")}` : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={onConfirm}
              disabled={sellQuantity <= 0 || sellExecutionPrice <= 0}
              className={clsx(
                "rounded-xl px-5 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300",
                sellQuantity > 0 && sellExecutionPrice > 0
                  ? "bg-red-500 text-white hover:bg-red-400"
                  : "cursor-not-allowed bg-white/10 text-slate-400",
              )}
            >
              Square off
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-200/80">
          Select a position to configure your sell order.
        </p>
      )}
    </CustomDialog>
  );
}

