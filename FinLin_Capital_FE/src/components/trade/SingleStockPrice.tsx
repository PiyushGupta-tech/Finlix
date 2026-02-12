"use client";

import { useMarketData } from "@/hooks/useWebSocket";
import { useWebSocketContext } from "@/contexts/WebSocketContext";

/**
 * Simple example: Display real-time price for a single stock
 * Note: Must be used within WebSocketProvider
 */
export default function SingleStockPrice({ symbol }: { symbol: string }) {
  // Use WebSocket connection from context (managed by parent)
  const { isConnected, error } = useWebSocketContext();

  // Subscribe to market data for this symbol
  const { data, isSubscribed } = useMarketData({
    symbol: symbol,
    exchange: "NSE",
    enabled: isConnected,
  });

  if (!isConnected) {
    return (
      <div className="text-sm text-slate-400">
        Connecting to market data...
      </div>
    );
  }

  if (!isSubscribed || !data) {
    return (
      <div className="text-sm text-slate-400">
        Loading {symbol}...
      </div>
    );
  }

  const isPositive = (data.change ?? 0) >= 0;

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">{symbol}</h3>
          <p className="text-sm text-slate-400">
            {data.exchange} • {new Date(data.timestamp).toLocaleTimeString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-emerald-300">
            ₹{data.currentPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p
            className={`text-sm font-semibold ${
              isPositive ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {isPositive ? "+" : ""}
            {(data.changePercent ?? 0).toFixed(2)}% ({isPositive ? "+" : ""}
            ₹{Math.abs(data.change ?? 0).toFixed(2)})
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-slate-400">Open</p>
          <p className="font-semibold text-white">
            ₹{(data.openPrice ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <p className="text-slate-400">Previous Close</p>
          <p className="font-semibold text-white">
            ₹{(data.previousClose ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <p className="text-slate-400">High</p>
          <p className="font-semibold text-emerald-300">
            ₹{(data.highPrice ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <p className="text-slate-400">Low</p>
          <p className="font-semibold text-red-300">
            ₹{(data.lowPrice ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="col-span-2">
          <p className="text-slate-400">Volume</p>
          <p className="font-semibold text-white">
            {(data.volume ?? 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-500/10 p-2 text-xs text-red-300">
          Error: {error}
        </div>
      )}
    </div>
  );
}

