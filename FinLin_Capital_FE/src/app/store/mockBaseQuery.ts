import {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { mockData, simulateApiDelay } from "./mockData";

// Mock base query that returns mock data instead of making real API calls
export const mockBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args) => {
  // Simulate API delay (fixed delay for SSR consistency)
  await simulateApiDelay(500);

  // Disable random errors for SSR consistency
  if (false) {
    return {
      error: {
        status: 500,
        data: { message: "Simulated server error" },
      },
    };
  }

  const url = typeof args === "string" ? args : args.url;
  const method = typeof args === "string" ? "GET" : args.method || "GET";

  // Route to appropriate mock data based on URL
  let mockResponse;

  try {
    // Auth endpoints
    if (url.includes("/auth/login")) {
      mockResponse = mockData.auth.login;
    } else if (url.includes("/auth/register")) {
      mockResponse = mockData.auth.register;
    } else if (url.includes("/auth/logout")) {
      mockResponse = mockData.auth.logout;
    } else if (url.includes("/health")) {
      mockResponse = mockData.auth.health;
    }
    // Challenges endpoints
    else if (url.includes("/user/challenges") && method === "POST") {
      mockResponse = {
        success: true,
        data: mockData.challenges.list,
      };
    } else if (url.includes("/user/challenges/trading_history/")) {
      const challengeID = url.split("/").pop();
      mockResponse = {
        success: true,
        data: mockData.challenges.tradingHistory.filter(
          (trade) => trade.challengeID === parseInt(challengeID || "1")
        ),
      };
    }
    // Admin endpoints
    else if (url.includes("/admin/users")) {
      mockResponse = {
        success: true,
        data: mockData.admin.users,
      };
    } 
    else if (url.includes("/admin_dashboard")) {
      mockResponse = {
        success: true,
        data: mockData.admin.dashboard,
      };
    }
    else if (url.includes("/admin/transactions")) {
      mockResponse = {
        success: true,
        data: mockData.admin.transactions,
      };
    } else if (
      url.includes("/admin/transactions/") &&
      (url.includes("/approve") || url.includes("/reject"))
    ) {
      mockResponse = {
        success: true,
        message: "Transaction status updated successfully",
        data: {
          transactionId: url.split("/")[3],
          status: url.includes("/approve") ? "approved" : "rejected",
          timestamp: "2024-01-15T10:30:00Z",
        },
      };
    }
    // Market endpoints
    else if (url.includes("/market/leaders")) {
      mockResponse = {
        success: true,
        data: mockData.market.leaders,
      };
    } else if (url.includes("/market/holdings")) {
      mockResponse = {
        success: true,
        data: mockData.market.holdings,
      };
    } else if (url.includes("/market/buy") || url.includes("/market/sell")) {
      mockResponse = {
        success: true,
        message: "Trade executed successfully",
        data: {
          transactionId: 12345,
          timestamp: "2024-01-15T10:30:00Z",
        },
      };
    }
    // user Dashboard Endpoints
    else if (url.includes("/user_dashboard")) {
      mockResponse = {
        success: true,
        data: mockData.userDashboard,
      };
    } else if (url.includes("/get_challenges_for_user")) {
      mockResponse = {
        success: true,
        data: mockData.userChallengesData,
      };
    }
    // Generic fallback
    else {
      mockResponse = {
        success: true,
        message: "Mock response",
        data: null,
      };
    }

    return { data: mockResponse };
  } catch {
    return {
      error: {
        status: 500,
        data: { message: "Mock data error" },
      },
    };
  }
};
