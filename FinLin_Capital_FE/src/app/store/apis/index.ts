/**
 * Central export file for all API endpoints
 * Import APIs from here for cleaner imports
 */

// Authentication
export * from "./authApi";

// User APIs
export * from "./user/challengesApi";
export * from "./user/tradeApi";
export * from "./user/withdrawalApi";
export * from "./user/marketDataApi";
export * from "./user/userDashboard";

// Admin APIs
export * from "./admin/adminApi";
export * from "./admin/activityLogApi";
export * from "./admin/adminDashboard";
export * from "./admin/phaseHistory";
export * from "./admin/transactionsHistory";
export * from "./admin/users";
export * from "./admin/withdrawalsHistory";

// Market APIs
export * from "./marketApi";

// Mock APIs (for development)
export * from "./mocks/challengesMockApi";

