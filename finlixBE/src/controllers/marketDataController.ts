import { Request, Response, NextFunction } from 'express';
import { ResponseHandler } from '../utils/response';
import { MarketDataService } from '../services';
import { CustomRequest } from '../types';

export class MarketDataController {
  private static marketDataService = new MarketDataService();

  /**
   * Get market data with pagination and filtering
   */
  public static async getMarketData(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        page = 1,
        limit = 10,
        sort = 'lastUpdated',
        order = 'desc',
        search,
        exchange,
        isActive,
        sector,
        industry,
        minPrice,
        maxPrice,
        minVolume,
        maxVolume,
      } = req.query;

      const filterOptions = {
        search: search as string,
        exchange: exchange as string,
        isActive: isActive ? isActive === 'true' : undefined,
        sector: sector as string,
        industry: industry as string,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        minVolume: minVolume ? Number(minVolume) : undefined,
        maxVolume: maxVolume ? Number(maxVolume) : undefined,
      };

      const paginationOptions = {
        page: Number(page),
        limit: Number(limit),
        sort: sort as string,
        order: order as 'asc' | 'desc',
      };

      const result = await MarketDataController.marketDataService.getMarketData(filterOptions, paginationOptions);
      ResponseHandler.success(res, result, 'Market data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get market data by symbol
   */
  public static async getMarketDataBySymbol(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { symbol, exchange = 'NSE' } = req.params;
      
      let marketData = await MarketDataController.marketDataService.getMarketDataBySymbol(symbol, exchange);
      
      if (!marketData) {
        // Try to fetch from API
        marketData = await MarketDataController.marketDataService.updateMarketDataFromAPI(symbol, exchange);
      }

      ResponseHandler.success(res, marketData, 'Market data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update market data from API
   */
  public static async updateMarketDataFromAPI(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { symbol, exchange = 'NSE' } = req.params;
      
      const marketData = await MarketDataController.marketDataService.updateMarketDataFromAPI(symbol, exchange);
      ResponseHandler.success(res, marketData, 'Market data updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update multiple market data from API
   */
  public static async updateBulkMarketDataFromAPI(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { symbols } = req.body;
      
      if (!Array.isArray(symbols) || symbols.length === 0) {
        throw new Error('Symbols array is required');
      }

      const marketData = await MarketDataController.marketDataService.updateBulkMarketDataFromAPI(symbols);
      ResponseHandler.success(res, marketData, 'Bulk market data updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search symbols
   */
  public static async searchSymbols(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { q } = req.query;
      
      if (!q) {
        throw new Error('Search query is required');
      }

      const symbols = await MarketDataController.marketDataService.searchSymbols(q as string);
      ResponseHandler.success(res, symbols, 'Symbols retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get historical data
   */
  public static async getHistoricalData(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { symbol, exchange = 'NSE' } = req.params;
      const { interval = 'ONE_MINUTE', fromDate, toDate } = req.query;
      
      if (!fromDate || !toDate) {
        throw new Error('fromDate and toDate are required');
      }

      const historicalData = await MarketDataController.marketDataService.getHistoricalData(
        symbol,
        exchange,
        interval as string,
        fromDate as string,
        toDate as string
      );
      
      ResponseHandler.success(res, historicalData, 'Historical data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get market status
   */
  public static async getMarketStatus(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const marketStatus = await MarketDataController.marketDataService.getMarketStatus();
      ResponseHandler.success(res, marketStatus, 'Market status retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get top gainers
   */
  public static async getTopGainers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { limit = 10 } = req.query;
      const topGainers = await MarketDataController.marketDataService.getTopGainers(Number(limit));
      ResponseHandler.success(res, topGainers, 'Top gainers retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get top losers
   */
  public static async getTopLosers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { limit = 10 } = req.query;
      const topLosers = await MarketDataController.marketDataService.getTopLosers(Number(limit));
      ResponseHandler.success(res, topLosers, 'Top losers retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get most active stocks
   */
  public static async getMostActive(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { limit = 10 } = req.query;
      const mostActive = await MarketDataController.marketDataService.getMostActive(Number(limit));
      ResponseHandler.success(res, mostActive, 'Most active stocks retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get market data by exchange
   */
  public static async getMarketDataByExchange(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { exchange } = req.params;
      const marketData = await MarketDataController.marketDataService.getMarketDataByExchange(exchange);
      ResponseHandler.success(res, marketData, 'Market data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get market data by sector
   */
  public static async getMarketDataBySector(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { sector } = req.params;
      const marketData = await MarketDataController.marketDataService.getMarketDataBySector(sector);
      ResponseHandler.success(res, marketData, 'Market data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get market data by industry
   */
  public static async getMarketDataByIndustry(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { industry } = req.params;
      const marketData = await MarketDataController.marketDataService.getMarketDataByIndustry(industry);
      ResponseHandler.success(res, marketData, 'Market data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get market statistics
   */
  public static async getMarketStatistics(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const statistics = await MarketDataController.marketDataService.getMarketStatistics();
      ResponseHandler.success(res, statistics, 'Market statistics retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get active market data
   */
  public static async getActiveMarketData(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const marketData = await MarketDataController.marketDataService.getActiveMarketData();
      ResponseHandler.success(res, marketData, 'Active market data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}
