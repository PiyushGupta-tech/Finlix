import { createApi } from "@reduxjs/toolkit/query/react";

import baseQueryInterceptor from "../../baseQueryInterceptor";
import {
  type WithdrawalHistoryByStatus,
  type WithdrawalHistoryRow,
  WITHDRAWAL_STATUS_ORDER,
} from "@/types/withdrawals";

type WithdrawalHistoryResponse = {
  success?: boolean;
  data?: Partial<Record<string, WithdrawalHistoryRawEntry[]>>;
};

type WithdrawalHistoryRawEntry = {
  uuid?: string;
  id?: string;
  userName?: string;
  name?: string;
  fullName?: string;
  requestedAmount?: number;
  amountRequested?: number;
  amount?: number;
  currency?: string;
  status?: string;
  requestedAt?: string;
  createdAt?: string;
  initiatedAt?: string;
  processedAt?: string | null;
  updatedAt?: string | null;
  completedAt?: string | null;
  paymentMethod?: string | null;
  payoutMethod?: string | null;
  payoutChannel?: string | null;
  bankName?: string | null;
  transactionReference?: string | null;
  transactionId?: string | null;
};

type StatusLookup = Record<
  string,
  WithdrawalHistoryRow["status"]
>;

const STATUS_LOOKUP: StatusLookup = {
  pending: "Pending",
  pendingapproval: "Pending",
  awaiting: "Pending",
  awaitingapproval: "Pending",
  approved: "Approved",
  completed: "Approved",
  settled: "Approved",
  processed: "Approved",
  rejected: "Rejected",
  declined: "Rejected",
  failed: "Rejected",
};

const normalizeStatus = (value?: string): WithdrawalHistoryRow["status"] => {
  if (!value) {
    return "Pending";
  }

  const key = value.replace(/\s+/g, "").toLowerCase();
  return STATUS_LOOKUP[key] ?? "Pending";
};

const getPreferredId = (entry: WithdrawalHistoryRawEntry, fallbackIndex: number) =>
  entry.uuid ??
  entry.transactionReference ??
  entry.transactionId ??
  entry.id ??
  entry.userName ??
  `withdrawal-${fallbackIndex}`;

const mapRawEntry = (
  entry: WithdrawalHistoryRawEntry,
  fallbackIndex: number,
  fallbackStatus: WithdrawalHistoryRow["status"],
): WithdrawalHistoryRow => {
  const status = normalizeStatus(entry.status) ?? fallbackStatus;

  const requestedAmount =
    entry.requestedAmount ?? entry.amountRequested ?? entry.amount ?? 0;

  const requestedAt =
    entry.requestedAt ?? entry.initiatedAt ?? entry.createdAt ?? null;

  const processedAt = entry.processedAt ?? entry.updatedAt ?? entry.completedAt ?? null;

  const paymentMethod =
    entry.paymentMethod ?? entry.payoutMethod ?? entry.payoutChannel ?? entry.bankName ?? null;

  return {
    id: getPreferredId(entry, fallbackIndex),
    name: entry.name ?? entry.fullName ?? entry.userName ?? "Unknown User",
    requestedAmount,
    status,
    requestedAt,
    processedAt,
    paymentMethod,
    transactionId: entry.transactionReference ?? entry.transactionId ?? null,
    currency: entry.currency ?? "INR",
  };
};

export const adminWithdrawalHistoryApi = createApi({
  reducerPath: "adminWithdrawalHistory",
  baseQuery: baseQueryInterceptor,
  tagTypes: ["AdminWithdrawalHistory"],
  endpoints: (builder) => ({
    getWithdrawalHistory: builder.query<WithdrawalHistoryByStatus, void>({
      query: () => ({
        url: "/admin/withdrawals/history",
      }),
      transformResponse: (response: WithdrawalHistoryResponse): WithdrawalHistoryByStatus => {
        const normalized: WithdrawalHistoryByStatus = WITHDRAWAL_STATUS_ORDER.reduce(
          (acc, status) => {
            acc[status] = [];
            return acc;
          },
          {} as WithdrawalHistoryByStatus,
        );

        if (!response?.data) {
          return normalized;
        }

        WITHDRAWAL_STATUS_ORDER.forEach((status) => {
          const rawEntries = response.data?.[status.toLowerCase()] ?? response.data?.[status] ?? [];

          if (!Array.isArray(rawEntries)) {
            normalized[status] = [];
            return;
          }

          normalized[status] = rawEntries.map((entry, index) =>
            mapRawEntry(entry ?? {}, index, status),
          );
        });

        return normalized;
      },
      providesTags: () => [{ type: "AdminWithdrawalHistory", id: "LIST" }],
    }),
  }),
});

export const { useGetWithdrawalHistoryQuery } = adminWithdrawalHistoryApi;

