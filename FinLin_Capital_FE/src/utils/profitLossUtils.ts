/**
 * Calculate profit/loss based on execution type and market type
 * 
 * Formulas:
 * 1. Equity & BNSL: (currentPrice - boughtAtPrice) * quantity
 * 2. Equity & SNBL: (soldAtPrice - currentPrice) * quantity
 * 3. Futures & BNSL: (currentPrice - boughtAtPrice) * lotSize * quantity
 * 4. Futures & SNBL: (soldAtPrice - currentPrice) * lotSize * quantity
 * 5. Options & BNSL: (currentPrice - boughtAtPrice) * lotSize * quantity
 * 6. Options & SNBL: (soldAtPrice - currentPrice) * lotSize * quantity
 */

export interface CalculateProfitLossParams {
  executionType: "BNSL" | "SNBL";
  marketType: "Equity" | "Futures" | "Options";
  currentPrice: number; // Current/sell price for BNSL, current/buy price for SNBL
  boughtAtPrice?: number; // Entry buy price (for BNSL)
  soldAtPrice?: number; // Entry sell price (for SNBL)
  quantity: number;
  lotSize?: number; // Required for Futures and Options
}

/**
 * Calculate profit/loss based on execution type and market type
 */
export function calculateProfitLoss(params: CalculateProfitLossParams): number {
  const {
    executionType,
    marketType,
    currentPrice,
    boughtAtPrice = 0,
    soldAtPrice = 0,
    quantity,
    lotSize = 1,
  } = params;

  // Determine multiplier based on market type
  const isFuturesOrOptions = marketType === "Futures" || marketType === "Options";
  const multiplier = isFuturesOrOptions ? lotSize * quantity : quantity;

  if (executionType === "BNSL") {
    // BNSL: (currentPrice - boughtAtPrice) * multiplier
    if (boughtAtPrice <= 0 || currentPrice <= 0) {
      return 0;
    }
    return (currentPrice - boughtAtPrice) * multiplier;
  } else {
    // SNBL: (soldAtPrice - currentPrice) * multiplier
    if (soldAtPrice <= 0 || currentPrice <= 0) {
      return 0;
    }
    return (soldAtPrice - currentPrice) * multiplier;
  }
}






