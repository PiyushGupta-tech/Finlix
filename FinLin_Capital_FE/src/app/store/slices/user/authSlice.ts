import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import { clearAuthCookies } from "@/lib/auth";

export type AuthUser = {
  id?: string;
  _id?: string; // MongoDB style ID
  userId?: string; // Alternative ID field
  email?: string;
  userName?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  [key: string]: unknown;
};

export type AuthState = {
  isAuthenticated: boolean;
  user: AuthUser | null;
  showLoginDialog: boolean;
};

const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  showLoginDialog: false,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginAction: (
      state,
      action: PayloadAction<AuthUser | null | undefined>,
    ) => {
      const userData = action.payload ?? null;
      state.isAuthenticated = Boolean(userData);
      state.user = userData;
      
      // Debug logging
      
    },
    logoutAction: (state) => {
      state.isAuthenticated = false;
      state.user = null;

      if (typeof window !== "undefined") {
        clearAuthCookies();
      }
    },
    showLoginDialogBox: (state) => {
      state.showLoginDialog = !state.showLoginDialog;
    },
  },
});

export const selectUserDetails = (state: { auth: AuthState }) => state.auth.user;

export const { showLoginDialogBox, loginAction, logoutAction } =
  authSlice.actions;
export default authSlice.reducer;
