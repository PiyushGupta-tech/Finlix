import { createApi } from "@reduxjs/toolkit/query/react";

import baseQueryInterceptor from "../baseQueryInterceptor";
import type { AuthUser } from "../slices/user/authSlice";
import type { SignUpStateType } from "../slices/user/signUpSlice";
import type { ProfileDataInterface } from "../../profile/Profile.data";
import { encryptLoginPayload } from "@/utils/loginEncryption";

type ApiSuccessResponse<T> = {
  success: boolean;
  data: T;
};

type RegisterUserResponse = ApiSuccessResponse<{
  token: string;
  user: AuthUser;
}>;

type LoginPayload = {
  email: string;
  password: string;
};

type LogoutPayload = {
  refreshToken?: string;
};

type RefreshTokenPayload = {
  refreshToken: string;
};

type RefreshTokenResponse = {
  success: boolean;
  data: {
    token: string;
    refreshToken: string;
  };
};

type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};

type ChangePasswordResponse = {
  success: boolean;
  message: string;
};

type UpdateProfilePayload = Partial<ProfileDataInterface>;

type ProfileResponse = ApiSuccessResponse<ProfileDataInterface>;

const USER_TAG = "userTag";

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: baseQueryInterceptor,
  tagTypes: [USER_TAG],
  endpoints: (builder) => ({
    registerUser: builder.mutation<RegisterUserResponse, SignUpStateType>({
      query: (data) => ({
        url: "auth/register",
        method: "POST",
        body: data,
      }),
    }),
    login: builder.mutation<RegisterUserResponse, LoginPayload>({
      queryFn: async (data, _api, _extraOptions, baseQuery) => {
        try {
          // Encrypt email and password before sending (if encryption is enabled)
          let email: string;
          let password: string;
          
          try {
            const encrypted = await encryptLoginPayload(
              data.email,
              data.password
            );
            email = encrypted.email;
            password = encrypted.password;
          } catch (encryptError) {
            // Fallback to plain text if encryption fails
            email = data.email;
            password = data.password;
          }

          // Send credentials to backend
          const result = await baseQuery({
            url: "auth/login",
            method: "POST",
            body: {
              email: email?.trim() || email,
              password: password?.trim() || password,
            },
          });

          if (result.error) {
            return { error: result.error };
          }

          if (!result.data) {
            return {
              error: {
                status: "CUSTOM_ERROR",
                error: "Invalid response from server",
                data: { message: "Server response was empty or invalid" }
              }
            };
          }

          return { data: result.data as RegisterUserResponse };
        } catch (error) {
          console.error("❌ Login mutation exception:", error);
          
          // Create a fully serializable error object matching FetchBaseQueryError
          const errorMessage = error instanceof Error ? error.message : String(error);
          
          return {
            error: {
              status: "CUSTOM_ERROR",
              error: errorMessage || "Failed to process login request. Please try again.",
              data: {
                message: errorMessage || "Failed to process login request. Please try again.",
              },
            },
          };
        }
      },
    }),
    logout: builder.mutation<void, LogoutPayload | void>({
      query: (data) => ({
        url: "auth/logout",
        method: "POST",
        body: data,
      }),
    }),
    refreshToken: builder.mutation<RefreshTokenResponse, RefreshTokenPayload>({
      query: (data) => ({
        url: "auth/refresh-token",
        method: "POST",
        body: data,
      }),
    }),
    changePassword: builder.mutation<ChangePasswordResponse, ChangePasswordPayload>({
      query: (data) => ({
        url: "auth/change-password",
        method: "PUT",
        body: data,
      }),
    }),
    healthCheck: builder.query<ApiSuccessResponse<string>, void>({
      query: () => ({
        url: "health",
      }),
    }),
    updateProfile: builder.mutation<ProfileResponse, UpdateProfilePayload>({
      query: (data) => ({
        url: "auth/profile",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: [USER_TAG],
    }),
    getUserProfile: builder.query<ProfileDataInterface, void>({
      query: () => ({
        url: "auth/profile",
      }),
      providesTags: [USER_TAG],
      transformResponse: (response: ProfileResponse) => response.data,
    }),
  }),
});

export const {
  useRegisterUserMutation,
  useLoginMutation,
  useLogoutMutation,
  useRefreshTokenMutation,
  useChangePasswordMutation,
  useHealthCheckQuery,
  useUpdateProfileMutation,
  useGetUserProfileQuery,
} = authApi;
