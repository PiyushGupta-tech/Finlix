import { createApi } from "@reduxjs/toolkit/query/react";

import baseQueryInterceptor from "../../baseQueryInterceptor";
import type { CHALLENGES_CARD_DATA_INTERFACE } from "@/app/services/TempChallenges.data";

export interface ChallengeParticipation {
  id: string;
  challengeId: string;
  userId: string;
  status: "pending" | "active" | "completed" | "failed" | "rejected";
  purchaseAmount: number;
  transactionId: string;
  paymentStatus: string;
  notes?: string;
  adminNotes?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChallengeParticipationResponse {
  success: boolean;
  data: ChallengeParticipation[];
}

export interface SingleChallengeParticipationResponse {
  success: boolean;
  message: string;
  data: ChallengeParticipation;
}

export interface ChallengeResponse {
  success: boolean;
  message: string;
  data: {
    data: CHALLENGES_CARD_DATA_INTERFACE[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export interface PurchaseChallengePayload {
  challengeId: string;
  transactionId: string;
  amount: number;
  notes?: string;
}

export interface AdminNotesPayload {
  adminNotes?: string;
}

export interface RejectionPayload {
  rejectionReason: string;
  adminNotes?: string;
}

export interface HoldingsQueryParams {
  challengeParticipationId?: string;
  status?: string;
}

export interface MyChallengesQueryParams {
  status?: string;
  page?: number;
  limit?: number;
}

const CHALLENGE_TAG = "challengeTag";
const PARTICIPATION_TAG = "participationTag";

export const challengesApi = createApi({
  reducerPath: "challengesApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [CHALLENGE_TAG, PARTICIPATION_TAG],
  endpoints: (builder) => ({
    // User endpoints
    getAllChallengesForAUser: builder.query<
      ChallengeParticipationResponse,
      MyChallengesQueryParams | void
    >({
      query: (params) => ({
        url: "/challenge-participations/my",
        method: "GET",
        ...(params && { params }),
      }),
      providesTags: [PARTICIPATION_TAG],
    }),

    getMyHoldings: builder.query<unknown, HoldingsQueryParams | void>({
      query: (params) => ({
        url: "/challenge-participations/my/holdings",
        method: "GET",
        ...(params && { params }),
      }),
      providesTags: [PARTICIPATION_TAG]
    }),

    getTradingHistoryForChallenge: builder.query({
      query: (data) => ({
        url: `/user/challenges/trading_history/${data.challengeID}`,
        method: "GET",
      }),
    }),

    buyChallenge: builder.mutation<
      SingleChallengeParticipationResponse,
      PurchaseChallengePayload
    >({
      query: (data) => ({
        url: "challenge-participations/purchase",
        body: data,
        method: "POST",
      }),
      invalidatesTags: [PARTICIPATION_TAG],
    }),

    getAllChallenges: builder.query<CHALLENGES_CARD_DATA_INTERFACE[], void>({
      query: () => ({
        url: "challenges",
      }),
      transformResponse: (response: ChallengeResponse) => {
        // API returns { success, message, data: { data: [...], pagination: {...} } }
        // Extract the actual challenges array from data.data
        return Array.isArray(response.data?.data) ? response.data.data : [];
      },
      providesTags: [CHALLENGE_TAG],
    }),

    getChallengeStats: builder.query<unknown, void>({
      query: () => ({
        url: "challenges/stats",
      }),
      providesTags: [CHALLENGE_TAG],
    }),

    getChallengeById: builder.query<unknown, { id: string }>({
      query: ({ id }) => ({
        url: `challenges/${id}`,
      }),
      providesTags: [CHALLENGE_TAG],
    }),

    // Admin endpoints
    getPendingPurchases: builder.query<ChallengeParticipationResponse, void>({
      query: () => ({
        url: "/challenge-participations/pending",
        method: "GET",
      }),
      providesTags: [PARTICIPATION_TAG],
    }),

    approvePurchase: builder.mutation<
      SingleChallengeParticipationResponse,
      { id: string; data: AdminNotesPayload }
    >({
      query: ({ id, data }) => ({
        url: `/challenge-participations/${id}/approve`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [PARTICIPATION_TAG],
    }),

    rejectPurchase: builder.mutation<
      SingleChallengeParticipationResponse,
      { id: string; data: RejectionPayload }
    >({
      query: ({ id, data }) => ({
        url: `/challenge-participations/${id}/reject`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [PARTICIPATION_TAG],
    }),

    // Admin challenge management
    createChallenge: builder.mutation<unknown, Partial<CHALLENGES_CARD_DATA_INTERFACE>>({
      query: (data) => ({
        url: "challenges",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [CHALLENGE_TAG],
    }),

    updateChallenge: builder.mutation<
      unknown,
      { id: string; data: Partial<CHALLENGES_CARD_DATA_INTERFACE> }
    >({
      query: ({ id, data }) => ({
        url: `challenges/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: [CHALLENGE_TAG],
    }),

    updateChallengeStatus: builder.mutation<
      unknown,
      { id: string; data: { status: string } }
    >({
      query: ({ id, data }) => ({
        url: `challenges/${id}/status`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: [CHALLENGE_TAG],
    }),

    deleteChallenge: builder.mutation<unknown, { id: string }>({
      query: ({ id }) => ({
        url: `challenges/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [CHALLENGE_TAG],
    }),

    hardDeleteChallenge: builder.mutation<unknown, { id: string }>({
      query: ({ id }) => ({
        url: `challenges/${id}/hard`,
        method: "DELETE",
      }),
      invalidatesTags: [CHALLENGE_TAG],
    }),

    bulkUpdateChallenges: builder.mutation<
      unknown,
      { challenges: Array<{ id: string; updates: Partial<CHALLENGES_CARD_DATA_INTERFACE> }> }
    >({
      query: (data) => ({
        url: "challenges/bulk-update",
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [CHALLENGE_TAG],
    }),
  }),
});

export const {
  useLazyGetTradingHistoryForChallengeQuery,
  useGetAllChallengesForAUserQuery,
  useGetMyHoldingsQuery,
  useBuyChallengeMutation,
  useGetAllChallengesQuery,
  useGetChallengeStatsQuery,
  useGetChallengeByIdQuery,
  useGetPendingPurchasesQuery,
  useApprovePurchaseMutation,
  useRejectPurchaseMutation,
  useCreateChallengeMutation,
  useUpdateChallengeMutation,
  useUpdateChallengeStatusMutation,
  useDeleteChallengeMutation,
  useHardDeleteChallengeMutation,
  useBulkUpdateChallengesMutation,
} = challengesApi;
