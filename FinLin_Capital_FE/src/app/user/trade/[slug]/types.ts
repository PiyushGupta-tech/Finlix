import type { TradeState } from "@/app/store/slices/user/tradeSlice";
import type { MarketLeadersInterface } from "@/components/trade/MarketLeaders.data";
import type { HoldingRow } from "@/components/trade/MyHoldings";

export type MarketInstrument = MarketLeadersInterface & {
  volume: string;
  dayRange: string;
};

export type OrderHistoryRow = {
  id: string;
  time: string;
  symbol: string;
  quantity: number;
  side: "Buy" | "Sell";
  tradeType: TradeState["tradeType"];
  marketType: TradeState["marketType"];
  executionPrice: number;
  boughtAtPrice?: number; // Price at which the stock was bought (for trading history from backend)
  soldAtPrice?: number; // Price at which the stock was sold
  totalValue: number;
  profitLoss?: number; // Profit/Loss amount
  /**
   * Total P/L value returned directly from the backend for this trade.
   * When present, this should be displayed as-is in the Execution History table.
   */
  totalPLFromBackend?: number;
  executionType?: "BNSL" | "SNBL"; // Execution type: Buy Now Sell Later or Sell Now Buy Later
  lotSize?: number; // Lot size for Futures and Options
  isQuick?: boolean; // Whether this is a quick sell (true) or buy (false)
};

export type RecordOrderPayload = {
  symbol: string;
  quantity: number;
  tradeType: TradeState["tradeType"];
  marketType: TradeState["marketType"];
  executionPrice: number;
  side: "Buy" | "Sell";
  executionType?: "BNSL" | "SNBL"; // Execution type: Buy Now Sell Later or Sell Now Buy Later
};

export type SellTarget =
  | { kind: "leader"; instrument: MarketLeadersInterface }
  | { kind: "holding"; holding: HoldingRow };


