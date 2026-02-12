export const WITHDRAWAL_STATUS_ORDER = ["Pending", "Approved", "Rejected"] as const;

export type WithdrawalStatus = (typeof WITHDRAWAL_STATUS_ORDER)[number];

export type WithdrawalHistoryRow = {
  id: string;
  name: string;
  requestedAmount: number;
  status: WithdrawalStatus;
  requestedAt?: string | null;
  processedAt?: string | null;
  paymentMethod?: string | null;
  transactionId?: string | null;
  currency?: string | null;
};

export type WithdrawalHistoryByStatus = Record<WithdrawalStatus, WithdrawalHistoryRow[]>;

