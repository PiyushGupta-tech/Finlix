import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

export interface MarketData {
  symbol: string;
  exchange: string;
  name: string;
  currentPrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  sector?: string;
  industry?: string;
  lastUpdated: string;
}

export interface HistoricalDataPoint {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketDataResponse {
  success: boolean;
  data: MarketData;
}

export interface MarketDataListResponse {
  success: boolean;
  data: MarketData[];
}

export interface HistoricalDataResponse {
  success: boolean;
  data: HistoricalDataPoint[];
}

export interface MarketStatusItem {
  market: string;
  status: string;
  isOpen: boolean;
  currentTime: string;
  nextOpenTime?: string;
}

export interface MarketStatusResponse {
  success: boolean;
  data: MarketStatusItem[];
}

export interface MarketStatisticsResponse {
  success: boolean;
  data: {
    totalSymbols: number;
    activeSymbols: number;
    topGainers: number;
    topLosers: number;
    averageVolume: number;
    lastUpdated: string;
  };
}

const MARKET_DATA_TAG = "marketDataTag";

export const marketDataApi = createApi({
  reducerPath: "marketDataApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [MARKET_DATA_TAG],
  endpoints: (builder) => ({
    // Get market data with filters
    getMarketData: builder.query<
      MarketDataListResponse,
      {
        page?: number;
        limit?: number;
        sortBy?: string;
        sortOrder?: "asc" | "desc";
      }
    >({
      query: (params) => ({
        url: "/market-data",
        params,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get market data by symbol
    getMarketDataBySymbol: builder.query<
      MarketDataResponse,
      { symbol: string; exchange?: string }
    >({
      query: ({ symbol, exchange = "NSE" }) => ({
        url: `/market-data/symbol/${symbol}/${exchange}`,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Update market data from API
    updateMarketDataFromAPI: builder.mutation<
      MarketDataResponse,
      { symbol: string; exchange?: string }
    >({
      query: ({ symbol, exchange = "NSE" }) => ({
        url: `/market-data/symbol/${symbol}/${exchange}/update`,
        method: "POST",
      }),
      invalidatesTags: [MARKET_DATA_TAG],
    }),

    // Bulk update market data
    updateBulkMarketData: builder.mutation<
      { success: boolean; data: { updated: number; failed: number } },
      { symbols: Array<{ symbol: string; exchange?: string }> }
    >({
      query: (data) => ({
        url: "/market-data/bulk-update",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [MARKET_DATA_TAG],
    }),

    // Search symbols
    searchSymbols: builder.query<
      MarketDataListResponse,
      { query: string; limit?: number }
    >({
      query: ({ query, limit = 10 }) => ({
        url: "/market-data/search",
        params: { query, limit },
      }),
    }),

    // Get historical data
    getHistoricalData: builder.query<
      HistoricalDataResponse,
      {
        symbol: string;
        exchange?: string;
        interval?: string;
        from?: string;
        to?: string;
      }
    >({
      query: ({ symbol, exchange = "NSE", ...params }) => ({
        url: `/market-data/historical/${symbol}/${exchange}`,
        params,
      }),
    }),

    // Get market status
    getMarketStatus: builder.query<MarketStatusResponse, void>({
      query: () => ({
        url: "/market-data/status",
      }),
    }),

    // Get top gainers
    getTopGainers: builder.query<
      MarketDataListResponse,
      { limit?: number } | void
    >({
      query: (params) => ({
        url: "/market-data/top-gainers",
        params: params || undefined,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get top losers
    getTopLosers: builder.query<
      MarketDataListResponse,
      { limit?: number } | void
    >({
      query: (params) => ({
        url: "/market-data/top-losers",
        params: params || undefined,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get most active
    getMostActive: builder.query<
      MarketDataListResponse,
      { limit?: number } | void
    >({
      query: (params) => ({
        url: "/market-data/most-active",
        params: params || undefined,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get market data by exchange
    getMarketDataByExchange: builder.query<
      MarketDataListResponse,
      { exchange: string }
    >({
      query: ({ exchange }) => ({
        url: `/market-data/exchange/${exchange}`,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get market data by sector
    getMarketDataBySector: builder.query<
      MarketDataListResponse,
      { sector: string }
    >({
      query: ({ sector }) => ({
        url: `/market-data/sector/${sector}`,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get market data by industry
    getMarketDataByIndustry: builder.query<
      MarketDataListResponse,
      { industry: string }
    >({
      query: ({ industry }) => ({
        url: `/market-data/industry/${industry}`,
      }),
      providesTags: [MARKET_DATA_TAG],
    }),

    // Get market statistics
    getMarketStatistics: builder.query<MarketStatisticsResponse, void>({
      query: () => ({
        url: "/market-data/statistics",
      }),
    }),

    // Get active market data
    getActiveMarketData: builder.query<MarketDataListResponse, void>({
      query: () => ({
        url: "/market-data/active",
      }),
      providesTags: [MARKET_DATA_TAG],
    }),
  }),
});

export const {
  useGetMarketDataQuery,
  useGetMarketDataBySymbolQuery,
  useUpdateMarketDataFromAPIMutation,
  useUpdateBulkMarketDataMutation,
  useSearchSymbolsQuery,
  useLazySearchSymbolsQuery,
  useGetHistoricalDataQuery,
  useGetMarketStatusQuery,
  useGetTopGainersQuery,
  useGetTopLosersQuery,
  useGetMostActiveQuery,
  useGetMarketDataByExchangeQuery,
  useGetMarketDataBySectorQuery,
  useGetMarketDataByIndustryQuery,
  useGetMarketStatisticsQuery,
  useGetActiveMarketDataQuery,
} = marketDataApi;

