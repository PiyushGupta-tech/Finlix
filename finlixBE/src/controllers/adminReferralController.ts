import { Response, NextFunction } from 'express';
import { adminReferralService } from '../services/AdminReferralService';
import { ResponseHandler } from '../utils/response';
import { CustomRequest } from '../types';

export class AdminReferralController {
  public static async createReferral(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const data = await adminReferralService.createReferralUser(req.body);
      ResponseHandler.success(res, data, 'Referral user created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public static async listReferrals(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const data = await adminReferralService.listReferralUsers(page, limit);
      ResponseHandler.success(res, data, 'Referral users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async updateReferral(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const data = await adminReferralService.updateReferralUser(id, req.body);
      ResponseHandler.success(res, data, 'Referral user updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getAffiliateSummary(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const data = await adminReferralService.getAffiliateSummary();
      ResponseHandler.success(res, data, 'Affiliate summary retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getReferralStats(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const data = await adminReferralService.getReferralStats(id);
      ResponseHandler.success(res, data, 'Referral stats retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}
