export interface ChallengesHistoryTableInterface {
  name: string;
  challengeType: "Starter" | "Pro" | "Elite" | "Platinum" | "Diamond";
  transactionID: string;
  joined: string;
  challengesBought: number;
  action: boolean;
  uuid: string;
  userName?: string;
  status?: ChallengeApprovalStatus;
}

export const challengesHistoryState = {
  Pending: "Pending",
  Approved: "Approved",
  Rejected: "Rejected",
} as const;

export type ChallengeApprovalStatus =
  (typeof challengesHistoryState)[keyof typeof challengesHistoryState];

export type ChallengesHistoryByStatus = Record<
  ChallengeApprovalStatus,
  ChallengesHistoryTableInterface[]
>;
