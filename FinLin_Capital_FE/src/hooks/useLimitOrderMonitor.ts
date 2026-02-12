"use client";

import { useEffect, useRef, useMemo } from "react";
import { useSelector } from "react-redux";
// NOTE: toast removed - no error handling needed for frontend execution
// import { toast } from "react-toastify";
import {
  useGetStocksToWatchQuery,
  // NOTE: Trade execution mutations removed - limit order execution is now handled by backend
  // useExecuteEquityTradeMutation,
  // useExecuteFuturesTradeMutation,
  // useExecuteOptionsTradeMutation,
  type StockToWatchData,
  // type ExecuteTradeByTypePayload,
} from "@/app/store/apis/user/tradeApi";
import { RootState } from "@/app/store/store";
import { useMultipleMarketData } from "@/hooks/useWebSocket";
import { cleanToken } from "@/services/WebSocketService";

const PRICE_TOLERANCE = 0.5; // 50 paisa tolerance (matching backend)

interface UseLimitOrderMonitorOptions {
  challengeParticipationId: string;
  enabled?: boolean;
}

/**
 * Hook to monitor limit orders in the background and execute them when price matches
 * This works even when the limits table is not open
 */
export const useLimitOrderMonitor = ({
  challengeParticipationId,
  enabled = true,
}: UseLimitOrderMonitorOptions) => {
  // Get userId from Redux store
  const user = useSelector((state: RootState) => state.auth.user);
  const userId = user?.id || user?._id || user?.userId || "";

  // Fetch stocks to watch data
  const {
    data: stocksToWatchResponse,
    refetch,
  } = useGetStocksToWatchQuery(
    {
      challengeParticipationId,
      userId: userId || "",
    },
    {
      skip: !enabled || !challengeParticipationId || !userId,
      // Poll every 30 seconds to get updated limit orders
      pollingInterval: 30000,
    }
  );

  // NOTE: Trade execution mutations removed - limit order execution is now handled by backend
  // const [executeEquityTrade] = useExecuteEquityTradeMutation();
  // const [executeFuturesTrade] = useExecuteFuturesTradeMutation();
  // const [executeOptionsTrade] = useExecuteOptionsTradeMutation();

  // Track which limit entries have already been logged to avoid spam
  const matchedLimitIdsRef = useRef<Set<string>>(new Set());
  // NOTE: executingLimitIdsRef removed - no frontend execution
  // const executingLimitIdsRef = useRef<Set<string>>(new Set());

  // Prepare tokens for WebSocket subscription
  const limitTokens = useMemo(() => {
    if (!stocksToWatchResponse?.data || !Array.isArray(stocksToWatchResponse.data)) {
      return [];
    }

    return stocksToWatchResponse.data
      .filter((stock) => stock.token && stock.token !== "0" && stock.limitPrice && stock.limitPrice > 0)
      .map((stock) => {
        // Determine correct exchange based on market type
        let exchange = "NSE"; // Default
        if (stock.marketType === "Futures" || stock.marketType === "Options") {
          exchange = "NFO";
        } else {
          exchange = "NSE"; // Equity default
        }

        return {
          token: cleanToken(stock.token),
          exchange,
          mode: 3 as const, // Snap Quote mode
        };
      });
  }, [stocksToWatchResponse]);

  // Subscribe to WebSocket for live prices
  const { data: limitWebSocketData } = useMultipleMarketData({
    tokens: limitTokens,
    enabled: enabled && limitTokens.length > 0,
  });

  // Monitor limit prices and execute when matched
  useEffect(() => {
    if (!enabled || !stocksToWatchResponse?.data || !Array.isArray(stocksToWatchResponse.data)) {
      return;
    }

    const stocksData: StockToWatchData[] = stocksToWatchResponse.data;

    stocksData.forEach((stock) => {
      // Skip if no limitPrice or required fields
      if (!stock.limitPrice || stock.limitPrice <= 0 || !stock.token || !stock._id) {
        return;
      }

      // Skip if already matched and logged
      const limitKey = `${stock._id}-${stock.limitPrice}`;
      if (matchedLimitIdsRef.current.has(limitKey)) {
        return; // Already matched and processed
      }

      // Get current price from WebSocket
      let currentPrice = stock.currentPrice || stock.entryPrice || 0;
      const cleanedToken = cleanToken(stock.token);
      let expectedExchange = "NSE";
      if (stock.marketType === "Futures" || stock.marketType === "Options") {
        expectedExchange = "NFO";
      }

      // Try to find WebSocket data
      const exchangesToTry = [expectedExchange, 'NFO', 'NSE', 'BSE'];
      for (const exchange of exchangesToTry) {
        const wsKey = `${cleanedToken}|${exchange}`;
        const wsData = limitWebSocketData.get(wsKey);
        if (wsData && wsData.currentPrice && wsData.currentPrice > 0) {
          currentPrice = wsData.currentPrice;
          break;
        }
      }

      if (currentPrice <= 0) {
        return; // No valid price available
      }

      const limitPrice = stock.limitPrice;
      const priceDiff = Math.abs(currentPrice - limitPrice);
      const side = stock.side || "Buy";
      
      // Check if price matches based on side
      let isMatched = false;
      let matchReason = "";

      if (side === "Buy") {
        // For Buy orders: currentPrice <= limitPrice + tolerance
        const shouldTrigger = currentPrice <= (limitPrice + PRICE_TOLERANCE);
        if (shouldTrigger) {
          isMatched = true;
          matchReason = `Buy limit matched: ${currentPrice.toFixed(2)} <= ${(limitPrice + PRICE_TOLERANCE).toFixed(2)}`;
        }
      } else if (side === "Sell") {
        // For Sell orders: currentPrice >= limitPrice - tolerance
        const shouldTrigger = currentPrice >= (limitPrice - PRICE_TOLERANCE);
        if (shouldTrigger) {
          isMatched = true;
          matchReason = `Sell limit matched: ${currentPrice.toFixed(2)} >= ${(limitPrice - PRICE_TOLERANCE).toFixed(2)}`;
        }
      } else {
        // Fallback: check if within tolerance
        if (priceDiff <= PRICE_TOLERANCE) {
          isMatched = true;
          matchReason = `Price within tolerance: ${currentPrice.toFixed(2)} ≈ ${limitPrice.toFixed(2)} (diff: ${priceDiff.toFixed(2)})`;
        }
      }

      if (isMatched) {
        // Mark as matched to avoid duplicate logging
        matchedLimitIdsRef.current.add(limitKey);

        // Log the match (execution is now handled by backend)
        console.log("🎯 LIMIT PRICE MATCHED (Background Monitor) - Backend will execute:", {
          symbol: stock.symbol || stock.stockSymbol,
          limitId: stock._id,
          side: side,
          orderType: stock.orderType || "Limit",
          executionType: stock.executionType,
          currentPrice: currentPrice.toFixed(2),
          limitPrice: limitPrice.toFixed(2),
          priceDifference: priceDiff.toFixed(4),
          tolerance: PRICE_TOLERANCE.toFixed(2),
          matchReason: matchReason,
          marketType: stock.marketType,
          timestamp: new Date().toISOString(),
        });

        // NOTE: Limit order execution is now handled by the backend
        // The backend monitors prices and executes limit orders automatically
        // No frontend execution needed
      }
    });
  }, [stocksToWatchResponse, limitWebSocketData, enabled, challengeParticipationId, userId]);
  // NOTE: Removed refetch from dependencies to prevent infinite loops
  // The mutation's invalidatesTags will automatically trigger getStocksToWatch to refetch
};

