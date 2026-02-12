import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

type ReferralUser = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  referralCode: string;
  referralCommission: number;
  referralIsActive: boolean;
  isActive: boolean;
  createdAt: string;
  totalReferrals: number;
  totalSubReferrals?: number;
  totalEarnings: number;
  pendingEarnings: number;
  parentReferralId?: {
    _id: string;
    firstName: string;
    lastName: string;
    userName: string;
    referralCode: string;
  } | null;
};

type CreateReferralPayload = {
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  password: string;
  dob?: string;
  referralCode?: string;
  referralCommission?: number;
};

type UpdateReferralPayload = {
  referralIsActive?: boolean;
  referralCommission?: number;
};

type AffiliateSummary = {
  totalAffiliates: number;
  totalSalesFromAffiliates: number;
};

type AffiliateDetailResponse = {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    referralCode: string;
    referralCommission: number;
    referralIsActive: boolean;
    parentReferral?: {
      id: string;
      firstName: string;
      lastName: string;
      userName: string;
      referralCode: string;
    } | null;
  };
  stats: {
    totalCustomers: number;
    totalSales: number;
    totalCommission: number;
    activeSubscriptions: number;
    totalSubReferrals?: number;
    earnings: Record<string, { count: number; amount: number }>;
  };
  customers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    joinedAt: string;
  }>;
  subReferrals?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    referralCode: string;
    referralCommission: number;
    referralIsActive: boolean;
    createdAt: string;
  }>;
  recentEarnings: Array<{
    id: string;
    referredUser: { name: string; email: string } | null;
    challengeAmount: number;
    commissionAmount: number;
    commissionPercent: number;
    status: string;
    createdAt: string;
  }>;
};

export const adminReferralsApi = createApi({
  reducerPath: "adminReferralsApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: ["AdminReferrals"],
  endpoints: (builder) => ({
    getAffiliateSummary: builder.query<AffiliateSummary, void>({
      query: () => "admin/referrals/summary",
      transformResponse: (res: { success: boolean; data: AffiliateSummary }) => res.data,
      providesTags: ["AdminReferrals"],
    }),
    createReferral: builder.mutation<
      ReferralUser,
      CreateReferralPayload
    >({
      query: (body) => ({
        url: "admin/referrals",
        method: "POST",
        body,
      }),
      transformResponse: (res: { success: boolean; data: ReferralUser }) => res.data,
      invalidatesTags: ["AdminReferrals"],
    }),
    listReferrals: builder.query<
      { data: ReferralUser[]; pagination: { page: number; limit: number; total: number; pages: number } },
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) =>
        `admin/referrals?page=${page}&limit=${limit}`,
      transformResponse: (res: { success: boolean; data: { data: ReferralUser[]; pagination: { page: number; limit: number; total: number; pages: number } } }) => res.data,
      providesTags: ["AdminReferrals"],
    }),
    updateReferral: builder.mutation<
      { id: string; referralCode: string; referralIsActive: boolean; referralCommission: number },
      { id: string; body: UpdateReferralPayload }
    >({
      query: ({ id, body }) => ({
        url: `admin/referrals/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res: { success: boolean; data: { id: string; referralCode: string; referralIsActive: boolean; referralCommission: number } }) => res.data,
      invalidatesTags: ["AdminReferrals"],
    }),
    getReferralStats: builder.query<
      AffiliateDetailResponse,
      string
    >({
      query: (id) => `admin/referrals/${id}/stats`,
      transformResponse: (res: { success: boolean; data: AffiliateDetailResponse }) => res.data,
      providesTags: ["AdminReferrals"],
    }),
  }),
});

export const {
  useGetAffiliateSummaryQuery,
  useCreateReferralMutation,
  useListReferralsQuery,
  useUpdateReferralMutation,
  useGetReferralStatsQuery,
} = adminReferralsApi;
