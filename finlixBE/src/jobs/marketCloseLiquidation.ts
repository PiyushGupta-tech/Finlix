import mongoose from 'mongoose';
import { ChallengeParticipation, Holding } from '../models';
import { executeSecondBNSLAndSNBLHelperForEquity, executeFirstBNSLAndSNBLHelperForEquity } from '../services/TradingServiceHelper';
import { AppError } from '../middleware/errorHandler';
import { AngelOneWebSocketService, MarketDataUpdate } from '../services/AngelOneWebSocketService';

const IST_OFFSET_MINUTES = 330;

// Get market close time from environment variable (format: "HH:MM" in IST, e.g., "15:30")
const MARKET_CLOSE_TIME = process.env.MARKET_CLOSE_TIME || '15:30';
const [MARKET_CLOSE_HOUR, MARKET_CLOSE_MINUTE] = MARKET_CLOSE_TIME.split(':').map(Number);

let timeoutHandle: NodeJS.Timeout | null = null;

/**
 * Fetch current prices (LTP) for multiple tokens using Angel One WebSocket
 * Similar to how limit orders fetch prices via SubscriptionManager
 * @param tokens - Array of unique tokens to fetch prices for
 * @param exchange - Exchange code (NSE, BSE, etc.), defaults to 'NSE'
 * @returns Map of token -> currentPrice (LTP)
 */
async function fetchPricesFromAngelOneWebSocket(
  tokens: string[],
  exchange: string = 'NSE'
): Promise<Map<string, number>> {
  const priceMap = new Map<string, number>();
  
  // Get tokens from environment variables
  const accessToken = process.env.ANGELONE_ACCESS_TOKEN;
  const refreshToken = process.env.ANGELONE_REFRESH_TOKEN;
  const feedToken = process.env.ANGELONE_FEED_TOKEN;
  const clientCode = process.env.ANGELONE_CLIENT_CODE;

  if (!accessToken || !refreshToken || !feedToken || !clientCode) {
    console.error('⚠️ Angel One credentials not configured in environment variables');
    return priceMap;
  }

  if (tokens.length === 0) {
    return priceMap;
  }

  // Remove duplicates
  const uniqueTokens = Array.from(new Set(tokens.filter(t => t && t.trim() !== '')));

  if (uniqueTokens.length === 0) {
    return priceMap;
  }

  let angelOneService: AngelOneWebSocketService | null = null;

  try {
    console.log(`🔌 Connecting to Angel One WebSocket to fetch prices for ${uniqueTokens.length} tokens...`);

    // Create AngelOneWebSocketService instance
    angelOneService = new AngelOneWebSocketService();

    // Set tokens from environment variables
    angelOneService.setTokens({
      accessToken,
      refreshToken,
      feedToken,
      clientCode,
    });

    // Connect to WebSocket
    await angelOneService.connect();
    console.log(`✅ Connected to Angel One WebSocket`);

    // Wait a bit for connection to stabilize
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Subscribe to all tokens and collect prices
    const receivedPrices = new Map<string, number>();
    const subscriptionIds: string[] = [];
    const priceReceivedFlags = new Map<string, boolean>();

    // Set up subscriptions for all tokens
    for (const token of uniqueTokens) {
      const trimmedToken = token.trim();
      priceReceivedFlags.set(trimmedToken, false);

      try {
        // Subscribe with mode 1 (LTP) for faster updates
        const subscriptionId = await angelOneService.subscribe(
          trimmedToken,
          exchange,
          1, // Mode 1 = LTP (Last Traded Price)
          (data: MarketDataUpdate) => {
            const price = data.ltp || 0;
            if (price > 0) {
              receivedPrices.set(trimmedToken, price);
              priceReceivedFlags.set(trimmedToken, true);
              console.log(`📊 Received price for token ${trimmedToken}: ${price}`);
            }
          }
        );
        subscriptionIds.push(subscriptionId);
        console.log(`✅ Subscribed to token ${trimmedToken}, subscriptionId: ${subscriptionId}`);
      } catch (error: any) {
        console.error(`❌ Failed to subscribe to token ${trimmedToken}:`, error.message);
      }
    }

    // Wait for price updates (give it a few seconds to receive data)
    console.log(`⏳ Waiting for price updates (subscribed to ${subscriptionIds.length} tokens)...`);
    
    // Wait up to 5 seconds for prices, but check if we've received all prices
    const maxWaitTime = 5000; // 5 seconds
    const checkInterval = 200; // Check every 200ms
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      const receivedCount = Array.from(priceReceivedFlags.values()).filter(flag => flag).length;
      if (receivedCount === uniqueTokens.length) {
        console.log(`✅ Received all ${receivedCount} prices`);
        break;
      }
      await new Promise(resolve => setTimeout(resolve, checkInterval));
    }

    // Copy received prices to priceMap
    receivedPrices.forEach((price, token) => {
      priceMap.set(token, price);
    });

    console.log(`✅ Fetched prices for ${priceMap.size} out of ${uniqueTokens.length} tokens`);

    // Unsubscribe from all subscriptions
    for (const subscriptionId of subscriptionIds) {
      try {
        angelOneService.unsubscribe(subscriptionId);
      } catch (error: any) {
        console.warn(`⚠️ Error unsubscribing from ${subscriptionId}:`, error.message);
      }
    }

  } catch (error: any) {
    console.error(`❌ Error fetching prices from Angel One WebSocket:`, error.message);
  } finally {
    // Disconnect WebSocket
    if (angelOneService) {
      try {
        angelOneService.disconnect();
        console.log(`🔌 Disconnected from Angel One WebSocket`);
      } catch (error: any) {
        console.warn(`⚠️ Error disconnecting from Angel One WebSocket:`, error.message);
      }
    }
  }

  return priceMap;
}

export async function scheduleMarketCloseLiquidation(): Promise<void> {
  // Check if we should run immediately (if it's past 3:30 PM IST)
  const istNow = getCurrentISTDate();
  const todayCloseTime = new Date(istNow);
  todayCloseTime.setHours(MARKET_CLOSE_HOUR, MARKET_CLOSE_MINUTE, 0, 0);
  
  if (istNow >= todayCloseTime && isTradingDay(istNow)) {
    // If it's past 3:30 PM and it's a trading day, run immediately
    await liquidateAllHoldings().catch(error =>
      console.error('Failed to perform initial market close liquidation', error)
    );
  }
  
  scheduleNextLiquidation();
}

export function stopMarketCloseLiquidation(): void {
  if (timeoutHandle) {
    clearTimeout(timeoutHandle);
    timeoutHandle = null;
  }
}

async function liquidateAllHoldings(): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Convert to IST before proceeding with liquidation
    const now = getCurrentISTDate();
    console.log(`🔄 Starting market close liquidation at ${now.toISOString()} (IST)`);

    // Get all active participations
    const activeParticipations = await ChallengeParticipation.find({
      status: 'active',
    })
      .populate('challengeId')
      .session(session)
      .lean();

    console.log(`📊 Found ${activeParticipations.length} active participations`);

    // Collect all Equity holdings across all participations
    const allEquityHoldings: Array<{ holding: any; participation: any }> = [];
    
    for (const participation of activeParticipations) {
      const equityHoldings = await Holding.find({
        challengeParticipationId: participation._id,
        userId: participation.userId,
        marketType: 'Equity', // Only Equity holdings
      })
        .session(session)
        .lean();

      for (const holding of equityHoldings) {
        if (holding.token) {
          allEquityHoldings.push({ holding, participation });
        }
      }
    }

    console.log(`📈 Found ${allEquityHoldings.length} total Equity holdings to liquidate`);

    // Fetch all prices at once using WebSocket (similar to limit order execution)
    const uniqueTokens = Array.from(new Set(
      allEquityHoldings
        .map(item => item.holding.token)
        .filter((token): token is string => !!token)
    ));

    console.log(`🔌 Fetching prices for ${uniqueTokens.length} unique tokens via WebSocket...`);
    const priceMap = await fetchPricesFromAngelOneWebSocket(uniqueTokens, 'NSE');
    console.log(`✅ Fetched prices for ${priceMap.size} tokens`);

    let totalLiquidated = 0;
    let totalErrors = 0;

    // Group holdings by participation for processing
    const holdingsByParticipation = new Map<string, Array<{ holding: any; participation: any }>>();
    
    for (const item of allEquityHoldings) {
      const participationId = item.participation._id.toString();
      if (!holdingsByParticipation.has(participationId)) {
        holdingsByParticipation.set(participationId, []);
      }
      holdingsByParticipation.get(participationId)!.push(item);
    }

    // Process each participation
    for (const [participationId, holdings] of holdingsByParticipation) {
      try {
        const participation = activeParticipations.find(p => p._id.toString() === participationId);
        if (!participation) continue;

        console.log(`📈 Processing ${holdings.length} Equity holdings for participation ${participationId}`);

        // Get participation document (not lean) for liquidation
        const participationDoc = await ChallengeParticipation.findById(participationId)
          .session(session);

        if (!participationDoc) {
          continue;
        }

        // Process each Equity holding
        for (const { holding } of holdings) {
          try {
            // Get current price from WebSocket-fetched prices
            let currentPrice: number;
            
            const token = holding.token.trim();
            const fetchedPrice = priceMap.get(token);

            if (fetchedPrice && fetchedPrice > 0) {
              currentPrice = fetchedPrice;
              console.log(`✅ Using WebSocket price for ${holding.symbol} (token ${token}): ${currentPrice}`);
            } else {
              // Fallback: Use boughtAtPrice if price not available
              console.warn(`⚠️ Price not available from WebSocket for ${holding.symbol} (token ${token}), using boughtAtPrice: ${holding.boughtAtPrice}`);
              currentPrice = holding.boughtAtPrice;
            }

            // Execute trade based on executionType
            if (holding.executionType === 'BNSL') {
              // BNSL: Sell the holding (we bought, now sell)
              const profitLoss = Number(((currentPrice - holding.averagePrice) * holding.quantity).toFixed(2));
              
              await executeSecondBNSLAndSNBLHelperForEquity(
                {
                  price: currentPrice,
                  profitLoss:profitLoss-30,
                  currentPrice,
                  challengeParticipationId: participation._id.toString(),
                  userId: participation.userId.toString(),
                  token: holding.token,
                  symbol: holding.symbol,
                  quantity: holding.quantity,
                },
                participation.userId.toString(),
                session,
                'BNSL'
              );
              
              console.log(`✅ Liquidated BNSL holding ${holding._id} for ${holding.symbol} at price ${currentPrice}`);
            } else if (holding.executionType === 'SNBL') {
              // SNBL: Buy back the holding (we sold, now buy back)
              // For SNBL, we need to calculate the cost
              const cost = currentPrice * holding.quantity + 15;
              
              // Check if participation has enough balance
              if (participationDoc.cashBalance < cost) {
                console.warn(`⚠️ Insufficient balance for SNBL buy-back of ${holding.symbol}, skipping`);
                continue;
              }
              const profitLoss = Number(((holding.averagePrice-currentPrice) * holding.quantity).toFixed(2));


              await executeSecondBNSLAndSNBLHelperForEquity(
                {
                  price: currentPrice,
                  profitLoss:  profitLoss - 30 ,
                  currentPrice,
                  challengeParticipationId: participation._id.toString(),
                  userId: participation.userId.toString(),
                  token: holding.token,
                  symbol: holding.symbol,
                  quantity: holding.quantity,
                },
                participation.userId.toString(),
                session,
                'SNBL'
              );
              
              console.log(`✅ Liquidated SNBL holding ${holding._id} for ${holding.symbol} at price ${currentPrice}`);
            } else {
              // No executionType specified - default to BNSL behavior (sell)
              console.warn(`⚠️ Holding ${holding._id} has no executionType, defaulting to BNSL (sell)`);
              const profitLoss = Number(((holding.averagePrice-currentPrice) * holding.quantity).toFixed(2));
              
              await executeSecondBNSLAndSNBLHelperForEquity(
                {
                  price: currentPrice,
                  profitLoss:  profitLoss - 30 ,
                  currentPrice,
                  challengeParticipationId: participation._id.toString(),
                  userId: participation.userId.toString(),
                  token: holding.token,
                  symbol: holding.symbol,
                  quantity: holding.quantity,
                },
                participation.userId.toString(),
                session,
                'BNSL'
              );
              
              console.log(`✅ Liquidated holding ${holding._id} for ${holding.symbol} at price ${currentPrice} (default BNSL)`);
            }
          } catch (error: any) {
            console.error(`❌ Failed to liquidate holding ${holding._id} for ${holding.symbol}:`, error.message);
            // Continue with next holding
          }
        }

        totalLiquidated++;
        console.log(`✅ Processed Equity holdings for participation ${participationId}`);
      } catch (error: any) {
        totalErrors++;
        console.error(`❌ Failed to liquidate holdings for participation ${participationId}:`, error.message);
        // Continue with next participation
      }
    }

    await session.commitTransaction();
    session.endSession();

    console.log(`✅ Market close liquidation completed:`);
    console.log(`   - Participations processed: ${totalLiquidated}`);
    console.log(`   - Errors: ${totalErrors}`);
    console.log(`   - Total active participations: ${activeParticipations.length}`);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error('❌ Market close liquidation failed:', error);
    throw error;
  }
}

function scheduleNextLiquidation(): void {
  const msUntilNextLiquidation = getMsUntilNextMarketClose();

  timeoutHandle = setTimeout(async () => {
    const istNow = getCurrentISTDate();
    
    // Only run on trading days (Monday-Friday)
    if (isTradingDay(istNow)) {
      await liquidateAllHoldings().catch(error =>
        console.error('Failed to perform market close liquidation', error)
      );
    } else {
      console.log('📅 Skipping market close liquidation - not a trading day');
    }
    
    scheduleNextLiquidation();
  }, msUntilNextLiquidation);

  const nextRun = new Date(Date.now() + msUntilNextLiquidation);
  console.log(`⏰ Next market close liquidation scheduled for: ${nextRun.toISOString()}`);
}

function getMsUntilNextMarketClose(): number {
  const istNow = getCurrentISTDate();
  let nextClose = new Date(istNow);
  nextClose.setHours(MARKET_CLOSE_HOUR, MARKET_CLOSE_MINUTE, 0, 0);

  // If we've already passed today's close time, schedule for tomorrow
  if (istNow >= nextClose) {
    nextClose.setDate(nextClose.getDate() + 1);
  }

  // If tomorrow is not a trading day, find the next trading day
  while (!isTradingDay(nextClose)) {
    nextClose.setDate(nextClose.getDate() + 1);
  }

  return nextClose.getTime() - istNow.getTime();
}

function isTradingDay(date: Date): boolean {
  const day = date.getDay();
  // Monday = 1, Friday = 5, Sunday = 0, Saturday = 6
  return day >= 1 && day <= 5; // Monday to Friday
}

function getCurrentISTDate(): Date {
  const now = new Date();
  const utcMillis = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMillis + IST_OFFSET_MINUTES * 60 * 1000);
}

