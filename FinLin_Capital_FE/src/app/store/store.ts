import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/user/authSlice";
import signUpReducer from "./slices/user/signUpSlice";
import tradeReducer from "./slices/user/tradeSlice";
import activeChallengeReducer from "./slices/user/activeChallengeSlice";
import angelOneCredentialsReducer from "./slices/user/angelOneCredentialsSlice";
import { api } from "./api";
import { adminLandingPageAPI } from "./slices/admin/adminLandingPageAPI";
import { authApi } from "./apis/authApi";
import { challengesApi } from "./apis/user/challengesApi";
import { challengesMockApi } from "./apis/mocks/challengesMockApi";
import { legacyAdminApi as oldAdminApi, marketApi } from "./apis/marketApi";
import { userDashboardApis } from "./apis/user/userDashboard";
import { adminDashboardApis } from "./apis/admin/adminDashboard";
import { adminPhaseHistoryApis } from "./apis/admin/phaseHistory";
import { adminViewTransactionsHistoryApis } from "./apis/admin/transactionsHistory";
import { adminUsersApi } from "./apis/admin/users";
import { adminWithdrawalHistoryApi } from "./apis/admin/withdrawalsHistory";
// New API imports
import { tradeApi } from "./apis/user/tradeApi";
import { withdrawalApi } from "./apis/user/withdrawalApi";
import { marketDataApi } from "./apis/user/marketDataApi";
import { activityLogApi } from "./apis/admin/activityLogApi";
import { adminApi as newAdminApi } from "./apis/admin/adminApi";
import { adminReferralsApi } from "./apis/admin/referralsApi";
import { referralApi } from "./apis/referral/referralApi";

// Disable Redux DevTools in production
const isProduction = 
  typeof window !== 'undefined' 
    ? (process.env.NEXT_PUBLIC_NODE_ENV === 'production' || process.env.NODE_ENV === 'production')
    : process.env.NODE_ENV === 'production';

export const store = configureStore({
  // Disable DevTools in production
  devTools: !isProduction,
  reducer: {
    auth: authReducer,
    signUp: signUpReducer,
    tradeReducer: tradeReducer,
    activeChallenge: activeChallengeReducer,
    angelOneCredentials: angelOneCredentialsReducer,
    [api.reducerPath]: api.reducer,
    [authApi.reducerPath]: authApi.reducer,
    [adminLandingPageAPI.reducerPath]: adminLandingPageAPI.reducer,
    [challengesApi.reducerPath]: challengesApi.reducer,
    [challengesMockApi.reducerPath]: challengesMockApi.reducer,
    [oldAdminApi.reducerPath]: oldAdminApi.reducer,
    [marketApi.reducerPath]: marketApi.reducer,
    [userDashboardApis.reducerPath]: userDashboardApis.reducer,
    [adminDashboardApis.reducerPath]: adminDashboardApis.reducer,
    [adminPhaseHistoryApis.reducerPath]: adminPhaseHistoryApis.reducer,
    [adminViewTransactionsHistoryApis.reducerPath]:
      adminViewTransactionsHistoryApis.reducer,
    [adminUsersApi.reducerPath]: adminUsersApi.reducer,
    [adminWithdrawalHistoryApi.reducerPath]: adminWithdrawalHistoryApi.reducer,
    // New APIs
    [tradeApi.reducerPath]: tradeApi.reducer,
    [withdrawalApi.reducerPath]: withdrawalApi.reducer,
    [marketDataApi.reducerPath]: marketDataApi.reducer,
    [activityLogApi.reducerPath]: activityLogApi.reducer,
    [newAdminApi.reducerPath]: newAdminApi.reducer,
    [adminReferralsApi.reducerPath]: adminReferralsApi.reducer,
    [referralApi.reducerPath]: referralApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types
        ignoredActions: [
          // Ignore all RTK Query actions
          'authApi/executeMutation/fulfilled',
          'authApi/executeMutation/rejected',
        ],
        // Ignore these field paths in all actions
        ignoredActionPaths: ['meta.arg', 'payload.timestamp', 'error', 'meta.baseQueryMeta'],
        // Ignore these paths in the state
        ignoredPaths: [
          'authApi.mutations',
          'authApi.queries',
          'api.mutations',
          'api.queries',
        ],
      },
    }).concat(
      api.middleware,
      adminLandingPageAPI.middleware,
      authApi.middleware,
      challengesApi.middleware,
      challengesMockApi.middleware,
      oldAdminApi.middleware,
      marketApi.middleware,
      userDashboardApis.middleware,
      adminPhaseHistoryApis.middleware,
      adminViewTransactionsHistoryApis.middleware,
      adminDashboardApis.middleware,
      adminUsersApi.middleware,
      adminWithdrawalHistoryApi.middleware,
      // New API middleware
      tradeApi.middleware,
      withdrawalApi.middleware,
      marketDataApi.middleware,
      activityLogApi.middleware,
      newAdminApi.middleware,
      adminReferralsApi.middleware,
      referralApi.middleware
    ),
});

// Types for use in components
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
