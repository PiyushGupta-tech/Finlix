import { createApi } from "@reduxjs/toolkit/query/react";

import baseQueryInterceptor from "../../baseQueryInterceptor";

type CountMetric = {
  count: number;
  increaseSinceLastMonth: number;
};

type UsersInPhases = {
  phaseOne: CountMetric;
  phaseTwo: CountMetric;
  phaseThree: CountMetric;
};

type MonthWiseUserLogin = Array<Record<string, number>>;

export type AdminDashboardData = {
  totalUsers: CountMetric;
  userLoginsToday: CountMetric;
  usersInPhases: UsersInPhases;
  monthWiseUserLogin: MonthWiseUserLogin;
};

type AdminDashboardResponse = {
  success: boolean;
  data: AdminDashboardData;
};

export const adminDashboardApis = createApi({
  reducerPath: "adminDashboard",
  baseQuery: baseQueryInterceptor,
  endpoints: (builder) => ({
    getAdminDashboardData: builder.query<AdminDashboardData, void>({
      query: () => ({
        url: "admin/dashboard",
      }),
      transformResponse: (response: AdminDashboardResponse) => response.data,
    }),
  }),
});

export const { useGetAdminDashboardDataQuery } = adminDashboardApis;
