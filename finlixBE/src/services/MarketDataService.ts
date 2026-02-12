import { MarketData, IMarketData } from '../models';
import { BaseService, PaginationOptions, FilterOptions, PaginatedResult } from './BaseService';
import { AppError } from '../middleware/errorHandler';
import mongoose from 'mongoose';

export interface MarketDataFilterOptions extends FilterOptions {
  exchange?: string;
  isActive?: boolean;
  sector?: string;
  industry?: string;
  minPrice?: number;
  maxPrice?: number;
  minVolume?: number;
  maxVolume?: number;
}

export interface MarketDataUpdateOptions {
  symbol: string;
  exchange?: string;
  currentPrice?: number;
  openPrice?: number;
  highPrice?: number;
  lowPrice?: number;
  previousClose?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  marketCap?: number;
  sector?: string;
  industry?: string;
}

export class MarketDataService extends BaseService<IMarketData> {
  constructor() {
    super(MarketData);
  }

  /**
   * Get market data with pagination and filtering
   */
  async getMarketData(
    filterOptions: MarketDataFilterOptions = {},
    paginationOptions: PaginationOptions = { page: 1, limit: 10 }
  ): Promise<PaginatedResult<IMarketData>> {
    const filter = this.buildMarketDataFilter(filterOptions);
    return await this.findWithPagination(filter, paginationOptions);
  }

  /**
   * Get market data by symbol
   */
  async getMarketDataBySymbol(symbol: string, marketType?: string): Promise<IMarketData | null> {
    const exchange = this.resolveExchange(marketType);
    return await this.model.findOne({ symbol: symbol.toUpperCase(), exchange });
  }

  /**
   * Get market data by symbol or throw error
   */
  async getMarketDataBySymbolOrThrow(symbol: string, marketType?: string): Promise<IMarketData> {
    const marketData = await this.getMarketDataBySymbol(symbol, marketType);
    if (!marketData) {
      throw new AppError(`Market data not found for symbol ${symbol}`, 404);
    }
    return marketData;
  }

  /**
   * Update market data from API
   * Note: This method is not implemented. External API integration needs to be configured.
   */
  async updateMarketDataFromAPI(symbol: string, exchange: string = 'NSE'): Promise<IMarketData> {
    throw new AppError('Market data API integration is not configured', 501);
  }

  private resolveExchange(marketTypeOrExchange?: string): string {
    if (!marketTypeOrExchange) {
      return 'NSE';
    }

    const value = marketTypeOrExchange.toUpperCase();

    if (['NSE', 'BSE', 'NFO', 'MCX'].includes(value)) {
      return value;
    }

    switch (value) {
      case 'OPTIONS':
      case 'FUTURES':
        return 'NFO';
      case 'EQUITY':
      default:
        return 'NSE';
    }
  }

  /**
   * Update multiple market data from API
   * Note: This method is not implemented. External API integration needs to be configured.
   */
  async updateBulkMarketDataFromAPI(symbols: Array<{ symbol: string; exchange: string }>): Promise<IMarketData[]> {
    throw new AppError('Market data API integration is not configured', 501);
  }

  /**
   * Search symbols
   * Note: This method searches in local database only. External API integration needs to be configured.
   */
  async searchSymbols(query: string): Promise<any[]> {
    try {
      const results = await this.model.find({
        $or: [
          { symbol: { $regex: query, $options: 'i' } },
          { name: { $regex: query, $options: 'i' } },
        ],
        isActive: true,
      }).limit(50);
      
      return results.map(data => ({
        symbol: data.symbol,
        name: data.name,
        exchange: data.exchange,
        currentPrice: data.currentPrice,
      }));
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get historical data for a symbol
   * Note: This method is not implemented. External API integration needs to be configured.
   */
  async getHistoricalData(
    symbol: string,
    exchange: string = 'NSE',
    interval: string = 'ONE_MINUTE',
    fromDate: string,
    toDate: string
  ): Promise<any> {
    throw new AppError('Historical data API integration is not configured', 501);
  }

  /**
   * Get market status
   * Returns market status for all exchanges (NSE, BSE, etc.)
   * Returns data even when market is closed
   */
  async getMarketStatus(): Promise<{ market: string; status: string; isOpen: boolean; currentTime: string; nextOpenTime?: string; nextCloseTime?: string }[]> {
    // Get current time in IST (Asia/Kolkata)
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    
    // Format: "YYYY-MM-DD, HH:MM:SS"
    const parts = formatter.formatToParts(now);
    const year = parseInt(parts.find(p => p.type === 'year')?.value || '0');
    const month = parseInt(parts.find(p => p.type === 'month')?.value || '1') - 1;
    const day = parseInt(parts.find(p => p.type === 'day')?.value || '1');
    const hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0');
    const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0');
    const second = parseInt(parts.find(p => p.type === 'second')?.value || '0');
    
    // Create a date object for IST time
    const istTime = new Date(Date.UTC(year, month, day, hour, minute, second));
    
    const currentHour = hour;
    const currentMinute = minute;
    const currentDay = istTime.getUTCDay(); // 0 = Sunday, 6 = Saturday
    
    // Market hours: 9:15 AM to 3:30 PM IST (Monday to Friday)
    const marketOpenHour = 9;
    const marketOpenMinute = 15;
    const marketCloseHour = 15;
    const marketCloseMinute = 30;
    
    // Check if it's a weekday (Monday = 1, Friday = 5)
    const isWeekday = currentDay >= 1 && currentDay <= 5;
    
    // Calculate current time in minutes since midnight
    const currentTimeInMinutes = currentHour * 60 + currentMinute;
    const openTimeInMinutes = marketOpenHour * 60 + marketOpenMinute;
    const closeTimeInMinutes = marketCloseHour * 60 + marketCloseMinute;
    
    // Determine if market is open
    const isMarketOpen = isWeekday && currentTimeInMinutes >= openTimeInMinutes && currentTimeInMinutes < closeTimeInMinutes;
    
    // Calculate next open/close times
    let nextOpenTime: string | undefined;
    let nextCloseTime: string | undefined;
    
    if (!isMarketOpen) {
      if (!isWeekday) {
        // If it's weekend, next open is Monday 9:15 AM
        const daysUntilMonday = currentDay === 0 ? 1 : 8 - currentDay;
        const nextOpen = new Date(istTime);
        nextOpen.setUTCDate(istTime.getUTCDate() + daysUntilMonday);
        nextOpen.setUTCHours(marketOpenHour, marketOpenMinute, 0, 0);
        nextOpenTime = nextOpen.toISOString();
      } else if (currentTimeInMinutes < openTimeInMinutes) {
        // Market opens today
        const nextOpen = new Date(istTime);
        nextOpen.setUTCHours(marketOpenHour, marketOpenMinute, 0, 0);
        nextOpenTime = nextOpen.toISOString();
      } else {
        // Market closed for today, opens tomorrow (or next Monday if Friday)
        const nextOpen = new Date(istTime);
        if (currentDay === 5) {
          // Friday, next open is Monday
          nextOpen.setUTCDate(istTime.getUTCDate() + 3);
        } else {
          nextOpen.setUTCDate(istTime.getUTCDate() + 1);
        }
        nextOpen.setUTCHours(marketOpenHour, marketOpenMinute, 0, 0);
        nextOpenTime = nextOpen.toISOString();
      }
    } else {
      // Market is open, show close time
      const nextClose = new Date(istTime);
      nextClose.setUTCHours(marketCloseHour, marketCloseMinute, 0, 0);
      nextCloseTime = nextClose.toISOString();
    }
    
    const statusText = isMarketOpen ? 'Market is open' : 'Market is closed';
    
    // Format current time as IST ISO string
    const currentTimeISO = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}.000+05:30`;
    
    // Return status for all major Indian exchanges
    return [
      {
        market: 'NSE',
        status: statusText,
        isOpen: isMarketOpen,
        currentTime: currentTimeISO,
        nextOpenTime: nextOpenTime,
        nextCloseTime: nextCloseTime,
      },
      {
        market: 'BSE',
        status: statusText,
        isOpen: isMarketOpen,
        currentTime: currentTimeISO,
        nextOpenTime: nextOpenTime,
        nextCloseTime: nextCloseTime,
      },
    ];
  }

  /**
   * Get active market data
   */
  async getActiveMarketData(): Promise<IMarketData[]> {
    return await this.findAll({ isActive: true });
  }

  /**
   * Get market data by exchange
   */
  async getMarketDataByExchange(exchange: string): Promise<IMarketData[]> {
    return await this.findAll({ exchange, isActive: true });
  }

  /**
   * Get top gainers
   */
  async getTopGainers(limit: number = 10): Promise<IMarketData[]> {
    return await this.model
      .find({ isActive: true, changePercent: { $gt: 0 } })
      .sort({ changePercent: -1 })
      .limit(limit);
  }

  /**
   * Get top losers
   */
  async getTopLosers(limit: number = 10): Promise<IMarketData[]> {
    return await this.model
      .find({ isActive: true, changePercent: { $lt: 0 } })
      .sort({ changePercent: 1 })
      .limit(limit);
  }

  /**
   * Get most active stocks by volume
   */
  async getMostActive(limit: number = 10): Promise<IMarketData[]> {
    return await this.model
      .find({ isActive: true, volume: { $gt: 0 } })
      .sort({ volume: -1 })
      .limit(limit);
  }

  /**
   * Get market data by sector
   */
  async getMarketDataBySector(sector: string): Promise<IMarketData[]> {
    return await this.findAll({ sector, isActive: true });
  }

  /**
   * Get market data by industry
   */
  async getMarketDataByIndustry(industry: string): Promise<IMarketData[]> {
    return await this.findAll({ industry, isActive: true });
  }

  /**
   * Update market data manually
   */
  async updateMarketData(symbol: string, updateData: MarketDataUpdateOptions): Promise<IMarketData> {
    this.validateObjectId(symbol);
    
    const marketData = await this.model.findOneAndUpdate(
      { symbol: symbol.toUpperCase() },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!marketData) {
      throw new AppError('Market data not found', 404);
    }

    return marketData;
  }

  /**
   * Deactivate market data
   */
  async deactivateMarketData(symbol: string, exchange: string = 'NSE'): Promise<IMarketData> {
    const marketData = await this.model.findOneAndUpdate(
      { symbol: symbol.toUpperCase(), exchange },
      { isActive: false },
      { new: true }
    );

    if (!marketData) {
      throw new AppError('Market data not found', 404);
    }

    return marketData;
  }

  /**
   * Clean up old market data
   */
  async cleanupOldData(daysToKeep: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const result = await this.model.deleteMany({
      lastUpdated: { $lt: cutoffDate },
      isActive: false,
    });

    return result.deletedCount || 0;
  }

  /**
   * Get market statistics
   */
  async getMarketStatistics(): Promise<any> {
    try {
      const stats = await this.model.aggregate([
        {
          $match: { isActive: true }
        },
        {
          $group: {
            _id: null,
            totalSymbols: { $sum: 1 },
            totalVolume: { $sum: '$volume' },
            averagePrice: { $avg: '$currentPrice' },
            gainers: {
              $sum: { $cond: [{ $gt: ['$changePercent', 0] }, 1, 0] }
            },
            losers: {
              $sum: { $cond: [{ $lt: ['$changePercent', 0] }, 1, 0] }
            },
            unchanged: {
              $sum: { $cond: [{ $eq: ['$changePercent', 0] }, 1, 0] }
            }
          }
        }
      ]);

      return stats[0] || {
        totalSymbols: 0,
        totalVolume: 0,
        averagePrice: 0,
        gainers: 0,
        losers: 0,
        unchanged: 0
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Build filter for market data queries
   */
  private buildMarketDataFilter(options: MarketDataFilterOptions): any {
    const filter: any = {};

    // Search filter
    if (options.search) {
      filter.$or = [
        { symbol: { $regex: options.search, $options: 'i' } },
        { name: { $regex: options.search, $options: 'i' } },
      ];
    }

    // Exchange filter
    if (options.exchange) {
      filter.exchange = options.exchange;
    }

    // Active status filter
    if (options.isActive !== undefined) {
      filter.isActive = options.isActive;
    }

    // Sector filter
    if (options.sector) {
      filter.sector = options.sector;
    }

    // Industry filter
    if (options.industry) {
      filter.industry = options.industry;
    }

    // Price range filter
    if (options.minPrice !== undefined || options.maxPrice !== undefined) {
      filter.currentPrice = {};
      if (options.minPrice !== undefined) {
        filter.currentPrice.$gte = options.minPrice;
      }
      if (options.maxPrice !== undefined) {
        filter.currentPrice.$lte = options.maxPrice;
      }
    }

    // Volume range filter
    if (options.minVolume !== undefined || options.maxVolume !== undefined) {
      filter.volume = {};
      if (options.minVolume !== undefined) {
        filter.volume.$gte = options.minVolume;
      }
      if (options.maxVolume !== undefined) {
        filter.volume.$lte = options.maxVolume;
      }
    }

    return filter;
  }

  /**
   * Validate ObjectId format
   */
  private validateObjectId(id: string): void {
    if (!this.isValidObjectId(id)) {
      throw new AppError('Invalid market data ID format', 400);
    }
  }

  /**
   * Check if string is valid ObjectId
   */
  private isValidObjectId(id: string): boolean {
    return mongoose.Types.ObjectId.isValid(id);
  }
}
