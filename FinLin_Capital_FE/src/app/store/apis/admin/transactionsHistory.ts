import { createApi } from "@reduxjs/toolkit/query/react";

import type { ChallengesHistoryByStatus } from "@/components/ChallengesHistoryTable/ChallengesHistoryTable.data";

import baseQueryInterceptor from "../../baseQueryInterceptor";

const CHALLENGE_TRANSACTION_TAG = "CHALLENGE_TRANSACTION_TAG";

export const adminViewTransactionsHistoryApis = createApi({
  reducerPath: "adminViewTransactionsHistory",
  baseQuery: baseQueryInterceptor,
  tagTypes: [CHALLENGE_TRANSACTION_TAG],
  endpoints: (builder) => ({
    getTransactionsForChallenges: builder.query<
      ChallengesHistoryByStatus,
      void
    >({
      query: () => ({
        url: "admin/challenges/approvals",
      }),
      providesTags: [CHALLENGE_TRANSACTION_TAG],
      transformResponse: (response: {
        success: boolean;
        data: ChallengesHistoryByStatus;
      }) => response.data,
    }),
    approveOrRejectChallengeRequest: builder.mutation<
      void,
      {
        userName?: string;
        Approved: boolean;
        Reasoning: string;
        uuid: string;
      }
    >({
      query: (data) => ({
        url: "admin/challenges/decision",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [CHALLENGE_TRANSACTION_TAG],
    }),
  }),
});
export const {
  useGetTransactionsForChallengesQuery,
  useApproveOrRejectChallengeRequestMutation,
} = adminViewTransactionsHistoryApis;
