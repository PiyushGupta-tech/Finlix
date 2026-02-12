// store/api.ts
import { createApi } from '@reduxjs/toolkit/query/react';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: async () => {
    return {
      data: {
        name: 'Static User',
        email: 'static@example.com',
        role: 'user',
      },
    };
  },
  endpoints: (builder) => ({
    getUser: builder.query<{ name: string; email: string; role: string }, void>({
      query: () => '', // No URL needed, since we're mocking
    }),
  }),
});

export const { useGetUserQuery } = api;
