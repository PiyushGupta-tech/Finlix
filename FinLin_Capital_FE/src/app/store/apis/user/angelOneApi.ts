import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

export interface AngelOneTokens {
  accessToken: string;
  refreshToken: string;
  feedToken: string;
  clientCode?: string;
  apiKey?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AngelOneTokensData {
  tokens: {
    accessToken: string;
    refreshToken: string;
    feedToken: string;
    apiKey?: string;
    clientCode?: string;
  };
  expiresAt: string;
  isActive: boolean;
  lastUpdated: string;
  createdAt: string;
}

export interface ParseTokensPayload {
  accessToken: string; // Maps to authToken from URL
  refreshToken: string;
  feedToken: string;
  clientCode: string;
}

export interface TokensResponse {
  success: boolean;
  message: string;
  data: AngelOneTokensData;
}

export interface TokenExpiryCheckResponse {
  success: boolean;
  message: string;
  data: {
    tokenExpired: boolean;
    lastUpdated: string;
    currentTime: string;
    hoursSinceUpdate: number;
    hoursRemaining: number;
  };
}

const ANGEL_ONE_TAG = "angelOneTag";

export const angelOneApi = createApi({
  reducerPath: "angelOneApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [ANGEL_ONE_TAG],
  endpoints: (builder) => ({
    // Parse and store tokens from string
    parseTokens: builder.mutation<TokensResponse, ParseTokensPayload>({
      query: (data) => ({
        url: "/angel-one/parse-tokens",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [ANGEL_ONE_TAG],
    }),

    // Get user's tokens
    getTokens: builder.query<TokensResponse, void>({
      query: () => ({
        url: "/angel-one/tokens",
        method: "GET",
      }),
      providesTags: [ANGEL_ONE_TAG],
    }),

    // Check token expiry
    checkTokenExpiry: builder.query<TokenExpiryCheckResponse, void>({
      query: () => ({
        url: "/angel-one/tokens/check-expiry",
        method: "GET",
      }),
    }),

    // Delete user's tokens
    deleteTokens: builder.mutation<
      { success: boolean; message: string },
      void
    >({
      query: () => ({
        url: "/angel-one/tokens",
        method: "DELETE",
      }),
      invalidatesTags: [ANGEL_ONE_TAG],
    }),
  }),
});

export const {
  useParseTokensMutation,
  useGetTokensQuery,
  useCheckTokenExpiryQuery,
  useLazyCheckTokenExpiryQuery,
  useDeleteTokensMutation,
} = angelOneApi;

