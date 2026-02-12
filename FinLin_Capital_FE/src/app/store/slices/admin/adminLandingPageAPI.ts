import {
  ADMIN_DASHBOARD_KPI_KEYS,
  ADMIN_DASHBOARD_KPI_KEYS_INTERFACE,
} from "@/app/admin/Admin.data";
import { createApi } from "@reduxjs/toolkit/query/react";

const data = ADMIN_DASHBOARD_KPI_KEYS;

export const adminLandingPageAPI = createApi({
  reducerPath: "adminLandingPage",
  baseQuery: async () => {
    return {
      data,
    };
  },
  endpoints: (builder) => ({
    getUserData: builder.query<ADMIN_DASHBOARD_KPI_KEYS_INTERFACE, void>({
      query: () => "",
    }),
  }),
});
export const { useGetUserDataQuery } = adminLandingPageAPI;
