"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

import {
  useMultipleMarketData,
} from "@/hooks/useWebSocket";
import { cleanToken, type MarketDataUpdate } from "@/services/WebSocketService";
import { useMarketStatus } from "@/hooks/useMarketStatus";
import { useLimitOrderMonitor } from "@/hooks/useLimitOrderMonitor";
import { AppDispatch, RootState } from "@/app/store/store";
import {
  setMarketType,
  type TradeState,
} from "@/app/store/slices/user/tradeSlice";
import { getChallengeNameFromUuid } from "@/lib/challengeNames";
import { useGetHoldingsQuery, type HoldingData } from "@/app/store/apis/user/tradeApi";
import { useGetUserDashboardCardsDataQuery } from "@/app/store/apis/user/userDashboard";
import type { HoldingRow } from "@/components/trade/MyHoldings";
import type { MarketLeadersInterface } from "@/components/trade/MarketLeaders.data";
import { WebSocketProvider } from "@/contexts/WebSocketContext";
import AngelOneAuthDialog from "@/components/AngelOneAuthDialog/AngelOneAuthDialog";
import { getCookieValue, hasAngelOneCookies } from "@/utils/cookieUtils";

import {
  AccountBalanceCard,
  ExecutionHistoryTable,
  MarketOverviewPanel,
  SellDialog,
  type SellDialogHandle,
  TradeDeskHero,
  TradeExecutionForm,
  type TradeExecutionFormHandle,
  MyLimits,
} from "./components";
import type {
  MarketInstrument,
  OrderHistoryRow,
  RecordOrderPayload,
} from "./types";
import { AngelOneTokens } from "@/services/WebSocketService";


type PageProps = {
  params: Promise<{ slug: string }>;
};

function TradeDetailPageContent({ slug, userId }: { slug: string; userId: string }) {
  const router = useRouter();

  const dispatch = useDispatch<AppDispatch>();
  const marketType = useSelector(
    (state: RootState) => state.tradeReducer.marketType
  );
  const activeChallenge = useSelector(
    (state: RootState) => state.activeChallenge.challenge
  );


  // Check market status (commented out for now, can be used later)
  const { isMarketOpen, isLoading: isMarketStatusLoading } = useMarketStatus();

  // NOTE: Limit order monitoring disabled - execution is now handled by backend
  // The backend monitors prices and executes limit orders automatically
  // useLimitOrderMonitor({
  //   challengeParticipationId: slug,
  //   enabled: !!slug && !!userId,
  // });

  // TODO: useMarketInstruments was removed - need to implement alternative or restore hook
  // For now, using empty state
  const wsInstruments = useMemo(() => [] as MarketInstrument[], []);
  const isMarketDataLoading = false;
  const marketDataError: string | null = null;

  // Fetch active challenges to get updated balance
  // No polling - only refetch on buy/sell or window focus
  const { 
    data: activeChallengesData, 
    isLoading: isLoadingChallenges,
    refetch: refetchChallenges,
  } = useGetUserDashboardCardsDataQuery(
      { status: "active" },
      {
        skip: !slug, // Skip if no slug
      }
    );

  // Extract the current challenge from the active challenges list
  const currentChallengeData = useMemo(() => {
    if (!activeChallengesData?.challenges || !slug) {
      return null;
    }

    const matchedChallenge = activeChallengesData.challenges.find(
      (challenge) => challenge.uuid === slug
    );

    return matchedChallenge;
  }, [activeChallengesData, slug]);

  // Check if challenge is inactive and redirect
  useEffect(() => {

    // Wait for data to load
    if (isLoadingChallenges) {
      return;
    }

    // If we have data but no challenge found or challenge is inactive
    if (
      activeChallengesData &&
      (!currentChallengeData || !currentChallengeData.active)
    ) {
      console.warn("⚠️ Challenge is inactive or not found:", {
        slug,
        challengeFound: !!currentChallengeData,
        isActive: currentChallengeData?.active,
      });

      toast.error(
        "This challenge is inactive or does not exist. Redirecting to dashboard...",
        {
          position: "top-center",
          autoClose: 3000,
        }
      );

      // Redirect to user dashboard after a short delay
      setTimeout(() => {
        router.push("/user");
      }, 1000);
    }
  }, [
    currentChallengeData,
    activeChallengesData,
    isLoadingChallenges,
    slug,
    router,
  ]);

  // Check if market is closed and redirect
  useEffect(() => {

    // Wait for market status to load
    if (isMarketStatusLoading) {
      console.log("⏳ Waiting for market status to load...");
      return;
    }
      // Redirect to user dashboard
      
  }, [isMarketOpen, isMarketStatusLoading, router]);

  useEffect(() => {
    if (wsInstruments.length > 0) {
      console.log("📊 WebSocket data updated in trade page:", {
        count: wsInstruments.length,
        instruments: wsInstruments.map(
          (instrument: MarketInstrument) => `${instrument.symbol}: ₹${instrument.price}`
        ),
      });
    }
  }, [wsInstruments]);

  const MARKET_INSTRUMENTS: MarketInstrument[] = useMemo(() => {
    // Only use WebSocket data - no fallbacks
    if (wsInstruments.length > 0) {
      return wsInstruments.filter(
        (inst) => !!inst.symbol && inst.volume && inst.dayRange
      );
    }

    // Return empty array if no data yet
    return [];
  }, [wsInstruments]);

  // Fetch holdings from backend
  // No polling - only refetch on buy/sell or window focus
  const { 
    data: holdingsResponse,
    refetch: refetchHoldings,
  } = useGetHoldingsQuery(
    { challengeParticipationId: slug, challengeId: slug },
    {
      skip: !slug,
      pollingInterval: 3000, // Poll every 3 seconds
    }
  );

  // NOTE: Stocks to watch data is now fetched directly in MyLimits component
  // This section has been removed - MyLimits component handles its own data fetching

  // Extract tokens from holdings for WebSocket subscription
  // This automatically updates when holdings are added/removed
  const holdingsTokens = useMemo(() => {
    if (!holdingsResponse?.data) {
      return [];
    }
    
    const tokens = holdingsResponse.data
      .filter((holding) => holding.token && holding.token !== "0") // Filter out invalid tokens
      .map((holding) => {
        // Determine correct exchange based on market type
        // F&O stocks should use NFO, Equity should use NSE/BSE
        let exchange = "NSE"; // Default
        if (holding.marketType === "Futures" || holding.marketType === "Options") {
          exchange = "NFO";
        } else {
          // For Equity, use exchange from API if available, otherwise default to NSE
          exchange = (holding as HoldingData & { exchange?: string }).exchange || "NSE";
        }
        
        return {
          token: cleanToken(holding.token), // Clean token for consistent matching
          exchange,
          mode: 3 as const, // Snap Quote mode
        };
      });
    
    console.log("📡 Holdings tokens for WebSocket subscription:", {
      count: tokens.length,
      tokens: tokens.map(t => `${t.token}|${t.exchange}`),
      holdingsCount: holdingsResponse.data.length,
    });
    
    return tokens;
  }, [holdingsResponse]);

  // Subscribe to WebSocket for all holdings tokens
  const { data: holdingsWebSocketData, isSubscribed: isHoldingsSubscribed, subscribe: reSubscribeHoldings } =
    useMultipleMarketData({
      tokens: holdingsTokens,
      enabled: holdingsTokens.length > 0,
    });

  // Create a version string from the Map to force re-renders when data changes
  // This ensures React detects Map updates and recalculates holdings
  const holdingsWebSocketDataVersion = useMemo(() => {
    // Create a string representation of all prices to detect changes
    const entries = Array.from(holdingsWebSocketData.entries())
      .map(([key, data]) => `${key}:${(data.currentPrice || data.ltp || 0).toFixed(2)}`)
      .sort()
      .join('|');
    return entries;
  }, [holdingsWebSocketData]);

  // Track previous holdings to detect new additions
  const prevHoldingsCountRef = useRef<number>(0);
  const prevHoldingsTokensRef = useRef<string>("");
  
  useEffect(() => {
    const currentCount = holdingsResponse?.data?.length || 0;
    const prevCount = prevHoldingsCountRef.current;
    
    // Create a string representation of current tokens to detect changes
    const currentTokensKey = JSON.stringify(
      holdingsTokens.map(t => `${t.token}|${t.exchange}`).sort()
    );
    const prevTokensKey = prevHoldingsTokensRef.current;
    
    if (currentCount > prevCount) {
      const newHoldings = holdingsResponse?.data?.slice(prevCount) || [];
      console.log("🆕 New holdings detected after trade:", {
        previousCount: prevCount,
        currentCount,
        newHoldingsCount: newHoldings.length,
        newHoldings: newHoldings.map(h => ({
          symbol: h.stockSymbol || h.symbol,
          token: h.token,
          cleanedToken: cleanToken(h.token),
          marketType: h.marketType,
          exchange: (h as HoldingData & { exchange?: string }).exchange,
        })),
      });
      
      // Immediately trigger re-subscription when new holdings are detected
      if (reSubscribeHoldings && isHoldingsSubscribed) {
        console.log("🔄 Immediately re-subscribing for new holdings...");
        // Use a small delay to ensure the tokens array has updated
        setTimeout(() => {
          reSubscribeHoldings();
        }, 500);
      }
    }
    
    // Also check if tokens changed (new tokens added)
    if (currentTokensKey !== prevTokensKey && currentTokensKey && reSubscribeHoldings && isHoldingsSubscribed) {
      console.log("🔄 Tokens changed, re-subscribing...", {
        prevTokens: prevTokensKey ? JSON.parse(prevTokensKey) : [],
        currentTokens: JSON.parse(currentTokensKey),
      });
      setTimeout(() => {
        reSubscribeHoldings();
      }, 500);
    }
    
    prevHoldingsCountRef.current = currentCount;
    prevHoldingsTokensRef.current = currentTokensKey;
  }, [holdingsResponse?.data, holdingsTokens, reSubscribeHoldings, isHoldingsSubscribed]);
  
  useEffect(() => {
    if (holdingsTokens.length > 0) {
      console.log("📡 Holdings tokens for WebSocket subscription:", {
        tokensCount: holdingsTokens.length,
        tokens: holdingsTokens.map((t) => `${t.token}|${t.exchange}`),
        isSubscribed: isHoldingsSubscribed,
        note: "If tokens changed, subscription should automatically update",
      });
    }
  }, [holdingsTokens, isHoldingsSubscribed]);



  // Transform API holdings to component format with WebSocket live data
  const holdings: HoldingRow[] = useMemo(() => {
    if (!holdingsResponse?.data || holdingsResponse.data.length === 0) {
      return [];
    }

    console.log("🔄 Holdings useMemo recalculating:", {
      holdingsCount: holdingsResponse.data.length,
      wsDataSize: holdingsWebSocketData.size,
      wsDataVersion: holdingsWebSocketDataVersion,
      wsDataKeys: Array.from(holdingsWebSocketData.keys()),
    });

    const result = holdingsResponse.data.map((holding) => {
      // Find matching WebSocket data for this holding using token
      // The key format from useMultipleMarketData is: "token|exchange"
      const cleanedToken = cleanToken(holding.token);
      
      // Determine correct exchange based on market type (same logic as holdingsTokens)
      let expectedExchange = "NSE"; // Default
      if (holding.marketType === "Futures" || holding.marketType === "Options") {
        expectedExchange = "NFO";
      } else {
        expectedExchange = (holding as HoldingData & { exchange?: string }).exchange || "NSE";
      }
      
      // Try to find data with the expected exchange first, then try common exchanges
      const exchangesToTry = [expectedExchange, 'NFO', 'NSE', 'BSE'];
      let wsData: MarketDataUpdate | undefined;
      let matchedKey: string | null = null;
      
      for (const exchange of exchangesToTry) {
        const wsKey = `${cleanedToken}|${exchange}`;
        const data = holdingsWebSocketData.get(wsKey);
        if (data) {
          wsData = data;
          matchedKey = wsKey;
          break;
        }
      }
      
      // If still not found, try to find by token only (fallback)
      if (!wsData) {
        for (const [key, data] of holdingsWebSocketData.entries()) {
          const [keyToken] = key.split('|');
          if (cleanToken(keyToken) === cleanedToken) {
            wsData = data;
            matchedKey = key;
            break;
          }
        }
      }
      
      // Debug logging for token 3441 or when data is not found
      const holdingToken = cleanToken(holding.token);
      if (holdingToken === "3441" || (!wsData && holdingsWebSocketData.size > 0)) {
        console.log(`🔍 Token matching debug for ${holding.symbol || holding.stockSymbol}:`, {
          holdingToken: holdingToken,
          holdingTokenRaw: holding.token,
          cleanedToken,
          expectedExchange,
          exchangesTried: exchangesToTry,
          wsDataFound: !!wsData,
          matchedKey,
          allWebSocketKeys: Array.from(holdingsWebSocketData.keys()),
          allWebSocketTokens: Array.from(holdingsWebSocketData.entries()).map(([key, data]) => ({
            key,
            token: cleanToken(data.token),
            exchange: data.exchange,
            currentPrice: data.currentPrice,
          })),
        });
      }

      // IMPORTANT: currentPrice comes ONLY from WebSocket, not from API
      // We don't use holding.currentPrice at all - it's ignored
      // Ensure we use ltp (Last Traded Price) which is mapped to currentPrice in enrichMarketData
      // currentPrice should be the same as ltp (per-share price)
      // If WebSocket data is not available yet (e.g., for newly added holdings),
      // use the initial price from the API as a fallback
      const currentPrice = wsData?.currentPrice ?? wsData?.ltp ?? (holding.currentPrice || holding.boughtPrice || 0);
      
      // Verify that currentPrice matches ltp (they should be the same)
      if (wsData && wsData.ltp && wsData.currentPrice && wsData.ltp !== wsData.currentPrice) {
        console.warn(`⚠️ Price mismatch for ${holding.symbol || holding.stockSymbol}:`, {
          ltp: wsData.ltp,
          currentPrice: wsData.currentPrice,
          difference: Math.abs(wsData.ltp - wsData.currentPrice),
        });
      }


      return {
        name: holding.stockSymbol || holding.symbol || "", // Required by GenericTable
        symbol: holding.symbol || holding.stockSymbol || "", // Prefer symbol, fallback to stockSymbol
        token: holding.token, // Token for WebSocket subscription
        quantity: holding.quantity,
        boughtAtPrice: holding.boughtPrice, // Already in rupees
        currentPrice, // ONLY from WebSocket - API value is ignored
        market: holding.marketType,
        orderType: holding.orderType?.toLowerCase() as "market" | "limit" | undefined, // Convert "Market"/"Limit" to "market"/"limit"
        stopLoss: holding.stopLoss, // Stop loss price (preserve undefined if not present)
        target: holding.target, // Target price (preserve undefined if not present)
        isQuick: holding.isQuick === true || (typeof holding.isQuick === "string" && holding.isQuick === "true") || (typeof holding.isQuick === "number" && holding.isQuick === 1) ? true : false, // Normalize to boolean, default to false
        tradeId: holding.tradeId, // Trade ID from backend
        lotSize: holding.lotSize, // Lot size for Futures and Options (if available from API)
      };
    });

    // Debug: Log when holdings are updated with new prices
    if (result.length > 0) {
      const priceSummary = result.map(h => `${h.symbol}:₹${h.currentPrice?.toFixed(2) || '0.00'}`).join(', ');
      console.log("✅ Holdings array updated with WebSocket prices:", {
        count: result.length,
        prices: priceSummary,
        timestamp: new Date().toISOString(),
      });
    }

    return result;
  }, [holdingsResponse, holdingsWebSocketData, holdingsWebSocketDataVersion]);

  // Identify holdings with missing prices and re-subscribe to them
  const holdingsWithMissingPrices = useMemo(() => {
    return holdings.filter((holding) => {
      // Check if currentPrice is 0 or missing
      return !holding.currentPrice || holding.currentPrice === 0;
    });
  }, [holdings]);

  // Re-subscribe to tokens with missing prices periodically
  useEffect(() => {
    if (holdingsWithMissingPrices.length === 0 || !isHoldingsSubscribed) {
      return;
    }

    // Create tokens array for missing prices
    const missingTokens = holdingsWithMissingPrices
      .filter((holding) => holding.token && holding.token !== "0")
      .map((holding) => {
        // Determine correct exchange based on market type
        let exchange = "NSE"; // Default
        if (holding.market === "Futures" || holding.market === "Options") {
          exchange = "NFO";
        }
        
        return {
          token: cleanToken(holding.token),
          exchange,
          mode: 3 as const,
        };
      });

    if (missingTokens.length === 0) {
      return;
    }

    console.log("🔄 Re-subscribing to tokens with missing prices:", {
      count: missingTokens.length,
      tokens: missingTokens.map(t => `${t.token}|${t.exchange}`),
      holdings: holdingsWithMissingPrices.map(h => ({
        symbol: h.symbol,
        token: h.token,
        currentPrice: h.currentPrice,
      })),
    });

    // Re-subscribe after a short delay to avoid too frequent re-subscriptions
    // This will re-subscribe to all tokens, including the missing ones
    const timeoutId = setTimeout(() => {
      if (reSubscribeHoldings) {
        reSubscribeHoldings();
      }
    }, 2000); // Wait 2 seconds before re-subscribing

    // Also set up periodic re-subscription every 10 seconds for missing prices
    const intervalId = setInterval(() => {
      // Check if there are still missing prices
      const stillMissing = holdings.filter((h) => !h.currentPrice || h.currentPrice === 0);
      if (stillMissing.length > 0 && reSubscribeHoldings) {
        console.log("🔄 Periodic re-subscription for missing prices:", {
          stillMissingCount: stillMissing.length,
          symbols: stillMissing.map(h => h.symbol),
        });
        reSubscribeHoldings();
      }
    }, 10000); // Check every 10 seconds

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [holdingsWithMissingPrices, reSubscribeHoldings, holdings]);

  // Refetch holdings and challenges when page comes into focus
  // Must be after query hooks are declared
  useEffect(() => {
    const handleFocus = () => {
      console.log("👁️ Page focused - refetching holdings and challenges...");
      if (slug) {
        refetchHoldings();
        refetchChallenges();
      }
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [slug, refetchHoldings, refetchChallenges]);

  const [availableBalance, setAvailableBalance] = useState(
    activeChallenge?.currentBalance || 200000
  );
  const [orderHistory, setOrderHistory] = useState<OrderHistoryRow[]>([]);

  // Load trading history from API (currentChallengeData) for the specific challenge
  useEffect(() => {
    // Prioritize API data over Redux data
    const tradingHistorySource =
      currentChallengeData?.tradingHistory || activeChallenge?.tradingHistory;

    if (tradingHistorySource && tradingHistorySource.length > 0) {
      // Transform trading history to order history format
      const transformedHistory: OrderHistoryRow[] = tradingHistorySource.map(
        (entry, index) => {
          // Format date and time from boughtOn or soldOn date
          const tradeDate = entry.soldOn
            ? new Date(entry.soldOn)
            : new Date(entry.boughtOn);
          const time = new Intl.DateTimeFormat("en-IN", {
            year: "numeric",
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }).format(tradeDate);

          // Extract symbol from either stockSymbol (API) or name (fallback)
          const rawEntry = entry as unknown as Record<string, unknown>;
          const symbol =
            "stockSymbol" in entry
              ? entry.stockSymbol
              : (rawEntry.name as string) || "UNKNOWN";

          // Extract executionType from API response (default to BNSL if not present)
          const executionType = (rawEntry.executionType as "BNSL" | "SNBL" | undefined) || "BNSL";
          
          // Determine side based on executionType
          // BNSL (Buy Now Sell Later) → show as "SELL" when squared off
          // SNBL (Sell Now Buy Later) → show as "BUY" when squared off
          const side = entry.soldOn 
            ? (executionType === "BNSL" ? ("Sell" as const) : ("Buy" as const))
            : (executionType === "BNSL" ? ("Buy" as const) : ("Sell" as const));

          // Extract prices
          const boughtAtPrice = (rawEntry.boughtAtPrice as number) ||
            (rawEntry.boughtPrice as number) ||
            (rawEntry.entryPrice as number) ||
            0;
          const soldAtPrice = entry.soldOn 
            ? ((rawEntry.soldAtPrice as number) || (rawEntry.executionPrice as number) || 0)
            : undefined;

          // Extract total P/L from backend if available
          const backendTotalPL =
            typeof entry.totalPL === "number" ? entry.totalPL : undefined;

          // Calculate P/L based on executionType using proper formulas
          let profitLoss: number | undefined = undefined;
          if (entry.soldOn && boughtAtPrice > 0 && soldAtPrice && soldAtPrice > 0) {
            const quantity = (rawEntry.quantity as number) || 0;
            const lotSize = (rawEntry.lotSize as number) || 1;
            const isFuturesOrOptions = entry.marketType === "Futures" || entry.marketType === "Options";
            
            // Use proper formulas based on executionType and marketType
            if (executionType === "BNSL") {
              // BNSL formulas:
              // Equity: (currentPrice - boughtAtPrice) * quantity
              // Futures: (currentPrice - boughtAtPrice) * lotSize * quantity
              // Options: (currentPrice - boughtAtPrice) * lotSize * quantity
              // currentPrice = soldAtPrice (when squaring off)
              const multiplier = isFuturesOrOptions ? lotSize * quantity : quantity;
              profitLoss = (soldAtPrice - boughtAtPrice) * multiplier;
            } else {
              // SNBL formulas:
              // Equity: (soldAtPrice - currentPrice) * quantity
              // Futures: (soldAtPrice - currentPrice) * lotSize * quantity
              // Options: (soldAtPrice - currentPrice) * lotSize * quantity
              // currentPrice = boughtAtPrice (when squaring off, this is the buy-back price)
              const multiplier = isFuturesOrOptions ? lotSize * quantity : quantity;
              profitLoss = (boughtAtPrice - soldAtPrice) * multiplier;
            }
          } else if (backendTotalPL !== undefined) {
            // Fallback to API totalPL if available
            profitLoss = backendTotalPL;
          }

          // Extract isQuick from backend (normalize to boolean)
          const isQuickValue = rawEntry.isQuick;
          const isQuick = isQuickValue === true || 
            (typeof isQuickValue === "string" && isQuickValue === "true") || 
            (typeof isQuickValue === "number" && isQuickValue === 1)
            ? true
            : isQuickValue === false || 
              (typeof isQuickValue === "string" && isQuickValue === "false") || 
              (typeof isQuickValue === "number" && isQuickValue === 0)
            ? false
            : undefined;

          return {
            id: `history-${index}-${symbol}-${tradeDate.getTime()}`,
            time,
            symbol,
            quantity: (rawEntry.quantity as number) || 0, // Get quantity from backend
            tradeType: (rawEntry.orderType as "Market" | "Limit") || "Market" as const,
            marketType: entry.marketType,
            executionPrice: (rawEntry.executionPrice as number) || 0, // Get execution price from backend
            boughtAtPrice,
            soldAtPrice,
            side,
            totalValue: backendTotalPL ?? profitLoss ?? 0, // Use API totalPL when available, otherwise calculated P/L
            profitLoss,
            totalPLFromBackend: backendTotalPL,
            executionType,
            lotSize: (rawEntry.lotSize as number) || undefined,
            isQuick,
          };
        }
      );
      setOrderHistory(transformedHistory);
    } else {
      console.log("ℹ️ No trading history available for this challenge");
      setOrderHistory([]);
    }
  }, [
    currentChallengeData?.tradingHistory,
    activeChallenge?.tradingHistory,
    currentChallengeData?.uuid,
    slug,
  ]);

  // Update available balance from fetched challenge data
  // This ensures balance is always synced with the API
  useEffect(() => {
    // Prioritize currentChallengeData (from API) over activeChallenge (from Redux)
    if (currentChallengeData?.currentBalance !== undefined) {
      setAvailableBalance(currentChallengeData.currentBalance);
    } else if (activeChallenge?.currentBalance !== undefined) {
      setAvailableBalance((prevBalance) => {
        console.log("💰 Updating available balance from Redux (activeChallenge):", {
          currentBalance: activeChallenge.currentBalance,
          previousBalance: prevBalance,
        });
        return activeChallenge.currentBalance;
      });
    }
  }, [currentChallengeData?.currentBalance, activeChallenge?.currentBalance]);

  // Watch for changes in holdings and refetch execution history
  // This ensures ExecutionHistoryTable is updated whenever holdings change
  const prevHoldingsRef = useRef<HoldingRow[]>([]);
  useEffect(() => {
    // Create a stable representation of holdings to detect changes
    const currentHoldingsKey = JSON.stringify(
      holdings.map((h) => ({
        symbol: h.symbol,
        quantity: h.quantity,
        tradeId: h.tradeId,
      })).sort((a, b) => a.symbol.localeCompare(b.symbol))
    );
    const prevHoldingsKey = JSON.stringify(
      prevHoldingsRef.current.map((h) => ({
        symbol: h.symbol,
        quantity: h.quantity,
        tradeId: h.tradeId,
      })).sort((a, b) => a.symbol.localeCompare(b.symbol))
    );

    // Only refetch if holdings actually changed (not on initial mount)
    if (prevHoldingsRef.current.length > 0 && currentHoldingsKey !== prevHoldingsKey) {
      console.log("🔄 Holdings changed - refetching execution history:", {
        previousCount: prevHoldingsRef.current.length,
        currentCount: holdings.length,
        previousHoldings: prevHoldingsRef.current.map((h) => h.symbol),
        currentHoldings: holdings.map((h) => h.symbol),
      });
      
      // Refetch challenges to get updated trading history
      refetchChallenges().then((result) => {
        console.log("✅ Execution history refetched after holdings change:", {
          hasData: !!result.data,
          challengesCount: result.data?.challenges?.length || 0,
        });
      });
    }

    // Update the ref with current holdings
    prevHoldingsRef.current = holdings;
  }, [holdings, refetchChallenges]);

  const tradeFormHandleRef = useRef<TradeExecutionFormHandle>(null);
  const sellDialogRef = useRef<SellDialogHandle>(null);

  const recordOrder = useCallback(
    ({
      symbol,
      quantity,
      tradeType,
      marketType: orderMarket,
      executionPrice,
      side,
      executionType = "BNSL", // Default to BNSL if not provided
    }: RecordOrderPayload) => {
      const totalValue = Number((quantity * executionPrice).toFixed(2));

      // Determine side based on executionType for new orders
      // BNSL: initial order is "Buy", SNBL: initial order is "Sell"
      const displaySide = executionType === "BNSL" ? "Buy" : "Sell";
      
      // Determine isQuick based on side:
      // Buy orders: isQuick = false (normal buy)
      // Sell orders: isQuick = true (quick sell)
      const isQuick = side === "Sell";

      const entry: OrderHistoryRow = {
        id: `${Date.now()}`,
        time: new Intl.DateTimeFormat("en-IN", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date()),
        symbol,
        quantity,
        tradeType,
        marketType: orderMarket,
        executionPrice,
        boughtAtPrice: executionPrice, // Set boughtAtPrice to execution price for new orders
        soldAtPrice: undefined, // Will be set when squared off
        side: displaySide,
        totalValue,
        executionType,
        isQuick,
      };

      setOrderHistory((prev) => [entry, ...prev]);
      
      // Update balance optimistically (will be synced with API response)
      setAvailableBalance((prev) => {
        const next = side === "Buy" ? prev - totalValue : prev + totalValue;
        const updated = Number(Math.max(next, 0).toFixed(2));
        console.log("💰 Balance updated optimistically:", {
          side,
          totalValue,
          previousBalance: prev,
          newBalance: updated,
        });
        return updated;
      });
      
      // Refetch holdings and challenges after buy/sell to get accurate data from API
      console.log("🔄 Refetching holdings and challenges after trade...", {
        symbol,
        side,
        quantity,
        marketType: orderMarket,
        executionPrice,
      });
      refetchHoldings().then((result) => {
        console.log("✅ Holdings refetched after trade:", {
          hasData: !!result.data,
          holdingsCount: result.data?.data?.length || 0,
          newHoldings: result.data?.data?.map(h => ({
            symbol: h.stockSymbol,
            token: h.token,
            cleanedToken: cleanToken(h.token),
          })),
        });
      });
      refetchChallenges().then((result) => {
        // Update balance from API response after refetch
        if (result.data?.challenges) {
          const updatedChallenge = result.data.challenges.find(
            (challenge) => challenge.uuid === slug
          );
          if (updatedChallenge?.currentBalance !== undefined) {
            console.log("💰 Balance synced from API after trade:", {
              apiBalance: updatedChallenge.currentBalance,
              optimisticBalance: availableBalance,
            });
            setAvailableBalance(updatedChallenge.currentBalance);
          }
        }
      });
    },
    [refetchHoldings, refetchChallenges, slug, availableBalance]
  );

  useEffect(() => {
    holdings.forEach((holding) => {
      if (!holding.stopLoss) {
        return;
      }

      const currentInstrument = MARKET_INSTRUMENTS.find(
        (instrument) => instrument.symbol === holding.symbol
      );
      if (!currentInstrument) {
        return;
      }

      if (currentInstrument.price <= holding.stopLoss) {
        recordOrder({
          symbol: holding.symbol,
          quantity: holding.quantity,
          tradeType: "Market",
          marketType: holding.market,
          executionPrice: currentInstrument.price,
          side: "Sell",
          executionType: holding.isQuick ? "SNBL" : "BNSL", // Use isQuick to determine executionType
        });

        console.log(
          `Stop loss triggered for ${holding.symbol} at ₹${currentInstrument.price}`
        );
        // Holdings will be refreshed via recordOrder callback
      }
    });
  }, [holdings, recordOrder, MARKET_INSTRUMENTS]);

  const handleLeaderBuy = useCallback((instrument: MarketLeadersInterface) => {
    tradeFormHandleRef.current?.prefillInstrument(instrument);
    tradeFormHandleRef.current?.scrollIntoView();
  }, []);

  const handleHoldingSell = useCallback((holding: HoldingRow) => {
    sellDialogRef.current?.openWithHolding(holding);
  }, []);

  const handleMarketChange = useCallback(
    (nextMarket: TradeState["marketType"]) => {
      dispatch(setMarketType({ marketType: nextMarket }));
    },
    [dispatch]
  );

  const challengeName = useMemo(() => {
    // Get all challenges sorted for proper naming
    const allChallenges = activeChallengesData?.challenges || [];
    return getChallengeNameFromUuid(slug, allChallenges);
  }, [slug, activeChallengesData]);

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-10 text-white">
      <div className="mx-auto  space-y-10 px-16 lg:px-24">
        <TradeDeskHero challengeName={challengeName} />

        {/* Sticky Account Balance Card - positioned below header */}
        <div className="sticky top-24 z-40 -mx-6 px-6 lg:-mx-8 lg:px-8 mt-2">
          <AccountBalanceCard
            availableBalance={availableBalance}
            activeChallenge={activeChallenge}
            challengeName={challengeName}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
          <div className="min-w-0">
            <MarketOverviewPanel
              marketType={marketType}
              instruments={MARKET_INSTRUMENTS}
              holdings={holdings}
              isMarketDataLoading={isMarketDataLoading}
              marketDataError={marketDataError}
              onMarketChange={handleMarketChange}
              onLeaderBuy={handleLeaderBuy}
              onHoldingSell={handleHoldingSell}
            />
          </div>

          <aside
            className="min-w-0 space-y-6"
            aria-label="Trade execution sidebar"
          >
            <TradeExecutionForm
              ref={tradeFormHandleRef}
              instruments={MARKET_INSTRUMENTS}
              availableBalance={availableBalance}
              recordOrder={recordOrder}
              onQuickSell={(instrument) =>
                sellDialogRef.current?.openWithInstrument(instrument)
              }
              challengeSlug={slug}
              holdings={holdings}
              isMarketOpen={isMarketOpen}
            />
          </aside>
        </div>

        <div className="min-w-0 space-y-6">
          <ExecutionHistoryTable orders={orderHistory} />
        </div>
      </div>

      <SellDialog
        ref={sellDialogRef}
        wsInstruments={MARKET_INSTRUMENTS}
        challengeParticipationId={slug}
        onSellComplete={() => {
          console.log("🔄 Refetching holdings and challenges after sell...");
          refetchHoldings();
          refetchChallenges().then((result) => {
            // Update balance from API response after refetch
            if (result.data?.challenges) {
              const updatedChallenge = result.data.challenges.find(
                (challenge) => challenge.uuid === slug
              );
              if (updatedChallenge?.currentBalance !== undefined) {
                console.log("💰 Balance synced from API after sell:", {
                  apiBalance: updatedChallenge.currentBalance,
                  currentBalance: availableBalance,
                });
                setAvailableBalance(updatedChallenge.currentBalance);
              }
            }
          });
        }}
      />
    </section>
  );
}

export default function TradeDetailPage({ params }: PageProps) {
  const { slug } = use(params);
  const { user } = useSelector((state: RootState) => state.auth);
  const userId = user?.id || user?._id || user?.userId || "";
  const [showAngelOneDialog, setShowAngelOneDialog] = useState(false);
  const [hasCheckedCookies, setHasCheckedCookies] = useState(false);

  // Check if cookies exist on mount
  useEffect(() => {
    if (!hasCheckedCookies) {
      const hasCookies = hasAngelOneCookies();
      
      if (!hasCookies) {
        console.log("⚠️ Missing AngelOne cookies - showing authentication dialog");
        setShowAngelOneDialog(true);
      }
      
      setHasCheckedCookies(true);
    }
  }, [hasCheckedCookies]);

  const accessToken = getCookieValue("authToken");
  const feedToken = getCookieValue("feedToken");
  const clientCode = getCookieValue("clientCode");
  const refreshToken = getCookieValue("refreshToken");

  // Only create tokens if all cookies are present
  const angelOneTokens: AngelOneTokens | undefined = 
    accessToken && feedToken && clientCode && refreshToken
      ? {
          accessToken,
          feedToken,
          clientCode,
          refreshToken,
        }
      : undefined;

  const handleAngelOneAuthComplete = () => {
    setShowAngelOneDialog(false);
    // Reload page to get new cookies
    window.location.reload();
  };

  const handleAngelOneSkip = () => {
    setShowAngelOneDialog(false);
  };

  // Wrap the page content with WebSocketProvider to manage single connection
  return (
    <>
      {/* <AngelOneAuthDialog
        showDialog={showAngelOneDialog}
        onClose={handleAngelOneAuthComplete}
        onSkip={handleAngelOneSkip}
      /> */}
      <WebSocketProvider
        angelOneTokens={angelOneTokens}
        userId={userId}
        autoConnect={true}
        requireUserRoute={true}
      >
        <TradeDetailPageContent slug={slug} userId={userId} />
      </WebSocketProvider>
    </>
  );
}
