import { Request, Response, NextFunction } from 'express';
import { tradingService } from '../services/TradingService';
import { ResponseHandler } from '../utils/response';
import { CustomRequest } from '../types';
import { AppError } from '../middleware/errorHandler';

export class TradeController {
  public static async executeTrade(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('User not authenticated', 401);
      }

      const result = await tradingService.executeTrade(req.user._id.toString(), req.body);
      ResponseHandler.success(res, result, 'Trade executed successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public static async cancelTrade(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      const result = await tradingService.cancelOrder(req.user._id.toString(), id, req.body);
      ResponseHandler.success(res, result, 'Trade cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}


