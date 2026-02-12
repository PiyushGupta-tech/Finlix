import { useState, useEffect, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { usePathname } from "next/navigation";
import { RootState } from "@/app/store/store";
import getWebSocketService from "@/services/WebSocketService";
import type { MarketDataUpdate } from "@/services/WebSocketService";
import type { MarketLeadersInterface } from "@/components/trade/MarketLeaders.data";
import { MARKET_LEADER_STOCKS } from "@/config/marketLeaders.config";

// Get singleton instance
const webSocketService = getWebSocketService();

export type MarketInstrument = MarketLeadersInterface & {
  volume: string;
  dayRange: string;
};

// Use stocks from config
const STOCK_TOKENS = MARKET_LEADER_STOCKS;

/**
 * Hook to fetch real-time market instruments via WebSocket
 */
export function useMarketInstruments() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  
  const userId = user?.id || user?._id || user?.userId || "";
  const isUserRoute = pathname?.startsWith("/user");
  const shouldConnect = isAuthenticated && isUserRoute && !!userId;
  
  const [isConnected, setIsConnected] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [marketDataMap, setMarketDataMap] = useState<Map<string, MarketDataUpdate>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);
  
  // Log configuration on mount
  useEffect(() => {
    console.log("🔍 Market Instruments Configuration:", {
      totalTokens: STOCK_TOKENS.length,
      equity: STOCK_TOKENS.filter(t => t.marketType === "Equity").length,
      futures: STOCK_TOKENS.filter(t => t.marketType === "Futures").length,
      options: STOCK_TOKENS.filter(t => t.marketType === "Options").length,
      equitySymbols: STOCK_TOKENS.filter(t => t.marketType === "Equity").map(t => t.symbol),
      futuresSymbols: STOCK_TOKENS.filter(t => t.marketType === "Futures").map(t => t.symbol),
      optionsSymbols: STOCK_TOKENS.filter(t => t.marketType === "Options").map(t => t.symbol),
    });
  }, []);

  // Handle market data updates
  const handleMarketDataUpdate = useCallback((data: MarketDataUpdate) => {
    if (!data.token || data.symbol === "UNKNOWN" || data.currentPrice === 0) {
      return;
    }

    setMarketDataMap((prev) => {
      const next = new Map(prev);
      next.set(data.token, data);
      return next;
    });
    
    setLastFetchTime(new Date());
  }, []);

  // Connect to WebSocket
  // NOTE: This hook should NOT call connect() directly if useWebSocket is also being used
  // The WebSocketService is a singleton, so we should check if already connected
  useEffect(() => {
    if (!shouldConnect) {
      if (isConnected) {
        // Don't disconnect here - let useWebSocket handle connection lifecycle
        // Just clear subscriptions and reset local state
        STOCK_TOKENS.forEach(({ token, exchange }) => {
          webSocketService.unsubscribeByToken(token, exchange, 3);
        });
        setIsConnected(false);
        setIsSubscribed(false);
        setMarketDataMap(new Map());
      }
      return;
    }
    
    // Check if WebSocket is already connected (from useWebSocket hook)
    if (webSocketService.isWebSocketConnected()) {
      console.log("✅ WebSocket already connected (from useWebSocket hook), skipping connection in useMarketInstruments");
      setIsConnected(true);
      setError(null);
      return;
    }
    
    // Only connect if not already connected
    console.log("🔌 Attempting WebSocket connection from useMarketInstruments...");
    webSocketService
      .connect(userId)
      .then(() => {
        setIsConnected(true);
        setError(null);
        console.log("✅ WebSocket connected successfully");
      })
      .catch((err: Error) => {
        console.error("❌ WebSocket connection failed:", err);
        setIsConnected(false);
        setError(err.message || "Failed to connect to WebSocket");
      });

    return () => {
      STOCK_TOKENS.forEach(({ token, exchange }) => {
        webSocketService.unsubscribeByToken(token, exchange, 3);
      });
      // Don't disconnect here - let useWebSocket handle connection lifecycle
      // Just reset local state
        setIsConnected(false);
        setIsSubscribed(false);
    };
    // isConnected is intentionally omitted from deps to avoid reconnection loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldConnect, userId]);

  // Subscribe to tokens
  useEffect(() => {
    if (!isConnected || !shouldConnect) {
      return;
    }

    const subscribeToTokens = () => {
      if (!webSocketService.isWebSocketConnected()) {
        console.warn("⚠️ WebSocket not ready for subscription");
        return;
      }
      
      // Don't clear all subscriptions - other hooks might be using them
      // Only clear subscriptions for our tokens
      STOCK_TOKENS.forEach(({ token, exchange }) => {
        webSocketService.unsubscribeByToken(token, exchange, 3);
      });

      const tokensPayload = STOCK_TOKENS.map(({ token, exchange }) => ({
        token,
        exchange,
        mode: 3 as const,
      }));

      console.log(`📡 Subscribing to ${tokensPayload.length} market leaders`);

      webSocketService.subscribeMultipleByTokens(tokensPayload, handleMarketDataUpdate);
      
      if (tokensPayload.length > 0) {
        setIsSubscribed(true);
        setError(null);
        console.log("✅ Subscribed to all market leader tokens");
      } else {
        setError("No valid tokens to subscribe");
      }
    };

    // Subscribe immediately when connected
    subscribeToTokens();

    // REMOVED: Polling interval that was re-subscribing every 60 seconds
    // This was causing unnecessary re-subscriptions and potential CPU usage
    // WebSocket maintains subscriptions automatically, no need to re-subscribe
    // const pollingTimer = setInterval(() => {
    //   subscribeToTokens();
    // }, POLLING_INTERVAL);

    return () => {
      // Clean up only our subscriptions
      STOCK_TOKENS.forEach(({ token, exchange }) => {
        webSocketService.unsubscribeByToken(token, exchange, 3);
      });
    };
  }, [isConnected, shouldConnect, handleMarketDataUpdate]);

  // Transform WebSocket data to MarketInstrument format
  const liveInstruments = useMemo(() => {
    if (!isSubscribed || marketDataMap.size === 0) {
      console.log("📊 No live instruments yet:", {
        isSubscribed,
        marketDataSize: marketDataMap.size,
      });
      return [];
    }

    const allData = Array.from(marketDataMap.values());
    const allowedTokens = new Set(STOCK_TOKENS.map(s => s.token));

    const filtered = allData.filter((data): data is typeof data & { symbol: string } => {
      return allowedTokens.has(data.token) && 
             !!data.symbol && 
             data.symbol !== "UNKNOWN" && 
             data.currentPrice > 0;
    });

    const transformed = filtered.map((data) => {
      const stockInfo = STOCK_TOKENS.find(s => s.token === data.token);
      
      return {
        symbol: data.symbol,
        name: data.name || stockInfo?.name || data.symbol,
        price: data.currentPrice,
        percentageChange: data.changePercent || 0,
        market: stockInfo?.marketType || "Equity",
        lotSize: stockInfo?.lotsize,
        volume: formatVolume(data.volume),
        dayRange: `${(data.lowPrice || 0).toFixed(2)} - ${(data.highPrice || 0).toFixed(2)}`,
      } satisfies MarketInstrument;
    });

    console.log(`✅ Live instruments by market type:`, {
      total: transformed.length,
      equity: transformed.filter(i => i.market === "Equity").length,
      futures: transformed.filter(i => i.market === "Futures").length,
      options: transformed.filter(i => i.market === "Options").length,
    });

    return transformed;
  }, [marketDataMap, isSubscribed]);

  const isLoading = liveInstruments.length === 0 && (!isConnected || !isSubscribed);

  console.log("📊 Market Instruments Hook State -useMarketInstruments:", {
    isLoading,
    isConnected,
    isSubscribed,
    instrumentsCount: liveInstruments.length,
  });

  return {
    instruments: liveInstruments,
    isConnected,
    isSubscribed,
    isLoading,
    error,
    lastFetchTime,
  };
}

/**
 * Format volume number to string
 */
function formatVolume(volume: number | undefined): string {
  if (!volume || volume === 0) {
    return "0";
  }
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(1)}M`;
  }
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(0)}K`;
  }
  return volume.toString();
}
