import { Request, Response, NextFunction } from 'express';
import { ResponseHandler } from '../utils/response';
import { challengeParticipationService } from '../services/ChallengeParticipationService';
import { CustomRequest } from '../types';
import { AppError } from '../middleware/errorHandler';
import { StockToWatchForLimit } from '../models/StockToWatchForLimit';
import mongoose from 'mongoose';

export class ChallengeParticipationController {
  public static async requestPurchase(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('User not authenticated', 401);
      }

      const result = await challengeParticipationService.requestChallengePurchase(
        req.user._id.toString(),
        req.body
      );

      ResponseHandler.success(res, result, 'Challenge purchase requested successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public static async getPendingPurchases(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const participations = await challengeParticipationService.getPendingPurchases();
      ResponseHandler.success(res, participations, 'Pending challenge purchases retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async approvePurchase(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('Admin not authenticated', 401);
      }

      const { id } = req.params;
      const participation = await challengeParticipationService.approveChallengePurchase(
        req.user._id.toString(),
        {
          participationId: id,
          notes: req.body.notes,
        }
      );

      ResponseHandler.success(res, participation, 'Challenge purchase approved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async rejectPurchase(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('Admin not authenticated', 401);
      }

      const { id } = req.params;
      const participation = await challengeParticipationService.rejectChallengePurchase(
        req.user._id.toString(),
        {
          participationId: id,
          reason: req.body.reason,
        }
      );

      ResponseHandler.success(res, participation, 'Challenge purchase rejected successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getMyStocksToWatch(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('User not authenticated', 401);
      }

      const { userId, challengeParticipationId } = req.body;

      // Validate that the userId matches the authenticated user
      if (userId !== req.user._id.toString()) {
        throw new AppError('User ID mismatch. You can only retrieve your own stocks to watch.', 403);
      }

      // Validate ObjectIds
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError('Invalid userId', 400);
      }

      if (!mongoose.Types.ObjectId.isValid(challengeParticipationId)) {
        throw new AppError('Invalid challengeParticipationId', 400);
      }

      // Query StockToWatchForLimit for Limit orders
      const stocksToWatch = await StockToWatchForLimit.find({
        userId: new mongoose.Types.ObjectId(userId),
        challengeParticipationId: new mongoose.Types.ObjectId(challengeParticipationId),
        orderType: 'Limit',
        isActive: true,
        executed: false,
      })
        .sort({ createdAt: -1 }) // Most recent first
        .lean();

      ResponseHandler.success(
        res,
        stocksToWatch,
        'Stocks to watch retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }
}


