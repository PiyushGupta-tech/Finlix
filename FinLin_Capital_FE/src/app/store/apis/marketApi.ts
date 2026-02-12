import { createApi } from "@reduxjs/toolkit/query/react";
import { mockBaseQuery } from "../mockBaseQuery";

// Legacy Admin API for user and transaction management (deprecated - use admin/adminApi instead)
// Renamed to avoid conflict with the main adminApi
export const legacyAdminApi = createApi({
  reducerPath: "legacyAdminApi",
  baseQuery: mockBaseQuery,
  endpoints: (builder) => ({
    getUsers: builder.query({
      query: () => ({
        url: "/admin/users",
        method: "GET",
      }),
    }),
    getTransactions: builder.query({
      query: () => ({
        url: "/admin/transactions",
        method: "GET",
      }),
    }),
    approveTransaction: builder.mutation({
      query: (transactionId) => ({
        url: `/admin/transactions/${transactionId}/approve`,
        method: "POST",
      }),
    }),
    rejectTransaction: builder.mutation({
      query: (transactionId) => ({
        url: `/admin/transactions/${transactionId}/reject`,
        method: "POST",
      }),
    }),
  }),
});

// Market API for trading data
export const marketApi = createApi({
  reducerPath: "marketApi",
  baseQuery: mockBaseQuery,
  endpoints: (builder) => ({
    getMarketLeaders: builder.query({
      query: () => ({
        url: "/market/leaders",
        method: "GET",
      }),
    }),
    getHoldings: builder.query({
      query: () => ({
        url: "/market/holdings",
        method: "GET",
      }),
    }),
    buyStock: builder.mutation({
      query: (data) => ({
        url: "/market/buy",
        method: "POST",
        body: data,
      }),
    }),
    sellStock: builder.mutation({
      query: (data) => ({
        url: "/market/sell",
        method: "POST",
        body: data,
      }),
    }),
  }),
});

// Export hooks
export const {
  useGetUsersQuery,
  useGetTransactionsQuery,
  useApproveTransactionMutation,
  useRejectTransactionMutation,
} = legacyAdminApi;

export const {
  useGetMarketLeadersQuery,
  useBuyStockMutation,
  useSellStockMutation,
} = marketApi;
