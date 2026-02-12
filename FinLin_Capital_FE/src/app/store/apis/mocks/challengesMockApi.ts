import { createApi } from "@reduxjs/toolkit/query/react";
import { mockBaseQuery } from "../../mockBaseQuery";

export const challengesMockApi = createApi({
  reducerPath: "challengesMock",
  baseQuery: mockBaseQuery,
  endpoints: (builder) => ({
    getChallengesMockData: builder.query<unknown, void>({
      query: () => ({
        url: "/user/challenges/trading_history/1",
      }),
    }),
  }),
});

export const { useGetChallengesMockDataQuery } = challengesMockApi;
