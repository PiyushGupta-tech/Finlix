import { createApi } from "@reduxjs/toolkit/query/react";
import baseQueryInterceptor from "../../baseQueryInterceptor";

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface ActivityLogListResponse {
  success: boolean;
  data: {
    logs: ActivityLog[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export interface GetLogsParams {
  page?: number;
  limit?: number;
  userId?: string;
  action?: string;
  resourceType?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

const ACTIVITY_LOG_TAG = "activityLogTag";

export const activityLogApi = createApi({
  reducerPath: "activityLogApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [ACTIVITY_LOG_TAG],
  endpoints: (builder) => ({
    // Get activity logs (Admin only)
    getLogs: builder.query<ActivityLogListResponse, GetLogsParams | void>({
      query: (params) => ({
        url: "/activity-logs",
        ...(params && { params }),
      }),
      providesTags: [ACTIVITY_LOG_TAG],
    }),
  }),
});

export const { useGetLogsQuery, useLazyGetLogsQuery } = activityLogApi;

