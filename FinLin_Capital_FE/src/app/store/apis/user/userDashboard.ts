import { createApi } from "@reduxjs/toolkit/query/react";

import { ChallengesInterfaces } from "@/components/UserDashboard/Challenge/Challenge.Data";
import { sanitizeApiResponse } from "@/utils/apiSanitizer";

import baseQueryInterceptor from "../../baseQueryInterceptor";

type UserDashboardMetrics = {
  activeChallenges: number;
  totalPL: number;
  totalTrades: number;
  totalPLPercentage: number;
  challenges: ChallengesInterfaces[];
};

type UserDashboardResponse = {
  success: boolean;
  data: UserDashboardMetrics;
  message?: string;
};

export interface GetActiveChallengesParams {
  status?: "active" | "pending" | "completed" | "failed";
}

export const userDashboardApis = createApi({
  reducerPath: "userDashboard",
  baseQuery: baseQueryInterceptor,
  endpoints: (builder) => ({
    getUserDashboardCardsData: builder.query<UserDashboardMetrics, GetActiveChallengesParams | void>({
      query: (params) => {
        const queryParams = params?.status ? `?status=${params.status}` : "";
        return {
          url: `/challenge-participations/my${queryParams}`,
        };
      },
      transformResponse: (response: UserDashboardResponse) => {
        // Sanitize the response to convert null/undefined to appropriate defaults
        const sanitizedData = sanitizeApiResponse(response.data);
        
        // Ensure challenges array is sanitized
        if (sanitizedData.challenges) {
          sanitizedData.challenges = sanitizedData.challenges.map(challenge => ({
            ...challenge,
            active: challenge.active ?? false,
            target: challenge.target ?? 0,
            targetAchieved: challenge.targetAchieved ?? 0,
            maxLossAllowed: challenge.maxLossAllowed ?? 0,
            totalLoss: challenge.totalLoss ?? 0,
            maxDailyDrawdown: challenge.maxDailyDrawdown ?? 0,
            drawdownToday: challenge.drawdownToday ?? 0,
            profitToday: challenge.profitToday ?? 0,
            totalPL: challenge.totalPL ?? 0,
            totalTrades: challenge.totalTrades ?? 0,
            winRate: challenge.winRate ?? 0,
            currentBalance: challenge.currentBalance ?? 0,
            targetRemaining: challenge.targetRemaining ?? 0,
            tradingHistory: challenge.tradingHistory ?? [],
            name: challenge.name ?? "",
            uuid: challenge.uuid ?? "",
            phase: challenge.phase ?? "One",
          }));
        }
        
        return {
          ...sanitizedData,
          activeChallenges: sanitizedData.activeChallenges ?? 0,
          totalPL: sanitizedData.totalPL ?? 0,
          totalTrades: sanitizedData.totalTrades ?? 0,
          totalPLPercentage: sanitizedData.totalPLPercentage ?? 0,
          challenges: sanitizedData.challenges ?? [],
        };
      },
    }),
  }),
});

export const { useGetUserDashboardCardsDataQuery } = userDashboardApis;
