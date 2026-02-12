import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  role: "user" | "admin";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChangeUserStatusPayload {
  userId: string;
  isActive: boolean;
  reason?: string;
}

export interface GetUserDetailsParams {
  userId: string;
}

export interface UserPhaseInfo {
  userId: string;
  userName: string;
  currentPhase: number;
  phaseStatus: string;
  challengeId?: string;
}

export interface UsersInPhasesResponse {
  success: boolean;
  data: {
    phaseOne: UserPhaseInfo[];
    phaseTwo: UserPhaseInfo[];
    phaseThree: UserPhaseInfo[];
  };
}

export interface WithdrawalHistory {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  status: string;
  withdrawalMethod: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalHistoryResponse {
  success: boolean;
  data: WithdrawalHistory[];
}

export interface WithdrawalDecisionPayload {
  withdrawalId: string;
  action: "approve" | "reject" | "complete";
  adminNotes?: string;
  rejectionReason?: string;
  transactionId?: string;
}

export interface ChallengeApprovalHistory {
  id: string;
  userId: string;
  userName: string;
  challengeId: string;
  challengeName: string;
  status: string;
  purchaseAmount: number;
  transactionId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChallengeApprovalHistoryResponse {
  success: boolean;
  data: ChallengeApprovalHistory[];
}

export interface ChallengeBuyDecisionPayload {
  participationId: string;
  action: "approve" | "reject";
  adminNotes?: string;
  rejectionReason?: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  userId?: string;
  isRead: boolean;
  data?: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationsResponse {
  success: boolean;
  data: {
    notifications: Notification[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export interface GetNotificationsParams {
  page?: number;
  limit?: number;
  type?: string;
  isRead?: boolean;
}

const ADMIN_TAG = "adminTag";
const USER_TAG = "userTag";
const NOTIFICATION_TAG = "notificationTag";

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [ADMIN_TAG, USER_TAG, NOTIFICATION_TAG],
  endpoints: (builder) => ({
    // Dashboard
    getDashboard: builder.query<unknown, void>({
      query: () => ({
        url: "/admin/dashboard",
      }),
      providesTags: [ADMIN_TAG],
    }),

    // User Management
    listAllUsers: builder.query<{ success: boolean; data: User[] }, void>({
      query: () => ({
        url: "/admin/users",
      }),
      providesTags: [USER_TAG],
    }),

    changeStatusForUser: builder.mutation<
      { success: boolean; message: string },
      ChangeUserStatusPayload
    >({
      query: (data) => ({
        url: "/admin/users/status",
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [USER_TAG],
    }),

    getUserDetails: builder.query<unknown, GetUserDetailsParams>({
      query: (params) => ({
        url: "/admin/users/details",
        params,
      }),
      providesTags: [USER_TAG],
    }),

    getUsersInAllPhases: builder.query<UsersInPhasesResponse, void>({
      query: () => ({
        url: "/admin/users/phases",
      }),
      providesTags: [ADMIN_TAG],
    }),

    // Withdrawal Management - moved to withdrawalsHistory.ts
    // getWithdrawalHistory is now in withdrawalsHistory.ts to avoid duplicate exports

    approveOrRejectWithdrawalRequest: builder.mutation<
      { success: boolean; message: string },
      WithdrawalDecisionPayload
    >({
      query: (data) => ({
        url: "/admin/withdrawals/decision",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [ADMIN_TAG],
    }),

    // Challenge Management
    getChallengeApprovalHistory: builder.query<
      ChallengeApprovalHistoryResponse,
      void
    >({
      query: () => ({
        url: "/admin/challenges/approvals",
      }),
      providesTags: [ADMIN_TAG],
    }),

    approveOrRejectChallengeBuyRequest: builder.mutation<
      { success: boolean; message: string },
      ChallengeBuyDecisionPayload
    >({
      query: (data) => ({
        url: "/admin/challenges/decision",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [ADMIN_TAG],
    }),

    // Notifications
    getNotifications: builder.query<NotificationsResponse, GetNotificationsParams | void>({
      query: (params) => ({
        url: "/admin/notifications",
        ...(params && { params }),
      }),
      providesTags: [NOTIFICATION_TAG],
    }),
  }),
});

export const {
  useGetDashboardQuery,
  useListAllUsersQuery,
  useChangeStatusForUserMutation,
  useGetUserDetailsQuery,
  useLazyGetUserDetailsQuery,
  useGetUsersInAllPhasesQuery,
  useApproveOrRejectWithdrawalRequestMutation,
  useGetChallengeApprovalHistoryQuery,
  useApproveOrRejectChallengeBuyRequestMutation,
  useGetNotificationsQuery,
} = adminApi;

