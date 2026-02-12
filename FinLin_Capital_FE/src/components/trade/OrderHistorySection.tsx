"use client";

import clsx from "clsx";
import { toast } from "react-toastify";
import type { OrderHistoryRow } from "@/app/user/trade/[slug]/types";
import type { OrderData, useCancelTradeMutation } from "@/app/store/apis/user/tradeApi";

type OrderHistorySectionProps = {
  orderHistory: OrderHistoryRow[];
  pendingOrders: OrderData[];
  isOrderHistoryLoading: boolean;
  isCancellingOrder: boolean;
  cancelOrder: ReturnType<typeof useCancelTradeMutation>[0];
  refetchPendingOrders: () => void;
  refetchOrderHistory: () => void;
};

export default function OrderHistorySection({
  orderHistory,
  pendingOrders,
  isOrderHistoryLoading,
  isCancellingOrder,
  cancelOrder,
  refetchPendingOrders,
  refetchOrderHistory,
}: OrderHistorySectionProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-emerald-200 sm:text-3xl">
          Execution history
        </h2>
        <div className="flex items-center gap-4">
          {pendingOrders.length > 0 && (
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-yellow-300/80">
              {pendingOrders.length} pending
            </span>
          )}
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            {orderHistory.length} orders
          </span>
        </div>
      </div>

      {/* Pending Orders Section */}
      {pendingOrders.length > 0 && (
        <div className="mt-6 mb-6">
          <h3 className="text-lg font-semibold text-yellow-300 mb-3">Pending Orders</h3>
          <div className="overflow-hidden rounded-2xl border border-yellow-500/20 bg-yellow-500/5">
            <table className="min-w-full divide-y divide-yellow-500/10 text-sm">
              <thead className="bg-yellow-500/10 text-xs uppercase tracking-[0.3em] text-yellow-300/80">
                <tr>
                  <th className="px-4 py-3 text-left">Symbol</th>
                  <th className="px-4 py-3 text-left">Side</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-yellow-500/10 bg-slate-950/40 text-slate-200/90">
                {pendingOrders.map((order: OrderData) => (
                  <tr key={order._id}>
                    <td className="px-4 py-3 font-semibold text-white">{order.symbol}</td>
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
                          order.side === "Buy"
                            ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-300/40"
                            : "bg-red-400/10 text-red-200 ring-1 ring-red-300/40",
                        )}
                      >
                        {order.side}
                      </span>
                    </td>
                    <td className="px-4 py-3">{order.orderType}</td>
                    <td className="px-4 py-3 text-right">{order.pendingQuantity || order.quantity}</td>
                    <td className="px-4 py-3 text-right">
                      {order.limitPrice ? `₹${order.limitPrice.toLocaleString("en-IN")}` : "Market"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={async () => {
                            try {
                              await cancelOrder({
                                orderId: order.orderId || order._id,
                                data: { reason: "User cancelled" },
                              }).unwrap();
                              toast.success("Order cancelled successfully");
                              refetchPendingOrders();
                              refetchOrderHistory();
                            } catch {
                              toast.error("Failed to cancel order");
                            }
                          }}
                          disabled={isCancellingOrder}
                          className="rounded-lg bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isOrderHistoryLoading ? (
        <div className="mt-6 text-center">
          <p className="text-sm text-slate-200/80">Loading order history...</p>
        </div>
      ) : orderHistory.length === 0 ? (
        <p className="mt-4 text-sm text-slate-200/80">
          You haven&apos;t executed any trades yet. Fill in the order details and click Execute to
          populate your history.
        </p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-[0.3em] text-emerald-300/80">
              <tr>
                <th className="px-4 py-3 text-left">Time</th>
                <th className="px-4 py-3 text-left">Symbol</th>
                <th className="px-4 py-3 text-left">Side</th>
                <th className="px-4 py-3 text-left">Order Type</th>
                <th className="px-4 py-3 text-left">Market</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 bg-slate-950/40 text-slate-200/90">
              {orderHistory.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3">{order.time}</td>
                  <td className="px-4 py-3 font-semibold text-white">{order.symbol}</td>
                  <td className="px-4 py-3">
                    <span
                      className={clsx(
                        "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
                        order.side === "Buy"
                          ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-300/40"
                          : "bg-red-400/10 text-red-200 ring-1 ring-red-300/40",
                      )}
                    >
                      {order.side}
                    </span>
                  </td>
                  <td className="px-4 py-3">{order.tradeType}</td>
                  <td className="px-4 py-3">{order.marketType}</td>
                  <td className="px-4 py-3 text-right">{order.quantity}</td>
                  <td className="px-4 py-3 text-right">
                    ₹{order.executionPrice.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-300">
                    ₹{order.totalValue.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

