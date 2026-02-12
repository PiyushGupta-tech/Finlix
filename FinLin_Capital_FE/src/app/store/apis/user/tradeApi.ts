import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";
import { sanitizeApiResponse } from "@/utils/apiSanitizer";

export interface ExecuteTradePayload {
  challengeParticipationId: string;
  marketType: "Equity" | "Options" | "Futures";
  stockSymbol: string;
  symbol: string;
  quantity: number;
  orderType: "Market" | "Limit"; // Changed to match backend expected format
  side: "Buy" | "Sell"; // Changed to match backend expected format
  limitPrice?: number;
  productType?: "DELIVERY" | "INTRADAY"; // Added product type
  // Price and token information
  boughtAtPrice?: number; // Price at which stock was bought (required for Buy orders)
  soldAtPrice?: number; // Price at which stock is being sold (required for Sell orders)
  entryPrice?: number; // Original entry price (required for Sell orders - same as boughtAtPrice)
  token: string; // Token identifier for the stock
  // Calculated fields
  profitLoss?: number; // Profit/Loss amount (required for Sell orders) = (soldAtPrice - entryPrice) * quantity
  totalAmount?: number; // Total transaction amount
  // Smart order parameters
  stopLoss?: number;
  target?: number;
  trailingStopLoss?: number;
  orderValidity?: "DAY" | "IOC" | "FOK";
  triggerPrice?: number;
  isQuick?: boolean;
  tradeId?: string; // Trade ID for sell orders from holdings
  lotSize?: number; // Lot size for Futures and Options (if available)
}

// Payload for execution type endpoints (BNSL/SNBL)
export interface ExecuteTradeByTypePayload {
  challengeId?: string;
  challengeParticipationId?: string;
  stockSymbol?: string;
  symbol?: string;
  quantity: number;
  limitPrice?: number;
  productType?: "DELIVERY" | "INTRADAY";
  price?: number;
  soldAtPrice?: number;
  entryPrice?: number;
  token: string;
  profitLoss?: number;
  totalAmount?: number;
  stopLoss?: number;
  target?: number;
  trailingStopLoss?: number;
  orderValidity?: "DAY" | "IOC" | "FOK";
  triggerPrice?: number;
  isQuick?: boolean;
  tradeId?: string;
  expiry?: string; // Expiry date for options/futures
  stockPrice?: number; // Underlying equity stock price (for options in SNBL)
  currentPrice?: number; // Current market price of the stock (required for Options Buy SNBL, optional for Options Sell SNBL)
  lotSize?: number; // Lot size for options/futures
  time?: string; // Optional - excluded for BNSL + Equity + Sell operations
  userId: string | undefined;
  // AngelOne authentication tokens from cookies
  authToken?: string;
  refreshToken?: string;
  feedToken?: string;
  clientCode?: string;
  // Flag to indicate if this is executing an existing limit order (prevents creating duplicate watch entries)
  isExecutingLimitOrder?: boolean;
}

export interface CancelTradePayload {
  reason?: string;
}

export interface ModifyOrderPayload {
  quantity?: number;
  limitPrice?: number;
  stopLoss?: number;
  target?: number;
}

export interface OrderData {
  _id: string;
  orderId: string;
  userId: string;
  challengeParticipationId: string;
  symbol: string;
  marketType: "Equity" | "Options" | "Futures";
  quantity: number;
  executedQuantity: number;
  pendingQuantity: number;
  orderType: "Market" | "Limit";
  side: "Buy" | "Sell";
  status: "PENDING" | "EXECUTED" | "PARTIALLY_EXECUTED" | "CANCELLED";
  executionPrice?: number;
  limitPrice?: number;
  stopLoss?: number;
  target?: number;
  totalValue?: number;
  totalAmount?: number;
  profitLoss?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TradeData {
  _id: string;
  userId: string;
  challengeParticipationId: string;
  symbol: string;
  marketType: string;
  quantity: number;
  side: string;
  orderType: string;
  status: string;
  executionPrice?: number;
  limitPrice?: number;
  totalValue?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TradeResponse {
  success: boolean;
  message: string;
  data: TradeData | OrderData;
}

export interface OrderResponse {
  success: boolean;
  data: OrderData;
}

export interface OrderHistoryParams {
  challengeParticipationId: string;
  page?: number;
  limit?: number;
  status?: "PENDING" | "EXECUTED" | "PARTIALLY_EXECUTED" | "CANCELLED";
  side?: "BUY" | "SELL";
  startDate?: string;
  endDate?: string;
}

export interface PendingOrdersParams {
  challengeParticipationId: string;
}

export interface ExecutedOrdersParams {
  challengeParticipationId: string;
  page?: number;
  limit?: number;
}

export interface OrderHistoryResponse {
  success: boolean;
  data: {
    orders: OrderData[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export interface PendingOrdersResponse {
  success: boolean;
  data: {
    orders: OrderData[];
  };
}

export interface ExecutedOrdersResponse {
  success: boolean;
  data: {
    orders: OrderData[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

// Holdings interfaces
export interface HoldingData {
  stockSymbol: string;
  symbol?: string;
  stockName: string;
  token: string; // Token for WebSocket subscription
  boughtPrice: number; // Already in rupees from backend
  boughtAt: string;
  percentageChange: number;
  quantity: number;
  currentPrice: number; // Already in rupees from backend (fallback)
  challengeParticipationId: string;
  marketType: "Equity" | "Options" | "Futures";
  orderType?: "Market" | "Limit"; // To determine if stopLoss should be shown
  stopLoss?: number; // Stop loss price
  target?: number; // Target price
  isQuick?: boolean; // Whether this is a quick sell (true) or buy (false)
  tradeId?: string; // Trade ID for the holding
  lotSize?: number; // Lot size for Futures and Options (if available from API)
}

export interface HoldingsResponse {
  success: boolean;
  message: string;
  data: HoldingData[];
}

// Stocks to Watch interfaces
export interface StocksToWatchPayload {
  challengeParticipationId: string;
  userId: string;
}

export interface StockToWatchData {
  _id?: string;
  stockSymbol: string;
  symbol?: string;
  stockName?: string;
  token?: string;
  currentPrice?: number;
  entryPrice?: number; // Entry price from API (may be used instead of currentPrice)
  limitPrice?: number; // Limit price for the order
  target?: number;
  stopLoss?: number;
  quantity?: number; // Quantity for the order
  lotSize?: number; // Lot size for Futures and Options
  expiry?: string | Date; // Expiry date for Options and Futures
  stockPrice?: number; // Stock price for Options SNBL (underlying equity price)
  marketType?: "Equity" | "Options" | "Futures";
  side?: "Buy" | "Sell"; // Order side (Buy or Sell)
  orderType?: "Limit" | "Market"; // Order type
  createdAt?: string;
  updatedAt?: string;
  executionType?: string;
  challengeParticipationId?: string; // Challenge participation ID
}

export interface StocksToWatchResponse {
  success: boolean;
  message?: string;
  data: StockToWatchData[];
}

export interface DeleteLimitOrderPayload {
  userId: string;
  challengeId: string;
  challengeParticipationId?: string;
  _id: string;
}

export interface DeleteLimitOrderResponse {
  success: boolean;
  message?: string;
}

const TRADE_TAG = "tradeTag";
const ORDER_TAG = "orderTag";
export const HOLDINGS_TAG = "holdingsTag" as const;

export const tradeApi = createApi({
  reducerPath: "tradeApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [TRADE_TAG, ORDER_TAG, HOLDINGS_TAG],
  endpoints: (builder) => ({
    // Place order
    executeTrade: builder.mutation<TradeResponse, ExecuteTradePayload>({
      query: (data) => ({
        url: "/orders/place",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [TRADE_TAG, ORDER_TAG, HOLDINGS_TAG], // Invalidate holdings when trade is placed
    }),

    // Get order status
    getOrderStatus: builder.query<OrderResponse, string>({
      query: (orderId) => ({
        url: `/orders/${orderId}`,
        method: "GET",
      }),
      providesTags: (result, error, orderId) => [
        { type: ORDER_TAG, id: orderId },
      ],
    }),

    // Get order history
    getOrderHistory: builder.query<OrderHistoryResponse, OrderHistoryParams>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        searchParams.set(
          "challengeParticipationId",
          params.challengeParticipationId
        );
        if (params.page) searchParams.set("page", params.page.toString());
        if (params.limit) searchParams.set("limit", params.limit.toString());
        if (params.status) searchParams.set("status", params.status);
        if (params.side) searchParams.set("side", params.side);
        if (params.startDate) searchParams.set("startDate", params.startDate);
        if (params.endDate) searchParams.set("endDate", params.endDate);

        return {
          url: `/orders/history?${searchParams.toString()}`,
          method: "GET",
        };
      },
      providesTags: [ORDER_TAG],
    }),

    // Get pending orders
    getPendingOrders: builder.query<PendingOrdersResponse, PendingOrdersParams>(
      {
        query: (params) => ({
          url: `/orders/pending?challengeParticipationId=${params.challengeParticipationId}`,
          method: "GET",
        }),
        providesTags: [ORDER_TAG],
      }
    ),

    // Get executed orders
    getExecutedOrders: builder.query<
      ExecutedOrdersResponse,
      ExecutedOrdersParams
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        searchParams.set(
          "challengeParticipationId",
          params.challengeParticipationId
        );
        if (params.page) searchParams.set("page", params.page.toString());
        if (params.limit) searchParams.set("limit", params.limit.toString());

        return {
          url: `/orders/executed?${searchParams.toString()}`,
          method: "GET",
        };
      },
      providesTags: [ORDER_TAG],
    }),

    // Modify order
    modifyOrder: builder.mutation<
      OrderResponse,
      { orderId: string; data: ModifyOrderPayload }
    >({
      query: ({ orderId, data }) => ({
        url: `/orders/${orderId}/modify`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (result, error, { orderId }) => [
        { type: ORDER_TAG, id: orderId },
        ORDER_TAG,
        HOLDINGS_TAG, // Invalidate holdings when order is modified
      ],
    }),

    // Cancel order
    cancelTrade: builder.mutation<
      OrderResponse,
      { orderId: string; data: CancelTradePayload }
    >({
      query: ({ orderId, data }) => ({
        url: `/orders/${orderId}/cancel`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (result, error, { orderId }) => [
        { type: ORDER_TAG, id: orderId },
        ORDER_TAG,
        TRADE_TAG,
        HOLDINGS_TAG, // Invalidate holdings when order is cancelled
      ],
    }),

    // Get holdings for a challenge
    getHoldings: builder.query<HoldingsResponse, { challengeParticipationId: string; challengeId?: string }>({
      query: ({ challengeParticipationId, challengeId }) => ({
        url: `/challenge-participations/my/holdings/${challengeParticipationId || challengeId}`,
        method: "GET",
      }),
      transformResponse: (response: HoldingsResponse) => {
        // Extract stopLoss and target BEFORE sanitization to preserve undefined/null values
        // (sanitizeApiResponse converts null/undefined to 0 for fields containing "loss" or "target" in the key name)
        const originalStopLossAndTarget = response.data.map((holding: HoldingData) => ({
          stopLoss: holding.stopLoss,
          target: holding.target,
        }));

        // Sanitize holdings data to convert null/undefined to appropriate defaults
        const sanitizedData = sanitizeApiResponse(response.data);

        return {
          ...response,
          data: sanitizedData.map((holding: HoldingData, index: number) => ({
            stockSymbol: holding.stockSymbol ?? "",
            symbol: holding.symbol ?? holding.stockSymbol ?? "",
            stockName: holding.stockName ?? "",
            token: holding.token ?? "",
            boughtPrice: holding.boughtPrice ?? 0,
            boughtAt: holding.boughtAt ?? "",
            percentageChange: holding.percentageChange ?? 0,
            quantity: holding.quantity ?? 0,
            currentPrice: holding.currentPrice ?? 0,
            challengeParticipationId: holding.challengeParticipationId ?? "",
            marketType: holding.marketType ?? "Equity",
            orderType: holding.orderType,
            // Preserve original stopLoss and target from API (can be undefined, null, or number)
            // Convert null to undefined for consistency
            stopLoss: originalStopLossAndTarget[index]?.stopLoss ?? undefined,
            target: originalStopLossAndTarget[index]?.target ?? undefined,
            isQuick: holding.isQuick, // Preserve isQuick from API response
            tradeId: holding.tradeId, // Preserve tradeId from API response
            lotSize: holding.lotSize, // Preserve lotSize from API response (for Futures and Options)
          })),
        };
      },
      providesTags: (result, error, { challengeParticipationId, challengeId }) => [
        { type: HOLDINGS_TAG, id: challengeParticipationId || challengeId },
        HOLDINGS_TAG,
      ],
    }),

    // Execute trade by execution type for Equity
    executeEquityTrade: builder.mutation<
      TradeResponse,
      {
        executionType: "BNSL" | "SNBL";
        payload: ExecuteTradeByTypePayload;
        executionParams: {
          side: "Buy" | "Sell";
          orderType: "Market" | "Limit";
        };
      }
    >({
      query: ({ executionType, payload, executionParams }) => ({
        url: `/orders/equity/${executionType}?side=${executionParams.side}&orderType=${executionParams.orderType}`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: [TRADE_TAG, ORDER_TAG, HOLDINGS_TAG],
    }),

    // Execute trade by execution type for Futures
    executeFuturesTrade: builder.mutation<
      TradeResponse,
      { executionType: "BNSL" | "SNBL"; payload: ExecuteTradeByTypePayload, executionParams: {
          side: "Buy" | "Sell";
          orderType: "Market" | "Limit";
        }; }
    >({
      query: ({ executionType, payload, executionParams }) => ({
        url: `/orders/futures/${executionType}?side=${executionParams.side}&orderType=${executionParams.orderType}`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: [TRADE_TAG, ORDER_TAG, HOLDINGS_TAG],
    }),

    // Execute trade by execution type for Options
    executeOptionsTrade: builder.mutation<
      TradeResponse,
      { executionType: "BNSL" | "SNBL"; payload: ExecuteTradeByTypePayload, executionParams: {
          side: "Buy" | "Sell";
          orderType: "Market" | "Limit";
        }; }
    >({
      query: ({ executionType, payload, executionParams }) => ({
        url: `/orders/options/${executionType}?side=${executionParams.side}&orderType=${executionParams.orderType}`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: [TRADE_TAG, ORDER_TAG, HOLDINGS_TAG],
    }),

    // Get stocks to watch for a challenge participation
    getStocksToWatch: builder.query<
      StocksToWatchResponse,
      StocksToWatchPayload
    >({
      query: (payload) => ({
        url: "/challenge-participations/my/stocks-to-watch",
        method: "POST",
        body: payload,
      }),
      providesTags: [HOLDINGS_TAG],
    }),

    // Delete limit order
    deleteLimitOrder: builder.mutation<
      DeleteLimitOrderResponse,
      DeleteLimitOrderPayload
    >({
      query: (payload) => ({
        url: "/orders/limit",
        method: "DELETE",
        body: payload,
      }),
      invalidatesTags: [HOLDINGS_TAG], // Invalidate holdings to refetch stocks to watch
    }),
  }),
});

export const {
  useExecuteTradeMutation,
  useCancelTradeMutation,
  useGetOrderStatusQuery,
  useGetOrderHistoryQuery,
  useGetPendingOrdersQuery,
  useGetExecutedOrdersQuery,
  useModifyOrderMutation,
  useGetHoldingsQuery,
  useExecuteEquityTradeMutation,
  useExecuteFuturesTradeMutation,
  useExecuteOptionsTradeMutation,
  useGetStocksToWatchQuery,
  useDeleteLimitOrderMutation,
} = tradeApi;
