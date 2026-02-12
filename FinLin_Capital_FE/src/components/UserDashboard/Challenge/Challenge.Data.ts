export interface ChallengesInterfaces {
  active: boolean;
  name: string;
  cardData: ChallengesCardsInterface[];
  phase: "One" | "Two" | "Three";
  uuid: string;
  target: number;
  targetAchieved: number;
  maxLossAllowed: number;
  totalLoss: number;
  maxDailyDrawdown: number;
  drawdownToday: number;
  profitToday?: number; // Today's profit
  totalPL: number;
  totalTrades: number;
  winRate: number;
  currentBalance: number;
  targetRemaining: number;
  tradingHistory: CHALLENGE_TRADING_HISTORY_INTERFACE[];
  createdAt?: string | Date; // For sorting challenges by purchase order
}

export const CHALLENGES_CARDS_KEYS = {
  totalPL: "totalPL",
  totalTrades: "totalTrades",
  winRate: "winRate",
  currentBalance: "currentBalance",
} as const;
interface ChallengesCardsInterface {
  heading: string;
  mainContent: number;
  convertToLocale?: boolean;
  percentage?: boolean;
  identifier: keyof typeof CHALLENGES_CARDS_KEYS;
}

export const CHALLENGES_CARDS_DATA: ChallengesCardsInterface[] = [
  {
    heading: "currentBalance",
    mainContent: 499000,
    convertToLocale: true,
    identifier: CHALLENGES_CARDS_KEYS.currentBalance,
  },
  {
    heading: "Total P/L",
    mainContent: 177000,
    convertToLocale: true,
    identifier: CHALLENGES_CARDS_KEYS.totalPL,
  },
  {
    heading: "Total Trades",
    mainContent: 3,
    identifier: CHALLENGES_CARDS_KEYS.totalTrades,
  },
  {
    heading: "Win Rate",
    mainContent: 0.5,
    percentage: true,
    identifier: CHALLENGES_CARDS_KEYS.winRate,
  },
];

export interface CHALLENGE_TRADING_HISTORY_INTERFACE {
  stockSymbol: string; // Added to match API response
  stockName: string; // Added to match API response
  name: string; // Required for GenericTable compatibility
  boughtOn: Date | string; // Can be Date or ISO string
  soldOn: Date | string | null; // Can be Date, ISO string, or null
  totalPL: number;
  totalPLPercentage: number;
  marketType: "Futures" | "Options" | "Equity";
}

export const CHALLENGE_TRADING_HISTORY_DATA: CHALLENGE_TRADING_HISTORY_INTERFACE[] =
  [
    {
      stockSymbol: "ADANIPORTS",
      stockName: "Adani Ports",
      name: "Adani Ports",
      boughtOn: new Date(),
      soldOn: new Date(),
      totalPL: 15000,
      totalPLPercentage: 5,
      marketType: "Equity",
    },
  ];
     
