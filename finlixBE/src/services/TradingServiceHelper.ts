import { AppError } from "../middleware";
import { ChallengeParticipation, Holding, Trade, IChallengeParticipation, StockToWatchForLimit, StockToWatchForTargetStopLoss } from "../models";
import { addWatchEntry } from "./stockWatchStorage";
import { addWatchEntry as addTargetStopLossWatchEntry } from "./targetStopLossWatchStorage";
import mongoose from "mongoose";
import {
  calculateCost,
  calculateProceeds,
  calculateAveragePrice,
  calculateEquityWatchTotalAmount,
  calculateOptionsWatchTotalAmount,
  calculateFuturesWatchTotalAmount,
  calculateSNBLSellWatchTotalAmount,
  calculateProfitLoss,
  type MarketType,
  type ExecutionType,
} from "./MarketTypeCalculators";

// ==================== Type Definitions ====================

type BaseBuyPayload = {
  price: number;
  target?: number;
  stopLoss?: number;
  token: string | number;
  shouldWatch?: boolean;
  challengeId: mongoose.ObjectId | string;
  userId: mongoose.ObjectId | string;
  quantity: number;
  time?: Date | string;
  stockSymbol: string;
  tradeId?: string | mongoose.ObjectId; // Optional - if provided, updates the specific trade
  boughtAtPrice?: number; // Optional - price at which the stock was bought (for SNBL)
  orderType?: 'Market' | 'Limit'; // Optional - for watch entry creation
  authToken?: string; // Optional - AngelOne access token for WebSocket subscription
  refreshToken?: string; // Optional - AngelOne refresh token
  clientCode?: string; // Optional - AngelOne client code
  feedToken?: string; // Optional - AngelOne feed token
};

type BaseSellPayload = {
  price: number;
  profitLoss?: number; // Optional for SNBL Sell orders - backend will calculate if not provided
  currentPrice?: number; // Optional - required for some order types (BNSL Sell, Options SNBL Sell), not required for Futures SNBL Sell
  quantity: number;
  challengeParticipationId: string | mongoose.ObjectId;
  userId: string;
  symbol?: string; // Optional - can be retrieved from holding using token
  stockSymbol?: string; // Optional - can be retrieved from holding using token
  token: string;
  target?: number;
  stopLoss?: number;
  shouldWatch?: boolean;
  orderType?: 'Market' | 'Limit';
  tradeId?: string | mongoose.ObjectId; // Optional - if provided, updates the specific trade
  soldAtPrice?: number; // Optional - price at which the stock was sold (for BNSL)
};

type EquityBuyPayload = BaseBuyPayload;
type FuturesBuyPayload = BaseBuyPayload & { lotSize: number; expiry?: Date | string; currentPrice?: number }; // Optional - can be retrieved from holding, currentPrice required for SNBL
type OptionsBuyPayload = BaseBuyPayload & { lotSize: number; expiry: Date; stockPrice?: number }; // stockPrice required for SNBL
type EquitySellPayload = BaseSellPayload;
type FuturesSellPayload = BaseSellPayload;
type OptionsSellPayload = BaseSellPayload; // currentPrice is now in BaseSellPayload

// MarketType and ExecutionType are now imported from MarketTypeCalculators

// ==================== Unified Helper Functions ====================

/**
 * Execute buy order (first order for BNSL/SNBL) - Unified for Equity and Futures
 */
export const executeBuyBNSLHelperForEquity = async (
  payload: EquityBuyPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType
): Promise<number> => {
  return executeBuyOrder(payload, userId, session, executionType, "Equity");
};

export const executeFirstBNSLAndSNBLHelperForFutures = async (
  payload: FuturesBuyPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType
): Promise<void> => {
  await executeBuyOrder(payload, userId, session, executionType, "Futures");
};

/**
 * Execute sell order (second order for BNSL/SNBL) - Unified for Equity and Futures
 * This function is used for:
 * 1. BNSL & Buy (first order in BNSL - routes to executeBuyOrder)
 * 2. SNBL & Sell (first order in SNBL - routes to executeSellOrder)
 */
export const executeSellBNSLHelperForEquity = async (
  payload: EquitySellPayload | EquityBuyPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType,
  side?: 'Buy' | 'Sell'
): Promise<number> => {
  // Determine the actual side from payload or parameter
  const actualSide = side || (payload as any).side || 'Sell';
  
  // BNSL & Buy → use executeBuyOrder
  
    return executeSellOrder(payload as EquitySellPayload, userId, session, executionType, "Equity");
 
};

export const executeSecondBNSLAndSNBLHelperForFutures = async (
  payload: FuturesSellPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType,
): Promise<number> => {
  return executeSellOrder(payload, userId, session, executionType, "Futures");
};

/**
 * Execute buy order for Options
 */
export const executeFirstBNSLAndSNBLHelperForOptions = async (
  payload: OptionsBuyPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType
): Promise<number> => {
  return executeBuyOrder(payload, userId, session, executionType, "Options");
};

/**
 * Execute sell order for Options
 */
export const executeSecondBNSLAndSNBLHelperForOptions = async (
  payload: OptionsSellPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType
): Promise<number> => {
  // Validate userId at entry point
  if (!userId || typeof userId !== 'string') {
    throw new AppError(`Invalid userId: must be a string. Received: ${typeof userId}`, 400);
  }
  const userIdStr = userId.trim();
  if (!userIdStr || userIdStr.length !== 24 || !mongoose.Types.ObjectId.isValid(userIdStr)) {
    throw new AppError(`Invalid userId format: "${userIdStr}". Must be a valid 24-character hex string.`, 400);
  }
  
  // Validate challengeParticipationId in payload
  if (!payload.challengeParticipationId) {
    throw new AppError("challengeParticipationId is required in payload", 400);
  }
  const challengeParticipationIdStr = String(payload.challengeParticipationId).trim();
  if (!challengeParticipationIdStr || challengeParticipationIdStr.length !== 24 || !mongoose.Types.ObjectId.isValid(challengeParticipationIdStr)) {
    throw new AppError(`Invalid challengeParticipationId format: "${challengeParticipationIdStr}". Must be a valid 24-character hex string.`, 400);
  }
  
  return executeSellOrder(payload, userIdStr, session, executionType, "Options");
};

// ==================== Core Implementation Functions ====================

/**
 * Unified buy order execution
 */
export async function executeBuyOrder(
  payload: EquityBuyPayload | FuturesBuyPayload | OptionsBuyPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType,
  marketType: MarketType
): Promise<number> {
  const { price, token, challengeId, userId: payloadUserId, quantity, stockSymbol } = payload;
  const lotSize = "lotSize" in payload ? payload.lotSize : undefined;
  const expiry = "expiry" in payload ? payload.expiry : undefined;
  const stockPrice = "stockPrice" in payload ? payload.stockPrice : undefined;
  const currentPrice = "currentPrice" in payload ? payload.currentPrice : undefined;
  const payloadTradeId = "tradeId" in payload ? payload.tradeId : undefined;
  const boughtAtPrice = "boughtAtPrice" in payload ? payload.boughtAtPrice : undefined;
  const authToken = payload.authToken;
  const refreshToken = payload.refreshToken;
  const clientCode = payload.clientCode;
  const feedToken = payload.feedToken;

  // Validate user
  if (String(payloadUserId) !== userId) {
    throw new AppError("User ID mismatch", 400);
  }

  if (!stockSymbol) {
    throw new AppError("stockSymbol is required", 400);
  }

  const symbol = stockSymbol.trim().toUpperCase();

  // Find participation
  const participation = await ChallengeParticipation.findOne({
    _id: new mongoose.Types.ObjectId(String(challengeId)),
    userId: new mongoose.Types.ObjectId(userId),
    status: "active",
  })
    .session(session)
    .populate("challengeId");

  if (!participation) {
    throw new AppError("Active challenge participation not found", 404);
  }

  // For Options and Futures SNBL Buy orders, we need to retrieve stockPrice and expiry from existing holding
  // Find existing holding first to get stockPrice and expiry for SNBL Options/Futures
  let stockPriceFromHolding: number | undefined = undefined;
  let expiryFromHolding: Date | undefined = undefined;
  if ((marketType === "Options" || marketType === "Futures") && executionType === "SNBL") {
    const existingHolding = await Holding.findOne({
      challengeParticipationId: participation._id,
      userId: new mongoose.Types.ObjectId(userId),
      symbol,
      marketType,
      orderType: "market",
      executionType: "SNBL",
    }).session(session);
    
    if (existingHolding) {
      if (existingHolding.stockPrice) {
        stockPriceFromHolding = existingHolding.stockPrice;
      }
      if (existingHolding.expiry) {
        expiryFromHolding = existingHolding.expiry;
      }
    }
  }

  // Calculate cost based on market type and execution type using modular functions
  // For SNBL Options, use stockPrice from holding if available, otherwise from payload
  const effectiveStockPrice = (marketType === "Options" && executionType === "SNBL" && stockPriceFromHolding) 
    ? stockPriceFromHolding 
    : stockPrice;
  
  const cost = calculateCost(
    marketType,
    price,
    quantity,
    executionType,
    lotSize,
    effectiveStockPrice
  );

  if (participation.cashBalance < cost) {
    throw new AppError("Insufficient balance to execute buy order", 400);
  }

  // Update participation
  participation.cashBalance -= cost;
  participation.currentBalance -= cost;
  await participation.save({ session });

  // Find or create holding
  // Note: When limit orders are executed, they create holdings with orderType: "market"
  // So we check for both "market" and "limit" to handle all cases
  const holding = await Holding.findOne({
    challengeParticipationId: participation._id,
    userId: new mongoose.Types.ObjectId(userId),
    symbol,
    marketType,
    executionType,
    // Check for both market and limit order types
    $or: [
      { orderType: "market" },
      { orderType: "limit" },
      { orderType: { $exists: false } }, // Handle legacy holdings without orderType
    ],
  }).session(session);

  let holdingId: mongoose.Types.ObjectId | undefined = undefined;
  let holdingTradeIdBeforeUpdate: mongoose.Types.ObjectId | undefined = undefined;
  let holdingWasDeleted = false;

  if (!holding) {
    // Create new holding
    const holdingData: any = {
      userId: new mongoose.Types.ObjectId(userId),
      challengeParticipationId: participation._id,
      symbol,
      token: token ? String(token) : undefined,
      marketType,
      orderType: "market",
      quantity,
      averagePrice: price,
      boughtAtPrice: price,
      lastUpdated: new Date(),
      isQuick: executionType === "SNBL",
      executionType,
    };

    if (executionType === "SNBL") {
      holdingData.soldAtPrice = price;
    }

    if ((marketType === "Futures" || marketType === "Options") && lotSize) {
      holdingData.lotSize = lotSize;
      // For Options and Futures SNBL, use expiry from existing holding if available, otherwise from payload
      // For BNSL, expiry must be provided in payload
      const effectiveExpiry = ((marketType === "Options" || marketType === "Futures") && executionType === "SNBL" && expiryFromHolding) ? expiryFromHolding : expiry;
      if (effectiveExpiry) {
        holdingData.expiry = new Date(effectiveExpiry);
      } else if (marketType === "Futures" || marketType === "Options") {
        // For Futures/Options, expiry is required
        // For SNBL: can be retrieved from holding, for BNSL: must be in payload
        if (executionType === "SNBL") {
          throw new AppError("expiry is required for Futures/Options SNBL orders. Please provide expiry in the payload or ensure a holding exists with expiry.", 400);
        } else {
          throw new AppError("expiry is required for Futures/Options BNSL orders. Please provide expiry in the payload.", 400);
        }
      }
    }

    // For Options (both BNSL and SNBL), store stockPrice
    // For SNBL, use stockPrice from existing holding if available, otherwise from payload
    if (marketType === "Options") {
      const effectiveStockPrice = (executionType === "SNBL" && stockPriceFromHolding) ? stockPriceFromHolding : stockPrice;
      if (effectiveStockPrice) {
        holdingData.stockPrice = effectiveStockPrice;
      }
    }

    const createdHoldings = await Holding.create([holdingData], { session });
    holdingId = createdHoldings[0]._id;
  } else {
    // Store tradeId from holding before potentially deleting it (needed for SNBL square off)
    holdingTradeIdBeforeUpdate = holding.tradeId;
    
    // For SNBL square off: if we're buying back the full quantity, delete the holding
    // For BNSL: update the holding by adding quantity
    if (executionType === "SNBL" && holding.quantity === quantity) {
      // Fully squaring off SNBL - delete the holding
      const holdingQuantityBeforeDelete = holding.quantity;
      await holding.deleteOne({ session });
      holdingId = undefined; // No holding after deletion
      holdingWasDeleted = true;
      console.log("✅ SNBL square off: Deleted holding after fully buying back", {
        symbol,
        quantity,
        holdingQuantity: holdingQuantityBeforeDelete,
      });
    } else if (executionType === "SNBL" && holding.quantity > quantity) {
      // Partially squaring off SNBL - reduce the holding quantity
      holding.quantity -= quantity;
      holding.lastUpdated = new Date();
      await holding.save({ session });
      holdingId = holding._id;
      console.log("✅ SNBL square off: Reduced holding quantity", {
        symbol,
        quantityBought: quantity,
        remainingQuantity: holding.quantity,
      });
    } else {
      // BNSL: Update existing holding by adding quantity
      const newQuantity = holding.quantity + quantity;

      // Calculate new average price using modular function
      holding.averagePrice = calculateAveragePrice(
        marketType,
        holding.averagePrice,
        holding.quantity,
        price,
        quantity,
        holding.lotSize,
        lotSize
      );

      holding.quantity = newQuantity;
      holding.lastUpdated = new Date();
      await holding.save({ session });
      holdingId = holding._id;
    }
  }

  // Handle tradeId - if provided in payload, use it; otherwise use holding.tradeId
  // This ensures we always update the existing trade when squaring off, preventing duplicate entries
  // Note: For SNBL square off, we use the tradeId we stored before potentially deleting the holding
  const tradeIdToUse = payloadTradeId || (holdingWasDeleted ? (holdingTradeIdBeforeUpdate ? holdingTradeIdBeforeUpdate.toString() : null) : (holding && holding.tradeId ? holding.tradeId.toString() : null));
  
  // Get profitLoss from payload if available (for SNBL square off)
  const profitLoss = "profitLoss" in payload ? (payload as any).profitLoss : undefined;
  
  // Debug logging for SNBL square off
  if (executionType === "SNBL") {
    console.log("🔍 SNBL Buy Order - tradeId check:", {
      payloadTradeId,
      holdingTradeId: holding?.tradeId?.toString(),
      tradeIdToUse,
      hasHolding: !!holding,
    });
  }
  
  let createdTradeId: mongoose.Types.ObjectId;
  
  if (tradeIdToUse) {
    const tradeIdStr = typeof tradeIdToUse === 'string' ? tradeIdToUse.trim() : tradeIdToUse.toString();
    if (!mongoose.Types.ObjectId.isValid(tradeIdStr)) {
      throw new AppError(`Invalid tradeId format: "${tradeIdStr}". Must be a valid 24-character hex string.`, 400);
    }
    
    const existingTrade = await Trade.findById(tradeIdStr).session(session);
    if (!existingTrade) {
      throw new AppError(`Trade with id ${tradeIdStr} not found`, 404);
    }
    
    // Verify the trade belongs to the user and participation
    if (existingTrade.userId.toString() !== userId) {
      throw new AppError("Trade does not belong to the user", 403);
    }
    if (existingTrade.challengeParticipationId.toString() !== participation._id.toString()) {
      throw new AppError("Trade does not belong to the challenge participation", 403);
    }
    
    // Debug logging for SNBL square off
    if (executionType === "SNBL") {
      console.log("🔍 SNBL Buy Order - existing trade found:", {
        tradeId: tradeIdStr,
        existingTradeSide: existingTrade.side,
        executionType,
        willUpdate: executionType === "SNBL" && existingTrade.side === "sell",
      });
    }
    
    // For SNBL square off (Buy order closing a Sell trade):
    // - executeBuyOrder is called (so it's a Buy operation)
    // - executionType = "SNBL"
    // - existingTrade.side = "sell" (the first SNBL order)
    // We need to update the existing SELL trade with the Buy (square off) information
    // IMPORTANT: If tradeId is provided in payload, we MUST update the existing trade (user's explicit intent)
    
    // Determine if this is SNBL square off scenario
    const isSNBLSquareOff = executionType === "SNBL" && (payloadTradeId || existingTrade.side === "sell");
    const isBNSLUpdate = executionType === "BNSL" && existingTrade.side === "buy";
    
    if (isSNBLSquareOff) {
      // Update the existing SELL trade with square off information
      existingTrade.exitPrice = price; // Buy price (square off price)
      existingTrade.totalAmount = (existingTrade.totalAmount || 0) + cost;
      if (profitLoss !== undefined && profitLoss !== null) {
        existingTrade.profitLoss = profitLoss;
      }
      existingTrade.closedAt = new Date();
      existingTrade.orderStatus = 'filled';
      // Don't change entryPrice (that's the original sell price)
      // Don't change soldAtPrice (already set from the sell)
      
      // Update lotSize if provided
      if ((marketType === "Options" || marketType === "Futures") && lotSize) {
        existingTrade.lotSize = lotSize;
      }
      
      await existingTrade.save({ session });
      createdTradeId = existingTrade._id;
      
      console.log("✅ SNBL square off: Updated existing SELL trade", {
        tradeId: existingTrade._id.toString(),
        exitPrice: price,
        profitLoss,
        payloadTradeId: !!payloadTradeId,
      });
    } else if (isBNSLUpdate) {
      // For BNSL: updating an existing buy trade (adding to position)
      existingTrade.quantity = existingTrade.quantity + quantity;
      existingTrade.filledQuantity = existingTrade.filledQuantity + quantity;
      // Use boughtAtPrice from payload if provided, otherwise use price
      existingTrade.entryPrice = boughtAtPrice !== undefined && boughtAtPrice !== null ? boughtAtPrice : price;
      existingTrade.totalAmount = (existingTrade.totalAmount || 0) + cost;
      existingTrade.orderStatus = 'filled';
      
      // Update lotSize if provided
      if ((marketType === "Options" || marketType === "Futures") && lotSize) {
        existingTrade.lotSize = lotSize;
      }
      
      await existingTrade.save({ session });
      createdTradeId = existingTrade._id;
    } else if (payloadTradeId) {
      // TradeId was provided but conditions above didn't match
      // User explicitly wants to update this trade, so update it anyway
      if (executionType === "SNBL") {
        existingTrade.exitPrice = price;
        existingTrade.totalAmount = (existingTrade.totalAmount || 0) + cost;
        if (profitLoss !== undefined && profitLoss !== null) {
          existingTrade.profitLoss = profitLoss;
        }
        existingTrade.closedAt = new Date();
        existingTrade.orderStatus = 'filled';
      } else {
        existingTrade.quantity = existingTrade.quantity + quantity;
        existingTrade.filledQuantity = existingTrade.filledQuantity + quantity;
        existingTrade.entryPrice = boughtAtPrice !== undefined && boughtAtPrice !== null ? boughtAtPrice : price;
        existingTrade.totalAmount = (existingTrade.totalAmount || 0) + cost;
        existingTrade.orderStatus = 'filled';
      }
      
      if ((marketType === "Options" || marketType === "Futures") && lotSize) {
        existingTrade.lotSize = lotSize;
      }
      
      await existingTrade.save({ session });
      createdTradeId = existingTrade._id;
      
      console.log("✅ Updated existing trade (tradeId provided in payload)", {
        tradeId: existingTrade._id.toString(),
        executionType,
        existingTradeSide: existingTrade.side,
      });
    } else {
      // Create new trade as fallback
      const side = executionType === "BNSL" ? "buy" : "sell";
      const tradeData: any = {
        challengeParticipationId: participation._id,
        userId: new mongoose.Types.ObjectId(userId),
        symbol,
        marketType,
        side,
        orderType: "market",
        orderStatus: "filled",
        quantity,
        filledQuantity: quantity,
        entryPrice: price,
        totalAmount: cost,
        profitLoss: profitLoss !== undefined ? profitLoss : 0,
        executionType,
        phase: participation.currentPhase,
        openedAt: new Date(),
        tradingDate: new Date(),
        isQuick: executionType === "SNBL",
      };

      tradeData.entryPrice = boughtAtPrice !== undefined && boughtAtPrice !== null ? boughtAtPrice : price;
      if (side === "sell") {
        tradeData.soldAtPrice = price;
      }

      if (marketType === "Options" && executionType === "SNBL" && stockPrice) {
        tradeData.stockPrice = stockPrice;
      }

      if ((marketType === "Options" || marketType === "Futures") && lotSize) {
        tradeData.lotSize = lotSize;
      }

      const createdTrades = await Trade.create([tradeData], { session });
      createdTradeId = createdTrades[0]._id;
      
      console.warn("⚠️ Created new trade (tradeId not found or conditions not met)", {
        executionType,
        existingTradeSide: existingTrade.side,
        payloadTradeId: !!payloadTradeId,
      });
    }
  } else {
    // Create new trade document
    const side = executionType === "BNSL" ? "buy" : "sell";
    const tradeData: any = {
      challengeParticipationId: participation._id,
      userId: new mongoose.Types.ObjectId(userId),
      symbol,
      marketType,
      side,
      orderType: "market",
      orderStatus: "filled",
      quantity,
      filledQuantity: quantity,
      entryPrice: price,
      totalAmount: cost,
      profitLoss: 0, // Buy orders don't have profit/loss yet
      executionType,
      phase: participation.currentPhase,
      openedAt: new Date(),
      tradingDate: new Date(),
      isQuick: executionType === "SNBL",
    };

    // Use boughtAtPrice from payload if provided, otherwise use price for entryPrice
    tradeData.entryPrice = boughtAtPrice !== undefined && boughtAtPrice !== null ? boughtAtPrice : price;
    if (side === "sell") {
      tradeData.soldAtPrice = price;
    }

    // For Options SNBL, include stockPrice if provided
    if (marketType === "Options" && executionType === "SNBL" && stockPrice) {
      tradeData.stockPrice = stockPrice;
    }

    // Include lotSize for Options and Futures
    if ((marketType === "Options" || marketType === "Futures") && lotSize) {
      tradeData.lotSize = lotSize;
    }

    const createdTrades = await Trade.create([tradeData], { session });
    createdTradeId = createdTrades[0]._id;
  }
  
  const finalTradeId = createdTradeId;

  // Update holding with tradeId (for new holdings, update after creation)
  // For limit orders: this will be the original limit order tradeId (passed via payload.tradeId)
  // For market orders: this will be the newly created tradeId
  // This tradeId is crucial for updating exitPrice when the position is later sold
  if (holdingId) {
    const holdingToUpdate = await Holding.findById(holdingId).session(session);
    if (holdingToUpdate) {
      holdingToUpdate.tradeId = finalTradeId;
      await holdingToUpdate.save({ session });
      
      // Log for debugging limit order flow
      if (payloadTradeId) {
        console.log("✅ Stored limit order tradeId in holding:", {
          holdingId: holdingToUpdate._id.toString(),
          tradeId: finalTradeId.toString(),
          isLimitOrder: true,
        });
      }
    }
  }

  // Create watch entry if target, stopLoss, or shouldWatch is provided
  const shouldCreateWatch = (payload.target !== undefined && payload.target !== null && payload.target > 0) ||
                            (payload.stopLoss !== undefined && payload.stopLoss !== null && payload.stopLoss > 0) ||
                            payload.shouldWatch;

  // Determine orderType - for now, we'll use "Market" for watch entries created from Market orders
  // For Limit orders, we'll need to pass orderType in the payload
  const orderTypeForWatch = (payload as any).orderType || "Market";

  // Only include holdingId for Market orders with target or stopLoss
  const holdingIdForWatch = (orderTypeForWatch === "Market" && shouldCreateWatch) ? holdingId : undefined;
  
  // Store tradeId for Market orders with target/stopLoss so we can update exitPrice when conditions are met
  // For limit orders, the tradeId is already stored in the holding, but for market orders we need it in the watch entry
  const tradeIdForWatch = (orderTypeForWatch === "Market" && shouldCreateWatch) ? finalTradeId : undefined;

  if (shouldCreateWatch && token) {
    const watchEntryPrice = price;
    // Calculate watch total amount using modular functions
    const watchTotalAmount = marketType === "Futures" && lotSize
      ? calculateFuturesWatchTotalAmount(price, quantity, lotSize)
      : marketType === "Options" && lotSize
      ? calculateOptionsWatchTotalAmount(price, quantity, lotSize)
      : calculateEquityWatchTotalAmount(price, quantity);

    const watchTarget = payload.target !== undefined && payload.target !== null && payload.target > 0
      ? payload.target
      : 0;
    const watchStopLoss = payload.stopLoss !== undefined && payload.stopLoss !== null && payload.stopLoss > 0
      ? payload.stopLoss
      : 0;
    // limitPrice should be from payload (for limit orders), not target
    // For market orders, limitPrice should be 0 (default)
    const watchLimitPrice = orderTypeForWatch === "Limit" && (payload as any).limitPrice !== undefined && (payload as any).limitPrice !== null && (payload as any).limitPrice > 0
      ? (payload as any).limitPrice
      : 0;

    const dbEntry = await StockToWatchForLimit.create(
      [{
        challengeParticipationId: participation._id,
        userId: userId, // Mongoose will auto-convert string to ObjectId
        marketType,
        stockSymbol: symbol,
        quantity,
        orderType: orderTypeForWatch as "Market" | "Limit",
        side: "Buy" as "Buy" | "Sell",
        entryPrice: watchEntryPrice,
        token: String(token).trim(),
        profitLoss: 0,
        totalAmount: watchTotalAmount,
        limitPrice: watchLimitPrice,
        stopLoss: watchStopLoss,
        target: watchTarget,
        executionType,
        holdingId: holdingIdForWatch, // Add holding reference for Market orders with target/stopLoss
        tradeId: tradeIdForWatch, // Add trade reference for Market orders with target/stopLoss (to update exitPrice)
        authToken: authToken ? String(authToken).trim() : undefined,
        refreshToken: refreshToken ? String(refreshToken).trim() : undefined,
        clientCode: clientCode ? String(clientCode).trim() : undefined,
        feedToken: feedToken ? String(feedToken).trim() : undefined,
        lotSize: lotSize,
        expiry: expiry ? new Date(expiry) : undefined,
        stockPrice: stockPrice,
        isActive: true,
        executed: false,
      }],
      { session }
    );

    // Add to global storage
    addWatchEntry({
      id: dbEntry[0]._id.toString(),
      challengeParticipationId: participation._id.toString(),
      userId: userId,
      marketType,
      stockSymbol: symbol,
      quantity,
      orderType: orderTypeForWatch as "Market" | "Limit",
      side: "Buy" as "Buy" | "Sell",
      entryPrice: watchEntryPrice,
      token: String(token).trim(),
      profitLoss: 0,
      totalAmount: watchTotalAmount,
      limitPrice: watchLimitPrice,
      stopLoss: watchStopLoss,
      target: watchTarget,
      executionType,
      holdingId: holdingIdForWatch?.toString(),
      tradeId: tradeIdForWatch?.toString(), // Store tradeId in in-memory storage
      authToken: authToken ? String(authToken).trim() : undefined,
      refreshToken: refreshToken ? String(refreshToken).trim() : undefined,
      clientCode: clientCode ? String(clientCode).trim() : undefined,
      feedToken: feedToken ? String(feedToken).trim() : undefined,
      lotSize: lotSize,
      expiry: expiry ? new Date(expiry) : undefined,
      stockPrice: stockPrice,
      isActive: true,
      executed: false,
    });

    // IMMEDIATELY subscribe to price updates if tokens are provided
    if (authToken && refreshToken && clientCode && feedToken && token) {
      // Subscribe asynchronously to avoid blocking the transaction
      setImmediate(async () => {
        try {
          const { SubscriptionManager } = await import('./SubscriptionManager');
          const subscriptionManager = SubscriptionManager.getInstance();
          
          if (subscriptionManager) {
            await subscriptionManager.subscribeWatchEntry({
              id: dbEntry[0]._id.toString(),
              userId: userId,
              token: String(token).trim(),
              authToken: String(authToken).trim(),
              refreshToken: String(refreshToken).trim(),
              clientCode: String(clientCode).trim(),
              feedToken: String(feedToken).trim(),
              marketType,
            });
            const isProduction = process.env.NODE_ENV === 'production';
            if (!isProduction) {
              console.log(`✅ Watch entry ${dbEntry[0]._id.toString()} subscribed to price updates for token ${token}`);
            }
          } else {
            const isProduction = process.env.NODE_ENV === 'production';
            if (!isProduction) {
              console.warn(`⚠️ SubscriptionManager not available, watch entry ${dbEntry[0]._id.toString()} will be subscribed on next price update`);
            }
          }
        } catch (error: any) {
          console.error(`❌ Failed to subscribe watch entry ${dbEntry[0]._id.toString()}:`, error.message);
        }
      });
    }
  }

  return cost;
}

/**
 * Unified sell order execution
 */
export async function executeSellOrder(
  payload: EquitySellPayload | FuturesSellPayload | OptionsSellPayload,
  userId: string,
  session: mongoose.mongo.ClientSession,
  executionType: ExecutionType,
  marketType: MarketType,
): Promise<number> {
  const { price, profitLoss, currentPrice, quantity, challengeParticipationId, userId: payloadUserId, symbol, stockSymbol, token, tradeId, soldAtPrice } = payload;
  
  // profitLoss is accepted from the payload and used directly (not recalculated)
  // The frontend calculates profitLoss based on the actual trade execution

  // Validate user
  if (payloadUserId !== userId) {
    throw new AppError("User ID mismatch", 400);
  }

  // Validate and convert ObjectIds to strings
  // Handle both string and ObjectId types
  let challengeParticipationIdStr: string;
  if (challengeParticipationId === null || challengeParticipationId === undefined) {
    throw new AppError("challengeParticipationId is required and cannot be null or undefined", 400);
  } else if (typeof challengeParticipationId === 'string') {
    challengeParticipationIdStr = challengeParticipationId.trim();
  } else if (challengeParticipationId instanceof mongoose.Types.ObjectId) {
    challengeParticipationIdStr = challengeParticipationId.toString();
  } else {
    challengeParticipationIdStr = String(challengeParticipationId).trim();
  }
  
  if (userId === null || userId === undefined) {
    throw new AppError("userId is required and cannot be null or undefined", 400);
  }
  // userId is typed as string, but handle it safely
  const userIdStr = String(userId).trim();
  
  // Validate ObjectId format - check for empty strings and invalid formats
  if (!challengeParticipationIdStr || challengeParticipationIdStr.length === 0) {
    throw new AppError("challengeParticipationId cannot be empty", 400);
  }
  if (challengeParticipationIdStr.length !== 24) {
    throw new AppError(`Invalid challengeParticipationId length: "${challengeParticipationIdStr}" (length: ${challengeParticipationIdStr.length}). Must be exactly 24 characters.`, 400);
  }
  if (!mongoose.Types.ObjectId.isValid(challengeParticipationIdStr)) {
    throw new AppError(`Invalid challengeParticipationId format: "${challengeParticipationIdStr}". Must be a valid 24-character hex string.`, 400);
  }
  
  if (!userIdStr || userIdStr.length === 0) {
    throw new AppError("userId cannot be empty", 400);
  }
  if (userIdStr.length !== 24) {
    throw new AppError(`Invalid userId length: "${userIdStr}" (length: ${userIdStr.length}). Must be exactly 24 characters.`, 400);
  }
  if (!mongoose.Types.ObjectId.isValid(userIdStr)) {
    throw new AppError(`Invalid userId format: "${userIdStr}". Must be a valid 24-character hex string.`, 400);
  }
  
  // Try to create ObjectIds to catch any conversion errors early
  try {
    new mongoose.Types.ObjectId(challengeParticipationIdStr);
  } catch (error: any) {
    throw new AppError(`Failed to create ObjectId from challengeParticipationId: "${challengeParticipationIdStr}". Error: ${error.message}`, 400);
  }
  try {
    new mongoose.Types.ObjectId(userIdStr);
  } catch (error: any) {
    throw new AppError(`Failed to create ObjectId from userId: "${userIdStr}". Error: ${error.message}`, 400);
  }

  // Find participation - Mongoose auto-converts valid ObjectId strings
  const participation = await ChallengeParticipation.findOne({
    _id: challengeParticipationIdStr,
    userId: userIdStr,
    status: "active",
  })
    .session(session)
    .populate("challengeId");

  if (!participation) {
    throw new AppError("Active challenge participation not found", 404);
  }

  // Get symbol from payload (symbol or stockSymbol) or retrieve from holding
  let effectiveSymbol = symbol || stockSymbol;
  
  // If symbol is not provided, find holding by token to get symbol
  if (!effectiveSymbol) {
    const holdingByToken = await Holding.findOne({
      challengeParticipationId: participation._id,
      userId: userIdStr,
      token,
      marketType,
      orderType: "market",
      executionType,
    }).session(session);
    
    if (!holdingByToken) {
      throw new AppError("Holding not found. Please provide symbol or stockSymbol, or ensure a holding exists for the given token.", 404);
    }
    
    effectiveSymbol = holdingByToken.symbol;
  }
  
  // Normalize symbol to uppercase
  effectiveSymbol = effectiveSymbol.trim().toUpperCase();

  // For SNBL Sell orders, symbol is required (first order, no holding exists yet)
  if (executionType === "SNBL" && !effectiveSymbol) {
    throw new AppError("symbol or stockSymbol is required for SNBL Sell orders", 400);
  }

  // Find holding - Mongoose auto-converts valid ObjectId strings
  // Note: When limit orders are executed, they create holdings with orderType: "market"
  // So we check for both "market" and "limit" to handle all cases
  let holding = await Holding.findOne({
    challengeParticipationId: participation._id,
    userId: userIdStr,
    symbol: effectiveSymbol,
    token,
    marketType,
    executionType,
    // Check for both market and limit order types
    $or: [
      { orderType: "market" },
      { orderType: "limit" },
      { orderType: { $exists: false } }, // Handle legacy holdings without orderType
    ],
  }).session(session);

  // For SNBL Sell orders, skip holdings check and create holding if it doesn't exist

    if (!holding || quantity > holding.quantity) {
      throw new AppError("Insufficient holdings to execute sell order", 400);
    }

  // Store holding ID for watch entry (before holding might be deleted)
  const holdingIdForWatch = holding._id;
  console.log(executionType)
  // Calculate proceeds based on market type using modular function
  const proceeds = calculateProceeds(
    marketType,
    price,
    quantity,
    executionType,
    holding,
    currentPrice
  );

  participation.cashBalance += proceeds;
  participation.currentBalance += proceeds;
  participation.totalTrades += 1;

  // Use profitLoss from payload (frontend-calculated) or default to 0 if not provided
  const effectiveProfitLoss = profitLoss !== undefined && profitLoss !== null ? profitLoss : 0;
  
  // Update participation metrics using profitLoss
  if (effectiveProfitLoss > 0) {
    participation.totalProfit += effectiveProfitLoss;
    participation.winTrades += 1;
  } else if (effectiveProfitLoss < 0) {
    participation.totalLoss += Math.abs(effectiveProfitLoss);
    participation.lossTrades += 1;
    participation.drawdownToday += Math.abs(effectiveProfitLoss);
    participation.totalDrawdown += Math.abs(effectiveProfitLoss);
  }

  // Update phase profit using profitLoss
  if (participation.currentPhase === "phase1") {
    participation.phase1Profit += effectiveProfitLoss;
  } else if (participation.currentPhase === "phase2") {
    participation.phase2Profit += effectiveProfitLoss;
  } else {
    participation.phase3Profit += effectiveProfitLoss;
  }

  await participation.save({ session });

  // Update holding
  const holdingAvgPrice = holding.averagePrice;
  
  // Store holding reference before it might be deleted
  const holdingToUpdate = holding;

  if (holding.quantity === quantity) {
    // Fully sold
    holding.soldAtPrice = price;
    await holding.save({ session });
    // For SNBL, don't delete the holding yet - we need it to store tradeId for square off
    // The holding will be deleted when the square off (Buy) completes
    
      await holding.deleteOne({ session });
  } else {
    // Partially sold
    holding.quantity -= quantity;
    holding.soldAtPrice = price;
    holding.lastUpdated = new Date();
    await holding.save({ session });
  }

  // Handle tradeId - if provided in payload, use it; otherwise use holding.tradeId
  // This ensures we always update the existing trade when squaring off, preventing duplicate entries
  // For BNSL: updates existing buy trade when selling (including limit order trades)
  // For SNBL: updates existing sell trade when buying (square off)
  // IMPORTANT: For limit orders, holding.tradeId contains the original limit order tradeId
  // This allows us to update exitPrice on the original limit order trade when position is closed
  const tradeIdToUse = tradeId || (holding.tradeId ? holding.tradeId.toString() : null);
  
  // Log for debugging limit order flow
  if (tradeIdToUse && holding.tradeId) {
    console.log("🔍 executeSellOrder - Using tradeId from holding:", {
      tradeIdFromPayload: tradeId || null,
      tradeIdFromHolding: holding.tradeId.toString(),
      tradeIdToUse: tradeIdToUse,
      symbol: effectiveSymbol,
    });
  }
  
  if (tradeIdToUse) {
    const tradeIdStr = typeof tradeIdToUse === 'string' ? tradeIdToUse.trim() : tradeIdToUse.toString();
    if (!mongoose.Types.ObjectId.isValid(tradeIdStr)) {
      throw new AppError(`Invalid tradeId format: "${tradeIdStr}". Must be a valid 24-character hex string.`, 400);
    }
    
    const existingTrade = await Trade.findById(tradeIdStr).session(session);
    if (!existingTrade) {
      throw new AppError(`Trade with id ${tradeIdStr} not found`, 404);
    }
    
    // Verify the trade belongs to the user and participation
    if (existingTrade.userId.toString() !== userIdStr) {
      throw new AppError("Trade does not belong to the user", 403);
    }
    if (existingTrade.challengeParticipationId.toString() !== challengeParticipationIdStr) {
      throw new AppError("Trade does not belong to the challenge participation", 403);
    }
    
    // Determine if this is SNBL square off scenario (Buy order closing a Sell trade)
    // For SNBL: first order is Sell (creates sell trade), second order is Buy (should update sell trade)
    // For BNSL: first order is Buy (creates buy trade), second order is Sell (should update buy trade)
    const isSNBLSquareOff = executionType === "SNBL" && existingTrade.side === "sell";
    const isBNSLUpdate = executionType === "BNSL" && existingTrade.side === "buy";
    
    // Update existing trade if it matches the expected side for the execution type
    if (isBNSLUpdate || isSNBLSquareOff) {
      // Update the existing trade
      // Use soldAtPrice from payload if provided, otherwise use price
      existingTrade.exitPrice = price;
      existingTrade.totalAmount = (existingTrade.totalAmount || 0) + proceeds;
      
      // Use frontend-provided profitLoss if available, otherwise calculate it
      // The frontend calculates profitLoss based on the actual trade execution
      if (profitLoss !== undefined && profitLoss !== null) {
        existingTrade.profitLoss = profitLoss;
      } else {
        // Fallback: Calculate profitLoss fresh based on this trade's entryPrice and exitPrice
        // The calculateProfitLoss function already accounts for fees (30 = 15 buy + 15 sell)
        const freshProfitLoss = calculateProfitLoss(
          marketType as MarketType,
          price, // exitPrice
          existingTrade.entryPrice, // Use the trade's own entryPrice
          existingTrade.quantity, // Use the trade's own quantity
          existingTrade.lotSize // Use the trade's own lotSize
        );
        existingTrade.profitLoss = freshProfitLoss;
      }
      
      existingTrade.closedAt = new Date();
      existingTrade.orderStatus = 'filled';
      
      // Also set soldAtPrice for BNSL Sell orders (for backward compatibility)
      const side = executionType === "BNSL" ? "sell" : "buy";
      if (side === "sell" || executionType === "BNSL") {
        existingTrade.soldAtPrice =  price;
      }
      
      // Update lotSize if available in holding
      if ((marketType === "Options" || marketType === "Futures") && holding.lotSize) {
        existingTrade.lotSize = holding.lotSize;
      }
      
      // Update stockPrice for Options SNBL
      if (marketType === "Options" && executionType === "SNBL" && holding.stockPrice) {
        existingTrade.stockPrice = holding.stockPrice;
      }
      
      await existingTrade.save({ session });
      
      console.log("✅ Updated existing trade (square off)", {
        tradeId: existingTrade._id.toString(),
        executionType,
        existingTradeSide: existingTrade.side,
        isSNBLSquareOff,
        isBNSLUpdate,
      });
    } else if (tradeId) {
      // TradeId was provided but conditions above didn't match
      // User explicitly wants to update this trade, so update it anyway
      existingTrade.exitPrice = price;
      existingTrade.totalAmount = (existingTrade.totalAmount || 0) + proceeds;
      
      // Use frontend-provided profitLoss if available, otherwise calculate it
      // The frontend calculates profitLoss based on the actual trade execution
      if (profitLoss !== undefined && profitLoss !== null) {
        existingTrade.profitLoss = profitLoss;
      } else {
        // Fallback: Calculate profitLoss fresh based on this trade's entryPrice and exitPrice
        // The calculateProfitLoss function already accounts for fees (30 = 15 buy + 15 sell)
        const freshProfitLoss = calculateProfitLoss(
          marketType as MarketType,
          price, // exitPrice
          existingTrade.entryPrice, // Use the trade's own entryPrice
          existingTrade.quantity, // Use the trade's own quantity
          existingTrade.lotSize // Use the trade's own lotSize
        );
        existingTrade.profitLoss = freshProfitLoss;
      }
      
      existingTrade.closedAt = new Date();
      existingTrade.orderStatus = 'filled';
      
      const side = executionType === "BNSL" ? "sell" : "buy";
      if (side === "sell" || executionType === "BNSL") {
        existingTrade.soldAtPrice =  price;
      }
      
      if ((marketType === "Options" || marketType === "Futures") && holding.lotSize) {
        existingTrade.lotSize = holding.lotSize;
      }
      
      if (marketType === "Options" && executionType === "SNBL" && holding.stockPrice) {
        existingTrade.stockPrice = holding.stockPrice;
      }
      
      await existingTrade.save({ session });
      
      console.log("✅ Updated existing trade (tradeId provided in payload)", {
        tradeId: existingTrade._id.toString(),
        executionType,
        existingTradeSide: existingTrade.side,
      });
    } else {
      // Trade exists but is not a buy trade, create new trade as fallback
      const side = executionType === "BNSL" ? "sell" : "buy";
      const tradeData: any = {
        challengeParticipationId: participation._id,
        userId: userIdStr,
        symbol: effectiveSymbol,
        marketType,
        side,
        orderType: "market",
        orderStatus: "filled",
        quantity,
        filledQuantity: quantity,
        entryPrice: holdingAvgPrice,
        exitPrice:  price,
        totalAmount: proceeds,
        profitLoss: effectiveProfitLoss,
        executionType,
        phase: participation.currentPhase,
        openedAt: new Date(),
        closedAt: new Date(),
        tradingDate: new Date(),
        isQuick: holding.isQuick,
      };

      if (side === "sell" || executionType === "BNSL") {
        tradeData.soldAtPrice =  price;
      }

      if (marketType === "Options" && executionType === "SNBL" && holding.stockPrice) {
        tradeData.stockPrice = holding.stockPrice;
      }

      if ((marketType === "Options" || marketType === "Futures") && holding.lotSize) {
        tradeData.lotSize = holding.lotSize;
      }

      const createdTrades = await Trade.create([tradeData], { session });
      const newTradeId = createdTrades[0]._id;
      
      // Store tradeId in holding for SNBL initial sell orders
      // This ensures the square off (Buy) can find and update this trade
      // Use holdingToUpdate which was stored before potential deletion
      if (executionType === "SNBL" && holdingToUpdate) {
        holdingToUpdate.tradeId = newTradeId;
        await holdingToUpdate.save({ session });
      }
    }
  } else {
    // Create new trade document
    const side = executionType === "BNSL" ? "sell" : "buy";
    const tradeData: any = {
      challengeParticipationId: participation._id,
      userId: userIdStr, // Mongoose will auto-convert to ObjectId
      symbol: effectiveSymbol,
      marketType,
      side,
      orderType: "market",
      orderStatus: "filled",
      quantity,
      filledQuantity: quantity,
      entryPrice: holdingAvgPrice,
      // Use soldAtPrice from payload if provided, otherwise use price
      exitPrice:  price,
      totalAmount: proceeds,
      profitLoss: effectiveProfitLoss, // Use profitLoss from payload or default to 0
      executionType,
      phase: participation.currentPhase,
      openedAt: new Date(),
      closedAt: new Date(),
      tradingDate: new Date(),
      isQuick: holding.isQuick,
    };

    // Also set soldAtPrice for BNSL Sell orders (for backward compatibility)
    if (side === "sell" || executionType === "BNSL") {
      tradeData.soldAtPrice =  price;
    }

    // For Options SNBL, include stockPrice if available in holding
    if (marketType === "Options" && executionType === "SNBL" && holding.stockPrice) {
      tradeData.stockPrice = holding.stockPrice;
    }

    // Include lotSize for Options and Futures
    if ((marketType === "Options" || marketType === "Futures") && holding.lotSize) {
      tradeData.lotSize = holding.lotSize;
    }

    const createdTrades = await Trade.create([tradeData], { session });
    const newTradeId = createdTrades[0]._id;
    
    // Store tradeId in holding for SNBL initial sell orders
    // This ensures the square off (Buy) can find and update this trade
    // Use holdingToUpdate which was stored before potential deletion
    if (executionType === "SNBL" && holdingToUpdate) {
      holdingToUpdate.tradeId = newTradeId;
      await holdingToUpdate.save({ session });
    }
  }

  // Create watch entry for SNBL sell orders (to buy back when target/stopLoss is hit)
  // For SNBL, after selling, we watch for the price to hit target/stopLoss to buy back
  if (executionType === "SNBL" && token) {
    const payloadWithWatch = payload as any;
    const shouldCreateWatch = (payloadWithWatch.target !== undefined && payloadWithWatch.target !== null && payloadWithWatch.target > 0) ||
                              (payloadWithWatch.stopLoss !== undefined && payloadWithWatch.stopLoss !== null && payloadWithWatch.stopLoss > 0) ||
                              payloadWithWatch.shouldWatch;

    // Get orderType for watch entry
    const orderTypeForWatch = payloadWithWatch.orderType || "Market";

    // Use stored holding ID for Market orders with target or stopLoss
    const holdingIdToUse = orderTypeForWatch === "Market" && shouldCreateWatch ? holdingIdForWatch : undefined;
    
    // Get tradeId from holding (for SNBL sell orders, we stored the tradeId in the holding)
    // This tradeId will be used to update exitPrice when buying back
    const tradeIdForSNBLWatch = holdingToUpdate?.tradeId;

    if (shouldCreateWatch) {
      const watchEntryPrice = price; // Price at which we sold
      // Calculate watch total amount using modular function
      const watchTotalAmount = calculateSNBLSellWatchTotalAmount(
        price,
        quantity,
        marketType,
        holding.lotSize
      );

      const watchTarget = payloadWithWatch.target !== undefined && payloadWithWatch.target !== null && payloadWithWatch.target > 0
        ? payloadWithWatch.target
        : 0;
      const watchStopLoss = payloadWithWatch.stopLoss !== undefined && payloadWithWatch.stopLoss !== null && payloadWithWatch.stopLoss > 0
        ? payloadWithWatch.stopLoss
        : 0;
      // const watchLimitPrice = watchTarget > 0 ? watchTarget : 0;

      const dbEntry = await StockToWatchForLimit.create(
        [{
          challengeParticipationId: participation._id,
          userId: userIdStr, // Mongoose will auto-convert to ObjectId
          marketType,
          stockSymbol: effectiveSymbol,
          quantity,
          orderType: orderTypeForWatch as "Market" | "Limit",
          side: "Sell" as "Buy" | "Sell", // SNBL: we sold, now watching to buy back
          entryPrice: watchEntryPrice,
          token: String(token).trim(),
          profitLoss: 0,
          totalAmount: watchTotalAmount,
          // limitPrice: watchLimitPrice,
          stopLoss: watchStopLoss,
          target: watchTarget,
          executionType: "SNBL",
          holdingId: holdingIdToUse, // Add holding reference for Market orders with target/stopLoss
          tradeId: tradeIdForSNBLWatch, // Store tradeId for SNBL sell orders (to update exitPrice when buying back)
          isActive: true,
          executed: false,
        }],
        { session }
      );

      // Add to global storage
      addWatchEntry({
        id: dbEntry[0]._id.toString(),
        challengeParticipationId: participation._id.toString(),
        userId: userId,
        marketType,
        stockSymbol: effectiveSymbol,
        quantity,
        orderType: orderTypeForWatch as "Market" | "Limit",
        side: "Sell" as "Buy" | "Sell",
        entryPrice: watchEntryPrice,
        token: String(token).trim(),
        profitLoss: 0,
        totalAmount: watchTotalAmount,
        limitPrice: undefined,
        stopLoss: watchStopLoss,
        target: watchTarget,
        executionType: "SNBL",
        holdingId: holdingIdToUse?.toString(),
        tradeId: tradeIdForSNBLWatch?.toString(), // Store tradeId in in-memory storage for SNBL sell orders
        isActive: true,
        executed: false,
      });
    }
  }

  return proceeds;
}

// ==================== Legacy Function Aliases (for backward compatibility) ====================

export const executeFirstBNSLAndSNBLHelperForEquity = executeBuyBNSLHelperForEquity;
export const executeSecondBNSLAndSNBLHelperForEquity = executeSellBNSLHelperForEquity;
