import { AppError } from "../middleware";
import { IHolding } from "../models";
import mongoose from "mongoose";

export type MarketType = "Equity" | "Futures" | "Options";
export type ExecutionType = "BNSL" | "SNBL";

// ==================== Cost Calculation Functions ====================

/**
 * Calculate cost for Equity buy orders
 */
export function calculateEquityCost(
  price: number,
  quantity: number,
  executionType: ExecutionType
): number {
  // Equity: price * quantity + 15 (fee)
  return price * quantity + 15;
}

/**
 * Calculate cost for Options buy orders
 */
export function calculateOptionsCost(
  price: number,
  quantity: number,
  lotSize: number,
  executionType: ExecutionType,
  stockPrice?: number
): number {
  if (executionType === "BNSL") {
    // BNSL: (price * quantity * lotSize) + 15
    return price * quantity * lotSize + 15;
  } else {
    // SNBL: ((stockPrice * quantity * lotSize) * 0.3 + 15)
    if (!stockPrice) {
      throw new AppError("stockPrice is required for SNBL Options orders", 400);
    }
    return stockPrice * quantity * lotSize * 0.3 + 15;
  }
}

/**
 * Calculate cost for Futures buy orders
 */
export function calculateFuturesCost(
  price: number,
  quantity: number,
  lotSize: number,
  executionType: ExecutionType
): number {
  if (executionType === "BNSL") {
    // BNSL: (price * lotSize * quantity) * 0.3 + 15
    return price * lotSize * quantity * 0.3 + 15;
  } else {
    // SNBL: (price * lotSize * quantity) * 0.3 + 15
    return price * lotSize * quantity * 0.3 + 15;
  }
}

// ==================== Proceeds Calculation Functions ====================

/**
 * Calculate proceeds for Equity sell orders
 */
export function calculateEquityProceeds(
  price: number,
  quantity: number,
  executionType: ExecutionType,
  holding: IHolding,
  currentPrice?: number
): number {
  {
    if (executionType === "BNSL") {
      return (
        holding.boughtAtPrice * quantity +
        (price - holding.boughtAtPrice) * quantity -
        15
      );
    } else {
      return (
        holding.boughtAtPrice * quantity +
        (holding.boughtAtPrice - price) * quantity -
        15
      );
    }
  }
}

/**
 * Calculate proceeds for Options sell orders
 */
export function calculateOptionsProceeds(
  price: number,
  quantity: number,
  executionType: ExecutionType,
  holding: IHolding,
  currentPrice?: number
): number {
  if (!holding.lotSize) {
    throw new AppError(
      "lotSize is required in holding for Options sell order",
      400
    );
  }

  if (executionType === "SNBL") {
    // For Options SNBL: ((stockPrice * quantity * lotSize) * 0.3) + ((currentPrice - soldAtPrice) * quantity * lotSize) - 15
    if (!currentPrice || currentPrice <= 0) {
      throw new AppError(
        "currentPrice is required and must be positive for Options SNBL sell order",
        400
      );
    }
    if (!holding.stockPrice) {
      throw new AppError(
        "stockPrice is required in holding for Options SNBL sell order",
        400
      );
    }
    const stockPrice = holding.stockPrice;
    const lotSize = holding.lotSize;
    const soldAtPrice = price;
    return (
      stockPrice * quantity * lotSize * 0.3 +
      (currentPrice - soldAtPrice) * quantity * lotSize -
      15
    );
  } else {
    // Options BNSL: (price * quantity * lotSize) - 15
    return price * quantity * holding.lotSize - 15;
  }
}

/**
 * Calculate proceeds for Futures sell orders
 */
export function calculateFuturesProceeds(
  price: number,
  quantity: number,
  executionType: ExecutionType,
  holding: IHolding
): number {
  if (!holding.lotSize) {
    throw new AppError(
      "lotSize is required in holding for Futures sell order",
      400
    );
  }

  if (executionType === "BNSL") {
    // Futures BNSL: ((boughtAtPrice * quantity * lotSize * 0.3) + ((price - boughtAtPrice) * quantity * lotSize)) - 15
    return (
      holding.boughtAtPrice * quantity * holding.lotSize * 0.3 +
      (price - holding.boughtAtPrice) * quantity * holding.lotSize -
      15
    );
  } else {
    // Futures SNBL: ((boughtAtPrice * quantity * lotSize * 0.3) + ((boughtAtPrice - price) * quantity * lotSize)) - 15
    return (
      holding.boughtAtPrice * quantity * holding.lotSize * 0.3 +
      (holding.boughtAtPrice - price) * quantity * holding.lotSize -
      15
    );
  }
}

// ==================== Profit Loss Calculation Functions ====================

/**
 * Calculate profit/loss for Equity orders (for limit/target/stopLoss orders)
 */
export function calculateEquityProfitLoss(
  executionPrice: number,
  entryPrice: number,
  quantity: number
): number {
  // Subtract 30 (15 for buy fee + 15 for sell fee)
  return (executionPrice - entryPrice) * quantity - 30;
}

/**
 * Calculate profit/loss for Options orders (for limit/target/stopLoss orders)
 */
export function calculateOptionsProfitLoss(
  executionPrice: number,
  entryPrice: number,
  quantity: number,
  lotSize: number
): number {
  // Subtract 30 (15 for buy fee + 15 for sell fee)
  return (executionPrice - entryPrice) * quantity * lotSize - 30;
}

/**
 * Calculate profit/loss for Futures orders (for limit/target/stopLoss orders)
 */
export function calculateFuturesProfitLoss(
  executionPrice: number,
  entryPrice: number,
  quantity: number,
  lotSize: number
): number {
  // Subtract 30 (15 for buy fee + 15 for sell fee)
  return (executionPrice - entryPrice) * quantity * lotSize - 30;
}

// ==================== Holding Average Price Calculation ====================

/**
 * Calculate new average price when adding to existing Equity holding
 */
export function calculateEquityAveragePrice(
  existingAveragePrice: number,
  existingQuantity: number,
  newPrice: number,
  newQuantity: number
): number {
  return (
    (existingAveragePrice * existingQuantity + newPrice * newQuantity) /
    (existingQuantity + newQuantity)
  );
}

/**
 * Calculate new average price when adding to existing Options holding
 */
export function calculateOptionsAveragePrice(
  existingAveragePrice: number,
  existingQuantity: number,
  existingLotSize: number,
  newPrice: number,
  newQuantity: number,
  newLotSize: number
): number {
  return (
    (existingAveragePrice * (existingQuantity * existingLotSize) +
      newPrice * (newQuantity * newLotSize)) /
    ((existingQuantity + newQuantity) * newLotSize)
  );
}

/**
 * Calculate new average price when adding to existing Futures holding
 */
export function calculateFuturesAveragePrice(
  existingAveragePrice: number,
  existingQuantity: number,
  existingLotSize: number,
  newPrice: number,
  newQuantity: number,
  newLotSize: number
): number {
  return (
    (existingAveragePrice * (existingQuantity * existingLotSize) +
      newPrice * (newQuantity * newLotSize)) /
    ((existingQuantity + newQuantity) * newLotSize)
  );
}

// ==================== Watch Entry Total Amount Calculation ====================

/**
 * Calculate watch entry total amount for Equity
 */
export function calculateEquityWatchTotalAmount(
  price: number,
  quantity: number
): number {
  return price * quantity + 15;
}

/**
 * Calculate watch entry total amount for Options
 */
export function calculateOptionsWatchTotalAmount(
  price: number,
  quantity: number,
  lotSize: number
): number {
  return price * quantity * lotSize + 15;
}

/**
 * Calculate watch entry total amount for Futures
 */
export function calculateFuturesWatchTotalAmount(
  price: number,
  quantity: number,
  lotSize: number
): number {
  return price * lotSize * quantity * 0.3 + 15;
}

/**
 * Calculate watch entry total amount for SNBL sell orders (for buy back watch)
 */
export function calculateSNBLSellWatchTotalAmount(
  price: number,
  quantity: number,
  marketType: MarketType,
  lotSize?: number
): number {
  if (marketType === "Options" && lotSize) {
    return price * quantity * lotSize - 15;
  } else if (marketType === "Futures" && lotSize) {
    return price * quantity * lotSize * 0.3 - 15;
  } else {
    return price * quantity - 15;
  }
}

// ==================== Unified Cost Calculation ====================

/**
 * Unified cost calculation function that delegates to market-specific functions
 */
export function calculateCost(
  marketType: MarketType,
  price: number,
  quantity: number,
  executionType: ExecutionType,
  lotSize?: number,
  stockPrice?: number
): number {
  switch (marketType) {
    case "Equity":
      return calculateEquityCost(price, quantity, executionType);
    case "Options":
      if (!lotSize) {
        throw new AppError("lotSize is required for Options orders", 400);
      }
      return calculateOptionsCost(
        price,
        quantity,
        lotSize,
        executionType,
        stockPrice
      );
    case "Futures":
      if (!lotSize) {
        throw new AppError("lotSize is required for Futures orders", 400);
      }
      return calculateFuturesCost(price, quantity, lotSize, executionType);
    default:
      throw new AppError(`Unsupported market type: ${marketType}`, 400);
  }
}

// ==================== Unified Proceeds Calculation ====================

/**
 * Unified proceeds calculation function that delegates to market-specific functions
 */
export function calculateProceeds(
  marketType: MarketType,
  price: number,
  quantity: number,
  executionType: ExecutionType,
  holding: IHolding,
  currentPrice?: number
): number {
  switch (marketType) {
    case "Equity":
      return calculateEquityProceeds(
        price,
        quantity,
        executionType,
        holding,
        currentPrice
      );
    case "Options":
      return calculateOptionsProceeds(
        price,
        quantity,
        executionType,
        holding,
        currentPrice
      );
    case "Futures":
      return calculateFuturesProceeds(price, quantity, executionType, holding);
    default:
      throw new AppError(`Unsupported market type: ${marketType}`, 400);
  }
}

// ==================== Unified Profit Loss Calculation ====================

/**
 * Unified profit/loss calculation function for limit/target/stopLoss orders
 */
export function calculateProfitLoss(
  marketType: MarketType,
  executionPrice: number,
  entryPrice: number,
  quantity: number,
  lotSize?: number
): number {
  switch (marketType) {
    case "Equity":
      return calculateEquityProfitLoss(executionPrice, entryPrice, quantity);
    case "Options":
      if (!lotSize) {
        throw new AppError(
          "lotSize is required for Options profit/loss calculation",
          400
        );
      }
      return calculateOptionsProfitLoss(
        executionPrice,
        entryPrice,
        quantity,
        lotSize
      );
    case "Futures":
      if (!lotSize) {
        throw new AppError(
          "lotSize is required for Futures profit/loss calculation",
          400
        );
      }
      return calculateFuturesProfitLoss(
        executionPrice,
        entryPrice,
        quantity,
        lotSize
      );
    default:
      throw new AppError(`Unsupported market type: ${marketType}`, 400);
  }
}

// ==================== Unified Average Price Calculation ====================

/**
 * Unified average price calculation when adding to existing holding
 */
export function calculateAveragePrice(
  marketType: MarketType,
  existingAveragePrice: number,
  existingQuantity: number,
  newPrice: number,
  newQuantity: number,
  existingLotSize?: number,
  newLotSize?: number
): number {
  switch (marketType) {
    case "Equity":
      return calculateEquityAveragePrice(
        existingAveragePrice,
        existingQuantity,
        newPrice,
        newQuantity
      );
    case "Options":
      if (!existingLotSize || !newLotSize) {
        throw new AppError(
          "lotSize is required for Options average price calculation",
          400
        );
      }
      return calculateOptionsAveragePrice(
        existingAveragePrice,
        existingQuantity,
        existingLotSize,
        newPrice,
        newQuantity,
        newLotSize
      );
    case "Futures":
      if (!existingLotSize || !newLotSize) {
        throw new AppError(
          "lotSize is required for Futures average price calculation",
          400
        );
      }
      return calculateFuturesAveragePrice(
        existingAveragePrice,
        existingQuantity,
        existingLotSize,
        newPrice,
        newQuantity,
        newLotSize
      );
    default:
      throw new AppError(`Unsupported market type: ${marketType}`, 400);
  }
}
