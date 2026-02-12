interface USER_DASHBOARD_CARDS_KEYS_INTERFACE {
  activeChallenges: string;
  totalPL: string;
  totalTrades: string;
  totalPLPercentage: string
}

export const USER_DASHBOARD_CARDS_KEYS: USER_DASHBOARD_CARDS_KEYS_INTERFACE = {
  activeChallenges: "activeChallenges",
  totalPL: "totalPL",
  totalTrades: "totalTrades",
  totalPLPercentage: "totalPLPercentage"
} as const;

type CARDS_DATA = {
  mainContent: string;
  mainTitle: string;
  subText: string;
  identifier: keyof typeof USER_DASHBOARD_CARDS_KEYS;
};

export const cardsDataForTrade: CARDS_DATA[] = [
  {
    mainTitle: "Active Challenges",
    mainContent: "7",
    subText: "Total challenges you've participated in",
    identifier: "activeChallenges",
  },
  {
    mainTitle: "Total P/L",
    mainContent: "₹ 75,000 (5.35%)",
    subText: "Total profit or loss throughout",
    identifier: "totalPL",
  },
  {
    mainTitle: "Total Trades",
    mainContent: "57",
    subText: "Total trades executed",
    identifier: "totalTrades",
  },
];
