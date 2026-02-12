"use client";

import { useMemo, useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

import GenericTable, { type CustomColumnDef } from "@/components/admin/GenericTable/GenericTable";
import { formatRupees } from "@/utils/numberFormat";
import TableSkeletonLoading from "@/components/SkeletonLoading/TableSkeletonLoading";
import { 
  useGetStocksToWatchQuery, 
  useDeleteLimitOrderMutation,
  useExecuteEquityTradeMutation,
  useExecuteFuturesTradeMutation,
  useExecuteOptionsTradeMutation,
  type StockToWatchData,
  type ExecuteTradeByTypePayload
} from "@/app/store/apis/user/tradeApi";
import { RootState } from "@/app/store/store";
import { useMultipleMarketData } from "@/hooks/useWebSocket";
import { cleanToken, type MarketDataUpdate } from "@/services/WebSocketService";

export type LimitRow = {
  name: string; // Required by GenericTable, use symbol as name
  symbol: string;
  token?: string;
  currentPrice: number;
  limitPrice?: number; // Limit price for the order
  target?: number;
  stopLoss?: number;
  quantity?: number; // Quantity for the order
  entryPrice?: number; // Entry price for the order
  lotSize?: number; // Lot size for Futures and Options
  expiry?: string | Date; // Expiry date for Options and Futures
  stockPrice?: number; // Stock price for Options SNBL
  marketType?: "Equity" | "Options" | "Futures";
  side?: "Buy" | "Sell"; // Order side (Buy or Sell)
  orderType?: "Limit" | "Market"; // Order type
  executionType?: string; // Execution type (BNSL or SNBL)
  challengeParticipationId?: string; // Challenge participation ID
  _id?: string; // ID for delete operation
};

const MyLimits = () => {
  // Get slug from route params
  const params = useParams();
  const slug = params?.slug as string;

  // Get userId from Redux store
  const user = useSelector((state: RootState) => state.auth.user);
  const userId = user?.id || user?._id || user?.userId || "";

  // Memoize query parameters to prevent unnecessary re-renders and ensure stable reference
  const queryParams = useMemo(() => {
    const challengeParticipationId = slug || "693685d42e9ed80b93c987d8";
    const userIdValue = userId || "6918f76de9f8937964a12895";
    
    return {
      challengeParticipationId,
      userId: userIdValue,
    };
  }, [slug, userId]);

  // Track render count to debug multiple renders
  const renderCount = useRef(0);
  renderCount.current += 1;

  // Fetch stocks to watch data directly using RTK query
  // Using memoized queryParams ensures the query doesn't re-run unnecessarily
  const {
    data: stocksToWatchResponse,
    isLoading,
    error,
    isFetching,
    isSuccess,
    isError,
    refetch,
  } = useGetStocksToWatchQuery(queryParams, {
    skip: !queryParams.challengeParticipationId || !queryParams.userId,
    pollingInterval: 3000,
  });

  console.log("khofnsoibfiuosbofbevyfbuioenbfiuef", stocksToWatchResponse)

  // Delete limit order mutation
  const [deleteLimitOrder, { isLoading: isDeleting }] = useDeleteLimitOrderMutation();
  
  // Trade execution mutations
  // NOTE: Trade execution mutations removed - limit order execution is now handled by backend
  // const [executeEquityTrade] = useExecuteEquityTradeMutation();
  // const [executeFuturesTrade] = useExecuteFuturesTradeMutation();
  // const [executeOptionsTrade] = useExecuteOptionsTradeMutation();
  
  // Track deleting IDs to show loading state
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  
  // Track executing limit IDs to prevent duplicate executions
  // NOTE: executingLimitIdsRef removed - no frontend execution
  // const executingLimitIdsRef = useRef<Set<string>>(new Set());

  // Prepare tokens for WebSocket subscription
  const limitTokens = useMemo(() => {
    if (!stocksToWatchResponse?.data || !Array.isArray(stocksToWatchResponse.data)) {
      return [];
    }

    return stocksToWatchResponse.data
      .filter((stock) => stock.token && stock.token !== "0")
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
  const { data: limitWebSocketData, isSubscribed: isLimitSubscribed } =
    useMultipleMarketData({
      tokens: limitTokens,
      enabled: limitTokens.length > 0,
    });

  // Log query state on every render to debug
  useEffect(() => {
    console.log(`🔍 MyLimits Render #${renderCount.current}:`, {
      queryParams,
      isLoading,
      isFetching,
      isSuccess,
      isError,
      hasResponse: !!stocksToWatchResponse,
      response: stocksToWatchResponse,
      error,
      skip: !queryParams.challengeParticipationId || !queryParams.userId,
    });
  }, [queryParams, isLoading, isFetching, isSuccess, isError, stocksToWatchResponse, error]);

  // Transform API response to LimitRow format
  // API Response: { success: true, message: "...", data: [{ stockSymbol, entryPrice, stopLoss, target, marketType, token, ... }] }
  const limits: LimitRow[] = useMemo(() => {
    // If no response yet, return empty array
    if (!stocksToWatchResponse) {
      return [];
    }

    // Extract data array from response
    // Response structure: { success: true, message: "...", data: [...] }
    let stocksData: StockToWatchData[] = [];
    
    if (stocksToWatchResponse.success && Array.isArray(stocksToWatchResponse.data)) {
      stocksData = stocksToWatchResponse.data;
    } else if (Array.isArray(stocksToWatchResponse.data)) {
      stocksData = stocksToWatchResponse.data;
    }

    console.log("📊 MyLimits: Processing API response:", {
      hasResponse: !!stocksToWatchResponse,
      success: stocksToWatchResponse?.success,
      dataCount: stocksData.length,
      stocksData,
    });

    if (stocksData.length === 0) {
      console.log("⚠️ MyLimits: No stocks data in response");
      return [];
    }

    // Transform API response to LimitRow format
    const transformed = stocksData
      .filter((stock: StockToWatchData) => {
        // Filter out invalid entries - must have stockSymbol
        const isValid = stock && (stock.stockSymbol || stock.symbol);
        if (!isValid) {
          console.warn("⚠️ MyLimits: Skipping invalid stock entry:", stock);
        }
        return isValid;
      })
      .map((stock: StockToWatchData) => {
        // Extract stock name from symbol (remove -EQ suffix if present)
        // Example: "TATAELXSI-EQ" -> "TATAELXSI", "RELAXO-EQ" -> "RELAXO"
        const stockSymbolValue = stock.symbol || stock.stockSymbol || "";
        const stockName = stock.stockName || stockSymbolValue?.replace(/-EQ$/, "") || stockSymbolValue || "Unknown";
        
        // Get current price from WebSocket if available, otherwise use API data
        let currentPrice = stock.currentPrice || stock.entryPrice || 0;
        
        // Try to get live price from WebSocket
        if (stock.token) {
          const cleanedToken = cleanToken(stock.token);
          // Determine correct exchange based on market type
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
        }
        
        const limitRow: LimitRow = {
          name: stockName, // REQUIRED: GenericTable requires 'name' field
          symbol: stock.symbol || stock.stockSymbol || "",
          token: stock.token,
          // Use WebSocket currentPrice if available, otherwise fallback to API data
          currentPrice,
          // Include limitPrice if available
          limitPrice: stock.limitPrice && stock.limitPrice > 0 ? stock.limitPrice : undefined,
          // Only include target if it exists and is > 0
          target: stock.target && stock.target > 0 ? stock.target : undefined,
          // Only include stopLoss if it exists and is > 0
          stopLoss: stock.stopLoss && stock.stopLoss > 0 ? stock.stopLoss : undefined,
          quantity: stock.quantity, // Include quantity for trade execution
          entryPrice: stock.entryPrice, // Include entryPrice for trade execution
          lotSize: stock.lotSize, // Include lotSize for Futures and Options
          marketType: stock.marketType,
          side: stock.side, // Include side for limit price monitoring
          orderType: stock.orderType, // Include orderType for limit price monitoring
          executionType: stock.executionType, // Include executionType for limit price monitoring
          challengeParticipationId: stock.challengeParticipationId, // Include challengeParticipationId for trade execution
          _id: stock._id, // Include _id for delete operation
        };

        return limitRow;
      });

    console.log("✅ MyLimits: Transformed limits:", {
      count: transformed.length,
      limits: transformed,
    });

    return transformed;
  }, [stocksToWatchResponse, limitWebSocketData]);

  // Validate data before passing to table
  const validLimits = useMemo(() => {
    return limits.filter(limit => {
      const isValid = limit && limit.name && limit.symbol && limit.name !== "Unknown";
      if (!isValid) {
        console.warn("⚠️ MyLimits: Invalid limit row:", limit);
      }
      return isValid;
    });
  }, [limits]);

  // Handle delete action
  const handleDelete = useCallback(async (limit: LimitRow) => {
    if (!limit._id) {
      toast.error("Cannot delete: Missing order ID");
      return;
    }

    if (!userId) {
      toast.error("Cannot delete: User ID not found");
      return;
    }

    if (!slug) {
      toast.error("Cannot delete: Challenge ID not found");
      return;
    }

    // Add to deleting set to show loading state
    setDeletingIds(prev => new Set(prev).add(limit._id!));

    try {
      const result = await deleteLimitOrder({
        userId,
        challengeId: slug,
        challengeParticipationId: slug, // Send both challengeId and challengeParticipationId
        _id: limit._id,
      }).unwrap();

      if (result.success) {
        toast.success("Limit order deleted successfully");
        // Refetch stocks to watch to update the table
        refetch();
      } else {
        toast.error(result.message || "Failed to delete limit order");
      }
    } catch (error: unknown) {
      const errorMessage =
        (error as { data?: { message?: string }; message?: string })?.data?.message ||
        (error as { message?: string })?.message ||
        "Failed to delete limit order. Please try again.";
      toast.error(errorMessage);
    } finally {
      // Remove from deleting set
      setDeletingIds(prev => {
        const next = new Set(prev);
        next.delete(limit._id!);
        return next;
      });
    }
  }, [deleteLimitOrder, userId, slug, refetch]);

  // Column definitions for the table
  const columnDefs = useMemo<CustomColumnDef<LimitRow>[]>(
    () => [
      {
        field: "symbol",
        headerName: "SYMBOL",
        flex: 1.2,
        cellRenderer: (params: { value?: string; data?: LimitRow }) => (
          <span className="font-semibold text-white">{params.value ?? "—"}</span>
        ),
      },
      {
        field: "name",
        headerName: "STOCK NAME",
        flex: 1.4,
        cellRenderer: (params: { value?: string; data?: LimitRow }) => (
          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
              title={params.value ?? ""}
            >
              <span className="truncate">{params.value ?? params.data?.symbol ?? "—"}</span>
            </button>
            {params.value && (
              <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
                {params.value}
                <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
              </div>
            )}
          </div>
        ),
      },
      {
        field: "currentPrice",
        headerName: "CURRENT PRICE",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: LimitRow }) => {
          const holding = params.data;
          const value = params.value || 0;
          
          return (
            <div className="flex items-center gap-2">
              {value > 0 && (
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" title="Live from WebSocket (LTP)" />
              )}
              <span 
                key={`price-${value}-${holding?.token || holding?.symbol}`}
                className="font-semibold text-emerald-200 transition-all duration-200"
              >
                {value > 0 ? formatRupees(value) : "—"}
              </span>
            </div>
          );
        },
      },
      {
        field: "limitPrice",
        headerName: "LIMIT PRICE",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: LimitRow }) => {
          const value = params.value;
          if (!value || value <= 0) {
            return <span className="text-slate-400">—</span>;
          }
          return (
            <span className="font-semibold text-blue-300">
              {formatRupees(value)}
            </span>
          );
        },
      },
      {
        field: "target",
        headerName: "TARGET",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: LimitRow }) => {
          const value = params.value;
          if (!value || value <= 0) {
            return <span className="text-slate-400">—</span>;
          }
          return (
            <span className="font-semibold text-emerald-300">
              {formatRupees(value)}
            </span>
          );
        },
      },
      {
        field: "stopLoss",
        headerName: "STOP LOSS",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: LimitRow }) => {
          const value = params.value;
          if (!value || value <= 0) {
            return <span className="text-slate-400">—</span>;
          }
          return (
            <span className="font-semibold text-red-300">
              {formatRupees(value)}
            </span>
          );
        },
      },
      {
        field: "marketType",
        headerName: "MARKET",
        flex: 0.8,
        cellRenderer: (params: { value?: string; data?: LimitRow }) => {
          const marketType = params.value;
          if (!marketType) {
            return <span className="text-slate-400">—</span>;
          }
          return (
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
              {marketType}
            </span>
          );
        },
      },
      {
        field: "action",
        headerName: "ACTION",
        flex: 0.8,
        cellRenderer: (params: { data?: LimitRow }) => {
          const limit = params.data;
          if (!limit || !limit._id) {
            return <span className="text-slate-400">—</span>;
          }

          const isDeleting = deletingIds.has(limit._id);

          return (
            <button
              type="button"
              onClick={() => handleDelete(limit)}
              disabled={isDeleting}
              className={`
                inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition
                focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400
                ${
                  isDeleting
                    ? "cursor-not-allowed border-red-500/30 bg-red-500/10 text-red-400/50"
                    : "border-red-500/50 bg-red-500/10 text-red-300 hover:border-red-500/70 hover:bg-red-500/20"
                }
              `}
            >
              {isDeleting ? (
                <>
                  <div className="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-red-400 border-t-transparent"></div>
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </button>
          );
        },
      },
    ],
    [handleDelete, deletingIds]
  );

  // Debug logging
  // useEffect(() => {
  //   console.log("🎯 MyLimits: Component state:", {
  //     isLoading,
  //     limitsCount: limits.length,
  //     validLimitsCount: validLimits.length,
  //     hasError: !!error,
  //     hasResponse: !!stocksToWatchResponse,
  //     responseSuccess: stocksToWatchResponse?.success,
  //     responseDataCount: stocksToWatchResponse?.data?.length || 0,
  //     willShowLoading: isLoading,
  //     willShowEmpty: !isLoading && !error && validLimits.length === 0,
  //     willShowTable: !isLoading && !error && validLimits.length > 0,
  //   });
  // }, [isLoading, limits.length, validLimits.length, error, stocksToWatchResponse]);

  // NOTE: Limit order execution logic removed - execution is now handled by backend
  // The backend monitors prices and executes limit orders automatically
  // No frontend execution needed

  // Show loading state while data is being fetched
  if (isLoading) {
    return (
      <div className="min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-emerald-200">My Limits</h1>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            Loading...
          </span>
        </div>
        <TableSkeletonLoading />
      </div>
    );
  }

  // Show error state
  if (error) {
    console.error("❌ MyLimits: Error loading data:", error);
    return (
      <div className="min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-emerald-200">My Limits</h1>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            Portfolio Snapshot
          </span>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-12 shadow-lg backdrop-blur text-center">
          <p className="text-lg font-semibold text-white/60">Error loading stocks to watch. Please try again.</p>
        </div>
      </div>
    );
  }

  // Show empty state if no data
  if (validLimits.length === 0) {
    return (
      <div className="min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-emerald-200">My Limits</h1>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            Portfolio Snapshot
          </span>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-12 shadow-lg backdrop-blur text-center">
          <p className="text-lg font-semibold text-white/60">Awaiting data</p>
        </div>
      </div>
    );
  }

  // Render table with data
  console.log("✅ MyLimits: Rendering table with data:", {
    validLimitsCount: validLimits.length,
    validLimits,
    firstRow: validLimits[0],
    allRowsHaveName: validLimits.every(l => l && l.name),
  });

  // Ensure we have valid data before rendering table
  if (validLimits.length === 0) {
    console.warn("⚠️ MyLimits: No valid limits to display, but passed empty state check");
    return (
      <div className="min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-emerald-200">My Limits</h1>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            Portfolio Snapshot
          </span>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-12 shadow-lg backdrop-blur text-center">
          <p className="text-lg font-semibold text-white/60">Awaiting data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-200">My Limits</h1>
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
          Portfolio Snapshot
        </span>
      </div>
      <GenericTable
        key="limits-table"
        searchText=""
        rowData={validLimits}
        columnDefs={columnDefs}
      />
    </div>
  );
};

export default MyLimits;

