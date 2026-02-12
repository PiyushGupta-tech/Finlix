import { Server as SocketIOServer, Socket } from 'socket.io';
import { AngelOneWebSocketService, AngelOneTokens, MarketDataUpdate } from './AngelOneWebSocketService';
import { AppError } from '../middleware/errorHandler';
import { getWatchEntriesByToken, updateWatchEntry, getWatchEntriesByUserId, loadWatchEntriesFromDatabase, removeWatchEntry } from './stockWatchStorage';
import { TradingService } from './TradingService';
import { StockToWatchForLimit } from '../models/StockToWatchForLimit';
import { executeBuyBNSLHelperForEquity, executeBuyOrder, executeSellOrder } from './TradingServiceHelper';
import { calculateProfitLoss, type MarketType } from './MarketTypeCalculators';

/**
 * Subscription reference tracking
 */
interface SubscriptionRef {
  refCount: number; // Number of users subscribed to this symbol
  lastUpdate: Date;
}

/**
 * User subscription tracking
 */
interface UserSubscription {
  userId: string;
  feedToken: string;
  clientCode: string;
  socket: Socket;
  angelOneService: AngelOneWebSocketService | null;
  subscriptionRefs: Map<string, SubscriptionRef>; // symbolKey -> ref tracking
  isConnected: boolean;
  lastActivity: Date;
  connectionTimeout: NodeJS.Timeout | null;
}

/**
 * SubscriptionManager - Manages market data subscriptions with:
 * - Socket.IO rooms for efficient broadcasting
 * - Subscription deduplication per user
 * - Lazy connections (connect on demand)
 * - Idle timeout (close unused connections)
 * - Batching (reduce I/O operations)
 * - Throttled database queries
 */
export class SubscriptionManager {
  private io: SocketIOServer;
  private userSubscriptions: Map<string, UserSubscription> = new Map();
  private updateBuffer: Map<string, MarketDataUpdate> = new Map();
  private subscriptionMetadata: Map<string, { exchange: string; mode: number }> = new Map(); // Store exchange/mode for each subscription
  private batchInterval: NodeJS.Timeout | null = null;
  private dbQueryInterval: NodeJS.Timeout | null = null;
  private tradingService: TradingService;
  
  // Singleton instance for global access
  private static instance: SubscriptionManager | null = null;
  
  // Configuration
  private readonly BATCH_INTERVAL_MS = 10; // 10ms batches for faster execution (reduced from 50ms)
  private readonly DB_QUERY_INTERVAL_MS = 5000; // 5 seconds (not every tick!)
  private readonly IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
  private readonly MAX_SUBSCRIPTIONS_PER_USER = 50; // Prevent abuse
  private readonly PRICE_TOLERANCE = 0.5; // 5 paisa tolerance for price matching (increased from 0.01)
  
  // Production mode (disable console.log)
  private readonly isProduction = process.env.NODE_ENV === 'production';

  constructor(io: SocketIOServer) {
    this.io = io;
    this.tradingService = new TradingService();
    this.startBatchProcessing();
    
    // Store instance for global access
    SubscriptionManager.instance = this;
    
    console.log('📊 SubscriptionManager initialized:', {
      batchInterval: `${this.BATCH_INTERVAL_MS}ms`,
      dbQueryInterval: `${this.DB_QUERY_INTERVAL_MS}ms`,
      idleTimeout: `${this.IDLE_TIMEOUT_MS / 1000}s`,
      isProduction: this.isProduction,
    });
  }

  /**
   * Get singleton instance (for external access)
   */
  static getInstance(): SubscriptionManager | null {
    return SubscriptionManager.instance;
  }

  /**
   * Subscribe user to market data symbol
   * - Creates connection if needed (lazy)
   * - Deduplicates subscriptions (ref counting)
   * - Joins Socket.IO room for efficient broadcasting
   */
  async subscribe(
    userId: string,
    socket: Socket,
    tokens: AngelOneTokens,
    symbolKey: string, // "token|exchange|mode"
    token: string,
    exchange: string,
    mode: 1 | 2 | 3
  ): Promise<void> {
    console.log(`📥 SubscriptionManager.subscribe called:`, {
      userId,
      symbolKey,
      token,
      exchange,
      mode,
      socketId: socket.id,
    });
    
    let userSub = this.userSubscriptions.get(userId);

    // Create user subscription if doesn't exist
    if (!userSub) {
      userSub = {
        userId,
        feedToken: tokens.feedToken,
        clientCode: tokens.clientCode,
        socket,
        angelOneService: null,
        subscriptionRefs: new Map(),
        isConnected: false,
        lastActivity: new Date(),
        connectionTimeout: null,
      };
      this.userSubscriptions.set(userId, userSub);
    } else {
      // Update socket if changed
      userSub.socket = socket;
      userSub.lastActivity = new Date();
    }

    // Check subscription limit
    if (userSub.subscriptionRefs.size >= this.MAX_SUBSCRIPTIONS_PER_USER) {
      throw new AppError(
        `Maximum subscriptions (${this.MAX_SUBSCRIPTIONS_PER_USER}) reached`,
        400
      );
    }

    // Get or create subscription ref
    let subRef = userSub.subscriptionRefs.get(symbolKey);
    if (!subRef) {
      subRef = {
        refCount: 0,
        lastUpdate: new Date(),
      };
      userSub.subscriptionRefs.set(symbolKey, subRef);
    }

    // Increment reference count
    subRef.refCount++;
    userSub.lastActivity = new Date();

    // If first subscription to this symbol, subscribe to AngelOne
    if (subRef.refCount === 1) {
      console.log(`🔄 First subscription to ${symbolKey}, setting up AngelOne connection`);
      
      // Lazy connection: connect if not connected
      if (!userSub.angelOneService || !userSub.isConnected) {
        console.log(`🔌 Connecting user ${userId} to AngelOne...`);
        await this.connectUser(userSub, tokens);
        console.log(`✅ User ${userId} connected to AngelOne: ${userSub.isConnected}`);
      } else {
        console.log(`ℹ️ User ${userId} already connected to AngelOne`);
      }

      // Join Socket.IO room for efficient broadcasting
      const roomName = `symbol:${symbolKey}`;
      socket.join(roomName);
      
      const room = this.io.sockets.adapter.rooms.get(roomName);
      const roomSize = room ? room.size : 0;
      console.log(`✅ User ${userId} joined room ${roomName} (${roomSize} total clients in room)`);

      // Subscribe to AngelOne
      try {
        console.log(`📡 Subscribing to AngelOne: token=${token}, exchange=${exchange}, mode=${mode}`);
        
        // Store subscription metadata (exchange, mode) for later use
        this.subscriptionMetadata.set(symbolKey, { exchange, mode });
        
        const subscriptionId = await userSub.angelOneService!.subscribe(
          token,
          exchange,
          mode,
          (data: MarketDataUpdate) => {
            // Include exchange from subscription context (AngelOne doesn't return it)
            const dataWithExchange: MarketDataUpdate = {
              ...data,
              exchange: data.exchange || exchange, // Use exchange from subscription
            };
            // Store in buffer for batch processing (non-blocking)
            this.updateBuffer.set(symbolKey, dataWithExchange);
          }
        );
        
        // Note: subscriptionId from AngelOneWebSocketService is in format "token|exchange|mode"
        // which matches our symbolKey format

        console.log(`✅ Subscribed user ${userId} to ${symbolKey}, subscriptionId: ${subscriptionId}`);
      } catch (error: any) {
        // Cleanup on error
        subRef.refCount--;
        if (subRef.refCount === 0) {
          userSub.subscriptionRefs.delete(symbolKey);
          socket.leave(`symbol:${symbolKey}`);
        }
        throw new AppError(`Subscription failed: ${error.message}`, 500);
      }
    } else {
      // Already subscribed, just join room
      socket.join(`symbol:${symbolKey}`);
      if (!this.isProduction) {
        console.log(`✅ User ${userId} joined room for ${symbolKey} (already subscribed)`);
      }
    }

    // Clear any pending idle timeout
    if (userSub.connectionTimeout) {
      clearTimeout(userSub.connectionTimeout);
      userSub.connectionTimeout = null;
    }
  }

  /**
   * Unsubscribe user from market data symbol
   * - Decrements ref count
   * - Unsubscribes from AngelOne if last reference
   * - Leaves Socket.IO room
   */
  async unsubscribe(userId: string, symbolKey: string): Promise<void> {
    const userSub = this.userSubscriptions.get(userId);
    if (!userSub) return;

    const subRef = userSub.subscriptionRefs.get(symbolKey);
    if (!subRef || subRef.refCount === 0) return;

    // Decrement reference count
    subRef.refCount--;
    userSub.lastActivity = new Date();

      // If last reference, unsubscribe from AngelOne
      if (subRef.refCount === 0) {
        userSub.subscriptionRefs.delete(symbolKey);
        userSub.socket.leave(`symbol:${symbolKey}`);
        
        // Clean up metadata
        this.subscriptionMetadata.delete(symbolKey);

        if (userSub.angelOneService && userSub.isConnected) {
          try {
            await userSub.angelOneService.unsubscribe(symbolKey);
            if (!this.isProduction) {
              console.log(`✅ Unsubscribed user ${userId} from ${symbolKey}`);
            }
          } catch (error: any) {
            // Log but don't throw (cleanup should continue)
            if (!this.isProduction) {
              console.error(`⚠️ Error unsubscribing from ${symbolKey}:`, error.message);
            }
          }
        }

      // If no subscriptions left, schedule connection cleanup
      if (userSub.subscriptionRefs.size === 0) {
        this.scheduleConnectionCleanup(userId);
      }
    }
  }

  /**
   * Connect user to AngelOne (lazy connection)
   */
  private async connectUser(
    userSub: UserSubscription,
    tokens: AngelOneTokens
  ): Promise<void> {
    console.log(`🔌 connectUser called for user ${userSub.userId}`);
    
    if (userSub.angelOneService && userSub.isConnected) {
      console.log(`ℹ️ User ${userSub.userId} already connected to AngelOne`);
      return; // Already connected
    }

    console.log(`🆕 Creating new AngelOneWebSocketService for user ${userSub.userId}`);
    // Create new connection
    userSub.angelOneService = new AngelOneWebSocketService();
    
    console.log(`🔑 Setting tokens for user ${userSub.userId}`);
    userSub.angelOneService.setTokens(tokens);

    // Setup error handlers BEFORE connecting
    userSub.angelOneService.on('error', (error: Error) => {
      console.error(`❌ AngelOne error for user ${userSub.userId}:`, error.message);
      userSub.isConnected = false;
      // Emit error to frontend via Socket.IO (if socket exists)
      if (userSub.socket) {
        userSub.socket.emit('angelone_error', {
          type: 'error',
          message: 'AngelOne connection error',
          error: error.message,
        });
      }
    });

    userSub.angelOneService.on('authenticationFailed', (errorData: any) => {
      console.error(`❌ AngelOne auth failed for user ${userSub.userId}:`, errorData);
      userSub.isConnected = false;
      
      // Emit authentication error to frontend via Socket.IO (if socket exists)
      if (userSub.socket) {
        userSub.socket.emit('angelone_authentication_failed', {
          type: 'authentication_failed',
          statusCode: 401,
          message: errorData.message || 'Authentication failed - invalid or expired tokens',
          error: errorData.error || '401 Unauthorized',
        });
      }
    });
    
    userSub.angelOneService.on('connected', () => {
      console.log(`✅ AngelOne 'connected' event received for user ${userSub.userId}`);
      userSub.isConnected = true;
      userSub.lastActivity = new Date();
      console.log(`✅ Connected user ${userSub.userId} to AngelOne`);
    });
    
    userSub.angelOneService.on('disconnected', (event: any) => {
      console.log(`🔌 AngelOne disconnected for user ${userSub.userId}:`, event);
      userSub.isConnected = false;
    });

    // Connect with proper error handling
    try {
      console.log(`🔌 Calling angelOneService.connect() for user ${userSub.userId}...`);
      await userSub.angelOneService.connect();
      console.log(`✅ angelOneService.connect() completed for user ${userSub.userId}`);
      console.log(`📊 Connection status: isConnected=${userSub.isConnected}`);
      
      // Set connected status if not already set by event handler
      if (!userSub.isConnected) {
        userSub.isConnected = true;
        userSub.lastActivity = new Date();
        console.log(`✅ Manually set isConnected=true for user ${userSub.userId}`);
      }
    } catch (error: any) {
      // Check if it's a 401 error
      const is401Error =
        error?.message?.includes("401") ||
        error?.statusCode === 401 ||
        error?.code === 401 ||
        error?.message?.includes("Unexpected server response: 401");

      if (is401Error) {
        // Don't throw - emit to frontend instead (if socket exists)
        userSub.isConnected = false;
        if (userSub.socket) {
          userSub.socket.emit('angelone_authentication_failed', {
            type: 'authentication_failed',
            statusCode: 401,
            message: 'Authentication failed - invalid or expired tokens',
            error: error.message || '401 Unauthorized',
          });
        }
        // Don't throw error - let frontend handle it (or log for background subscriptions)
        if (!userSub.socket && !this.isProduction) {
          console.warn(`⚠️ Background subscription authentication failed for user ${userSub.userId}`);
        }
        return;
      }

      // For non-401 errors, still emit to frontend but also throw
      userSub.isConnected = false;
      if (userSub.socket) {
        userSub.socket.emit('angelone_error', {
          type: 'error',
          message: 'Failed to connect to AngelOne',
          error: error.message,
        });
      }
      throw new AppError(`Failed to connect to AngelOne: ${error.message}`, 500);
    }
  }

  /**
   * Batch processing - sends updates every 50ms (not every tick!)
   * Also checks for stopLoss and limitPrice triggers
   */
  private startBatchProcessing(): void {
    // console.log(`🔄 Starting batch processor (interval: ${this.BATCH_INTERVAL_MS}ms)`);
    this.batchInterval = setInterval(() => {
      if (this.updateBuffer.size === 0) {
        // Log every 100 iterations if buffer is empty (to confirm it's running)
        if (Math.random() < 0.01) { // 1% chance to log
          // console.log(`⏳ Batch processor running, buffer empty`);
        }
        return;
      }
      
      // console.log(`🔄 Batch processor processing ${this.updateBuffer.size} updates`);

      // Send to Socket.IO rooms (efficient broadcasting) and check watch entries
      for (const [symbolKey, data] of this.updateBuffer.entries()) {
        // Extract token from symbolKey (format: "token|exchange|mode")
        const symbolKeyToken = symbolKey.split('|')[0].trim();
        // Also try to get token from data itself (in case format is different)
        const dataToken = data.token ? String(data.token).trim() : null;
        // Use dataToken if available, otherwise use symbolKey token
        // Normalize both to ensure consistent matching
        const effectiveToken = dataToken || symbolKeyToken;
        
        // AngelOne sends prices in paisa, convert to rupees (divide by 100)
        // Handle both ltp and currentPrice fields, prefer ltp as it's more reliable
        const rawPrice = data.ltp || data.currentPrice || 0;
        let currentPrice = 0;
        
        if (rawPrice > 0) {
          // Check if price is already in rupees (if it's a reasonable value < 100000)
          // If price > 100000, it's likely in paisa and needs conversion
          // If price < 100000, it might already be in rupees, but we'll convert anyway for consistency
          // AngelOne typically sends prices in paisa, so we always divide by 100
          currentPrice = rawPrice / 100;
          
          // Validate converted price is reasonable (between 0.01 and 100000)
          if (currentPrice < 0.01 || currentPrice > 100000) {
            console.warn(`⚠️ Suspicious price conversion for token ${effectiveToken}:`, {
              rawPrice,
              currentPrice,
              ltp: data.ltp,
              currentPriceField: data.currentPrice,
            });
            // If converted price seems wrong, try using raw price as-is (might already be in rupees)
            if (rawPrice < 100000 && rawPrice > 0.01) {
              currentPrice = rawPrice;
            }
          }
        }

        // Check watch entries for this token and execute if triggered
        // Only process if there are watch entries for this token
        if (effectiveToken && currentPrice > 0) {
          // Try multiple token formats to ensure we find watch entries
          // Some tokens might be stored with different formatting
          const tokenVariants = [
            effectiveToken,
            symbolKeyToken,
            dataToken,
            String(Number(effectiveToken)), // Try numeric format
            String(Number(symbolKeyToken)), // Try numeric format for symbolKey token
          ].filter(Boolean) as string[];
          
          // Remove duplicates
          const uniqueTokens = Array.from(new Set(tokenVariants));
          
          // Check watch entries for all token variants
          for (const tokenVariant of uniqueTokens) {
            const watchEntries = getWatchEntriesByToken(tokenVariant);
            
            if (watchEntries.length > 0) {
             

              this.checkAndExecuteWatchEntriesNew(watchEntries, currentPrice).catch((error) => {
                console.error(`❌ Error processing watch entries for token ${tokenVariant}:`, error);
              });
            }

            if (watchEntries.length > 0) {
              break; // Found entries, no need to check other variants
            }
          }
        }

        // Broadcast to all users in this symbol's room
        const roomName = `symbol:${symbolKey}`;
        const room = this.io.sockets.adapter.rooms.get(roomName);
        const roomSize = room ? room.size : 0;
        
        if (roomSize > 0) {
          // console.log(`📡 Broadcasting market_data_update to room ${roomName} (${roomSize} clients)`, {
          //   token: data.token,
          //   ltp: data.ltp,
          //   currentPrice,
          // });
        } else {
          // console.warn(`⚠️ No clients in room ${roomName} - data not sent!`, {
          //   token: data.token,
          //   ltp: data.ltp,
          // });
        }
        
        this.io.to(roomName).emit('market_data_update', data);
      }

      // Clear buffer
      this.updateBuffer.clear();
    }, this.BATCH_INTERVAL_MS);
  }


  private async checkAndExecuteWatchEntriesNew(watchEntries: any[], currentPrice: number): Promise<void> {
    try {
      for (const entry of watchEntries) {
        if (!entry.isActive || entry.executed) {
          continue; // Skip inactive or already executed entries
        }

        const mongoose = await import('mongoose');
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
          // Get participation
          const { ChallengeParticipation } = await import('../models');
          const participation = await ChallengeParticipation.findById(entry.challengeParticipationId)
            .session(session)
            .populate('challengeId');

          if (!participation) {
            throw new Error('Challenge participation not found');
          }

          let shouldExecute = false;
          let triggerType: 'limitPrice' | 'target' | 'stopLoss' | null = null;

          // Check if this is a target/stopLoss entry (has holdingId) or limit price entry
          // Entries with holdingId are target/stopLoss entries (already have a holding)
          // Entries without holdingId but with limitPrice > 0 are limit price entries (waiting to buy/sell)
          if (entry.holdingId && (entry.target > 0 || entry.stopLoss > 0)) {
            // Target/StopLoss entry - check target and stopLoss conditions
            const isTargetHit = entry.target && entry.target > 0 && (
              (entry.executionType === 'BNSL' && currentPrice >= entry.target) ||
              (entry.executionType === 'SNBL' && currentPrice <= entry.target)
            );
            
            const isStopLossHit = entry.stopLoss && entry.stopLoss > 0 && (
              (entry.executionType === 'BNSL' && currentPrice <= entry.stopLoss) ||
              (entry.executionType === 'SNBL' && currentPrice >= entry.stopLoss)
            );

            if (isTargetHit) {
              shouldExecute = true;
              triggerType = 'target';
            } else if (isStopLossHit) {
              shouldExecute = true;
              triggerType = 'stopLoss';
            }

            if (shouldExecute) {
              // Execute sell order for BNSL or buy order for SNBL
              const triggerPrice = triggerType === 'target' ? entry.target : entry.stopLoss;
              console.log(`🎯 Executing ${triggerType} order for entry ${entry.id} at price ${currentPrice} (trigger: ${triggerPrice})`);

              if (entry.executionType === 'BNSL') {
                // BNSL: Sell the holding
                // Get tradeId from watch entry first (stored when market order with target/stopLoss was created)
                // For limit orders: the watch entry ID IS the trade ID (created via createPendingLimitOrder)
                // For market orders: tradeId is stored in the watch entry
                let tradeIdFromWatch = entry.tradeId;
                
                // For limit orders: if tradeId not in watch entry, the watch entry ID itself is the trade ID
                if (!tradeIdFromWatch && entry.orderType === 'Limit') {
                  tradeIdFromWatch = entry.id;
                }
                
                // If still not found, get it from holding (for legacy entries)
                if (!tradeIdFromWatch) {
                  const { Holding } = await import('../models');
                  const holding = await Holding.findOne({
                    challengeParticipationId: entry.challengeParticipationId,
                    userId: entry.userId,
                    symbol: entry.stockSymbol,
                    marketType: entry.marketType,
                    executionType: entry.executionType,
                  }).session(session);
                  
                  // Get tradeId from holding (this is the original limit order tradeId or market order tradeId)
                  tradeIdFromWatch = holding?.tradeId ? holding.tradeId.toString() : undefined;
                }
                
                // Get the actual trade to use its entryPrice and quantity for accurate profitLoss calculation
                // This ensures we calculate profitLoss for THIS specific trade, not accumulate from others
                const { Trade } = await import('../models');
                let actualTrade = null;
                let tradeEntryPrice = entry.entryPrice;
                let tradeQuantity = entry.quantity;
                let tradeLotSize = entry.lotSize;
                
                if (tradeIdFromWatch) {
                  actualTrade = await Trade.findById(tradeIdFromWatch).session(session);
                  if (actualTrade) {
                    // Use the trade's own entryPrice, quantity, and lotSize for accurate calculation
                    tradeEntryPrice = actualTrade.entryPrice;
                    tradeQuantity = actualTrade.quantity;
                    tradeLotSize = actualTrade.lotSize;
                  }
                }
                
                // Calculate profitLoss accounting for fees using modular function
                // Use the trade's own entryPrice and quantity to ensure accurate calculation for THIS specific trade
                const profitLoss = calculateProfitLoss(
                  entry.marketType as MarketType,
                  currentPrice, // exitPrice
                  tradeEntryPrice, // Use trade's entryPrice, not watch entry's entryPrice
                  tradeQuantity, // Use trade's quantity
                  tradeLotSize // Use trade's lotSize
                );
                
                const payload = {
                  stockSymbol: entry.stockSymbol,
                  price: currentPrice,
                  soldAtPrice: currentPrice,
                  currentPrice: currentPrice,
                  token: entry.token,
                  challengeParticipationId: entry.challengeParticipationId,
                  userId: entry.userId,
                  quantity: entry.quantity, // Use watch entry quantity for the sell order
                  entryPrice: tradeEntryPrice, // Pass trade's entryPrice for reference
                  profitLoss: profitLoss, // Calculated based on trade's own entryPrice
                  lotSize: entry?.lotSize,
                  expiry: entry?.expiry,
                  stockPrice: entry?.stockPrice,
                  tradeId: tradeIdFromWatch, // Pass tradeId from watch entry or holding to update original trade
                };

                await executeSellOrder(
                  payload,
                  entry.userId,
                  session,
                  'BNSL',
                  entry.marketType as 'Equity' | 'Futures' | 'Options'
                );
              } else if (entry.executionType === 'SNBL') {
                // SNBL: Buy back the holding
                // Calculate profitLoss accounting for fees using modular function
                // Note: For SNBL, entryPrice is the sell price, currentPrice is the buy-back price
                const profitLoss = calculateProfitLoss(
                  entry.marketType as MarketType,
                  currentPrice,
                  entry.entryPrice,
                  entry.quantity,
                  entry.lotSize
                );
                // For SNBL, we need to reverse the calculation since we're buying back
                // The profitLoss should be (entryPrice - currentPrice) not (currentPrice - entryPrice)
                // So we negate the result
                const snblProfitLoss = -profitLoss;
                
                const payload = {
                  stockSymbol: entry.stockSymbol,
                  price: currentPrice,
                  token: entry.token,
                  challengeId: entry.challengeParticipationId,
                  userId: entry.userId,
                  quantity: entry.quantity,
                  profitLoss: profitLoss,
                  lotSize: entry?.lotSize,
                  expiry: entry?.expiry,
                  stockPrice: entry?.stockPrice,
                };

                await executeBuyOrder(
                  payload,
                  entry.userId,
                  session,
                  'SNBL',
                  entry.marketType as 'Equity' | 'Futures' | 'Options'
                );
              }
            }
          } else if (!entry.holdingId && entry.limitPrice && entry.limitPrice > 0) {
            // Limit price entry - check limit price conditions
            const isLimitHit = 
              (entry.executionType === 'BNSL' && entry.side === 'Buy' && currentPrice <= entry.limitPrice) ||
              (entry.executionType === 'SNBL' && entry.side === 'Sell' && currentPrice >= entry.limitPrice);

            if (isLimitHit) {
              shouldExecute = true;
              triggerType = 'limitPrice';

              // Check if this is a limit order (has an existing Trade with orderType: 'limit')
              // For limit orders created via createPendingLimitOrder, the watch entry ID is the Trade ID
              const { Trade } = await import('../models');
              const existingLimitTrade = await Trade.findById(entry.id).session(session);
              
              if (existingLimitTrade && existingLimitTrade.orderType === 'limit' && existingLimitTrade.orderStatus === 'open') {
                // This is a limit order - use fillExistingLimitOrder to update the existing trade
                const { TradingService } = await import('./TradingService');
                const tradingService = new TradingService();
                
                await tradingService.fillExistingLimitOrder({
                  tradeId: entry.id,
                  participation,
                  challenge: participation.challengeId,
                  fillPrice: currentPrice,
                  session,
                });
                
                console.log(`✅ Limit order filled via fillExistingLimitOrder: ${entry.id} at price ${currentPrice}`);
              } else {
                // This is a market order with limitPrice (not a limit order) - execute as new order
                // If target/stopLoss is provided, pass tokens and orderType so a new watch entry can be created
                const payload = {
                  stockSymbol: entry.stockSymbol,
                  price: currentPrice,
                  token: entry.token,
                  challengeId: entry.challengeParticipationId,
                  userId: entry.userId,
                  quantity: entry.quantity,
                  stopLoss: entry.stopLoss > 0 ? entry.stopLoss : undefined,
                  target: entry.target && entry.target > 0 ? entry.target : undefined,
                  lotSize: entry?.lotSize,
                  expiry: entry?.expiry,
                  stockPrice: entry?.stockPrice,
                  orderType: "Market" as const, // New watch entry should be Market type (with holdingId)
                  authToken: entry?.authToken,
                  refreshToken: entry?.refreshToken,
                  clientCode: entry?.clientCode,
                  feedToken: entry?.feedToken,
                };

                await executeBuyOrder(
                  payload,
                  entry.userId,
                  session,
                  entry.executionType as 'BNSL' | 'SNBL',
                  entry.marketType as 'Equity' | 'Futures' | 'Options'
                );
              }
            }
          }

          // Mark watch entry as executed if order was executed
          if (shouldExecute && triggerType) {
            const { StockToWatchForLimit } = await import('../models/StockToWatchForLimit');
            await StockToWatchForLimit.findOneAndUpdate(
              {
                _id: entry.id,
                userId: new mongoose.Types.ObjectId(entry.userId),
                challengeParticipationId: new mongoose.Types.ObjectId(entry.challengeParticipationId),
                executed: false,
                isActive: true,
              },
              {
                $set: {
                  executed: true,
                  executedAt: new Date(),
                  isActive: false,
                },
              },
              { session, new: true }
            );

            // Remove from in-memory storage
            removeWatchEntry(entry.id);
            console.log(`✅ ${triggerType} order executed for entry ${entry.id} at price ${currentPrice}`);

            await session.commitTransaction();
          } else {
            await session.abortTransaction();
          }
        } catch (error: any) {
          await session.abortTransaction();
          console.error(`❌ Error executing watch entry ${entry.id}:`, error);
          // Don't throw - continue processing other entries
        } finally {
          session.endSession();
        }
      }
    } catch (error) {
      console.error(`❌ Error checking watch entries:`, error);
    }
  }


  /**
   * Check watch entries for a token and execute orders if stopLoss/limitPrice conditions are met
   * Uses global variable (no DB calls during price check)
   */
  // private async checkAndExecuteWatchEntries(
  //   token: string,
  //   currentPrice: number,
  //   marketData: MarketDataUpdate
  // ): Promise<void> {
  //   try {
  //     // Get watch entries from global storage (fast, no DB call)
  //     const watchEntries = getWatchEntriesByToken(token);

  //     // console.log(`🔍 Checking watch entries for token ${token}:`, {
  //     //   token,
  //     //   currentPrice,
  //     //   watchEntriesCount: watchEntries.length,
  //     //   watchEntries: watchEntries.map(e => ({
  //     //     id: e.id,
  //     //     side: e.side,
  //     //     limitPrice: e.limitPrice,
  //     //     isActive: e.isActive,
  //     //     executed: e.executed,
  //     //     orderType: e.orderType,
  //     //   })),
  //     // });

  //     if (watchEntries.length === 0) {
  //       console.log(`ℹ️ No watch entries found for token ${token}`);
  //       return; // No watch entries for this token
  //     }

  //     // Check each entry to see if it should be triggered
  //     for (const entry of watchEntries) {
  //       if (!entry.isActive || entry.executed) {
  //         console.log(`⏭️ Skipping entry ${entry.id}: isActive=${entry.isActive}, executed=${entry.executed}`);
  //         continue; // Skip inactive or already executed entries
  //       }
        
  //       // console.log(`🔎 Evaluating entry ${entry.id} (${entry.side} ${entry.orderType}):`, {
  //       //   entryId: entry.id,
  //       //   currentPrice: currentPrice.toFixed(2),
  //       //   limitPrice: entry.limitPrice,
  //       //   stopLoss: entry.stopLoss,
  //       //   target: entry.target,
  //       //   side: entry.side,
  //       //   orderType: entry.orderType,
  //       // });

  //       // Ensure entry is subscribed to price updates (if tokens are available)
  //       // This should be done synchronously before price checks to ensure we receive updates
  //       if (entry.authToken && entry.refreshToken && entry.clientCode && entry.feedToken) {
  //         // Check if already subscribed before attempting subscription
  //         const exchange = entry.marketType === 'Equity' ? 'NSE' : 'NFO';
  //         const symbolKey = `${entry.token}|${exchange}|3`;
  //         const userSub = this.userSubscriptions.get(entry.userId);
  //         const isSubscribed = userSub && userSub.subscriptionRefs.has(symbolKey);
          
  //         if (!isSubscribed) {
  //           // Subscribe immediately (fire and forget to avoid blocking)
  //           this.ensureWatchEntrySubscribed({
  //             id: entry.id,
  //             userId: entry.userId,
  //             token: entry.token,
  //             authToken: entry.authToken,
  //             refreshToken: entry.refreshToken,
  //             clientCode: entry.clientCode,
  //             feedToken: entry.feedToken,
  //             marketType: entry.marketType,
  //           }).catch((error) => {
  //             // Log but don't block price checking
  //             console.error(`⚠️ Failed to ensure subscription for watch entry ${entry.id}:`, error.message);
  //           });
  //         }
  //       }

  //       let shouldTrigger = false;
  //       let triggerReason: 'stopLoss' | 'limitPrice' | 'target' | null = null;

  //       // Check stopLoss condition FIRST (highest priority - risk management)
  //       if (entry.stopLoss > 0) {
  //         if (entry.side === 'Buy') {
  //           // For buy orders: trigger if price drops to or below stopLoss
  //           if (currentPrice <= entry.stopLoss) {
  //             shouldTrigger = true;
  //             triggerReason = 'stopLoss';
  //             console.log(`🛑 StopLoss triggered for Buy entry ${entry.id}: ${currentPrice.toFixed(2)} <= ${entry.stopLoss.toFixed(2)}`);
  //           }
  //         } else {
  //           // For sell orders: trigger if price rises to or above stopLoss (stop-loss on short position)
  //           if (currentPrice >= entry.stopLoss) {
  //             shouldTrigger = true;
  //             triggerReason = 'stopLoss';
  //             console.log(`🛑 StopLoss triggered for Sell entry ${entry.id}: ${currentPrice.toFixed(2)} >= ${entry.stopLoss.toFixed(2)}`);
  //           }
  //         }
  //       }

  //       // Check target condition (only if stopLoss didn't trigger)
  //       if (!shouldTrigger && entry.target && entry.target > 0) {
  //         if (entry.side === 'Buy') {
  //           // For buy orders (BNSL): trigger if price reaches or exceeds target (profit taking)
  //           if (currentPrice >= entry.target) {
  //             shouldTrigger = true;
  //             triggerReason = 'target';
  //             console.log(`🎯 Target triggered for Buy entry ${entry.id}: ${currentPrice.toFixed(2)} >= ${entry.target.toFixed(2)}`);
  //           }
  //         } else {
  //           // For sell orders (SNBL): trigger if price drops to or below target
  //           if (currentPrice <= entry.target) {
  //             shouldTrigger = true;
  //             triggerReason = 'target';
  //             console.log(`🎯 Target triggered for Sell entry ${entry.id}: ${currentPrice.toFixed(2)} <= ${entry.target.toFixed(2)}`);
  //           }
  //         }
  //       }

  //       // Check limitPrice condition (only if stopLoss and target didn't trigger)
  //       // For limit orders: Buy executes when price <= limitPrice, Sell executes when price >= limitPrice
  //       // Check limitPrice if it's set (even if 0, as some orders might have limitPrice = 0 for market orders with limits)
  //       if (!shouldTrigger && entry.limitPrice !== undefined && entry.limitPrice !== null) {
  //         const tolerance = this.PRICE_TOLERANCE; // Use configurable tolerance
          
  //         // Enhanced logging for debugging - ALWAYS log to help diagnose issues
  //         const priceDiff = Math.abs(currentPrice - entry.limitPrice);
  //         const shouldTriggerBuy = entry.side === 'Buy' && currentPrice <= (entry.limitPrice + tolerance);
  //         const shouldTriggerSell = entry.side === 'Sell' && currentPrice >= (entry.limitPrice - tolerance);
          
  //         if (!this.isProduction) {
  //           console.log(`🔍 Checking limitPrice for entry ${entry.id}:`, {
  //             entryId: entry.id,
  //             side: entry.side,
  //             currentPrice: currentPrice.toFixed(2),
  //             limitPrice: entry.limitPrice.toFixed(2),
  //             difference: priceDiff.toFixed(4),
  //             tolerance: tolerance.toFixed(2),
  //             orderType: entry.orderType,
  //             isActive: entry.isActive,
  //             executed: entry.executed,
  //             shouldTriggerBuy,
  //             shouldTriggerSell,
  //           });
  //         }
          
  //         if (entry.side === 'Buy') {
  //           // Buy limit order: execute when currentPrice <= limitPrice (buy at or below limit)
  //           if (shouldTriggerBuy) {
  //             shouldTrigger = true;
  //             triggerReason = 'limitPrice';
  //             console.log(`✅ Buy limit order triggered! Entry ${entry.id}: ${currentPrice.toFixed(2)} <= ${(entry.limitPrice + tolerance).toFixed(2)}`);
  //           } else {
  //             // console.log(`❌ Buy limit order NOT triggered for entry ${entry.id}: ${currentPrice.toFixed(2)} > ${(entry.limitPrice + tolerance).toFixed(2)}`);
  //           }
  //         } else {
  //           // Sell limit order: execute when currentPrice >= limitPrice (sell at or above limit)
  //           if (shouldTriggerSell) {
  //             shouldTrigger = true;
  //             triggerReason = 'limitPrice';
  //             console.log(`✅ Sell limit order triggered! Entry ${entry.id}: ${currentPrice.toFixed(2)} >= ${(entry.limitPrice - tolerance).toFixed(2)}`);
  //           } else {
  //             console.log(`❌ Sell limit order NOT triggered for entry ${entry.id}: ${currentPrice.toFixed(2)} < ${(entry.limitPrice - tolerance).toFixed(2)}`);
  //           }
  //         }
  //       }

  //       // Execute order if triggered
  //       if (shouldTrigger && triggerReason) {
  //         console.log(`⚡ Triggering execution for entry ${entry.id} (${triggerReason})`, {
  //           entryId: entry.id,
  //           triggerReason,
  //           currentPrice: currentPrice.toFixed(2),
  //           stopLoss: entry.stopLoss > 0 ? entry.stopLoss.toFixed(2) : 'N/A',
  //           target: entry.target && entry.target > 0 ? entry.target.toFixed(2) : 'N/A',
  //           limitPrice: entry.limitPrice > 0 ? entry.limitPrice.toFixed(2) : 'N/A',
  //           side: entry.side,
  //           orderType: entry.orderType,
  //         });
          
  //         // Mark as executed in global storage immediately (non-blocking)
  //         // This prevents duplicate executions if multiple price updates arrive
  //         const wasUpdated = updateWatchEntry(entry.id, {
  //           executed: true,
  //           isActive: false,
  //         });
          
  //         if (!wasUpdated) {
  //           console.warn(`⚠️ Failed to mark entry ${entry.id} as executed in memory - may have already been processed`);
  //           continue; // Skip if already processed
  //         }

  //         // Execute order asynchronously (don't block market data flow)
  //         // Use setImmediate to ensure execution happens in next event loop cycle
  //         setImmediate(() => {
  //           this.executeWatchOrder(entry, currentPrice, triggerReason, marketData).catch((error) => {
  //             console.error(`❌ Failed to execute watch order ${entry.id}:`, error);
  //             // Revert the executed flag if execution failed
  //             updateWatchEntry(entry.id, {
  //               executed: false,
  //               isActive: true,
  //             });
  //           });
  //         });
  //       }
  //     }
  //   } catch (error: any) {
  //     // Log error but don't block market data broadcasting
  //     if (!this.isProduction) {
  //       console.error('❌ Error checking watch entries:', error);
  //     }
  //   }
  // }

  /**
   * Execute order when watch entry is triggered
   * Updates DB asynchronously (non-blocking)
   */
  private async executeWatchOrder(
    entry: any,
    currentPrice: number,
    triggerReason: 'stopLoss' | 'limitPrice' | 'target',
    marketData: MarketDataUpdate
  ): Promise<void> {
    try {
      console.log(`🎯 Executing watch order: ${entry.id} (${triggerReason})`, {
        entryId: entry.id,
        userId: entry.userId,
        symbol: entry.stockSymbol,
        token: entry.token,
        side: entry.side,
        quantity: entry.quantity,
        entryPrice: entry.entryPrice,
        currentPrice,
        triggerReason,
        stopLoss: entry.stopLoss,
        limitPrice: entry.limitPrice,
        target: entry.target,
        executionType: entry.executionType,
        marketType: entry.marketType,
      });

      // Import TradingServiceHelper functions
      const {
        executeFirstBNSLAndSNBLHelperForEquity,
        executeFirstBNSLAndSNBLHelperForFutures,
        executeFirstBNSLAndSNBLHelperForOptions,
        executeSecondBNSLAndSNBLHelperForEquity,
        executeSecondBNSLAndSNBLHelperForFutures,
        executeSecondBNSLAndSNBLHelperForOptions,
      } = await import('./TradingServiceHelper');

      const mongoose = await import('mongoose');
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        // Get participation to find challengeId
        const { ChallengeParticipation } = await import('../models');
        const participation = await ChallengeParticipation.findById(entry.challengeParticipationId)
          .session(session)
          .populate('challengeId');

        if (!participation) {
          throw new Error('Challenge participation not found');
        }

        const challengeId = participation.challengeId._id.toString();

        // Handle limitPrice execution - execute the order when price matches
        if (triggerReason === 'limitPrice') {
          // Check if this is a limit order (orderType === 'Limit')
          // For limit orders, we need to fill the existing Trade document instead of creating a new one
          if (entry.orderType === 'Limit') {
            const { Trade, StockToWatchForLimit } = await import('../models');
            
            // Try to find the Trade document
            // entry.id could be either:
            // 1. Trade ID (for limit orders created via createPendingLimitOrder)
            // 2. StockToWatchForLimit ID (for watch entries created via executeTrade)
            let existingTrade = await Trade.findById(entry.id).session(session);
            
            // If not found by direct ID, try to find via StockToWatchForLimit
            if (!existingTrade) {
              console.log(`🔍 Trade not found by direct ID ${entry.id}, checking StockToWatchForLimit...`);
              const watchEntryDoc = await StockToWatchForLimit.findById(entry.id).session(session);
              
              if (watchEntryDoc) {
                // For limit orders created via createPendingLimitOrder, the watch entry ID IS the Trade ID
                // But for watch entries created via executeTrade, we need to find the Trade differently
                // Check if there's a Trade with matching criteria
                existingTrade = await Trade.findOne({
                  challengeParticipationId: entry.challengeParticipationId,
                  userId: entry.userId,
                  symbol: entry.stockSymbol,
                  marketType: entry.marketType,
                  side: entry.side.toLowerCase(),
                  orderType: 'limit',
                  orderStatus: 'open',
                }).session(session);
                
                if (!existingTrade) {
                  console.warn(`⚠️ No open Trade found for watch entry ${entry.id}. This might be a Market order with limitPrice, not a Limit order.`);
                  // Fall through to execute as a new order instead of filling existing
                }
              }
            }
            
            // If we found an existing Trade, fill it
            if (existingTrade && existingTrade.orderStatus === 'open') {
              console.log(`✅ Found open Trade ${existingTrade._id} for watch entry ${entry.id}, filling it...`);
              
              // Use TradingService to fill the existing limit order
              await this.tradingService.fillExistingLimitOrder({
                tradeId: existingTrade._id.toString(),
                participation,
                challenge: participation.challengeId,
                fillPrice: currentPrice,
                session,
              });
              
              console.log(`✅ Limit order filled: ${existingTrade._id} at price ${currentPrice}`);
              await session.commitTransaction();
              session.endSession();
              return;
            } else if (existingTrade && existingTrade.orderStatus !== 'open') {
              console.warn(`⚠️ Trade ${existingTrade._id} exists but status is ${existingTrade.orderStatus}, not 'open'. Cannot fill.`);
              throw new Error(`Trade ${existingTrade._id} already filled or cancelled`);
            } else {
              // No Trade found - this might be a Market order with limitPrice, execute as new order
              console.log(`ℹ️ No existing Trade found for watch entry ${entry.id}, executing as new order...`);
              // Fall through to execute as a new order (continue to the scenarios below)
            }
          }
          
          // For limitPrice on executed trades (target/stopLoss scenarios), execute based on side and executionType
          // Scenario 1: Equity + BNSL + Buy side → Buy stock
          if (entry.marketType === 'Equity' && entry.executionType === 'BNSL' && entry.side === 'Buy') {
            await executeFirstBNSLAndSNBLHelperForEquity(
              {
                stockSymbol: entry.stockSymbol,
                price: currentPrice,
                token: entry.token,
                challengeId,
                userId: entry.userId,
                quantity: entry.quantity,
              },
              entry.userId,
              session,
              'BNSL'
            );
            console.log(`✅ LimitPrice order executed (Equity BNSL Buy): ${entry.id}`);
          }
          // Scenario 2: Equity + SNBL + Sell side → Sell stock (requires holding)
          else if (entry.marketType === 'Equity' && entry.executionType === 'SNBL' && entry.side === 'Sell') {
            // For SNBL sell, we need a holding to sell
            const { Holding } = await import('../models');
            const holding = await Holding.findOne({
              challengeParticipationId: entry.challengeParticipationId,
              userId: entry.userId,
              symbol: entry.stockSymbol,
              marketType: 'Equity',
            }).session(session);

            if (!holding) {
              throw new Error('Holding not found for SNBL sell order. Cannot sell without a holding.');
            }

            // Calculate profitLoss using modular function
            const profitLoss = Number(calculateProfitLoss(
              'Equity',
              currentPrice,
              holding.averagePrice,
              entry.quantity
            ).toFixed(2));
            await executeSecondBNSLAndSNBLHelperForEquity(
              {
                price: currentPrice,
                profitLoss,
                currentPrice,
                challengeParticipationId: entry.challengeParticipationId,
                userId: entry.userId,
                token: entry.token,
                symbol: entry.stockSymbol,
                quantity: entry.quantity,
              },
              entry.userId,
              session,
              'SNBL'
            );
            console.log(`✅ LimitPrice order executed (Equity SNBL Sell): ${entry.id}`);
          }
          // Scenario 3: Futures + BNSL + Buy side → Buy future
          else if (entry.marketType === 'Futures' && entry.executionType === 'BNSL' && entry.side === 'Buy') {
            // Get lotSize and expiry from watch entry metadata or payload
            // For now, we'll need to store these in the watch entry or fetch from market data
            // Assuming they're stored in entry or we can get from a previous trade
            const lotSize = entry.lotSize || 50; // Default or fetch from market
            const expiry = entry.expiry || new Date(); // Default or fetch from market
            
            await executeFirstBNSLAndSNBLHelperForFutures(
              {
                stockSymbol: entry.stockSymbol,
                price: currentPrice,
                token: entry.token,
                challengeId,
                userId: entry.userId,
                quantity: entry.quantity,
                lotSize,
                expiry,
              },
              entry.userId,
              session,
              'BNSL'
            );
            console.log(`✅ LimitPrice order executed (Futures BNSL Buy): ${entry.id}`);
          }
          // Scenario 4: Futures + SNBL + Sell side → Sell future (requires holding)
          else if (entry.marketType === 'Futures' && entry.executionType === 'SNBL' && entry.side === 'Sell') {
            const { Holding } = await import('../models');
            const holding = await Holding.findOne({
              challengeParticipationId: entry.challengeParticipationId,
              userId: entry.userId,
              symbol: entry.stockSymbol,
              marketType: 'Futures',
            }).session(session);

            if (!holding) {
              throw new Error('Holding not found for SNBL sell order. Cannot sell without a holding.');
            }

            // Calculate profitLoss using modular function
            const profitLoss = Number(calculateProfitLoss(
              'Futures',
              currentPrice,
              holding.averagePrice,
              entry.quantity,
              holding.lotSize || 1
            ).toFixed(2));
            await executeSecondBNSLAndSNBLHelperForFutures(
              {
                price: currentPrice,
                profitLoss,
                currentPrice,
                challengeParticipationId: entry.challengeParticipationId,
                userId: entry.userId,
                token: entry.token,
                symbol: entry.stockSymbol,
                quantity: entry.quantity,
              },
              entry.userId,
              session,
              'SNBL'
            );
            console.log(`✅ LimitPrice order executed (Futures SNBL Sell): ${entry.id}`);
          }
          // Scenario 5: Options + BNSL + Buy side → Buy option
          else if (entry.marketType === 'Options' && entry.executionType === 'BNSL' && entry.side === 'Buy') {
            const lotSize = entry.lotSize || 50;
            const expiry = entry.expiry || new Date();
            
            await executeFirstBNSLAndSNBLHelperForOptions(
              {
                stockSymbol: entry.stockSymbol,
                price: currentPrice,
                token: entry.token,
                challengeId,
                userId: entry.userId,
                quantity: entry.quantity,
                lotSize,
                expiry,
              },
              entry.userId,
              session,
              'BNSL'
            );
            console.log(`✅ LimitPrice order executed (Options BNSL Buy): ${entry.id}`);
          }
          // Scenario 6: Options + SNBL + Sell side → Sell option (requires holding)
          else if (entry.marketType === 'Options' && entry.executionType === 'SNBL' && entry.side === 'Sell') {
            const { Holding } = await import('../models');
            const holding = await Holding.findOne({
              challengeParticipationId: entry.challengeParticipationId,
              userId: entry.userId,
              symbol: entry.stockSymbol,
              marketType: 'Options',
            }).session(session);

            if (!holding) {
              throw new Error('Holding not found for SNBL sell order. Cannot sell without a holding.');
            }

            // Calculate profitLoss using modular function
            const profitLoss = Number(calculateProfitLoss(
              'Options',
              currentPrice,
              holding.averagePrice,
              entry.quantity,
              holding.lotSize || 1
            ).toFixed(2));
            await executeSecondBNSLAndSNBLHelperForOptions(
              {
                price: currentPrice,
                profitLoss,
                currentPrice,
                challengeParticipationId: entry.challengeParticipationId,
                userId: entry.userId,
                token: entry.token,
                symbol: entry.stockSymbol,
                quantity: entry.quantity,
              },
              entry.userId,
              session,
              'SNBL'
            );
            console.log(`✅ LimitPrice order executed (Options SNBL Sell): ${entry.id}`);
          }
          // Handle existing holdings (target/stopLoss scenarios)
          else if (entry.side === 'Buy' && entry.executionType === 'BNSL') {
            // Existing holding - sell it
            // Calculate profitLoss using modular function
            const profitLoss = Number(calculateProfitLoss(
              entry.marketType as MarketType,
              currentPrice,
              entry.entryPrice,
              entry.quantity,
              entry.lotSize
            ).toFixed(2));
            const totalAmount = Number(((currentPrice * entry.quantity) - 15).toFixed(2));

            await this.tradingService.executeTrade(entry.userId, {
              challengeParticipationId: entry.challengeParticipationId,
              marketType: entry.marketType,
              stockSymbol: entry.stockSymbol,
              quantity: entry.quantity,
              orderType: 'Market',
              side: 'Sell',
              soldAtPrice: currentPrice,
              entryPrice: entry.entryPrice,
              token: entry.token,
              profitLoss,
              totalAmount,
            });
            console.log(`✅ Watch order executed successfully (BNSL Sell): ${entry.id}`);
          }
          else if (entry.side === 'Sell' && entry.executionType === 'SNBL') {
            // Existing holding - buy it back
            // Calculate profitLoss using modular function
            // Note: For SNBL, entryPrice is the sell price, currentPrice is the buy-back price
            const profitLoss = Number(calculateProfitLoss(
              entry.marketType as MarketType,
              currentPrice,
              entry.entryPrice,
              entry.quantity,
              entry.lotSize
            ).toFixed(2));
            // For SNBL, we need to reverse the calculation since we're buying back
            const snblProfitLoss = -profitLoss;
            const totalAmount = Number(((currentPrice * entry.quantity) - 15).toFixed(2));

            await this.tradingService.executeTrade(entry.userId, {
              challengeParticipationId: entry.challengeParticipationId,
              marketType: entry.marketType,
              stockSymbol: entry.stockSymbol,
              quantity: entry.quantity,
              orderType: 'Market',
              side: 'Buy',
              boughtAtPrice: currentPrice,
              entryPrice: entry.entryPrice,
              token: entry.token,
              profitLoss,
              totalAmount,
            });
            console.log(`✅ Watch order executed successfully (SNBL Buy): ${entry.id}`);
          }
          else {
            console.warn(`⚠️ Unsupported watch entry configuration: ${entry.id}`, {
              side: entry.side,
              executionType: entry.executionType,
              marketType: entry.marketType,
              triggerReason,
            });
          }

          await session.commitTransaction();
        } else {
          // Handle target/stopLoss scenarios (existing holdings)
          if (entry.side === 'Buy' && entry.executionType === 'BNSL') {
            // Calculate profitLoss using modular function
            const profitLoss = Number(calculateProfitLoss(
              entry.marketType as MarketType,
              currentPrice,
              entry.entryPrice,
              entry.quantity,
              entry.lotSize
            ).toFixed(2));
            const totalAmount = Number(((currentPrice * entry.quantity) - 15).toFixed(2));

            await this.tradingService.executeTrade(entry.userId, {
              challengeParticipationId: entry.challengeParticipationId,
              marketType: entry.marketType,
              stockSymbol: entry.stockSymbol,
              quantity: entry.quantity,
              orderType: 'Market',
              side: 'Sell',
              soldAtPrice: currentPrice,
              entryPrice: entry.entryPrice,
              token: entry.token,
              profitLoss,
              totalAmount,
            });
            console.log(`✅ Watch order executed successfully (BNSL Sell): ${entry.id}`);
          }
          else if (entry.side === 'Sell' && entry.executionType === 'SNBL') {
            // Calculate profitLoss using modular function
            // Note: For SNBL, entryPrice is the sell price, currentPrice is the buy-back price
            const profitLoss = Number(calculateProfitLoss(
              entry.marketType as MarketType,
              currentPrice,
              entry.entryPrice,
              entry.quantity,
              entry.lotSize
            ).toFixed(2));
            // For SNBL, we need to reverse the calculation since we're buying back
            const snblProfitLoss = -profitLoss;
            const totalAmount = Number(((currentPrice * entry.quantity) - 15).toFixed(2));

            await this.tradingService.executeTrade(entry.userId, {
              challengeParticipationId: entry.challengeParticipationId,
              marketType: entry.marketType,
              stockSymbol: entry.stockSymbol,
              quantity: entry.quantity,
              orderType: 'Market',
              side: 'Buy',
              boughtAtPrice: currentPrice,
              entryPrice: entry.entryPrice,
              token: entry.token,
              profitLoss,
              totalAmount,
            });
            console.log(`✅ Watch order executed successfully (SNBL Buy): ${entry.id}`);
          }
        }

        // Update DB within transaction to ensure consistency
        await StockToWatchForLimit.findByIdAndUpdate(
          entry.id,
          {
            executed: true,
            executedAt: new Date(),
            isActive: false,
          },
          { session }
        );

        await session.commitTransaction();
      } catch (error: any) {
        await session.abortTransaction();
        // Revert the executed flag in memory if transaction failed
        updateWatchEntry(entry.id, {
          executed: false,
          isActive: true,
        });
        throw error;
      } finally {
        session.endSession();
      }
    } catch (error: any) {
      console.error(`❌ Error executing watch order ${entry.id}:`, error);
      throw error; // Re-throw to revert executed flag
    }
  }

  /**
   * Database query throttling - process every 5 seconds (not every tick!)
   */


  /**
   * Cleanup user connection after idle timeout
   */
  private scheduleConnectionCleanup(userId: string): void {
    const userSub = this.userSubscriptions.get(userId);
    if (!userSub) return;

    // Clear existing timeout
    if (userSub.connectionTimeout) {
      clearTimeout(userSub.connectionTimeout);
    }

    // Schedule cleanup
    userSub.connectionTimeout = setTimeout(() => {
      const currentSub = this.userSubscriptions.get(userId);
      if (!currentSub) return;

      // If still no subscriptions, close connection
      if (currentSub.subscriptionRefs.size === 0) {
        if (currentSub.angelOneService) {
          currentSub.angelOneService.disconnect();
          currentSub.angelOneService = null;
        }
        currentSub.isConnected = false;
        
        if (!this.isProduction) {
          console.log(`🔌 Closed idle connection for user ${userId}`);
        }
      }
    }, this.IDLE_TIMEOUT_MS);
  }

  /**
   * Cleanup when user disconnects
   */
  cleanupUser(userId: string): void {
    const userSub = this.userSubscriptions.get(userId);
    if (!userSub) return;

    // Unsubscribe from all symbols
    const symbolKeys = Array.from(userSub.subscriptionRefs.keys());
    for (const symbolKey of symbolKeys) {
      // Set ref count to 0 to force unsubscribe
      const subRef = userSub.subscriptionRefs.get(symbolKey);
      if (subRef) {
        subRef.refCount = 0;
      }
      this.unsubscribe(userId, symbolKey);
    }

    // Clear timeout
    if (userSub.connectionTimeout) {
      clearTimeout(userSub.connectionTimeout);
    }

    // Close connection immediately
    if (userSub.angelOneService) {
      userSub.angelOneService.disconnect();
    }

    // Remove from map
    this.userSubscriptions.delete(userId);
    
    if (!this.isProduction) {
      console.log(`🧹 Cleaned up user ${userId}`);
    }
  }

  /**
   * Get subscription statistics
   */
  getStats(): {
    totalUsers: number;
    activeConnections: number;
    totalSubscriptions: number;
    bufferedUpdates: number;
  } {
    let activeConnections = 0;
    let totalSubscriptions = 0;

    for (const userSub of this.userSubscriptions.values()) {
      if (userSub.isConnected) {
        activeConnections++;
      }
      totalSubscriptions += userSub.subscriptionRefs.size;
    }

    return {
      totalUsers: this.userSubscriptions.size,
      activeConnections,
      totalSubscriptions,
      bufferedUpdates: this.updateBuffer.size,
    };
  }

  /**
   * Automatically subscribe to watch entries that have tokens
   * This is called when a watch entry is created with target/stopLoss/limitPrice
   * Creates a background subscription that doesn't require a socket connection
   */
  async subscribeWatchEntry(entry: {
    id: string;
    userId: string;
    token: string;
    authToken?: string;
    refreshToken?: string;
    clientCode?: string;
    feedToken?: string;
    marketType: 'Equity' | 'Options' | 'Futures';
  }): Promise<void> {
    console.log(`📡 subscribeWatchEntry called for entry ${entry.id}, token ${entry.token}`);
    
    // Only subscribe if tokens are provided
    if (!entry.authToken || !entry.refreshToken || !entry.clientCode || !entry.feedToken) {
      console.log(`⚠️ Watch entry ${entry.id} missing tokens, skipping auto-subscription`);
      return;
    }

    try {
      // Determine exchange based on market type
      const exchange = entry.marketType === 'Equity' ? 'NSE' : 'NFO';
      const symbolKey = `${entry.token}|${exchange}|3`; // Mode 3 = Snap Quote

      // Get or create user subscription
      let userSub = this.userSubscriptions.get(entry.userId);
      
      // Create tokens object
      const tokens: AngelOneTokens = {
        accessToken: entry.authToken,
        refreshToken: entry.refreshToken,
        clientCode: entry.clientCode,
        feedToken: entry.feedToken,
      };

      // If user has an active subscription, use it; otherwise create a background one
      if (!userSub) {
        // Create a background subscription for this user
        // We'll create a minimal user subscription without a socket
        // The subscription will work in the background
        userSub = {
          userId: entry.userId,
          feedToken: tokens.feedToken,
          clientCode: tokens.clientCode,
          socket: null as any, // We'll handle this differently for background subscriptions
          angelOneService: null,
          subscriptionRefs: new Map(),
          isConnected: false,
          lastActivity: new Date(),
          connectionTimeout: null,
        };
        this.userSubscriptions.set(entry.userId, userSub);
      }

      // Update tokens if they differ (user might have refreshed tokens)
      userSub.feedToken = tokens.feedToken;
      userSub.clientCode = tokens.clientCode;

      // Connect if not connected
      if (!userSub.angelOneService || !userSub.isConnected) {
        await this.connectUser(userSub, tokens);
      } else {
        // Update tokens in case they changed
        userSub.angelOneService.setTokens(tokens);
      }

      // Check if already subscribed to this symbolKey
      const existingSubRef = userSub.subscriptionRefs.get(symbolKey);
      if (existingSubRef && existingSubRef.refCount > 0) {
        // Already subscribed, just increment ref count
        existingSubRef.refCount++;
        if (!this.isProduction) {
          console.log(`✅ Watch entry ${entry.id} already subscribed to ${symbolKey} (refCount: ${existingSubRef.refCount})`);
        }
        return;
      }

      // Subscribe to the token (works even without socket for background monitoring)
      if (userSub.socket) {
        await this.subscribe(
          entry.userId,
          userSub.socket,
          tokens,
          symbolKey,
          entry.token,
          exchange,
          3 // Mode 3 = Snap Quote
        );
      } else {
        // For background subscriptions, subscribe directly to AngelOne
        if (userSub.angelOneService) {
          await userSub.angelOneService.subscribe(
            entry.token,
            exchange,
            3, // Mode 3 = Snap Quote
            (data: MarketDataUpdate) => {
              // Store in buffer for batch processing
              this.updateBuffer.set(symbolKey, data);
            }
          );
          // Track the subscription
          const subRef = { refCount: 1, lastUpdate: new Date() };
          userSub.subscriptionRefs.set(symbolKey, subRef);
        }
      }

      console.log(`✅ Successfully subscribed watch entry ${entry.id} to ${symbolKey}`);
    } catch (error: any) {
      console.error(`❌ Failed to subscribe watch entry ${entry.id}:`, error.message);
      throw error;
    }
  }

  /**
   * Initialize subscriptions for all active watch entries with tokens
   * Call this on server startup or periodically
   * Also loads watch entries from database into memory
   */
  async initializeWatchEntrySubscriptions(): Promise<void> {
    try {
      // First, load watch entries from database into memory
      console.log('📊 Loading watch entries from database into memory...');
      await loadWatchEntriesFromDatabase();
      
      // Then, subscribe to price updates for entries with tokens
      const activeWatchEntries = await StockToWatchForLimit.find({
        isActive: true,
        executed: false,
        authToken: { $exists: true, $ne: null },
        refreshToken: { $exists: true, $ne: null },
        clientCode: { $exists: true, $ne: null },
        feedToken: { $exists: true, $ne: null },
      }).lean();

      console.log(`📊 Initializing ${activeWatchEntries.length} watch entry subscriptions`);

      let successCount = 0;
      let errorCount = 0;

      for (const entry of activeWatchEntries) {
        try {
          await this.subscribeWatchEntry({
            id: entry._id.toString(),
            userId: entry.userId.toString(),
            token: entry.token,
            authToken: entry.authToken,
            refreshToken: entry.refreshToken,
            clientCode: entry.clientCode,
            feedToken: entry.feedToken,
            marketType: entry.marketType,
          });
          successCount++;
        } catch (error: any) {
          errorCount++;
          // Log error but continue with other entries
          console.error(`❌ Failed to subscribe watch entry ${entry._id}:`, error.message);
        }
      }

      console.log(`✅ Completed initializing watch entry subscriptions: ${successCount} succeeded, ${errorCount} failed`);
    } catch (error: any) {
      console.error('❌ Failed to initialize watch entry subscriptions:', error.message);
    }
  }

  /**
   * Subscribe to a watch entry when it's first encountered in price checks
   * This ensures watch entries are subscribed even if they weren't subscribed on creation
   */
  async ensureWatchEntrySubscribed(entry: {
    id: string;
    userId: string;
    token: string;
    authToken?: string;
    refreshToken?: string;
    clientCode?: string;
    feedToken?: string;
    marketType: 'Equity' | 'Options' | 'Futures';
  }): Promise<void> {
    // Check if already subscribed
    const exchange = entry.marketType === 'Equity' ? 'NSE' : 'NFO';
    const symbolKey = `${entry.token}|${exchange}|3`;
    const userSub = this.userSubscriptions.get(entry.userId);
    
    if (userSub && userSub.subscriptionRefs.has(symbolKey)) {
      // Already subscribed
      return;
    }

    // Subscribe if tokens are available
    if (entry.authToken && entry.refreshToken && entry.clientCode && entry.feedToken) {
      await this.subscribeWatchEntry(entry);
    }
  }

  /**
   * Cleanup on shutdown
   */
  destroy(): void {
    if (this.batchInterval) {
      clearInterval(this.batchInterval);
    }
    if (this.dbQueryInterval) {
      clearInterval(this.dbQueryInterval);
    }

    // Cleanup all users
    for (const userId of this.userSubscriptions.keys()) {
      this.cleanupUser(userId);
    }
  }
}

