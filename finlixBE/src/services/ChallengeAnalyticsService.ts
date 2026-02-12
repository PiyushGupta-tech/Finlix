import mongoose from 'mongoose';
import { ChallengeParticipation, Challenge, Trade, Holding } from '../models';
import { MarketDataService } from './MarketDataService';
import { AppError } from '../middleware/errorHandler';

export type ChallengeStatusFilter = 'active' | 'inactive' | 'all';

export interface UserChallengeSummary {
  activeChallenges: number;
  totalPL: number;
  totalTrades: number;
  challenges: UserChallengeDetail[];
}

export interface UserChallengeDetail {
  id: string;
  name: string;
  active: boolean;
  phase: 'One' | 'Two' | 'Three';
  status: string;
  uuid: string;
  currentBalance: number;
  cashBalance: number;
  totalPL: number;
  totalTrades: number;
  winRate: number;
  target?: number | null;
  targetAchieved?: number | null;
  targetRemaining?: number | null;
  maxLossAllowed: number;
  totalLoss: number;
  maxDailyDrawdown: number;
  drawdownToday: number;
  tradingHistory: TradingHistoryEntry[];
}

export interface TradingHistoryEntry {
  stockSymbol: string;
  stockName: string;
  boughtOn: Date;
  soldOn: Date | null;
  totalPL: number;
  totalPLPercentage: number;
  profitLoss?: number;
  marketType: string;
  quantity?: number;
  boughtAtPrice?: number;
  soldAtPrice?: number; // Price at which stock was sold (from frontend)
  executionType?: 'BNSL' | 'SNBL'; // Execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
}

export interface HoldingEntry {
  stockSymbol: string;
  stockName: string;
  token?: string; // Token can be string
  boughtPrice: number;
  boughtAtPrice: number;
  soldAtPrice?: number;
  boughtAt: Date;
  percentageChange: number;
  quantity: number;
  currentPrice: number;
  challengeParticipationId: string;
  marketType: string;
  orderType: string;
  tradeId?: string; // ID of the buy trade document
  isQuick?: boolean; // Flag to indicate if this is a quick sell order
  target?: number; // Target price from watch entry (if exists)
  stopLoss?: number; // Stop loss price from watch entry (if exists)
  lotSize?: number; // Lot size for Futures and Options
  expiry?: Date; // Expiry date for Futures and Options
}

export class ChallengeAnalyticsService {
  private marketDataService: MarketDataService;

  constructor() {
    this.marketDataService = new MarketDataService();
  }

  async getUserChallengesSummary(
    userId: string,
    status: ChallengeStatusFilter = 'all'
  ): Promise<UserChallengeSummary> {
    const participationFilter: any = { userId: new mongoose.Types.ObjectId(userId) };

    if (status === 'active') {
      participationFilter.status = 'active';
    } else if (status === 'inactive') {
      participationFilter.status = { $in: ['closed', 'completed'] };
    }

    const participations = await ChallengeParticipation.find(participationFilter)
      .populate('challengeId')
      .lean();

    const details: UserChallengeDetail[] = [];
    let activeCount = 0;
    let totalPL = 0;
    let totalTrades = 0;

    for (const participation of participations) {
      const challenge: any = participation.challengeId;
      if (!challenge) {
        continue;
      }

      const detail = await this.buildChallengeDetail(participation, challenge);
      details.push(detail);

      if (participation.status === 'active') {
        activeCount += 1;
      }

      totalPL += detail.totalPL;
      totalTrades += detail.totalTrades;
    }

    return {
      activeChallenges: activeCount,
      totalPL,
      totalTrades,
      challenges: details,
    };
  }

  async getUserHoldings(
    userId: string,
    challengeParticipationId?: string
  ): Promise<HoldingEntry[]> {
    const filter: any = {
      userId: new mongoose.Types.ObjectId(userId),
    };

    if (challengeParticipationId) {
      if (!mongoose.Types.ObjectId.isValid(challengeParticipationId)) {
        throw new AppError('Invalid challenge participation ID', 400);
      }
      filter.challengeParticipationId = new mongoose.Types.ObjectId(challengeParticipationId);
    }

    const holdings = await Holding.find(filter).lean();

    // Get all holding IDs for batch lookup
    const holdingIds = holdings.map(h => h._id);
    
    // Fetch watch entries for all holdings in one query (using index for fast lookup)
    const { StockToWatchForLimit } = await import('../models/StockToWatchForLimit');
    
    // Build query filter for watch entries
    const watchFilter: any = {
      userId: new mongoose.Types.ObjectId(userId),
      holdingId: { $in: holdingIds },
      isActive: true,
      executed: false,
    };
    
    // If challengeParticipationId is provided, filter by it; otherwise include all participation IDs from holdings
    if (challengeParticipationId) {
      watchFilter.challengeParticipationId = new mongoose.Types.ObjectId(challengeParticipationId);
    } else if (holdings.length > 0) {
      // Get unique challenge participation IDs from holdings
      const participationIds = [...new Set(holdings.map(h => h.challengeParticipationId.toString()))]
        .map(id => new mongoose.Types.ObjectId(id));
      watchFilter.challengeParticipationId = { $in: participationIds };
    }
    
    const watchEntries = await StockToWatchForLimit.find(watchFilter)
      .select('holdingId target stopLoss')
      .lean();
    
    // Create a map for O(1) lookup: holdingId -> { target, stopLoss }
    const watchMap = new Map<string, { target?: number; stopLoss?: number }>();
    for (const watchEntry of watchEntries) {
      if (watchEntry.holdingId) {
        const holdingIdStr = watchEntry.holdingId.toString();
        watchMap.set(holdingIdStr, {
          target: watchEntry.target && watchEntry.target > 0 ? watchEntry.target : undefined,
          stopLoss: watchEntry.stopLoss && watchEntry.stopLoss > 0 ? watchEntry.stopLoss : undefined,
        });
      }
    }
    
    const result: HoldingEntry[] = [];

    for (const holding of holdings) {
      try {
        const marketData = await this.marketDataService.getMarketDataBySymbol(
          holding.symbol,
          holding.marketType
        );

        const currentPrice = marketData?.currentPrice || 0;
        const percentageChange =
          holding.averagePrice > 0
            ? ((currentPrice - holding.averagePrice) / holding.averagePrice) * 100
            : 0;

        // Get target and stopLoss from watch entry map
        const holdingIdStr = holding._id.toString();
        const watchData = watchMap.get(holdingIdStr);

        result.push({
          stockSymbol: holding.symbol,
          stockName: marketData?.name || holding.symbol,
          token: holding.token,
          boughtPrice: holding.averagePrice,
          boughtAtPrice: holding.boughtAtPrice,
          soldAtPrice: holding.soldAtPrice, // Price at which the holding was last sold (if partially/fully sold)
          boughtAt: holding.createdAt,
          percentageChange,
          quantity: holding.quantity,
          currentPrice,
          challengeParticipationId: holding.challengeParticipationId.toString(),
          marketType: holding.marketType,
          orderType: holding.orderType as 'market' | 'limit',
          tradeId: holding.tradeId?.toString(), // Include trade ID
          isQuick: holding.isQuick, // Include isQuick flag
          target: watchData?.target, // Target price from watch entry
          stopLoss: watchData?.stopLoss, // Stop loss price from watch entry
          lotSize: holding.lotSize && holding.lotSize > 0 ? holding.lotSize : undefined, // Lot size for Futures and Options
          expiry: holding.expiry || undefined, // Expiry date for Futures and Options
        });
      } catch (error) {
        // Skip holdings with no market data
      }
    }

    return result;
  }

  private async buildChallengeDetail(participation: any, challenge: any): Promise<UserChallengeDetail> {
    const phase = this.mapPhase(participation.currentPhase);
    const isActive = participation.status === 'active';
    const netPL = participation.totalProfit - participation.totalLoss;
    const winRate =
      participation.totalTrades > 0
        ? (participation.winTrades / participation.totalTrades) * 100
        : 0;

    const phaseTargets = this.computePhaseTargets(participation, challenge);

    const trades = await Trade.find({
      challengeParticipationId: participation._id,
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const tradingHistory = trades.map<TradingHistoryEntry>(trade => ({
      stockSymbol: trade.symbol,
      stockName: trade.symbol,
      boughtOn: trade.openedAt,
      soldOn: trade.closedAt || null,
      totalPL: trade.profitLoss || 0,
      totalPLPercentage:
        trade.profitLoss && trade.totalAmount
          ? (trade.profitLoss / trade.totalAmount) * 100
          : 0,
      profitLoss: trade.profitLoss ?? 0,
      marketType: trade.marketType,
      quantity: trade.quantity,
      boughtAtPrice: trade.entryPrice,
      soldAtPrice: trade.exitPrice, // Price at which stock was sold (from frontend)
      executionType: trade.executionType, // Execution type: BNSL or SNBL
    }));

    const maxLossAllowed = participation.initialBalance * (challenge.maxDrawdown / 100);
    const maxDailyDrawdown = participation.initialBalance * (challenge.dailyDrawdown / 100);

    return {
      id: participation._id.toString(),
      name: challenge.name,
      active: isActive,
      phase,
      status: participation.status,
      uuid: participation._id.toString(),
      currentBalance: participation.currentBalance,
      cashBalance: participation.cashBalance,
      totalPL: netPL,
      totalTrades: participation.totalTrades,
      winRate,
      target: phaseTargets.target,
      targetAchieved: phaseTargets.targetAchieved,
      targetRemaining: phaseTargets.targetRemaining,
      maxLossAllowed,
      totalLoss: participation.totalLoss,
      maxDailyDrawdown,
      drawdownToday: participation.drawdownToday,
      tradingHistory,
    };
  }

  private computePhaseTargets(participation: any, challenge: any) {
    let targetPercent: number | null = null;
    let phaseProfit = 0;

    if (participation.currentPhase === 'phase1') {
      targetPercent = challenge.phase1Target;
      phaseProfit = participation.phase1Profit;
    } else if (participation.currentPhase === 'phase2') {
      targetPercent = challenge.phase2Target;
      phaseProfit = participation.phase2Profit;
    } else {
      targetPercent = null;
      phaseProfit = participation.phase3Profit;
    }

    if (targetPercent === null) {
      return {
        target: null,
        targetAchieved: null,
        targetRemaining: null,
      };
    }

    const targetAmount = participation.initialBalance * (targetPercent / 100);
    const targetAchieved = Math.min(phaseProfit, targetAmount);
    const targetRemaining = Math.max(targetAmount - phaseProfit, 0);

    return {
      target: targetAmount,
      targetAchieved,
      targetRemaining,
    };
  }

  private mapPhase(phase: string): 'One' | 'Two' | 'Three' {
    switch (phase) {
      case 'phase1':
        return 'One';
      case 'phase2':
        return 'Two';
      default:
        return 'Three';
    }
  }
}

export const challengeAnalyticsService = new ChallengeAnalyticsService();


