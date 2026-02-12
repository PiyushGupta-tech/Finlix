import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

export interface RequestWithdrawalPayload {
  challengeParticipationId: string;
  amount: number;
  withdrawalMethod: string;
  withdrawalDetails: {
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
    [key: string]: unknown;
  };
  notes?: string;
}

export interface ApproveWithdrawalPayload {
  adminNotes?: string;
}

export interface CompleteWithdrawalPayload {
  transactionId: string;
  completionNotes?: string;
}

export interface RejectWithdrawalPayload {
  rejectionReason: string;
  adminNotes?: string;
}

export interface Withdrawal {
  id: string;
  challengeParticipationId: string;
  userId: string;
  amount: number;
  status: "pending" | "approved" | "completed" | "rejected";
  withdrawalMethod: string;
  withdrawalDetails: Record<string, unknown>;
  notes?: string;
  adminNotes?: string;
  rejectionReason?: string;
  transactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalResponse {
  success: boolean;
  message: string;
  data: Withdrawal;
}

export interface WithdrawalListResponse {
  success: boolean;
  data: Withdrawal[];
}

const WITHDRAWAL_TAG = "withdrawalTag";

export const withdrawalApi = createApi({
  reducerPath: "withdrawalApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [WITHDRAWAL_TAG],
  endpoints: (builder) => ({
    // User endpoints
    requestWithdrawal: builder.mutation<
      WithdrawalResponse,
      RequestWithdrawalPayload
    >({
      query: (data) => ({
        url: "/withdrawals",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [WITHDRAWAL_TAG],
    }),

    // Admin endpoints
    getPendingWithdrawals: builder.query<WithdrawalListResponse, void>({
      query: () => ({
        url: "/withdrawals/pending",
        method: "GET",
      }),
      providesTags: [WITHDRAWAL_TAG],
    }),

    approveWithdrawal: builder.mutation<
      WithdrawalResponse,
      { id: string; data: ApproveWithdrawalPayload }
    >({
      query: ({ id, data }) => ({
        url: `/withdrawals/${id}/approve`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [WITHDRAWAL_TAG],
    }),

    completeWithdrawal: builder.mutation<
      WithdrawalResponse,
      { id: string; data: CompleteWithdrawalPayload }
    >({
      query: ({ id, data }) => ({
        url: `/withdrawals/${id}/complete`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [WITHDRAWAL_TAG],
    }),

    rejectWithdrawal: builder.mutation<
      WithdrawalResponse,
      { id: string; data: RejectWithdrawalPayload }
    >({
      query: ({ id, data }) => ({
        url: `/withdrawals/${id}/reject`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [WITHDRAWAL_TAG],
    }),
  }),
});

export const {
  useRequestWithdrawalMutation,
  useGetPendingWithdrawalsQuery,
  useApproveWithdrawalMutation,
  useCompleteWithdrawalMutation,
  useRejectWithdrawalMutation,
} = withdrawalApi;

