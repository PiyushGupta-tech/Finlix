export interface TradeHistoryInterface {
  tradeType: "futures" | "market" | "options";
  name: string;
  boughtAt: Date;
  soldAt: Date;
  profit: boolean;
  earnedAmount: number;
}

export interface ChallengesInterface {
  name: string;
  uuid?: string | number;
}

export const TradeHistoryData: TradeHistoryInterface[] = [
  {
    tradeType: "futures",
    name: "Adani",
    boughtAt: new Date(),
    soldAt: new Date(),
    profit: false,
    earnedAmount: 121,
  },
  {
    tradeType: "market",
    name: "Random",
    boughtAt: new Date(),
    soldAt: new Date(),
    profit: true,
    earnedAmount: 35,
  },
  {
    tradeType: "options",
    name: "Random Two",
    boughtAt: new Date(),
    soldAt: new Date(),
    profit: true,
    earnedAmount: 73,
  },
];

export const ChallengeData: ChallengesInterface[] = [
  { name: "Challenge - 1", uuid:"1" },
  { name: "Challenge - 2", uuid:"1" },
  { name: "Challenge - 3", uuid:"1" },
  { name: "Challenge - 4", uuid:"1" },
  { name: "Challenge - 5", uuid:"1" },
];
