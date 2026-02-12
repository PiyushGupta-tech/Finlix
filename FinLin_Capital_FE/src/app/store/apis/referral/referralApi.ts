import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

type ValidateReferralResponse = {
  success: boolean;
  data: {
    valid: boolean;
    name?: string;
  };
};

type ReferralDashboard = {
  totalReferrals: number;
  totalSubReferrals?: number;
  activeSubscriptions: number;
  totalEarnings: number;
  pendingEarnings: number;
  approvedEarnings: number;
  paidEarnings: number;
};

type ReferredUser = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  createdAt: string;
  lastLogin?: string;
  kycStatus: string;
  totalSubscriptions: number;
  activeSubscriptions: number;
};

type ReferralSubscription = {
  id: string;
  user: { id: string; name: string; email: string; userName: string } | null;
  challenge: { name: string; accountSize: number } | null;
  phase: string;
  status: string;
  startDate: string;
  payment: { amount: number; status: string } | null;
};

type ReferralEarning = {
  id: string;
  referredUser: { name: string; email: string } | null;
  challengeAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  status: string;
  paidAt?: string;
  createdAt: string;
};

type ReferralCode = {
  code: string;
  shareUrl: string;
  name: string;
};

type SubReferral = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  referralCode: string;
  referralCommission: number;
  referralIsActive: boolean;
  createdAt: string;
  totalReferrals: number;
};

type CreateSubReferralPayload = {
  firstName?: string;
  lastName?: string;
  email: string;
  phoneNumber: string;
  userName?: string;
  password?: string;
  referralCode?: string;
  referralCommission?: number;
};

type CreateSubReferralResponse = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  userName: string;
  referralCode: string;
  referralCommission: number;
  referralIsActive: boolean;
  parentReferralId?: string;
  tempPassword?: string;
};

export const referralApi = createApi({
  reducerPath: "referralApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: ["ReferralDashboard", "ReferralUsers", "ReferralSubscriptions", "ReferralEarnings", "ReferralSubReferrals"],
  endpoints: (builder) => ({
    validateReferralCode: builder.query<{ valid: boolean; name?: string }, string>({
      query: (code) => `referral/validate/${encodeURIComponent(code.trim().toUpperCase())}`,
      transformResponse: (response: ValidateReferralResponse) => response.data,
    }),
    getReferralDashboard: builder.query<ReferralDashboard, void>({
      query: () => "referral/dashboard",
      transformResponse: (res: { success: boolean; data: ReferralDashboard }) => res.data,
      providesTags: ["ReferralDashboard"],
    }),
    getReferralCode: builder.query<ReferralCode, void>({
      query: () => "referral/code",
      transformResponse: (res: { success: boolean; data: ReferralCode }) => res.data,
    }),
    createSubReferral: builder.mutation<CreateSubReferralResponse, CreateSubReferralPayload>({
      query: (body) => ({
        url: "referral/referrals",
        method: "POST",
        body,
      }),
      transformResponse: (res: { success: boolean; data: CreateSubReferralResponse }) => res.data,
      invalidatesTags: ["ReferralDashboard", "ReferralSubReferrals"],
    }),
    getSubReferrals: builder.query<
      { data: SubReferral[]; pagination: { page: number; limit: number; total: number; pages: number } },
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) =>
        `referral/referrals?page=${page}&limit=${limit}`,
      transformResponse: (res: { success: boolean; data: { data: SubReferral[]; pagination: { page: number; limit: number; total: number; pages: number } } }) => res.data,
      providesTags: ["ReferralSubReferrals"],
    }),
    getReferredUsers: builder.query<
      { data: ReferredUser[]; pagination: { page: number; limit: number; total: number; pages: number } },
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) =>
        `referral/users?page=${page}&limit=${limit}`,
      transformResponse: (res: { success: boolean; data: { data: ReferredUser[]; pagination: { page: number; limit: number; total: number; pages: number } } }) => res.data,
      providesTags: ["ReferralUsers"],
    }),
    getReferredUserDetail: builder.query<
      { user: object; participations: object[] },
      string
    >({
      query: (userId) => `referral/users/${userId}`,
      transformResponse: (res: { success: boolean; data: { user: object; participations: object[] } }) => res.data,
    }),
    getReferralSubscriptions: builder.query<
      { data: ReferralSubscription[]; pagination: { page: number; limit: number; total: number; pages: number } },
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) =>
        `referral/subscriptions?page=${page}&limit=${limit}`,
      transformResponse: (res: { success: boolean; data: { data: ReferralSubscription[]; pagination: { page: number; limit: number; total: number; pages: number } } }) => res.data,
      providesTags: ["ReferralSubscriptions"],
    }),
    getReferralEarnings: builder.query<
      { data: ReferralEarning[]; pagination: { page: number; limit: number; total: number; pages: number } },
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) =>
        `referral/earnings?page=${page}&limit=${limit}`,
      transformResponse: (res: { success: boolean; data: { data: ReferralEarning[]; pagination: { page: number; limit: number; total: number; pages: number } } }) => res.data,
      providesTags: ["ReferralEarnings"],
    }),
  }),
});

export const {
  useValidateReferralCodeQuery,
  useLazyValidateReferralCodeQuery,
  useGetReferralDashboardQuery,
  useGetReferralCodeQuery,
  useCreateSubReferralMutation,
  useGetSubReferralsQuery,
  useGetReferredUsersQuery,
  useGetReferredUserDetailQuery,
  useGetReferralSubscriptionsQuery,
  useGetReferralEarningsQuery,
} = referralApi;
