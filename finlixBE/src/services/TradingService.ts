import mongoose, { HydratedDocument } from 'mongoose';
import { Challenge, ChallengeParticipation, Holding, Trade, IChallengeParticipation, StockToWatchForLimit, StockToWatchForTargetStopLoss, ITrade } from '../models';
import { AppError } from '../middleware/errorHandler';
import { MarketDataService } from './MarketDataService';
import { activityLogService } from './ActivityLogService';
import { addWatchEntry, removeWatchEntry } from './stockWatchStorage';
import { addWatchEntry as addTargetStopLossWatchEntry, removeWatchEntry as removeTargetStopLossWatchEntry } from './targetStopLossWatchStorage';
import { executeFirstBNSLAndSNBLHelperForEquity, executeFirstBNSLAndSNBLHelperForFutures, executeSecondBNSLAndSNBLHelperForEquity, executeSecondBNSLAndSNBLHelperForFutures, executeFirstBNSLAndSNBLHelperForOptions, executeSecondBNSLAndSNBLHelperForOptions, executeBuyBNSLHelperForEquity } from './TradingServiceHelper';
import { calculateProfitLoss, calculateProceeds } from './MarketTypeCalculators';

export type TradeOrderSide = 'Buy' | 'Sell';
export type TradeOrderTypeInput = 'Market' | 'Limit';
export type TradeMarketTypeInput = 'Equity' | 'Options' | 'Futures';

export interface ExecuteTradePayload {
  challengeParticipationId: string;
  marketType: TradeMarketTypeInput;
  stockSymbol: string;
  token?: string | number; // Token can be string or number
  quantity: number;
  orderType: TradeOrderTypeInput;
  side: TradeOrderSide;
  limitPrice?: number;
  triggerPrice?: number;
  stopLoss?: number;
  target?: number; // Target price for profit taking (available for Equity, Options, and Futures)
  boughtAtPrice?: number; // Required when side is Buy (validation in schema)
  soldAtPrice?: number; // Required when side is Sell (validation in schema)
  tradeId?: string; // ID of existing buy trade to update when selling
  // New fields from frontend for sell orders
  entryPrice?: number; // Average price at which stock was bought
  profitLoss?: number; // Calculated profit/loss from frontend
  totalAmount?: number; // Total transaction amount from frontend (includes 30% margin for F&O, 100% for Equity)
  isQuick?: boolean; // Flag to indicate if this is a quick sell order
  lotSize?: number; // Lot size for Options and Futures (required for Options and Futures)
  expiry?: Date | string; // Expiry date for Options and Futures
  // AngelOne WebSocket tokens for price monitoring
  authToken?: string; // AngelOne access token
  refreshToken?: string; // AngelOne refresh token
  clientCode?: string; // AngelOne client code
  feedToken?: string; // AngelOne feed token
}

export interface CancelTradePayload {
  reason?: string;
}

export class TradingService {
  private marketDataService: MarketDataService;
  private readonly isProduction = process.env.NODE_ENV === 'production';
  
  constructor() {
    this.marketDataService = new MarketDataService();
  }

  async executeTrade(userId: string, payload: ExecuteTradePayload) {
    console.log("_ ~ TradingService.ts:45 ~ TradingService ~ executeTrade ~ payload:", payload)
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const participation = await ChallengeParticipation.findOne({
        _id: payload.challengeParticipationId,
        userId,
      })
        .session(session)
        .populate('challengeId');

      if (!participation) {
        throw new AppError('Challenge participation not found', 404);
      }

      if (participation.status !== 'active') {
        throw new AppError('Challenge participation is not active', 400);
      }

      const challenge = await Challenge.findById(participation.challengeId).session(session);
      if (!challenge) {
        throw new AppError('Challenge not found', 404);
      }

      this.resetDailyDrawdownIfNeeded(participation);

      const quantity = Math.floor(payload.quantity);
      if (quantity <= 0) {
        throw new AppError('Quantity must be greater than zero', 400);
      }

      const symbol = payload.stockSymbol.trim().toUpperCase();
      const orderType = payload.orderType.toLowerCase() as 'market' | 'limit';
      const side = payload.side.toLowerCase() as 'buy' | 'sell';
      // Keep original capitalized values for StockToWatchForLimit model
      const orderTypeForWatch = payload.orderType as 'Market' | 'Limit';
      const sideForWatch = payload.side as 'Buy' | 'Sell';
      
      // Validate quantity limits based on side
      // For buy orders: max limit of 1,000,000
      // For sell orders: no max limit
      if (side === 'buy' && quantity > 1000000) {
        throw new AppError('Quantity cannot exceed 1,000,000 for buy orders', 400);
      }
      // For sell orders, no max limit check
      const marketType = payload.marketType;
      
      // For buy orders, use boughtAtPrice; for sell orders, use soldAtPrice as current price
      const currentPrice = side === 'buy' 
        ? (payload.boughtAtPrice || 0)
        : (payload.soldAtPrice || 0);
      
      if (!currentPrice || currentPrice <= 0) {
        throw new AppError(`${side === 'buy' ? 'boughtAtPrice' : 'soldAtPrice'} is required and must be greater than 0`, 400);
      }

      if (orderType === 'limit' && payload.limitPrice === undefined) {
        throw new AppError('Limit price is required for limit orders', 400);
      }

      const limitPrice = payload.limitPrice;
      const shouldFillLimitOrder =
        orderType === 'limit' &&
        limitPrice !== undefined &&
        ((side === 'buy' && currentPrice <= limitPrice) || (side === 'sell' && currentPrice >= limitPrice));

      const executionPrice = orderType === 'market' ? currentPrice : limitPrice!;
      // Use frontend-provided values if available, otherwise use calculated values
      const boughtAtPrice = side === 'buy' 
        ? (payload.boughtAtPrice !== undefined && payload.boughtAtPrice !== null ? payload.boughtAtPrice : currentPrice)
        : undefined;
      const soldAtPrice = side === 'sell' 
        ? (payload.soldAtPrice !== undefined && payload.soldAtPrice !== null ? payload.soldAtPrice : currentPrice)
        : undefined;
      const token = payload.token !== undefined && payload.token !== null ? String(payload.token) : undefined; // Convert token to string if provided
      
      // Extract frontend-provided values - these will be given precedence in fillTrade
      const entryPrice = payload.entryPrice !== undefined && payload.entryPrice !== null ? payload.entryPrice : undefined;
      const profitLoss = payload.profitLoss !== undefined && payload.profitLoss !== null ? payload.profitLoss : undefined;
      const totalAmount = payload.totalAmount !== undefined && payload.totalAmount !== null ? payload.totalAmount : undefined;
      const isQuick = payload.isQuick !== undefined && payload.isQuick !== null ? payload.isQuick : false;
      if (orderType === 'limit' && !shouldFillLimitOrder) {
        // Extract token fields for watch entry subscription
        const authToken = payload.authToken ? String(payload.authToken).trim() : undefined;
        const refreshToken = payload.refreshToken ? String(payload.refreshToken).trim() : undefined;
        const clientCode = payload.clientCode ? String(payload.clientCode).trim() : undefined;
        const feedToken = payload.feedToken ? String(payload.feedToken).trim() : undefined;

        await this.createPendingLimitOrder({
          participation,
          challenge,
          symbol,
          marketType,
          side,
          quantity,
          limitPrice: limitPrice!,
          boughtAtPrice,
          soldAtPrice,
          token,
          lotSize: payload.lotSize,
          expiry: payload.expiry ? (payload.expiry instanceof Date ? payload.expiry : new Date(payload.expiry)) : undefined,
          authToken,
          refreshToken,
          clientCode,
          feedToken,
          session,
        });

        await session.commitTransaction();
        session.endSession();
        return { status: 'pending' };
      }

      // Extract tradeId from payload for sell orders
      const tradeId = payload.tradeId;

      const result = await this.fillTrade({
        participation,
        challenge,
        symbol,
        marketType,
        side,
        quantity,
        price: executionPrice,
        boughtAtPrice,
        soldAtPrice,
        token,
        entryPrice,
        profitLoss,
        totalAmount,
        currentPrice,
        orderType,
        tradeId, // Pass tradeId to fillTrade
        isQuick, // Pass isQuick flag
        lotSize: payload.lotSize, // Pass lotSize for Options and Futures
        session,
      });

      // Get tradeId from result (fillTrade now returns tradeId)
      // This tradeId will be used to update exitPrice when target/stopLoss conditions are met
      const tradeIdForWatch = result.tradeId;

      // Create watch entry if target, stopLoss, or limitPrice is provided
      if (payload.target || payload.stopLoss || payload.limitPrice) {
        // Validate required fields for watch entry
        if (!token) {
          throw new AppError('Token is required when setting target, stopLoss, or limitPrice', 400);
        }
        
        // Validate token fields are provided when target or stopLoss is set
        if ((payload.target || payload.stopLoss) && (!payload.authToken || !payload.refreshToken || !payload.clientCode || !payload.feedToken)) {
          throw new AppError('authToken, refreshToken, clientCode, and feedToken are required when setting target or stopLoss', 400);
        }

        // For buy orders: entryPrice should be boughtAtPrice (execution price)
        // For sell orders: entryPrice should be the original purchase price from payload
        const watchEntryPrice = side === 'buy' 
          ? (boughtAtPrice || executionPrice) 
          : (entryPrice || executionPrice);

        // if (!watchEntryPrice || watchEntryPrice <= 0) {
        //   throw new AppError('Entry price is required when setting stopLoss or limitPrice', 400);
        // }

        // if (!limitPrice || limitPrice <= 0) {
        //   throw new AppError('Limit price is required when setting stopLoss or limitPrice', 400);
        // }

        if (!totalAmount || totalAmount <= 0) {
          // Calculate totalAmount if not provided
          const calculatedTotalAmount = executionPrice * quantity;
          if (calculatedTotalAmount <= 0) {
            throw new AppError('Total amount is required when setting stopLoss or limitPrice', 400);
          }
        }

        // Use provided totalAmount or calculate it (frontend value takes precedence)
        const watchTotalAmount = totalAmount !== undefined && totalAmount !== null 
          ? totalAmount 
          : (executionPrice * quantity);
        
        // stopLoss is required in model, use provided value or set to 0 if not provided
        const watchStopLoss = payload.stopLoss !== undefined && payload.stopLoss !== null && payload.stopLoss > 0 
          ? payload.stopLoss 
          : 0;

        // target is optional, use provided value or set to 0 if not provided
        const watchTarget = payload.target !== undefined && payload.target !== null && payload.target > 0 
          ? payload.target 
          : 0;

        // Use frontend-provided profitLoss if available, otherwise default to 0
        const watchProfitLoss = profitLoss !== undefined && profitLoss !== null 
          ? profitLoss 
          : 0;

        // Extract token fields
        const authToken = payload.authToken ? String(payload.authToken).trim() : undefined;
        const refreshToken = payload.refreshToken ? String(payload.refreshToken).trim() : undefined;
        const clientCode = payload.clientCode ? String(payload.clientCode).trim() : undefined;
        const feedToken = payload.feedToken ? String(payload.feedToken).trim() : undefined;

        // Determine executionType: BNSL for Buy orders, SNBL for Sell orders
        const executionType = sideForWatch === 'Buy' ? 'BNSL' : 'SNBL';

        // Create watch entry using array format for session support
        const dbEntry = await StockToWatchForLimit.create(
          [
            {
              challengeParticipationId: participation._id,
              userId: new mongoose.Types.ObjectId(userId),
              marketType,
              stockSymbol: symbol,
              quantity,
              orderType: orderTypeForWatch, // Use capitalized enum value
              side: sideForWatch, // Use capitalized enum value
              entryPrice: watchEntryPrice, // Use boughtAtPrice for buy, entryPrice for sell
              token: String(token).trim(), // Ensure token is string
              profitLoss: watchProfitLoss, // Use frontend-provided value if available
              totalAmount: watchTotalAmount, // Use frontend-provided value if available
              limitPrice: limitPrice !== undefined && limitPrice !== null ? limitPrice : 0,
              stopLoss: watchStopLoss,
              target: watchTarget,
              executionType, // Set executionType: BNSL for Buy, SNBL for Sell
              tradeId: tradeIdForWatch, // Store tradeId for Market orders with target/stopLoss (to update exitPrice)
              authToken,
              refreshToken,
              clientCode,
              feedToken,
              isActive: true,
              executed: false,
            },
          ],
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
          orderType: orderTypeForWatch,
          side: sideForWatch,
          entryPrice: watchEntryPrice,
          token: String(token).trim(),
          profitLoss: watchProfitLoss, // Use frontend-provided value if available
          totalAmount: watchTotalAmount, // Use frontend-provided value if available
          limitPrice: limitPrice !== undefined && limitPrice !== null ? limitPrice : 0,
          stopLoss: watchStopLoss,
          target: watchTarget,
          executionType, // Set executionType: BNSL for Buy, SNBL for Sell
          tradeId: tradeIdForWatch?.toString(), // Store tradeId in in-memory storage
          authToken,
          refreshToken,
          clientCode,
          feedToken,
          isActive: true,
          executed: false,
        });

        // IMMEDIATELY subscribe to price updates if tokens are provided
        if (authToken && refreshToken && clientCode && feedToken) {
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
                  authToken,
                  refreshToken,
                  clientCode,
                  feedToken,
                  marketType,
                });
                console.log(`✅ Watch entry ${dbEntry[0]._id.toString()} subscribed to price updates for token ${token}`);
              } else {
                console.warn(`⚠️ SubscriptionManager not available, watch entry ${dbEntry[0]._id.toString()} will be subscribed on next price update`);
              }
            } catch (error: any) {
              console.error(`❌ Failed to subscribe watch entry ${dbEntry[0]._id.toString()}:`, error.message);
          }
          });
        }
      }


      await session.commitTransaction();
      session.endSession();
      return result;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  async cancelOrder(userId: string, tradeId: string, payload: CancelTradePayload = {}) {
    const trade = await Trade.findOne({ _id: tradeId, orderStatus: 'open' });
    if (!trade) {
      throw new AppError('Open trade not found', 404);
    }

    const participation = await ChallengeParticipation.findOne({
      _id: trade.challengeParticipationId,
      userId,
    });

    if (!participation) {
      throw new AppError('Challenge participation not found or trade does not belong to user', 404);
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // refund reserved cash for limit orders
      if (trade.orderType === 'limit' && trade.side === 'buy') {
        participation.cashBalance += trade.limitPrice ? trade.limitPrice * trade.quantity : 0;
      }

      await this.updateCurrentBalance(participation, trade.symbol, trade.marketType as TradeMarketTypeInput, session);
      await participation.save({ session });

      trade.orderStatus = 'cancelled';
      await trade.save({ session });

      await activityLogService.log({
        entityType: 'trade',
        entityId: trade._id.toString(),
        userId,
        action: 'trade_cancelled',
        message: payload.reason,
      });

      await session.commitTransaction();
      session.endSession();
      return trade;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  private async fillTrade(params: {
    participation: IChallengeParticipation;
    challenge: any;
    symbol: string;
    marketType: TradeMarketTypeInput;
    side: 'buy' | 'sell';
    quantity: number;
    price: number;
    boughtAtPrice?: number;
    soldAtPrice?: number;
    token?: string;
    entryPrice?: number; // From frontend for sell orders
    profitLoss?: number; // From frontend for sell orders
    totalAmount?: number; // From frontend for sell orders
    currentPrice: number;
    orderType: 'market' | 'limit';
    tradeId?: string; // ID of existing buy trade to update when selling
    isQuick?: boolean; // Flag to indicate if this is a quick sell order
    lotSize?: number; // Lot size for Options and Futures
    session: mongoose.ClientSession;
  }) {
    const {
      participation,
      challenge,
      symbol,
      marketType,
      side,
      quantity,
      price,
      boughtAtPrice,
      soldAtPrice,
      token,
      entryPrice,
      profitLoss: frontendProfitLoss,
      totalAmount: frontendTotalAmount,
      currentPrice,
      orderType,
      session,
    } = params;

    // Use totalAmount from payload if provided, otherwise calculate cost
    const cost = frontendTotalAmount !== undefined ? frontendTotalAmount : price * quantity;
    let realizedProfit = 0;
    let isSNBLEquitySell = false; // Flag to track if this is SNBL Sell order (all market types)

    if (side === 'buy') {
      if (participation.cashBalance < cost) {
        throw new AppError('Insufficient balance to execute buy order', 400);
      }

      participation.cashBalance -= cost;
      // For buy orders, boughtAtPrice should always be provided or use price as fallback
      const actualBoughtAtPrice = boughtAtPrice !== undefined && boughtAtPrice !== null ? boughtAtPrice : price;
      // Determine executionType: Buy orders are typically BNSL (Buy Now Sell Later)
      const executionType: 'BNSL' | 'SNBL' = 'BNSL';
      // Create trade document first to get trade ID
      const tradeId = await this.createTradeDocument({
        participation,
        symbol,
        marketType,
        side,
        quantity,
        price,
        orderType,
        session,
        totalAmount: frontendTotalAmount, // Pass frontend totalAmount if provided
        isQuick: params.isQuick, // Pass isQuick flag
        lotSize: params.lotSize, // Pass lotSize for Options and Futures
        executionType, // Pass executionType
      });
      // Store trade ID in holding
      await this.addHolding(participation, symbol, marketType, quantity, price, actualBoughtAtPrice, token, orderType, tradeId, params.isQuick, params.lotSize, session);

      await activityLogService.log({
        entityType: 'trade',
        entityId: participation._id.toString(),
        userId: participation.userId,
        action: 'trade_executed_buy',
        metadata: {
          symbol,
          marketType,
          quantity,
          price,
        },
      });
    } else {
      let holding = await Holding.findOne({
        challengeParticipationId: participation._id,
        userId: participation.userId,
        symbol,
        marketType,
        orderType,
      }).session(session);

      // For SNBL Sell orders (isQuick = true indicates SNBL), skip holdings check and create holding if it doesn't exist
      const isSNBL = params.isQuick === true;
      
      if (isSNBL && !holding) {
        // Create new holding for SNBL Sell order (first order)
        const holdingData: any = {
          userId: participation.userId,
          challengeParticipationId: participation._id,
          symbol,
          token: params.token ? String(params.token) : undefined,
          marketType,
          orderType,
          quantity,
          averagePrice: params.price,
          boughtAtPrice: params.price,
          soldAtPrice: params.price,
          lastUpdated: new Date(),
          isQuick: true,
          executionType: 'SNBL',
        };

        // Add lotSize and expiry for Futures and Options if available
        if ((marketType === 'Futures' || marketType === 'Options') && params.lotSize) {
          holdingData.lotSize = params.lotSize;
          // Note: expiry would need to be added if available in params
        }

        const createdHoldings = await Holding.create([holdingData], { session });
        holding = createdHoldings[0];
      } else if (!isSNBL && (!holding || holding.quantity < quantity)) {
        // For BNSL, check holdings as before
        throw new AppError('Insufficient holdings to execute sell order', 400);
      }

      // At this point, holding should always be defined (either found or created)
      if (!holding) {
        throw new AppError('Holding is required but not found or created', 500);
      }

      // Get lotSize from holding if available, otherwise use from payload
      const lotSizeForSell = holding.lotSize || params.lotSize;
      
      // Get executionType from holding if available, otherwise infer from isQuick
      const executionType: 'BNSL' | 'SNBL' = holding.executionType || (isSNBL ? 'SNBL' : 'BNSL');
      console.log('fillTrade - executionType:', executionType, 'isSNBL:', isSNBL, 'holding.executionType:', holding.executionType);
      
      // Set flag for SNBL Sell Market orders (specifically for Equity to avoid recalculations)
      // This ensures we skip updateCurrentBalance to avoid recalculations
      // Only for Market orders, not Limit orders (Limit orders use helper functions)
      isSNBLEquitySell = executionType === 'SNBL' && marketType === 'Equity' && orderType === 'market';

      // Calculate proceeds using the same function as helper functions to ensure consistency
      // For SNBL Sell orders (Equity, Futures, Options), use calculateProceeds to get the correct value
      // For BNSL Sell orders, use frontend value or calculate based on market type
      let proceeds: number;
      if (executionType === 'SNBL') {
        // For SNBL Sell orders (all market types), use calculateProceeds to ensure correct calculation
        // Equity: ((price * quantity) - 15)
        // Futures: ((price * lotSize * quantity) * 0.3) - 15
        // Options: ((stockPrice * quantity * lotSize) * 0.3) + ((currentPrice - soldAtPrice) * quantity * lotSize) - 15
        proceeds = calculateProceeds(
          marketType,
          price,
          quantity,
          executionType,
          holding,
          params.currentPrice
        );
      } else {
        // For BNSL Sell orders, use frontend-provided values if available, otherwise calculate
        proceeds = frontendTotalAmount !== undefined ? frontendTotalAmount : price * quantity;
      }

      // For SNBL Sell orders, subtract proceeds (short sell - you owe the stock/money)
      // For BNSL Sell orders, add proceeds (selling stock you own - you get money)
      if (executionType === 'SNBL') {
        // For Equity SNBL Market Sell: deduct exactly ((price * quantity) - 15) from both balances
        // This is the ONLY place where balances should be modified for Equity SNBL Market Sell orders
        console.log('fillTrade - Equity SNBL Market Sell - Proceeds:', proceeds, 'Price:', price, 'Quantity:', quantity, 'Expected:', (price * quantity - 15));
        const cashBalanceBefore = participation.cashBalance;
        const currentBalanceBefore = participation.currentBalance;
        participation.cashBalance -= proceeds;
        participation.currentBalance -= proceeds;
        console.log('fillTrade - Equity SNBL Market Sell - Balance before:', { cashBalanceBefore, currentBalanceBefore }, 'Balance after:', { cashBalance: participation.cashBalance, currentBalance: participation.currentBalance }, 'Deducted:', proceeds);
      } else {
        participation.cashBalance += proceeds;
        participation.currentBalance += proceeds;
      }

      // Use frontend-provided profit/loss if available, otherwise calculate
      realizedProfit = frontendProfitLoss !== undefined && frontendProfitLoss !== null
        ? frontendProfitLoss 
        : (price - holding.averagePrice) * quantity;
      
      // Update holding with soldAtPrice
      await this.updateHoldingOnSell(holding, quantity, soldAtPrice, symbol, marketType, session);

      // Update existing trade document instead of creating a new one
      // Use tradeId from payload if provided, otherwise use tradeId from holding
      const tradeIdToUpdate = params.tradeId 
        ? new mongoose.Types.ObjectId(params.tradeId)
        : holding.tradeId;

      if (tradeIdToUpdate) {
        // Update existing trade document
        const existingTrade = await Trade.findById(tradeIdToUpdate).session(session);
        if (existingTrade && existingTrade.side === 'buy') {
          // Update the buy trade with sell information
          existingTrade.exitPrice = price;
          existingTrade.soldAtPrice = soldAtPrice !== undefined && soldAtPrice !== null ? soldAtPrice : price;
          existingTrade.profitLoss = realizedProfit;
          existingTrade.closedAt = new Date();
          existingTrade.orderStatus = 'filled';
          existingTrade.isQuick = params.isQuick !== undefined ? params.isQuick : false; // Update isQuick flag
          // Update lotSize if provided and marketType is Options or Futures
          if ((marketType === 'Options' || marketType === 'Futures') && lotSizeForSell !== undefined) {
            existingTrade.lotSize = lotSizeForSell;
          }
          // Update executionType from holding if available
          if (executionType) {
            existingTrade.executionType = executionType;
          }
          // Update totalAmount if provided
          if (frontendTotalAmount !== undefined && frontendTotalAmount !== null) {
            existingTrade.totalAmount = (existingTrade.totalAmount || 0) + frontendTotalAmount;
          }
          await existingTrade.save({ session });
        } else {
          // Trade not found or not a buy trade, create new trade as fallback
          await this.createTradeDocument({
            participation,
            symbol,
            marketType,
            side,
            quantity,
            price,
            orderType,
            session,
            profit: realizedProfit,
            soldAtPrice,
            entryPrice,
            totalAmount: frontendTotalAmount,
            isQuick: params.isQuick, // Pass isQuick flag
            lotSize: lotSizeForSell, // Pass lotSize for Options and Futures
            executionType, // Pass executionType from holding
          });
        }
      } else {
        // No tradeId available, create new trade as fallback
        await this.createTradeDocument({
          participation,
          symbol,
          marketType,
          side,
          quantity,
          price,
          orderType,
          session,
          profit: realizedProfit,
          soldAtPrice,
          entryPrice,
          totalAmount: frontendTotalAmount,
          isQuick: params.isQuick, // Pass isQuick flag
          lotSize: lotSizeForSell, // Pass lotSize for Options and Futures
          executionType, // Pass executionType from holding
        });
      }

      this.updateProfitLossMetrics(participation, realizedProfit, symbol, marketType);

      await activityLogService.log({
        entityType: 'trade',
        entityId: participation._id.toString(),
        userId: participation.userId,
        action: 'trade_executed_sell',
        metadata: {
          symbol,
          marketType,
          quantity,
          price,
          soldAtPrice,
          entryPrice,
          realizedProfit,
          totalAmount: proceeds,
        },
      });
    }

    participation.totalTrades += 1;
    
    // For Equity SNBL Sell Market orders, skip updateCurrentBalance since we've already updated
    // both cashBalance and currentBalance correctly using calculateProceeds()
    // This prevents any recalculation that would add back the fee (15) or cause other issues
    // For other cases (BNSL, Limit orders, Futures, Options), recalculate currentBalance based on holdings
    if (!isSNBLEquitySell) {
      await this.updateCurrentBalance(participation, symbol, marketType, session);
    } else {
      // For Equity SNBL Sell Market orders, ensure no recalculation happens
      // The balances are already correctly set above
      console.log('fillTrade - Skipping updateCurrentBalance for Equity SNBL Sell Market order');
    }
    
    await participation.save({ session });

    await this.evaluatePhaseAndDrawdown(participation, challenge, symbol, marketType, currentPrice, session);

    // Get tradeId from holding for buy orders, or from updated trade for sell orders
    let tradeId: mongoose.Types.ObjectId | undefined = undefined;
    if (side === 'buy') {
      // For buy orders, find the holding to get the tradeId
      const holding = await Holding.findOne({
        challengeParticipationId: participation._id,
        userId: participation.userId,
        symbol,
        marketType,
        orderType,
      }).session(session);
      if (holding?.tradeId) {
        tradeId = holding.tradeId;
      }
    } else {
      // For sell orders, use the tradeId that was updated
      const tradeIdToUpdate = params.tradeId 
        ? new mongoose.Types.ObjectId(params.tradeId)
        : undefined;
      if (tradeIdToUpdate) {
        tradeId = tradeIdToUpdate;
      } else {
        // Find holding to get tradeId
        const holding = await Holding.findOne({
          challengeParticipationId: participation._id,
          userId: participation.userId,
          symbol,
          marketType,
          orderType,
        }).session(session);
        if (holding?.tradeId) {
          tradeId = holding.tradeId;
        }
      }
    }

    return {
      status: 'filled',
      realizedProfit,
      cashBalance: participation.cashBalance,
      currentBalance: participation.currentBalance,
      tradeId, // Return tradeId so it can be stored in watch entry
    };
  }

  private async createPendingLimitOrder(params: {
    participation: IChallengeParticipation;
    challenge: any;
    symbol: string;
    marketType: TradeMarketTypeInput;
    side: 'buy' | 'sell';
    quantity: number;
    limitPrice: number;
    boughtAtPrice?: number;
    soldAtPrice?: number;
    token?: string;
    lotSize?: number;
    expiry?: Date;
    authToken?: string;
    refreshToken?: string;
    clientCode?: string;
    feedToken?: string;
    session: mongoose.ClientSession;
  }) {
    const { participation, symbol, marketType, side, quantity, limitPrice, lotSize, session } = params;

    if (side === 'buy') {
      const reserve = limitPrice * quantity;
      if (participation.cashBalance < reserve) {
        throw new AppError('Insufficient balance to place limit order', 400);
      }
      participation.cashBalance -= reserve;
      await this.updateCurrentBalance(participation, symbol, marketType, session);
      await participation.save({ session });
    } else {
      const holding = await Holding.findOne({
        challengeParticipationId: participation._id,
        userId: participation.userId,
        symbol,
        marketType,
      }).session(session);

      if (!holding || holding.quantity < quantity) {
        throw new AppError('Insufficient holdings to place limit sell order', 400);
      }
    }

    // Determine executionType: BNSL for Buy orders, SNBL for Sell orders
    const executionType = side === 'buy' ? 'BNSL' : 'SNBL';
    
    const tradeData: any = {
      challengeParticipationId: participation._id,
      userId: participation.userId,
      symbol,
      marketType,
      side,
      orderType: 'limit',
      orderStatus: 'open',
      quantity,
      filledQuantity: 0,
      entryPrice: limitPrice,
      limitPrice,
      totalAmount: limitPrice * quantity,
      lotSize: (marketType === 'Options' || marketType === 'Futures') ? lotSize : undefined,
      executionType, // Store executionType for limit orders
      phase: participation.currentPhase,
      openedAt: new Date(),
      tradingDate: new Date(),
    };
    
    // Store expiry for Options and Futures
    if ((marketType === 'Options' || marketType === 'Futures') && params.expiry) {
      tradeData.expiry = params.expiry instanceof Date ? params.expiry : new Date(params.expiry);
    }
    
    const trade = await Trade.create([tradeData], { session });

    await activityLogService.log({
      entityType: 'trade',
      entityId: trade[0]._id.toString(),
      userId: participation.userId,
      action: 'trade_limit_order_placed',
      metadata: {
        symbol,
        marketType,
        quantity,
        limitPrice,
        side,
      },
    });

    // Create watch entry in database and subscribe to price updates for limit orders
    // Only create if token is provided (required for price monitoring)
    if (params.token) {
      const sideForWatch = side === 'buy' ? 'Buy' : 'Sell';
      const orderTypeForWatch = 'Limit';
      
      // Create StockToWatchForLimit database entry for persistence
      const dbEntry = await StockToWatchForLimit.create(
        [
          {
            challengeParticipationId: participation._id,
            userId: participation.userId,
            marketType,
            stockSymbol: symbol,
            quantity,
            orderType: orderTypeForWatch,
            side: sideForWatch,
            entryPrice: limitPrice,
            token: String(params.token).trim(),
            profitLoss: 0,
            totalAmount: limitPrice * quantity,
            limitPrice,
            stopLoss: 0,
            target: undefined,
            executionType: side === 'buy' ? 'BNSL' : 'SNBL',
            holdingId: undefined,
            tradeId: trade[0]._id, // Store tradeId for limit orders (watch entry ID is also trade ID, but store it explicitly)
            authToken: params.authToken,
            refreshToken: params.refreshToken,
            clientCode: params.clientCode,
            feedToken: params.feedToken,
            lotSize,
            expiry: (marketType === 'Options' || marketType === 'Futures') ? params.expiry : undefined,
            isActive: true,
            executed: false,
          },
        ],
        { session }
      );

      // Add to in-memory storage for fast price checking
      // Use trade ID as watch entry ID so SubscriptionManager can find the Trade when executing
      addWatchEntry({
        id: trade[0]._id.toString(), // Use trade ID as watch entry ID for limit orders
        challengeParticipationId: participation._id.toString(),
        userId: participation.userId.toString(),
        marketType,
        stockSymbol: symbol,
        quantity,
        orderType: orderTypeForWatch,
        side: sideForWatch,
        entryPrice: limitPrice,
        token: String(params.token).trim(),
        profitLoss: 0,
        totalAmount: limitPrice * quantity,
        limitPrice,
        stopLoss: 0,
        target: undefined,
        executionType: side === 'buy' ? 'BNSL' : 'SNBL',
        holdingId: undefined,
        tradeId: trade[0]._id.toString(), // Store tradeId in in-memory storage for limit orders
        authToken: params.authToken,
        refreshToken: params.refreshToken,
        clientCode: params.clientCode,
        feedToken: params.feedToken,
        lotSize,
        expiry: (marketType === 'Options' || marketType === 'Futures') ? params.expiry : undefined,
        isActive: true,
        executed: false,
      });

      // IMMEDIATELY subscribe to price updates if tokens are provided
      if (params.authToken && params.refreshToken && params.clientCode && params.feedToken) {
        // Subscribe asynchronously to avoid blocking the transaction
        setImmediate(async () => {
          try {
            const { SubscriptionManager } = await import('./SubscriptionManager');
            const subscriptionManager = SubscriptionManager.getInstance();
            
            if (subscriptionManager) {
              await subscriptionManager.subscribeWatchEntry({
                id: trade[0]._id.toString(), // Use trade ID as watch entry ID for limit orders
                userId: participation.userId.toString(),
                token: String(params.token).trim(),
                authToken: params.authToken,
                refreshToken: params.refreshToken,
                clientCode: params.clientCode,
                feedToken: params.feedToken,
                marketType,
              });
              console.log(`✅ Limit order watch entry ${trade[0]._id.toString()} subscribed to price updates for token ${params.token}`);
            } else {
              console.warn(`⚠️ SubscriptionManager not available, watch entry will be subscribed on next price update`);
            }
          } catch (error: any) {
            console.error(`❌ Failed to subscribe limit order watch entry ${trade[0]._id.toString()}:`, error.message);
          }
        });
      } else {
        const isProduction = process.env.NODE_ENV === 'production';
        if (!isProduction) {
          console.warn(`⚠️ Limit order created without tokens - will not receive price updates automatically`);
        }
      }
    }
  }

  private async addHolding(
    participation: IChallengeParticipation,
    symbol: string,
    marketType: TradeMarketTypeInput,
    quantity: number,
    price: number,
    boughtAtPrice: number,
    token: string | undefined,
    orderType: 'market' | 'limit',
    tradeId: mongoose.Types.ObjectId | undefined,
    isQuick: boolean | undefined,
    lotSize: number | undefined,
    session: mongoose.ClientSession
  ) {
    const holding = await Holding.findOne({
      challengeParticipationId: participation._id,
      userId: participation.userId,
      symbol,
      marketType,
      orderType,
    }).session(session);

    if (!holding) {
      const holdingData: any = {
        userId: participation.userId,
        challengeParticipationId: participation._id,
        symbol,
        token,
        marketType,
        orderType,
        tradeId, // Store reference to buy trade
        isQuick: isQuick !== undefined ? isQuick : false, // Store isQuick flag
        quantity,
        averagePrice: price,
        boughtAtPrice: boughtAtPrice, // Store the price from frontend
        lastUpdated: new Date(),
      };
      
      // Add lotSize for Options and Futures
      if ((marketType === 'Options' || marketType === 'Futures') && lotSize !== undefined) {
        holdingData.lotSize = lotSize;
      }
      
      await Holding.create([holdingData], { session });
    } else {
      const newQuantity = holding.quantity + quantity;
      // Update average price considering lotSize for Options and Futures
      if ((marketType === 'Options' || marketType === 'Futures') && holding.lotSize) {
        holding.averagePrice =
          ((holding.averagePrice * (holding.quantity * holding.lotSize) +
            price * (quantity * (lotSize || holding.lotSize))) /
          (newQuantity * holding.lotSize));
      } else {
        holding.averagePrice =
          (holding.averagePrice * holding.quantity + price * quantity) / newQuantity;
      }
      holding.quantity = newQuantity;
      // Update lotSize if provided and different
      if ((marketType === 'Options' || marketType === 'Futures') && lotSize !== undefined && lotSize !== holding.lotSize) {
        holding.lotSize = lotSize;
      }
      // Keep the original boughtAtPrice when adding more quantity
      holding.lastUpdated = new Date();
      await holding.save({ session });
    }
  }

  private async updateHoldingOnSell(
    holding: any,
    quantity: number,
    soldAtPrice: number | undefined,
    symbol: string,
    marketType: TradeMarketTypeInput,
    session: mongoose.ClientSession
  ) {
    if (holding.quantity === quantity) {
      // Fully sold - update soldAtPrice before deletion
      if (soldAtPrice !== undefined) {
        holding.soldAtPrice = soldAtPrice;
        await holding.save({ session });
      }
      await holding.deleteOne({ session });
    } else {
      // Partially sold - update soldAtPrice and quantity
      holding.quantity -= quantity;
      if (soldAtPrice !== undefined) {
        holding.soldAtPrice = soldAtPrice;
      }
      holding.lastUpdated = new Date();
      await holding.save({ session });
    }
  }

  async processPendingOrdersForSymbol(symbol: string, currentPrice: number): Promise<void> {
    const pendingTrades = await Trade.find({
      symbol,
      orderType: 'limit',
      orderStatus: 'open',
    })
      .sort({ createdAt: 1 })
      .lean();

    for (const trade of pendingTrades) {
      const fillCondition =
        trade.side === 'buy'
          ? currentPrice <= (trade.limitPrice ?? trade.entryPrice)
          : currentPrice >= (trade.limitPrice ?? trade.entryPrice);

      if (!fillCondition) {
        continue;
      }

      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const participation = await ChallengeParticipation.findById(trade.challengeParticipationId)
          .session(session)
          .populate('challengeId');

        if (!participation || participation.status !== 'active') {
          await session.abortTransaction();
          session.endSession();
          await Trade.findByIdAndUpdate(trade._id, { orderStatus: 'cancelled' });
          continue;
        }

        const challenge = await Challenge.findById(participation.challengeId).session(session);
        if (!challenge) {
          await session.abortTransaction();
          session.endSession();
          continue;
        }

        await this.fillExistingLimitOrder({
          tradeId: trade._id.toString(),
          participation,
          challenge,
          fillPrice: currentPrice,
          session,
        });

        await session.commitTransaction();
        session.endSession();
      } catch (error) {
        await session.abortTransaction();
        session.endSession();
        console.error('Failed to process limit order', error);
      }
    }
  }

  async fillExistingLimitOrder(params: {
    tradeId: string;
    participation: IChallengeParticipation;
    challenge: any;
    fillPrice: number;
    session: mongoose.ClientSession;
  }) {
    const { tradeId, participation, challenge, fillPrice, session } = params;
    const trade = await Trade.findById(tradeId).session(session);

    if (!trade || trade.orderStatus !== 'open') {
      return;
    }

    const limitPrice = trade.limitPrice ?? trade.entryPrice;
    const executionPrice =
      trade.side === 'buy'
        ? Math.min(limitPrice, fillPrice)
        : Math.max(limitPrice, fillPrice);

    // Get executionType from trade, default to BNSL for buy, SNBL for sell
    const executionType = trade.executionType || (trade.side === 'buy' ? 'BNSL' : 'SNBL');
    const marketType = trade.marketType as TradeMarketTypeInput;
    
    // Get token and expiry from watch entry (stored in StockToWatchForLimit)
    const { StockToWatchForLimit } = await import('../models/StockToWatchForLimit');
    const watchEntry = await StockToWatchForLimit.findOne({
      challengeParticipationId: participation._id,
      userId: participation.userId,
      stockSymbol: trade.symbol,
      orderType: 'Limit',
      isActive: true,
      executed: false,
    }).session(session);
    
    const token = watchEntry?.token || undefined;
    const expiry = watchEntry?.expiry || (marketType === 'Options' || marketType === 'Futures' ? new Date() : undefined);

    // Use TradingServiceHelper functions based on marketType, executionType, and side
    // Import helper functions
    const {
      executeFirstBNSLAndSNBLHelperForEquity,
      executeFirstBNSLAndSNBLHelperForFutures,
      executeFirstBNSLAndSNBLHelperForOptions,
      executeSecondBNSLAndSNBLHelperForEquity,
      executeSecondBNSLAndSNBLHelperForFutures,
      executeSecondBNSLAndSNBLHelperForOptions,
    } = await import('./TradingServiceHelper');

    const challengeId = challenge._id.toString();
    const userId = participation.userId.toString();

    try {
      if (trade.side === 'buy') {
        // Buy limit orders - use first helper functions (BNSL/SNBL Buy)
        // Pass tradeId so the existing limit order trade is updated instead of creating a new one
        if (marketType === 'Equity') {
          await executeFirstBNSLAndSNBLHelperForEquity(
            {
              stockSymbol: trade.symbol,
              price: executionPrice,
              token: token || '',
              challengeId,
              userId,
              quantity: trade.quantity,
              boughtAtPrice: executionPrice,
              tradeId: tradeId, // Pass tradeId to update existing limit order trade
            },
            userId,
            session,
            executionType as 'BNSL' | 'SNBL'
          );
        } else if (marketType === 'Futures') {
          if (!expiry) {
            throw new AppError('Expiry is required for Futures limit orders', 400);
          }
          await executeFirstBNSLAndSNBLHelperForFutures(
            {
              stockSymbol: trade.symbol,
              price: executionPrice,
              token: token || '',
              challengeId,
              userId,
              quantity: trade.quantity,
              lotSize: trade.lotSize || 50,
              expiry: expiry instanceof Date ? expiry : new Date(expiry),
              boughtAtPrice: executionPrice,
              tradeId: tradeId, // Pass tradeId to update existing limit order trade
            },
            userId,
            session,
            executionType as 'BNSL' | 'SNBL'
          );
        } else if (marketType === 'Options') {
          if (!expiry) {
            throw new AppError('Expiry is required for Options limit orders', 400);
          }
          await executeFirstBNSLAndSNBLHelperForOptions(
            {
              stockSymbol: trade.symbol,
              price: executionPrice,
              token: token || '',
              challengeId,
              userId,
              quantity: trade.quantity,
              lotSize: trade.lotSize || 50,
              expiry: expiry instanceof Date ? expiry : new Date(expiry),
              boughtAtPrice: executionPrice,
              tradeId: tradeId, // Pass tradeId to update existing limit order trade
            },
            userId,
            session,
            executionType as 'BNSL' | 'SNBL'
          );
        }
      } else {
        // Sell limit orders - use second helper functions (BNSL/SNBL Sell)
        // Find holding first
        const holding = await Holding.findOne({
          challengeParticipationId: participation._id,
          userId: participation.userId,
          symbol: trade.symbol,
          marketType: trade.marketType,
          orderType: trade.orderType,
        }).session(session);

        if (!holding || holding.quantity < trade.quantity) {
          trade.orderStatus = 'cancelled';
          await trade.save({ session });
          return;
        }

        // Calculate profitLoss based on market type using modular function
        // For limit orders, subtract 30 (15 for buy fee + 15 for sell fee)
        const profitLoss = Number(calculateProfitLoss(
          marketType as 'Equity' | 'Futures' | 'Options',
          executionPrice,
          holding.averagePrice,
          trade.quantity,
          holding.lotSize
        ).toFixed(2));

        if (marketType === 'Equity') {
          await executeSecondBNSLAndSNBLHelperForEquity(
            {
              price: executionPrice,
              profitLoss,
              currentPrice: executionPrice,
              challengeParticipationId: participation._id.toString(),
              userId,
              token: token || '',
              symbol: trade.symbol,
              quantity: trade.quantity,
              soldAtPrice: executionPrice,
              tradeId: tradeId, // Pass tradeId to update existing limit order trade
            },
            userId,
            session,
            executionType as 'BNSL' | 'SNBL'
          );
        } else if (marketType === 'Futures') {
          await executeSecondBNSLAndSNBLHelperForFutures(
            {
              price: executionPrice,
              profitLoss,
              currentPrice: executionPrice,
              challengeParticipationId: participation._id.toString(),
              userId,
              token: token || '',
              symbol: trade.symbol,
              quantity: trade.quantity,
              soldAtPrice: executionPrice,
              tradeId: tradeId, // Pass tradeId to update existing limit order trade
            },
            userId,
            session,
            executionType as 'BNSL' | 'SNBL'
          );
        } else if (marketType === 'Options') {
          await executeSecondBNSLAndSNBLHelperForOptions(
            {
              price: executionPrice,
              profitLoss,
              currentPrice: executionPrice,
              challengeParticipationId: participation._id.toString(),
              userId,
              token: token || '',
              symbol: trade.symbol,
              quantity: trade.quantity,
              soldAtPrice: executionPrice,
              tradeId: tradeId, // Pass tradeId to update existing limit order trade
            },
            userId,
            session,
            executionType as 'BNSL' | 'SNBL'
          );
        }
      }

      // Reload trade to get latest updates from helper functions
      const updatedTrade = await Trade.findById(tradeId).session(session);
      
      if (!updatedTrade) {
        throw new AppError('Trade not found after execution', 404);
      }
      
      // Update trade status (helper functions may have already updated some fields)
      updatedTrade.orderStatus = 'filled';
      updatedTrade.filledQuantity = updatedTrade.quantity;
      
      // For sell limit orders, ensure exitPrice is set (helper functions should set it, but ensure it's set)
      if (updatedTrade.side === 'sell') {
        if (!updatedTrade.exitPrice) {
          updatedTrade.exitPrice = executionPrice;
        }
        if (!updatedTrade.soldAtPrice) {
          updatedTrade.soldAtPrice = executionPrice;
        }
        if (!updatedTrade.closedAt) {
          updatedTrade.closedAt = new Date();
        }
      }
      
      // For buy limit orders, entryPrice should be set to execution price
      // (helper functions should set it, but ensure it's set)
      if (updatedTrade.side === 'buy' && !updatedTrade.entryPrice) {
        updatedTrade.entryPrice = executionPrice;
      }
      
      await updatedTrade.save({ session });

      // Mark watch entry as executed and remove from in-memory storage
      if (watchEntry) {
        watchEntry.executed = true;
        watchEntry.executedAt = new Date();
        watchEntry.isActive = false;
        await watchEntry.save({ session });
        
        // Remove from in-memory storage
        const { removeWatchEntry } = await import('./stockWatchStorage');
        const removed = removeWatchEntry(tradeId);
        if (!removed) {
          console.warn(`⚠️ Watch entry ${tradeId} not found in in-memory storage when trying to remove`);
        }
      }

      await activityLogService.log({
        entityType: 'trade',
        entityId: trade._id.toString(),
        userId: participation.userId,
        action: 'trade_limit_order_filled',
        metadata: {
          symbol: trade.symbol,
          marketType: trade.marketType,
          quantity: trade.quantity,
          fillPrice: executionPrice,
          executionType,
        },
      });
    } catch (error: any) {
      // If helper functions fail, fall back to simple execution
      console.error(`Error executing limit order with TradingServiceHelper: ${error.message}`);
      throw error;
    }
  }

  private async updateCurrentBalance(
    participation: IChallengeParticipation,
    symbol: string,
    marketType: TradeMarketTypeInput,
    session: mongoose.ClientSession
  ) {
    const holdings = await Holding.find({
      challengeParticipationId: participation._id,
      userId: participation.userId,
    }).session(session);

    // Check if there are any Equity SNBL Market holdings
    // For Equity SNBL Market Sell orders, balances are already correctly set in fillTrade
    // We must NEVER recalculate them here to avoid adding back the fee (15) or causing other issues
    const equitySNBLMarketHoldings = holdings.filter(
      h => h.executionType === 'SNBL' && h.marketType === 'Equity' && h.orderType === 'market'
    );
    
    // If there are ANY Equity SNBL Market holdings, skip recalculation entirely
    // This prevents ANY modification to already-correct balances, even if there are other holdings
    // The balances for Equity SNBL Market holdings are set correctly in fillTrade and should never be recalculated
    if (equitySNBLMarketHoldings.length > 0) {
      // There are Equity SNBL Market holdings - balances are already correct, don't recalculate
      // This prevents the 15 fee from being added back or any other incorrect recalculation
      console.log('updateCurrentBalance - Skipping recalculation because Equity SNBL Market holdings exist. Count:', equitySNBLMarketHoldings.length, 'Total holdings:', holdings.length);
      return;
    }

    let holdingsValue = 0;
    for (const holding of holdings) {
      try {
        // Get price for each holding's symbol and market type (not the trade's symbol)
        const price = await this.getExecutionPrice(
          holding.symbol,
          holding.marketType as TradeMarketTypeInput
        );
        // For SNBL holdings (short positions), subtract the value instead of adding
        // SNBL holdings represent short positions where you owe the stock
        if (holding.executionType === 'SNBL') {
          // For Equity SNBL Market orders, skip recalculation entirely
          // The balances are already correctly set in fillTrade, and we skip updateCurrentBalance for those
          // If this function is called from elsewhere (e.g., after fetching participation data),
          // we should NOT recalculate for Equity SNBL Market holdings to avoid adding back the fee
          if (holding.marketType === 'Equity' && holding.orderType === 'market') {
            // Skip this holding - balances are already correct, don't recalculate
            // This prevents the 15 fee from being added back when updateCurrentBalance is called
            // from other code paths (e.g., when frontend fetches participation data)
            continue;
          } else if (holding.marketType === 'Equity') {
            // For Equity SNBL Limit/Target/StopLoss orders, account for the fee (15)
            // The holding value should be -(price * quantity - 15) to match what was deducted
            holdingsValue -= (price * holding.quantity - 15);
          } else {
            // For Options and Futures SNBL, fee calculation is different (handled in calculateProceeds)
            holdingsValue -= price * holding.quantity;
          }
        } else {
          // For BNSL holdings (long positions), add the value
          holdingsValue += price * holding.quantity;
        }
      } catch (error) {
        // ignore price fetching errors
      }
    }

    participation.currentBalance = participation.cashBalance + holdingsValue;
  }

  private async createTradeDocument(params: {
    participation: IChallengeParticipation;
    symbol: string;
    marketType: TradeMarketTypeInput;
    side: 'buy' | 'sell';
    quantity: number;
    price: number;
    orderType: 'market' | 'limit';
    session: mongoose.ClientSession;
    profit?: number;
    soldAtPrice?: number;
    entryPrice?: number; // From frontend for sell orders
    totalAmount?: number; // From frontend - use if provided, otherwise calculate
    isQuick?: boolean; // Flag to indicate if this is a quick sell order
    lotSize?: number; // Lot size for Options and Futures
    executionType?: 'BNSL' | 'SNBL'; // Execution type: BNSL or SNBL
  }): Promise<mongoose.Types.ObjectId> {
    const { 
      participation, 
      symbol, 
      marketType, 
      side, 
      quantity, 
      price, 
      orderType, 
      session, 
      profit, 
      soldAtPrice, 
      entryPrice: frontendEntryPrice,
      totalAmount: frontendTotalAmount,
      lotSize,
      executionType
    } = params;

    // Use frontend-provided entryPrice if available, otherwise use price
    // For sell orders: frontendEntryPrice is the original purchase price
    // For buy orders: frontendEntryPrice could be provided, otherwise use price
    const entryPrice = frontendEntryPrice !== undefined && frontendEntryPrice !== null 
      ? frontendEntryPrice 
      : price;

    // Use frontend-provided totalAmount if available, otherwise calculate
    const totalAmount = frontendTotalAmount !== undefined && frontendTotalAmount !== null
      ? frontendTotalAmount
      : price * quantity;

    const createdTrades = await Trade.create(
      [
        {
          challengeParticipationId: participation._id,
          userId: participation.userId,
          symbol,
          marketType,
          side,
          orderType,
          orderStatus: 'filled',
          quantity,
          filledQuantity: quantity,
          entryPrice,
          exitPrice: side === 'sell' ? price : undefined,
          soldAtPrice: side === 'sell' ? soldAtPrice : undefined, // Store soldAtPrice for sell orders
          totalAmount,
          profitLoss: profit, // Frontend-provided profitLoss (already handled in fillTrade)
          isQuick: params.isQuick !== undefined ? params.isQuick : false, // Store isQuick flag
          lotSize: (marketType === 'Options' || marketType === 'Futures') ? lotSize : undefined,
          executionType: executionType, // Store executionType: BNSL or SNBL
          phase: participation.currentPhase,
          openedAt: new Date(),
          closedAt: side === 'sell' ? new Date() : undefined,
          tradingDate: new Date(),
        },
      ],
      { session }
    );
    
    return createdTrades[0]._id;
  }

  private updateProfitLossMetrics(participation: IChallengeParticipation, profit: number, symbol: string, marketType: TradeMarketTypeInput) {
    if (profit >= 0) {
      participation.totalProfit += profit;
      participation.winTrades += 1;
    } else {
      participation.totalLoss += Math.abs(profit);
      participation.lossTrades += 1;
      participation.drawdownToday += Math.abs(profit);
      participation.totalDrawdown += Math.abs(profit);
    }

    if (participation.currentPhase === 'phase1') {
      participation.phase1Profit += profit;
    } else if (participation.currentPhase === 'phase2') {
      participation.phase2Profit += profit;
    } else {
      participation.phase3Profit += profit;
    }
  }

  private async evaluatePhaseAndDrawdown(
    participation: IChallengeParticipation,
    challenge: any,
    symbol: string,
    marketType: TradeMarketTypeInput,
    currentPrice: number,
    session: mongoose.ClientSession
  ) {
    const initialBalance = participation.initialBalance;
    const totalLossLimit = initialBalance * (challenge.maxDrawdown / 100);
    const dailyLossLimit = initialBalance * (challenge.dailyDrawdown / 100);

    if (participation.totalLoss >= totalLossLimit) {
      await this.closeChallenge(participation, 'max_drawdown', session, symbol, marketType, currentPrice);
      return;
    }

    if (participation.drawdownToday >= dailyLossLimit) {
      await this.closeChallenge(participation, 'daily_drawdown', session, symbol, marketType, currentPrice);
      return;
    }

    const phaseTarget =
      participation.currentPhase === 'phase1'
        ? challenge.phase1Target
        : participation.currentPhase === 'phase2'
          ? challenge.phase2Target
          : null;

    if (phaseTarget !== null) {
      const targetAmount = initialBalance * (phaseTarget / 100);
      const phaseProfit =
        participation.currentPhase === 'phase1'
          ? participation.phase1Profit
          : participation.phase2Profit;

      if (phaseProfit >= targetAmount) {
        await this.advancePhase(participation, challenge, session, symbol, marketType, currentPrice);
      }
    }
  }

  private async advancePhase(
    participation: IChallengeParticipation,
    challenge: any,
    session: mongoose.ClientSession,
    symbol: string,
    marketType: TradeMarketTypeInput,
    currentPrice: number
  ) {
    const nextPhase =
      participation.currentPhase === 'phase1'
        ? 'phase2'
        : participation.currentPhase === 'phase2'
          ? 'phase3'
          : null;

    if (!nextPhase) {
      return;
    }

    // Fetch all holdings and get prices for each
    const holdings = await Holding.find({
      challengeParticipationId: participation._id,
      userId: participation.userId,
    }).session(session);

    const priceMap = new Map<string, number>();
    for (const holding of holdings) {
      try {
        const price = await this.getExecutionPrice(
          holding.symbol,
          holding.marketType as TradeMarketTypeInput
        );
        priceMap.set(`${holding.symbol}_${holding.marketType}`, price);
      } catch (error) {
        // If price fetch fails, use currentPrice as fallback for the current trade symbol
        if (holding.symbol === symbol && holding.marketType === marketType) {
          priceMap.set(`${holding.symbol}_${holding.marketType}`, currentPrice);
        }
      }
    }

    await this.liquidateHoldings(participation, session, symbol, marketType, priceMap);

    participation.currentPhase = nextPhase;
    participation.cashBalance = participation.initialBalance;
    participation.currentBalance = participation.initialBalance;
    participation.drawdownToday = 0;
    participation.totalDrawdown = 0;
    participation.totalProfit = 0;
    participation.totalLoss = 0;
    participation.winTrades = 0;
    participation.lossTrades = 0;
    participation.totalTrades = 0;
    participation.lastDrawdownReset = new Date();

    if (nextPhase === 'phase2') {
      participation.phase2StartBalance = participation.initialBalance;
      participation.phase2Profit = 0;
    } else if (nextPhase === 'phase3') {
      participation.phase3StartBalance = participation.initialBalance;
      participation.phase3Profit = 0;
    }

    await participation.save({ session });

    await activityLogService.log({
      entityType: 'challenge_participation',
      entityId: participation._id.toString(),
      userId: participation.userId,
      action: 'challenge_phase_advanced',
      metadata: {
        newPhase: nextPhase,
      },
    });
  }

  private async liquidateHoldings(
    participation: IChallengeParticipation,
    session: mongoose.ClientSession,
    symbol: string,
    marketType: TradeMarketTypeInput,
    priceMap: Map<string, number>
  ) {
    const holdings = await Holding.find({
      challengeParticipationId: participation._id,
      userId: participation.userId,
    }).session(session);

    for (const holding of holdings) {
      const priceKey = `${holding.symbol}_${holding.marketType}`;
      const currentPrice = priceMap.get(priceKey);
      
      if (!currentPrice) {
        // Fallback: try to get price if not in map
        try {
          const price = await this.getExecutionPrice(
            holding.symbol,
            holding.marketType as TradeMarketTypeInput
          );
          const proceeds = price * holding.quantity;
          const profit = (price - holding.averagePrice) * holding.quantity;
          
          participation.cashBalance += proceeds;
          participation.currentBalance = participation.cashBalance;
          this.updateProfitLossMetrics(participation, profit, holding.symbol, holding.marketType as TradeMarketTypeInput);

          await activityLogService.log({
            entityType: 'trade',
            entityId: participation._id.toString(),
            userId: participation.userId,
            action: 'holding_liquidated',
            metadata: {
              symbol: holding.symbol,
              quantity: holding.quantity,
              currentPrice: price,
              profit,
            },
          });

          await holding.deleteOne({ session });
          continue;
        } catch (error) {
          // Skip this holding if price cannot be fetched
          continue;
        }
      }

      const proceeds = currentPrice * holding.quantity;
      const profit = (currentPrice - holding.averagePrice) * holding.quantity;

      participation.cashBalance += proceeds;
      participation.currentBalance = participation.cashBalance;
      this.updateProfitLossMetrics(participation, profit, holding.symbol, holding.marketType as TradeMarketTypeInput);

      await activityLogService.log({
        entityType: 'trade',
        entityId: participation._id.toString(),
        userId: participation.userId,
        action: 'holding_liquidated',
        metadata: {
          symbol: holding.symbol,
          quantity: holding.quantity,
          currentPrice,
          profit,
        },
      });

      await holding.deleteOne({ session });
    }

    await this.updateCurrentBalance(participation, symbol, marketType, session);
  }

  private async closeChallenge(
    participation: IChallengeParticipation,
    reason: 'daily_drawdown' | 'max_drawdown',
    session: mongoose.ClientSession,
    symbol: string,
    marketType: TradeMarketTypeInput,
    currentPrice: number
  ) {
    // Fetch all holdings and get prices for each
    const holdings = await Holding.find({
      challengeParticipationId: participation._id,
      userId: participation.userId,
    }).session(session);

    const priceMap = new Map<string, number>();
    for (const holding of holdings) {
      try {
        const price = await this.getExecutionPrice(
          holding.symbol,
          holding.marketType as TradeMarketTypeInput
        );
        priceMap.set(`${holding.symbol}_${holding.marketType}`, price);
      } catch (error) {
        // If price fetch fails, use currentPrice as fallback for the current trade symbol
        if (holding.symbol === symbol && holding.marketType === marketType) {
          priceMap.set(`${holding.symbol}_${holding.marketType}`, currentPrice);
        }
      }
    }

    await this.liquidateHoldings(participation, session, symbol, marketType, priceMap);

    participation.status = 'closed';
    participation.isActive = false;
    participation.failureReason = reason;
    participation.endDate = new Date();
    participation.closedAt = new Date();
    participation.currentBalance = participation.cashBalance;

    await participation.save({ session });

    await activityLogService.log({
      entityType: 'challenge_participation',
      entityId: participation._id.toString(),
      userId: participation.userId,
      action: 'challenge_closed',
      message: `Challenge closed due to ${reason.replace('_', ' ')}`,
      metadata: {
        reason,
      },
    });
  }

  private resetDailyDrawdownIfNeeded(participation: IChallengeParticipation) {
    const lastReset = participation.lastDrawdownReset
      ? new Date(participation.lastDrawdownReset)
      : null;
    const now = new Date();

    if (!lastReset || lastReset.toDateString() !== now.toDateString()) {
      participation.drawdownToday = 0;
      participation.lastDrawdownReset = now;
    }
  }

  private async getExecutionPrice(symbol: string, marketType: TradeMarketTypeInput): Promise<number> {
    const marketData = await this.marketDataService.getMarketDataBySymbol(symbol, marketType);
    if (!marketData || !marketData.currentPrice) {
      throw new AppError(`Market data not available for ${symbol}`, 400);
    }
    return marketData.currentPrice;
  }

  /**
   * Liquidate all holdings for a participation at market close
   * Public method for scheduled jobs
   */
  async liquidateAllHoldingsForParticipation(
    participation: IChallengeParticipation,
    session: mongoose.ClientSession,
    priceMap: Map<string, number>
  ): Promise<void> {
    // Get first holding to determine symbol and marketType
    const holdings = await Holding.find({
      challengeParticipationId: participation._id,
      userId: participation.userId,
    }).session(session);

    if (holdings.length === 0) {
      return; // No holdings to liquidate
    }

    // Use first holding's symbol and marketType
    const firstHolding = holdings[0];
    const symbol = firstHolding.symbol;
    const marketType = firstHolding.marketType as TradeMarketTypeInput;

    await this.liquidateHoldings(participation, session, symbol, marketType, priceMap);
  }

  private handleError(error: any): AppError {
    if (error instanceof AppError) {
      return error;
    }
    const message = error instanceof Error ? error.message : 'Trading operation failed';
    return new AppError(message, 500, false);
  }

  /**
   * Get order by ID
   */
  async getOrderById(userId: string, orderId: string) {
    const trade = await Trade.findById(orderId).lean();
    
    if (!trade) {
      throw new AppError('Order not found', 404);
    }

    // Verify the order belongs to the user
    const participation = await ChallengeParticipation.findOne({
      _id: trade.challengeParticipationId,
      userId,
    }).lean();

    if (!participation) {
      throw new AppError('Order not found or does not belong to user', 404);
    }

    // Map trade fields to order response format
    return {
      _id: trade._id,
      orderId: trade._id.toString(),
      symbol: trade.symbol,
      quantity: trade.quantity,
      executedQuantity: trade.filledQuantity,
      pendingQuantity: trade.quantity - trade.filledQuantity,
      orderType: trade.orderType === 'market' ? 'MARKET' : 'LIMIT',
      side: trade.side === 'buy' ? 'BUY' : 'SELL',
      status: this.mapOrderStatus(trade.orderStatus),
      executionPrice: trade.exitPrice || trade.entryPrice,
      limitPrice: trade.limitPrice,
      createdAt: trade.createdAt,
      updatedAt: trade.updatedAt,
      marketType: trade.marketType,
      totalAmount: trade.totalAmount,
      profitLoss: trade.profitLoss,
      openedAt: trade.openedAt,
      closedAt: trade.closedAt,
    };
  }

  /**
   * Get order history with pagination and filters
   */
  async getOrderHistory(
    userId: string,
    challengeParticipationId: string,
    filters: {
      page?: number;
      limit?: number;
      status?: string;
      side?: string;
      startDate?: Date;
      endDate?: Date;
    }
  ) {
    const { page = 1, limit = 50, status, side, startDate, endDate } = filters;

    // Verify participation belongs to user
    const participation = await ChallengeParticipation.findOne({
      _id: challengeParticipationId,
      userId,
    }).lean();

    if (!participation) {
      throw new AppError('Challenge participation not found', 404);
    }

    const query: any = {
      challengeParticipationId: new mongoose.Types.ObjectId(challengeParticipationId),
      userId: new mongoose.Types.ObjectId(userId),
    };

    if (status) {
      query.orderStatus = this.reverseMapOrderStatus(status);
    }

    if (side) {
      query.side = side.toLowerCase();
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = startDate;
      }
      if (endDate) {
        query.createdAt.$lte = endDate;
      }
    }

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Trade.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Trade.countDocuments(query),
    ]);

    const formattedOrders = orders.map((trade) => ({
      _id: trade._id,
      orderId: trade._id.toString(),
      symbol: trade.symbol,
      quantity: trade.quantity,
      executedQuantity: trade.filledQuantity,
      orderType: trade.orderType === 'market' ? 'MARKET' : 'LIMIT',
      side: trade.side === 'buy' ? 'BUY' : 'SELL',
      status: this.mapOrderStatus(trade.orderStatus),
      executionPrice: trade.exitPrice || trade.entryPrice,
      totalValue: trade.totalAmount,
      createdAt: trade.createdAt,
      marketType: trade.marketType,
    }));

    return {
      orders: formattedOrders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get pending orders
   */
  async getPendingOrders(userId: string, challengeParticipationId: string) {
    // Verify participation belongs to user
    const participation = await ChallengeParticipation.findOne({
      _id: challengeParticipationId,
      userId,
    }).lean();

    if (!participation) {
      throw new AppError('Challenge participation not found', 404);
    }

    const orders = await Trade.find({
      challengeParticipationId: new mongoose.Types.ObjectId(challengeParticipationId),
      userId: new mongoose.Types.ObjectId(userId),
      orderStatus: 'open',
    })
      .sort({ createdAt: -1 })
      .lean();

    return orders.map((trade) => ({
      _id: trade._id,
      orderId: trade._id.toString(),
      symbol: trade.symbol,
      quantity: trade.quantity,
      executedQuantity: trade.filledQuantity,
      pendingQuantity: trade.quantity - trade.filledQuantity,
      orderType: trade.orderType === 'market' ? 'MARKET' : 'LIMIT',
      side: trade.side === 'buy' ? 'BUY' : 'SELL',
      status: 'PENDING',
      limitPrice: trade.limitPrice,
      createdAt: trade.createdAt,
      marketType: trade.marketType,
    }));
  }

  /**
   * Get executed orders
   */
  async getExecutedOrders(
    userId: string,
    challengeParticipationId: string,
    filters: { page?: number; limit?: number }
  ) {
    const { page = 1, limit = 50 } = filters;

    // Verify participation belongs to user
    const participation = await ChallengeParticipation.findOne({
      _id: challengeParticipationId,
      userId,
    }).lean();

    if (!participation) {
      throw new AppError('Challenge participation not found', 404);
    }

    const query = {
      challengeParticipationId: new mongoose.Types.ObjectId(challengeParticipationId),
      userId: new mongoose.Types.ObjectId(userId),
      orderStatus: 'filled',
    };

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Trade.find(query)
        .sort({ closedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Trade.countDocuments(query),
    ]);

    const formattedOrders = orders.map((trade) => ({
      _id: trade._id,
      orderId: trade._id.toString(),
      symbol: trade.symbol,
      quantity: trade.quantity,
      executedQuantity: trade.filledQuantity,
      orderType: trade.orderType === 'market' ? 'MARKET' : 'LIMIT',
      side: trade.side === 'buy' ? 'BUY' : 'SELL',
      status: 'EXECUTED',
      executionPrice: trade.exitPrice || trade.entryPrice,
      totalValue: trade.totalAmount,
      profitLoss: trade.profitLoss,
      createdAt: trade.createdAt,
      closedAt: trade.closedAt,
      marketType: trade.marketType,
    }));

    return {
      orders: formattedOrders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Modify order (only for pending limit orders)
   */
  async modifyOrder(
    userId: string,
    orderId: string,
    payload: {
      quantity?: number;
      limitPrice?: number;
      stopLoss?: number;
      target?: number;
    }
  ) {
    const trade = await Trade.findById(orderId);

    if (!trade) {
      throw new AppError('Order not found', 404);
    }

    // Verify order belongs to user
    const participation = await ChallengeParticipation.findOne({
      _id: trade.challengeParticipationId,
      userId,
    });

    if (!participation) {
      throw new AppError('Order not found or does not belong to user', 404);
    }

    // Only pending limit orders can be modified
    if (trade.orderStatus !== 'open') {
      throw new AppError('Only pending orders can be modified', 400);
    }

    if (trade.orderType !== 'limit') {
      throw new AppError('Only limit orders can be modified', 400);
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      let refundAmount = 0;
      let newReservedAmount = 0;

      // Handle quantity change
      if (payload.quantity !== undefined && payload.quantity !== trade.quantity) {
        if (payload.quantity <= 0) {
          throw new AppError('Quantity must be greater than zero', 400);
        }

        // Validate quantity limits based on side
        // For buy orders: max limit of 1,000,000
        // For sell orders: no max limit
        if (trade.side === 'buy' && payload.quantity > 1000000) {
          throw new AppError('Quantity cannot exceed 1,000,000 for buy orders', 400);
        }
        // For sell orders, no max limit check

        if (trade.side === 'buy') {
          const oldReserved = (trade.limitPrice || trade.entryPrice) * trade.quantity;
          const newLimitPrice = payload.limitPrice ?? trade.limitPrice ?? trade.entryPrice;
          newReservedAmount = newLimitPrice * payload.quantity;
          refundAmount = oldReserved - newReservedAmount;
        }

        trade.quantity = payload.quantity;
      }

      // Handle limit price change
      if (payload.limitPrice !== undefined && payload.limitPrice !== trade.limitPrice) {
        if (trade.side === 'buy') {
          const oldReserved = (trade.limitPrice || trade.entryPrice) * trade.quantity;
          const newReserved = payload.limitPrice * trade.quantity;
          refundAmount = oldReserved - newReserved;
          newReservedAmount = newReserved;
        }

        trade.limitPrice = payload.limitPrice;
        trade.entryPrice = payload.limitPrice; // Update entry price to match limit
      }

      // Update reserved cash if needed
      if (trade.side === 'buy' && (refundAmount !== 0 || newReservedAmount !== 0)) {
        if (refundAmount > 0) {
          participation.cashBalance += refundAmount;
        } else {
          const additionalNeeded = Math.abs(refundAmount);
          if (participation.cashBalance < additionalNeeded) {
            throw new AppError('Insufficient balance to modify order', 400);
          }
          participation.cashBalance -= additionalNeeded;
        }
        await participation.save({ session });
      }

      // Update stop loss and target (store in metadata or add fields to Trade model)
      // For now, we'll just update the trade
      await trade.save({ session });

      await activityLogService.log({
        entityType: 'trade',
        entityId: trade._id.toString(),
        userId,
        action: 'trade_modified',
        metadata: {
          modifications: payload,
        },
      });

      await session.commitTransaction();
      session.endSession();

      return trade;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  /**
   * Map internal order status to API response format
   */
  private mapOrderStatus(status: string): string {
    const statusMap: Record<string, string> = {
      open: 'PENDING',
      filled: 'EXECUTED',
      partially_filled: 'PARTIALLY_EXECUTED',
      cancelled: 'CANCELLED',
    };
    return statusMap[status] || status.toUpperCase();
  }

  /**
   * Reverse map API order status to internal format
   */
  private reverseMapOrderStatus(status: string): string {
    const statusMap: Record<string, string> = {
      PENDING: 'open',
      EXECUTED: 'filled',
      PARTIALLY_EXECUTED: 'partially_filled',
      CANCELLED: 'cancelled',
    };
    return statusMap[status] || status.toLowerCase();
  }

  /**
   * Execute equity order with BNSL execution type
   * Handles Market Buy and Market Sell orders
   */
  /**
   * Mark StockToWatchForLimit entry as executed when executing an existing limit order
   * This prevents duplicate watch entries from being created
   */
  private async markWatchEntryAsExecuted(
    userId: string,
    payload: any,
    session: mongoose.ClientSession
  ): Promise<void> {
    // Only mark if isExecutingLimitOrder is true
    if (!payload.isExecutingLimitOrder) {
      return;
    }

    try {
      const challengeParticipationId = payload.challengeParticipationId || payload.challengeId;
      if (!challengeParticipationId || !payload.limitPrice || !payload.stockSymbol) {
        return; // Skip if required fields are missing
      }

      const symbol = (payload.stockSymbol || payload.symbol || '').trim().toUpperCase();
      const side = payload.side === 'Buy' ? 'Buy' : 'Sell';

      // Use findOneAndUpdate with atomic operation to prevent write conflicts
      // This ensures only ONE transaction can mark the entry as executed
      const watchEntry = await StockToWatchForLimit.findOneAndUpdate(
        {
          userId: new mongoose.Types.ObjectId(userId),
          challengeParticipationId: new mongoose.Types.ObjectId(challengeParticipationId),
          stockSymbol: symbol,
          limitPrice: payload.limitPrice,
          side: side,
          executed: false, // Only update if not already executed
          isActive: true,
        },
        {
          $set: {
            executed: true,
            executedAt: new Date(),
            isActive: false,
          },
        },
        {
          session,
          new: false, // Return the original document
        }
      );

      if (watchEntry) {
        // Remove from in-memory storage
        const removed = removeWatchEntry(watchEntry._id.toString());
        if (removed) {
          console.log(`✅ Marked watch entry ${watchEntry._id.toString()} as executed and removed from in-memory storage`);
        } else {
          console.warn(`⚠️ Watch entry ${watchEntry._id.toString()} marked as executed in database but not found in in-memory storage`);
        }
      } else {
        // Entry not found or already executed - this is OK, might have been executed by another request
        console.log(`⚠️ Watch entry not found or already executed for ${symbol} at ${payload.limitPrice}`);
      }
    } catch (error) {
      // Log error but don't throw - execution should continue even if marking fails
      console.error('Error marking watch entry as executed:', error);
    }
  }

  async executeEquityOrderBNSL(
    userId: string,
    side: 'Buy' | 'Sell',
    payload: any,
    executionType: "BNSL" | "SNBL"
  ) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Mark watch entry as executed if this is executing an existing limit order
      await this.markWatchEntryAsExecuted(userId, payload, session);
      // Routing logic:
      // executeSellBNSLHelperForEquity handles: BNSL & Buy, SNBL & Sell
      // executeEquityOrderBNSL (this function) handles: BNSL & Sell, SNBL & Buy
      
      // Cases for executeSellBNSLHelperForEquity:
      // 1. BNSL & Buy (first order in BNSL)
      // 2. SNBL & Sell (first order in SNBL)
      if ((side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))) {
        // These cases should use executeSellBNSLHelperForEquity
        // Import it dynamically
        const { executeSellBNSLHelperForEquity } = await import('./TradingServiceHelper');
        const processedPayload: any = { ...payload };
        if (processedPayload.challengeId && !processedPayload.challengeParticipationId) {
          // Validate ObjectId format
          if (!mongoose.Types.ObjectId.isValid(processedPayload.challengeId)) {
            throw new AppError('Invalid challengeId format. Must be a valid 24-character hex string.', 400);
          }
          processedPayload.challengeParticipationId = processedPayload.challengeId;
        }
        if (processedPayload.stockSymbol && !processedPayload.symbol) {
          processedPayload.symbol = processedPayload.stockSymbol;
        }
        // Ensure challengeParticipationId is present
        if (!processedPayload.challengeParticipationId) {
          throw new AppError('challengeParticipationId or challengeId is required', 400);
        }
        
        // executeSellBNSLHelperForEquity handles both BNSL & Buy and SNBL & Sell internally
        const result = await executeBuyBNSLHelperForEquity(processedPayload, userId, session, executionType);
        await session.commitTransaction();
        session.endSession();
        return {
          status: 'filled',
        };
      } 
      // Cases for executeEquityOrderBNSL (this function):
      // 1. BNSL & Sell (second order/square off in BNSL)
      // 2. SNBL & Buy (second order/square off in SNBL)
      else if ((side === "Sell" && executionType === ("BNSL" as const)) ||
          (side === "Buy" && executionType === ("SNBL" as const))) {
        // These cases are handled by executeEquityOrderBNSL (this function)
        const processedPayload: any = { ...payload };
        if (processedPayload.challengeId && !processedPayload.challengeParticipationId) {
          // Validate ObjectId format
          if (!mongoose.Types.ObjectId.isValid(processedPayload.challengeId)) {
            throw new AppError('Invalid challengeId format. Must be a valid 24-character hex string.', 400);
          }
          processedPayload.challengeParticipationId = processedPayload.challengeId;
        }
        if (processedPayload.stockSymbol && !processedPayload.symbol) {
          processedPayload.symbol = processedPayload.stockSymbol;
        }
        // Ensure challengeParticipationId is present
        if (!processedPayload.challengeParticipationId) {
          throw new AppError('challengeParticipationId or challengeId is required', 400);
        }
        
        if (side === "Sell" && executionType === "BNSL") {
          // BNSL & Sell → use executeSellBNSLHelperForEquity (which routes to executeSellOrder)
          const { executeSellBNSLHelperForEquity } = await import('./TradingServiceHelper');
          await executeSecondBNSLAndSNBLHelperForEquity(processedPayload, userId, session, executionType);
          await session.commitTransaction();
          session.endSession();
          return {
            status: 'filled',
          };
        } else if (side === "Buy" && executionType === "SNBL") {
          // SNBL & Buy → use executeBuyBNSLHelperForEquity (which routes to executeBuyOrder)
          await executeSecondBNSLAndSNBLHelperForEquity(processedPayload, userId, session, executionType);
          await session.commitTransaction();
          session.endSession();
          return {
            status: 'filled',
          };
        }
      }
      
      // If no matching case, return unfulfilled
      return {
        status: 'unfulfilled'
      };
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  async executeFuturesOrdersBNSLAndSNBL(
    userId: string,
    side: 'Buy' | 'Sell',
    payload: any,
    executionType: "BNSL" | "SNBL"
  ) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Mark watch entry as executed if this is executing an existing limit order
      await this.markWatchEntryAsExecuted(userId, payload, session);
      if ((side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))) {
            console.log("---THIS ONE---")
        const cost = await executeFirstBNSLAndSNBLHelperForFutures(payload, userId, session, executionType)
        await session.commitTransaction();
        session.endSession();
        return {
          status: 'filled',
        };
      } else if ((side === "Sell" && executionType === ("BNSL" as const)) ||
          (side === "Buy" && executionType === ("SNBL" as const))){
        // Handle Market Sell order
        // Convert challengeId to challengeParticipationId and stockSymbol to symbol if needed
        const processedPayload: any = { ...payload };
        if (processedPayload.challengeId && !processedPayload.challengeParticipationId) {
          // Validate ObjectId format
          if (!mongoose.Types.ObjectId.isValid(processedPayload.challengeId)) {
            throw new AppError('Invalid challengeId format. Must be a valid 24-character hex string.', 400);
          }
          processedPayload.challengeParticipationId = processedPayload.challengeId;
        }
        if (processedPayload.stockSymbol && !processedPayload.symbol) {
          processedPayload.symbol = processedPayload.stockSymbol;
        }
        // Ensure challengeParticipationId is present
        if (!processedPayload.challengeParticipationId) {
          throw new AppError('challengeParticipationId or challengeId is required', 400);
        }
        const proceeds = await executeSecondBNSLAndSNBLHelperForFutures(processedPayload, userId, session,executionType)
        await session.commitTransaction();
        session.endSession();
        return {
          status: 'filled',
        };
      }else {
        return {
          status : 'unfulfilled'
        }
      }
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  /**
   * Execute options order with BNSL/SNBL execution type
   * Handles Market Buy and Market Sell orders
   */
  async executeOptionsOrdersBNSLAndSNBL(
    userId: string,
    side: 'Buy' | 'Sell',
    payload: any,
    executionType: "BNSL" | "SNBL"
  ) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Mark watch entry as executed if this is executing an existing limit order
      await this.markWatchEntryAsExecuted(userId, payload, session);
      if ((side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))) {
        const cost = await executeFirstBNSLAndSNBLHelperForOptions(payload, userId, session, executionType);
        await session.commitTransaction();
        session.endSession();
        return {
          status: 'filled',
        };
      } else if ((side === "Sell" && executionType === ("BNSL" as const)) ||
          (side === "Buy" && executionType === ("SNBL" as const))){
        // Handle Market Sell order
        // Validate userId first
        if (!userId || typeof userId !== 'string') {
          throw new AppError(`Invalid userId: must be a string. Received: ${typeof userId}`, 400);
        }
        const userIdStr = userId.trim();
        if (!userIdStr || userIdStr.length !== 24 || !mongoose.Types.ObjectId.isValid(userIdStr)) {
          throw new AppError(`Invalid userId format: "${userIdStr}". Must be a valid 24-character hex string.`, 400);
        }
        
        // Convert challengeId to challengeParticipationId and stockSymbol to symbol if needed
        const processedPayload: any = { ...payload };
        if (processedPayload.challengeId && !processedPayload.challengeParticipationId) {
          // Validate ObjectId format
          const challengeIdStr = String(processedPayload.challengeId).trim();
          if (!mongoose.Types.ObjectId.isValid(challengeIdStr) || challengeIdStr.length !== 24) {
            throw new AppError(`Invalid challengeId format: "${challengeIdStr}". Must be a valid 24-character hex string.`, 400);
          }
          processedPayload.challengeParticipationId = challengeIdStr;
        }
        if (processedPayload.stockSymbol && !processedPayload.symbol) {
          processedPayload.symbol = processedPayload.stockSymbol;
        }
        // Ensure challengeParticipationId is present and valid
        if (!processedPayload.challengeParticipationId) {
          throw new AppError('challengeParticipationId or challengeId is required', 400);
        }
        const challengeParticipationIdStr = String(processedPayload.challengeParticipationId).trim();
        if (!mongoose.Types.ObjectId.isValid(challengeParticipationIdStr) || challengeParticipationIdStr.length !== 24) {
          throw new AppError(`Invalid challengeParticipationId format: "${challengeParticipationIdStr}". Must be a valid 24-character hex string.`, 400);
        }
        processedPayload.challengeParticipationId = challengeParticipationIdStr;
        
        const proceeds = await executeSecondBNSLAndSNBLHelperForOptions(processedPayload, userIdStr, session, executionType);
        await session.commitTransaction();
        session.endSession();
        return {
          status: 'filled',
        };
      } else {
        return {
          status: 'unfulfilled'
        };
      }
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  /**
   * Create a watch entry for limitPrice orders (without executing the order)
   * This is used when limitPrice is provided - order will be executed when price matches limitPrice
   */
  async createLimitPriceWatchEntry(
    userId: string,
    payload: {
      challengeId?: string;
      challengeParticipationId?: string;
      marketType: TradeMarketTypeInput;
      stockSymbol: string;
      quantity: number;
      limitPrice: number;
      executionType: 'BNSL' | 'SNBL';
      side: 'Buy' | 'Sell';
      token?: string;
      authToken?: string;
      refreshToken?: string;
      clientCode?: string;
      feedToken?: string;
      lotSize?: number;
      expiry?: Date;
      stockPrice?: number; // For Options SNBL
      target?: number; // Target price
      stopLoss?: number; // Stop loss price
    }
  ) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Validate required fields
      // Token is required for limitPrice watch entries
      if (!payload.token) {
        throw new AppError('Token is required when setting limitPrice', 400);
      }

      // Tokens are optional for Limit orders
      // If target or stopLoss is provided, tokens are recommended but not required
      // The system will still create the watch entry, but price monitoring for target/stopLoss won't work without tokens

      // Get marketType early for validation
      const marketType: TradeMarketTypeInput = payload.marketType;

      // Validate lotSize and expiry for Futures and Options
      if (marketType === 'Futures' || marketType === 'Options') {
        if (!payload.lotSize || payload.lotSize <= 0) {
          throw new AppError('lotSize is required for Futures and Options when setting limitPrice', 400);
        }
        if (!payload.expiry) {
          throw new AppError('expiry is required for Futures and Options when setting limitPrice', 400);
        }
      }

      // Get challenge participation
      const participationId = payload.challengeParticipationId || payload.challengeId;
      if (!participationId) {
        throw new AppError('challengeParticipationId or challengeId is required', 400);
      }

      const participation = await ChallengeParticipation.findOne({
        _id: participationId,
        userId,
        status: 'active',
      })
        .session(session)
        .populate('challengeId');

      if (!participation) {
        throw new AppError('Active challenge participation not found', 404);
      }

      const symbol = payload.stockSymbol.trim().toUpperCase();

      // For Options SNBL, retrieve stockPrice and expiry from existing holding (if available) first
      let stockPriceFromHolding: number | undefined = undefined;
      let expiryFromHolding: Date | undefined = undefined;
      if (marketType === 'Options' && payload.executionType === 'SNBL') {
        const { Holding } = await import('../models');
        const existingHolding = await Holding.findOne({
          challengeParticipationId: participation._id,
          userId: new mongoose.Types.ObjectId(userId),
          symbol,
          marketType: 'Options',
          orderType: 'market',
          executionType: 'SNBL',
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

      // Validate lotSize for Futures and Options
      if ((marketType === 'Futures' || marketType === 'Options') && (!payload.lotSize || payload.lotSize <= 0)) {
        throw new AppError('lotSize is required for Futures and Options when setting limitPrice', 400);
      }
      // For Options SNBL, expiry can be retrieved from existing holding
      // For other cases, validate expiry is provided
      if (marketType === 'Futures' || (marketType === 'Options' && payload.executionType !== 'SNBL')) {
        if (!payload.expiry) {
          throw new AppError('expiry is required for Futures and Options (except SNBL Options) when setting limitPrice', 400);
        }
      } else if (marketType === 'Options' && payload.executionType === 'SNBL') {
        // For Options SNBL, expiry should be in existing holding or payload
        const effectiveExpiry = expiryFromHolding || payload.expiry;
        if (!effectiveExpiry) {
          throw new AppError('expiry is required for Options SNBL orders when setting limitPrice. It should be available in the existing holding or provided in the payload.', 400);
        }
      }

      // Calculate totalAmount based on market type
      let totalAmount: number;
      if (marketType === 'Futures' && payload.lotSize) {
        totalAmount = (payload.limitPrice * payload.lotSize * payload.quantity) * 0.3 + 15;
      } else if (marketType === 'Options' && payload.lotSize) {
        if (payload.executionType === 'BNSL') {
          totalAmount = (payload.limitPrice * payload.quantity * payload.lotSize) + 15;
        } else {
          // SNBL Options - use stockPrice from holding if available, otherwise from payload
          const effectiveStockPrice = stockPriceFromHolding || payload.stockPrice;
          if (!effectiveStockPrice) {
            throw new AppError('stockPrice is required for SNBL Options orders. It should be available in the existing holding or provided in the payload.', 400);
          }
          totalAmount = ((effectiveStockPrice * payload.quantity * payload.lotSize) * 0.3) + 15;
        }
      } else {
        // Equity
        totalAmount = payload.limitPrice * payload.quantity + 15;
      }

      // Get target and stopLoss from payload if provided
      const target = payload.target !== undefined && payload.target !== null && payload.target > 0 ? payload.target : 0;
      const stopLoss = payload.stopLoss !== undefined && payload.stopLoss !== null && payload.stopLoss > 0 ? payload.stopLoss : 0;

      // IMPORTANT: Create only ONE watch entry with the quantity value
      // Do NOT create multiple entries based on quantity
      // The quantity field should be stored as a number, not used to create multiple entries
      // Use new + save instead of create to ensure only one entry is created
      const watchEntry = new StockToWatchForLimit({
            challengeParticipationId: participation._id,
            userId: new mongoose.Types.ObjectId(userId),
            marketType,
            stockSymbol: symbol,
        quantity: payload.quantity, // Store quantity as a number, not create quantity number of entries
            orderType: 'Limit',
            side: payload.side,
            entryPrice: payload.limitPrice, // Use limitPrice as entryPrice for watch entry
            token: String(payload.token).trim(),
            profitLoss: 0,
            totalAmount,
            limitPrice: payload.limitPrice,
            stopLoss: stopLoss,
            target: target,
            executionType: payload.executionType,
            authToken: payload.authToken,
            refreshToken: payload.refreshToken,
            clientCode: payload.clientCode,
            feedToken: payload.feedToken,
            lotSize: payload.lotSize,
            expiry: (marketType === 'Options' && payload.executionType === 'SNBL' && expiryFromHolding) ? expiryFromHolding : payload.expiry,
            stockPrice: (marketType === 'Options' && payload.executionType === 'SNBL' && stockPriceFromHolding) ? stockPriceFromHolding : payload.stockPrice,
            isActive: true,
            executed: false,
      });

      // Save the single watch entry (this ensures only one entry is created)
      await watchEntry.save({ session });
      
      // Wrap in array for consistency with other code that expects dbEntry[0]
      const dbEntry = [watchEntry];

      // Add to global storage
      addWatchEntry({
        id: dbEntry[0]._id.toString(),
        challengeParticipationId: participation._id.toString(),
        userId: userId,
        marketType,
        stockSymbol: symbol,
        quantity: payload.quantity,
        orderType: 'Limit',
        side: payload.side,
        entryPrice: payload.limitPrice,
        token: String(payload.token).trim(),
        profitLoss: 0,
        totalAmount,
        limitPrice: payload.limitPrice,
        stopLoss: stopLoss,
        target: target,
        executionType: payload.executionType,
        authToken: payload.authToken,
        refreshToken: payload.refreshToken,
        clientCode: payload.clientCode,
        feedToken: payload.feedToken,
        lotSize: payload.lotSize,
        expiry: (marketType === 'Options' && payload.executionType === 'SNBL' && expiryFromHolding) ? expiryFromHolding : payload.expiry,
        stockPrice: (marketType === 'Options' && payload.executionType === 'SNBL' && stockPriceFromHolding) ? stockPriceFromHolding : payload.stockPrice,
        isActive: true,
        executed: false,
      });

      await session.commitTransaction();
      session.endSession();

      // Automatically subscribe to price updates using tokens
      // This will be handled by SubscriptionManager when it detects the watch entry
      // The subscription will happen automatically via the background service
      if (!this.isProduction) {
        console.log(`📊 LimitPrice watch entry ${dbEntry[0]._id.toString()} created with tokens, will be subscribed automatically`);
      }

      return {
        status: 'pending',
        watchEntryId: dbEntry[0]._id.toString(),
        message: 'Limit price watch entry created. Order will be executed when price matches limitPrice.',
      };
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  /**
   * Create target/stopLoss watch entry for Market orders
   * This is used when target or stopLoss is provided but limitPrice is NOT provided
   */
  async createTargetStopLossWatchEntry(
    userId: string,
    payload: {
      challengeId?: string;
      challengeParticipationId?: string;
      marketType: TradeMarketTypeInput;
      stockSymbol: string;
      quantity: number;
      entryPrice: number;
      executionType: 'BNSL' | 'SNBL';
      side: 'Buy' | 'Sell';
      token?: string;
      authToken?: string;
      refreshToken?: string;
      clientCode?: string;
      feedToken?: string;
      lotSize?: number;
      expiry?: Date;
      stockPrice?: number; // For Options SNBL
      target?: number; // Target price
      stopLoss?: number; // Stop loss price
      tradeId?: string; // Reference to Trade
      holdingId?: string; // Reference to Holding
    }
  ) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Validate that at least one of target or stopLoss is provided
      const hasTarget = payload.target !== undefined && payload.target !== null && payload.target > 0;
      const hasStopLoss = payload.stopLoss !== undefined && payload.stopLoss !== null && payload.stopLoss > 0;

      if (!hasTarget && !hasStopLoss) {
        throw new AppError('Either target or stopLoss must be provided', 400);
      }

      // Token is required for target/stopLoss watch entries
      if (!payload.token) {
        throw new AppError('Token is required when setting target or stopLoss', 400);
      }

      // Get marketType early for validation
      const marketType: TradeMarketTypeInput = payload.marketType;

      // Get challenge participation
      const participationId = payload.challengeParticipationId || payload.challengeId;
      if (!participationId) {
        throw new AppError('challengeParticipationId or challengeId is required', 400);
      }

      const participation = await ChallengeParticipation.findOne({
        _id: participationId,
        userId,
        status: 'active',
      })
        .session(session)
        .populate('challengeId');

      if (!participation) {
        throw new AppError('Active challenge participation not found', 404);
      }

      const symbol = payload.stockSymbol.trim().toUpperCase();

      // Calculate totalAmount based on market type
      let totalAmount: number;
      if (marketType === 'Futures' && payload.lotSize) {
        totalAmount = (payload.entryPrice * payload.lotSize * payload.quantity) * 0.3 + 15;
      } else if (marketType === 'Options' && payload.lotSize) {
        if (payload.executionType === 'BNSL') {
          totalAmount = (payload.entryPrice * payload.quantity * payload.lotSize) + 15;
        } else {
          // SNBL Options - use stockPrice from payload or holding
          const effectiveStockPrice = payload.stockPrice;
          if (!effectiveStockPrice) {
            throw new AppError('stockPrice is required for SNBL Options orders', 400);
          }
          totalAmount = ((effectiveStockPrice * payload.quantity * payload.lotSize) * 0.3) + 15;
        }
      } else {
        // Equity
        totalAmount = payload.entryPrice * payload.quantity + 15;
      }

      // Get target and stopLoss from payload if provided
      const target = hasTarget ? payload.target! : undefined;
      const stopLoss = hasStopLoss ? payload.stopLoss! : undefined;

      // Create watch entry
      const watchEntry = new StockToWatchForTargetStopLoss({
        challengeParticipationId: participation._id,
        userId: new mongoose.Types.ObjectId(userId),
        marketType,
        stockSymbol: symbol,
        quantity: payload.quantity,
        orderType: 'Market',
        side: payload.side,
        entryPrice: payload.entryPrice,
        token: String(payload.token).trim(),
        profitLoss: 0,
        totalAmount,
        target: target,
        stopLoss: stopLoss,
        executionType: payload.executionType,
        tradeId: payload.tradeId ? new mongoose.Types.ObjectId(payload.tradeId) : undefined,
        holdingId: payload.holdingId ? new mongoose.Types.ObjectId(payload.holdingId) : undefined,
        authToken: payload.authToken,
        refreshToken: payload.refreshToken,
        clientCode: payload.clientCode,
        feedToken: payload.feedToken,
        lotSize: payload.lotSize,
        expiry: payload.expiry,
        stockPrice: payload.stockPrice,
        isActive: true,
        executed: false,
      });

      // Save the watch entry
      await watchEntry.save({ session });
      
      // Wrap in array for consistency
      const dbEntry = [watchEntry];

      // Add to global storage
      addTargetStopLossWatchEntry({
        id: dbEntry[0]._id.toString(),
        challengeParticipationId: participation._id.toString(),
        userId: userId,
        marketType,
        stockSymbol: symbol,
        quantity: payload.quantity,
        orderType: 'Market',
        side: payload.side,
        entryPrice: payload.entryPrice,
        token: String(payload.token).trim(),
        profitLoss: 0,
        totalAmount,
        target: target,
        stopLoss: stopLoss,
        executionType: payload.executionType,
        holdingId: payload.holdingId,
        tradeId: payload.tradeId,
        authToken: payload.authToken,
        refreshToken: payload.refreshToken,
        clientCode: payload.clientCode,
        feedToken: payload.feedToken,
        lotSize: payload.lotSize,
        expiry: payload.expiry,
        stockPrice: payload.stockPrice,
        isActive: true,
        executed: false,
      });

      await session.commitTransaction();
      session.endSession();

      if (!this.isProduction) {
        console.log(`📊 Target/StopLoss watch entry ${dbEntry[0]._id.toString()} created with tokens, will be subscribed automatically`);
      }

      return {
        status: 'pending',
        watchEntryId: dbEntry[0]._id.toString(),
        message: 'Target/StopLoss watch entry created. Order will be executed when price reaches target or stopLoss.',
      };
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  /**
   * Delete a watch entry (limit order, target, or stopLoss)
   * Supports:
   * - Limit orders (orderType: 'Limit')
   * - Market orders with target/stopLoss (orderType: 'Market' with target or stopLoss)
   */
  async deleteLimitOrder(userId: string, challengeId: string, orderId: string) {
    // Verify the watch entry exists and belongs to the user and challenge
    // Don't restrict by orderType - allow deletion of both Limit and Market orders with target/stopLoss
    const watchEntry = await StockToWatchForLimit.findOne({
      _id: new mongoose.Types.ObjectId(orderId),
      userId: new mongoose.Types.ObjectId(userId),
      challengeParticipationId: new mongoose.Types.ObjectId(challengeId),
      isActive: true, // Only allow deletion of active entries
    });

    if (!watchEntry) {
      throw new AppError('Watch entry not found or you do not have permission to delete it', 404);
    }

    // Check if the entry has already been executed
    if (watchEntry.executed) {
      throw new AppError('Cannot delete a watch entry that has already been executed', 400);
    }

    // For limit orders, also check if there's an associated Trade that's already filled
    if (watchEntry.orderType === 'Limit') {
      const { Trade } = await import('../models');
      const associatedTrade = await Trade.findById(orderId);
      if (associatedTrade && associatedTrade.orderStatus === 'filled') {
        throw new AppError('Cannot delete a limit order that has already been filled', 400);
      }
    }

    // Delete the watch entry from database
    await StockToWatchForLimit.findByIdAndDelete(watchEntry._id);

    // Remove from global watch storage
    const removed = removeWatchEntry(orderId);
    if (!removed) {
      // Not a critical error - entry might not be in memory if server was restarted
    }

    // Determine the type of entry for the response message
    let entryType = 'watch entry';
    if (watchEntry.orderType === 'Limit') {
      entryType = 'limit order';
    } else if (watchEntry.target || watchEntry.stopLoss) {
      entryType = 'target/stopLoss watch entry';
    }

    return {
      message: `${entryType} deleted successfully`,
      orderId: orderId,
      entryType: watchEntry.orderType,
      hadTarget: !!watchEntry.target,
      hadStopLoss: !!watchEntry.stopLoss,
    };
  }
}

export const tradingService = new TradingService();

