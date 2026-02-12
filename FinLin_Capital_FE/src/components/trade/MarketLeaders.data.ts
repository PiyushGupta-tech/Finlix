export type MarketCategory = "Equity" | "Futures" | "Options";

export interface MarketLeadersInterface {
  symbol: string;
  name: string;
  price: number;
  percentageChange: number;
  market: MarketCategory;
  volume?: string;
  dayRange?: string;
  action?: unknown;
  // F&O specific fields
  expiry?: string; // Expiry date (e.g., "25JAN24")
  strike?: string; // Strike price (for Options)
  lotSize?: string; // Lot size (e.g., "50", "15")
  optionType?: "CE" | "PE"; // Call or Put (for Options)
}
