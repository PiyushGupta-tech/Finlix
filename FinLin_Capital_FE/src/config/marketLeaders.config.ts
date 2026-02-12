/**
 * ⚠️ MARKET LEADERS CONFIGURATION ⚠️
 *
 * This defines which stocks/contracts appear in Recommended Stocks section.
 * The system will fetch live prices from Angel One WebSocket for these tokens.
 *
 * Updated with real F&O tokens from Scrip Master!
 */

export interface MarketLeaderConfig {
  token: string;
  symbol: string;
  name: string;
  exchange: "NSE" | "BSE" | "NFO" | "BFO";
  marketType: "Equity" | "Futures" | "Options";
  expiry?: string;
  strike?: string;
  lotsize?: string;
}

/**
 * STATIC Recommended Stocks Configuration
 * These will be loaded immediately on page load
 *
 * NOTE: F&O contracts have hardcoded tokens - update monthly as contracts expire!
 * Or fetch dynamically using src/utils/fetchFOTokens.ts
 */
export const MARKET_LEADER_STOCKS: readonly MarketLeaderConfig[] = [
  // ========== EQUITY (NSE) ==========
  {
    token: "2885",
    symbol: "RELIANCE-EQ",
    name: "Reliance",
    exchange: "NSE",
    marketType: "Equity",
  },
  {
    token: "1333",
    symbol: "HDFCBANK",
    name: "HDFC Bank Ltd",
    exchange: "NSE",
    marketType: "Equity",
  },
  {
    token: "11536",
    symbol: "TCS",
    name: "Tata Consultancy Services Ltd",
    exchange: "NSE",
    marketType: "Equity",
  },
  {
    token: "4963",
    symbol: "BHARTIARTL",
    name: "Bharti Airtel Ltd",
    exchange: "NSE",
    marketType: "Equity",
  },

  // ========== FUTURES (NFO) ==========
  // Index Futures - These need to be updated monthly!
  {
    token: "100081",
    symbol: "HINDUNILVR24FEB262080CE",
    name: "HINDUNILVR",
    exchange: "NFO",
    marketType: "Futures",
    lotsize: "50",
  },
  {
    token: "26037", // BANKNIFTY current month - UPDATE THIS TOKEN MONTHLY
    symbol: "BANKNIFTY",
    name: "Bank Nifty Index Futures",
    exchange: "NFO",
    marketType: "Futures",
    lotsize: "15",
  },

  // Stock Futures - These also expire monthly!
  {
    token: "26000", // RELIANCE futures - UPDATE THIS TOKEN MONTHLY
    symbol: "RELIANCE",
    name: "Reliance Futures",
    exchange: "NFO",
    marketType: "Futures",
    lotsize: "250",
  },
  {
    token: "11536", // TCS futures - UPDATE THIS TOKEN MONTHLY
    symbol: "TCS",
    name: "TCS Futures",
    exchange: "NFO",
    marketType: "Futures",
    lotsize: "150",
  },

  // ========== OPTIONS (NFO) ==========
  // These tokens expire weekly/monthly - HIGH maintenance!
  // Showing index options as examples
  {
    token: "43459", // NIFTY CE - UPDATE THIS TOKEN WEEKLY/MONTHLY
    symbol: "NIFTY",
    name: "Nifty Call Options",
    exchange: "NFO",
    marketType: "Options",
    lotsize: "50",
  },
  {
    token: "43460", // NIFTY PE - UPDATE THIS TOKEN WEEKLY/MONTHLY
    symbol: "NIFTY",
    name: "Nifty Put Options",
    exchange: "NFO",
    marketType: "Options",
    lotsize: "50",
  },
  {
    token: "41815", // BANKNIFTY CE - UPDATE THIS TOKEN WEEKLY/MONTHLY
    symbol: "BANKNIFTY",
    name: "Bank Nifty Call Options",
    exchange: "NFO",
    marketType: "Options",
    lotsize: "15",
  },
  {
    token: "41816", // BANKNIFTY PE - UPDATE THIS TOKEN WEEKLY/MONTHLY
    symbol: "BANKNIFTY",
    name: "Bank Nifty Put Options",
    exchange: "NFO",
    marketType: "Options",
    lotsize: "15",
  },
] as const;

/**
 * Get market leaders by market type
 */
export function getMarketLeadersByType(
  marketType: "Equity" | "Futures" | "Options"
): readonly MarketLeaderConfig[] {
  return MARKET_LEADER_STOCKS.filter(
    (stock) => stock.marketType === marketType
  );
}

/**
 * Create a token-to-info mapping for fast lookups
 */
export const TOKEN_TO_SYMBOL_MAP: Record<
  string,
  Omit<MarketLeaderConfig, "token">
> = MARKET_LEADER_STOCKS.reduce((acc, stock) => {
  acc[stock.token] = {
    symbol: stock.symbol,
    name: stock.name,
    exchange: stock.exchange,
    marketType: stock.marketType,
    expiry: stock.expiry,
    strike: stock.strike,
    lotsize: stock.lotsize,
  };
  return acc;
}, {} as Record<string, Omit<MarketLeaderConfig, "token">>);
