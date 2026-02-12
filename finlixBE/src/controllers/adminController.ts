import { Request, Response, NextFunction } from 'express';
import { ResponseHandler } from '../utils/response';
import { adminService } from '../services/AdminService';
import { CustomRequest } from '../types';

export class AdminController {
  public static async getDashboardData(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getDashboardData();
      ResponseHandler.success(res, data, 'Admin dashboard data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async listAllUsers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.listAllUsers();
      ResponseHandler.success(res, data, 'Admin user list retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async changeStatusForUser(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.changeUserStatus(req.body);
      ResponseHandler.success(res, data, 'User status updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getUserDetails(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getUserDetails({
        userName: req.query.userName as string | undefined,
        userID: req.query.userID as string | undefined,
      });
      ResponseHandler.success(res, data, 'User details retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getWithdrawalHistory(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getWithdrawalHistory();
      ResponseHandler.success(res, data, 'Withdrawal history retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getChallengeApprovalHistory(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const data = await adminService.getChallengeApprovalHistory();
      ResponseHandler.success(res, data, 'Challenge approval history retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async approveOrRejectWithdrawalRequest(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }
      const data = await adminService.approveOrRejectWithdrawalRequest(req.user._id.toString(), req.body);
      ResponseHandler.success(res, data, 'Withdrawal decision processed successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async approveOrRejectChallengeBuyRequest(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }
      const data = await adminService.approveOrRejectChallengeBuyRequest(req.user._id.toString(), req.body);
      ResponseHandler.success(res, data, 'Challenge purchase decision processed successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getUsersInAllPhases(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getUsersInAllPhases();
      ResponseHandler.success(res, data, 'Users in phases retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async getNotifications(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const data = await adminService.getNotifications(limit);
      ResponseHandler.success(res, data, 'Admin notifications retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async changeUserPassword(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.changeUserPassword(req.body);
      ResponseHandler.success(res, data, 'User password changed successfully');
    } catch (error) {
      next(error);
    }
  }
}


