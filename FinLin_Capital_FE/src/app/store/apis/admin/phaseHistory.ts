import { createApi } from "@reduxjs/toolkit/query/react";

import type { PhaseHistoryCollection, PhaseHistoryTableInterface } from "@/components/PhaseHistory/PhaseHistoryTable.data";

import baseQueryInterceptor from "../../baseQueryInterceptor";

type PhaseHistoryApiResponse =
  | {
      success: boolean;
      data: unknown;
    }
  | undefined;

const PHASE_KEYS = ["phaseOne", "phaseTwo", "phaseThree"] as const;
// PHASE_KEYS is used as a type via typeof, so it's intentionally kept
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type _PhaseKeysType = typeof PHASE_KEYS;

type PhaseKey = (typeof PHASE_KEYS)[number];

// Export PHASE_KEYS for use in other files if needed
export { PHASE_KEYS };

type PhaseHistoryData = Record<PhaseKey, PhaseHistoryTableInterface[]>;

const toBoolean = (value: unknown) => {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    return value.toLowerCase() === "true" || value.toLowerCase() === "active";
  }
  if (typeof value === "number") {
    return value === 1;
  }
  return false;
};

const toNumber = (value: unknown) => {
  if (typeof value === "number" && !Number.isNaN(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return 0;
};

const toString = (value: unknown) => {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return value.toString();
  }
  if (typeof value === "object" && value !== null) {
    if ("name" in value && typeof (value as { name: unknown }).name === "string") {
      return (value as { name: string }).name;
    }
  }
  return "Unknown";
};

const mapPhaseHistoryItem = (item: unknown): PhaseHistoryTableInterface => {
  if (typeof item !== "object" || item === null) {
    return {
      name: "Unknown",
      activeChallenges: 0,
      isActive: false,
      totalTradesExecuted: 0,
    };
  }

  const candidate = item as Record<string, unknown>;

  const nameCandidate =
    candidate.name ??
    candidate.userName ??
    candidate.fullName ??
    candidate.displayName ??
    candidate.playerName;

  const activeChallengesCandidate =
    candidate.activeChallenges ??
    candidate.active_challenges ??
    candidate.active ??
    candidate.activeCount ??
    candidate.activeChallengesCount;

  const isActiveCandidate =
    candidate.isActive ??
    candidate.active ??
    candidate.status ??
    candidate.is_active ??
    candidate.currentStatus;

  const totalTradesCandidate =
    candidate.totalTradesExecuted ??
    candidate.totalTrades ??
    candidate.total_trades ??
    candidate.tradesExecuted ??
    candidate.trades;

  return {
    name: toString(nameCandidate),
    activeChallenges: toNumber(activeChallengesCandidate),
    isActive: toBoolean(isActiveCandidate),
    totalTradesExecuted: toNumber(totalTradesCandidate),
  };
};

const resolvePhaseKey = (rawKey: string): PhaseKey => {
  const normalized = rawKey.toLowerCase();
  const sanitized = normalized.replace(/[\s_-]/g, "");

  if (sanitized.includes("two") || sanitized.includes("phase2") || sanitized.includes("phase02")) {
    return "phaseTwo";
  }

  if (
    sanitized.includes("three") ||
    sanitized.includes("phase3") ||
    sanitized.includes("phase03")
  ) {
    return "phaseThree";
  }

  return "phaseOne";
};

const ensurePhaseHistoryStructure = (data: unknown): PhaseHistoryData => {
  const base: PhaseHistoryData = {
    phaseOne: [],
    phaseTwo: [],
    phaseThree: [],
  };

  if (Array.isArray(data)) {
    data.forEach((phaseEntry) => {
      if (typeof phaseEntry !== "object" || phaseEntry === null) {
        return;
      }
      const entry = phaseEntry as Record<string, unknown>;
      const keyCandidate = (entry.phase ??
        entry.phaseName ??
        entry.phaseKey ??
        entry.phase_id ??
        entry.phase_number ??
        entry.name ??
        "") as string;

      const targetKey = resolvePhaseKey(keyCandidate);

      const usersCandidate =
        entry.users ??
        entry.data ??
        entry.history ??
        entry.entries ??
        entry.list ??
        entry.items ??
        [];

      if (Array.isArray(usersCandidate)) {
        base[targetKey as PhaseKey] = usersCandidate.map(mapPhaseHistoryItem);
      }
    });
    return base;
  }

  if (typeof data === "object" && data !== null) {
    const record = data as Record<string, unknown>;

    Object.entries(record).forEach(([rawKey, rawValue]) => {
      const phaseKey = resolvePhaseKey(rawKey);
      const value = rawValue;

      if (Array.isArray(value)) {
        base[phaseKey] = value.map(mapPhaseHistoryItem);
      } else if (
        typeof value === "object" &&
        value !== null &&
        "users" in (value as Record<string, unknown>)
      ) {
        const users = (value as Record<string, unknown>).users;
        if (Array.isArray(users)) {
          base[phaseKey] = users.map(mapPhaseHistoryItem);
        }
      }
    });

    return base;
  }

  return base;
};

export const adminPhaseHistoryApis = createApi({
  reducerPath: "adminPhaseHistory",
  baseQuery: baseQueryInterceptor,
  endpoints: (builder) => ({
    getPhaseHistory: builder.query<PhaseHistoryCollection, void>({
      query: () => ({
        url: "admin/users/phases",
      }),
      transformResponse: (response: PhaseHistoryApiResponse) => {
        const payload = response?.data;
        return ensurePhaseHistoryStructure(payload);
      },
    }),
  }),
});

export const { useGetPhaseHistoryQuery } = adminPhaseHistoryApis;

