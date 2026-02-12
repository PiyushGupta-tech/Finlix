import { createApi } from "@reduxjs/toolkit/query/react";

import baseQueryInterceptor from "../../baseQueryInterceptor";

export type AdminUserSummary = {
  userName: string;
  name?: string;
  Name?: string;
  totalPL: number;
  Profit?: boolean;
  joinedAt?: string;
  Joined?: string;
  isActive?: boolean;
};

export type AdminUserTrade = {
  name?: string;
  tradeType?: string;
  boughtAt?: string;
  soldAt?: string;
  earnedAmount?: number;
  profit?: string;
  [key: string]: unknown;
  stockSymbol: string
};

export type AdminUserChallenge = {
  id?: string;
  name?: string;
  Name?: string;
  status?: string;
  phase?: string;
  Phase?: string;
  startedAt?: string;
  completedAt?: string;
  metrics?: Array<{ label: string; value: string | number }>;
  trades?: AdminUserTrade[];
  tradingHistory?: AdminUserTrade[];
  isActive?: boolean;
};

export type AdminUserDetails = {
  userName: string;
  name?: string;
  Name?: string;
  email?: string;
  Email?: string;
  phoneNumber?: string | number;
  isActive?: boolean;
  activeChallenges?: number;
  totalChallengesBought?: number;
  bankDetailsExist?: boolean;
  connectedWithAngelOne?: boolean;
  totalWithdrawal?: number;
  totalPL?: number;
  joinedAt?: string;
  Joined?: string;
  challenges?: AdminUserChallenge[];
  Challenges?: AdminUserChallenge[];
  transactionHistory?: AdminUserTrade[];
};

type AdminUsersListResponse = {
  success: boolean;
  data: AdminUserSummary[];
};

type AdminUserDetailsResponse = {
  success: boolean;
  data: AdminUserDetails;
};

export const adminUsersApi = createApi({
  reducerPath: "adminUsers",
  baseQuery: baseQueryInterceptor,
  tagTypes: ["AdminUsers", "AdminUserDetail"],
  endpoints: (builder) => ({
    getAdminUsers: builder.query<AdminUserSummary[], string | void>({
      query: (searchText = "") => ({
        url: "/admin/users",
        params: searchText ? { search: searchText } : undefined,
      }),
      transformResponse: (response: AdminUsersListResponse) => response.data ?? [],
      providesTags: (result) =>
        result && result.length > 0
          ? [
              ...result.map(({ userName }) => ({
                type: "AdminUserDetail" as const,
                id: userName,
              })),
              { type: "AdminUsers" as const, id: "LIST" },
            ]
          : [{ type: "AdminUsers" as const, id: "LIST" }],
    }),
    getAdminUserDetails: builder.query<AdminUserDetails, string>({
      query: (userName) => ({
        url: "/admin/users/details",
        params: { userName },
      }),
      transformResponse: (response: AdminUserDetailsResponse) => response.data,
      providesTags: (_result, _error, userName) => [
        { type: "AdminUserDetail", id: userName },
      ],
    }),
    changeUserPassword: builder.mutation<
      { success: boolean; message: string; data?: { userName: string; name: string } },
      { userName?: string; userID?: string; newPassword: string }
    >({
      query: (data) => ({
        url: "/admin/users/password",
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["AdminUserDetail", "AdminUsers"],
    }),
  }),
});

export const {
  useGetAdminUsersQuery,
  useGetAdminUserDetailsQuery,
  useChangeUserPasswordMutation,
} = adminUsersApi;

