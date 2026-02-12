import { Response, NextFunction } from 'express';
import { referralService } from '../services/ReferralService';
import { ResponseHandler } from '../utils/response';
import { CustomRequest } from '../types';

export class ReferralController {
  public static async validateCode(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const code = (req.params.code || '').trim();
      const result = await referralService.validateReferralCode(code);
      ResponseHandler.success(res, result, 'Referral code validation result');
    } catch (error) {
      next(error);
    }
  }

  public static async getDashboard(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const data = await referralService.getDashboard(userId);
      ResponseHandler.success(res, data, 'Referral dashboard retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getReferredUsers(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const data = await referralService.getReferredUsers(userId, page, limit);
      ResponseHandler.success(res, data, 'Referred users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async createSubReferral(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const data = await referralService.createSubReferral(userId, req.body);
      ResponseHandler.success(res, data, 'Referral created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public static async getSubReferrals(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const data = await referralService.getSubReferrals(userId, page, limit);
      ResponseHandler.success(res, data, 'Sub-referrals retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getReferredUserDetail(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const referralUserId = req.user?._id?.toString();
      const { userId: referredUserId } = req.params;
      if (!referralUserId || !referredUserId) {
        throw new Error('Missing user IDs');
      }
      const data = await referralService.getReferredUserDetail(referralUserId, referredUserId);
      ResponseHandler.success(res, data, 'User detail retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getSubscriptions(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const data = await referralService.getSubscriptions(userId, page, limit);
      ResponseHandler.success(res, data, 'Subscriptions retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getEarnings(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const data = await referralService.getEarnings(userId, page, limit);
      ResponseHandler.success(res, data, 'Earnings retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getMyCode(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user?._id?.toString();
      if (!userId) {
        throw new Error('User not authenticated');
      }
      const data = await referralService.getMyCode(userId);
      ResponseHandler.success(res, data, 'Referral code retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}
