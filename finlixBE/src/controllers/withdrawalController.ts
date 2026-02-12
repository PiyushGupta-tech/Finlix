import { Response, NextFunction } from 'express';
import { CustomRequest } from '../types';
import { ResponseHandler } from '../utils/response';
import { withdrawalService } from '../services/WithdrawalService';
import { AppError } from '../middleware/errorHandler';

export class WithdrawalController {
  public static async requestWithdrawal(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('User not authenticated', 401);
      }

      const withdrawal = await withdrawalService.requestWithdrawal(req.user._id.toString(), req.body);
      ResponseHandler.success(res, withdrawal, 'Withdrawal request submitted successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public static async getPendingWithdrawals(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const withdrawals = await withdrawalService.getPendingWithdrawals();
      ResponseHandler.success(res, withdrawals, 'Pending withdrawals retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async approveWithdrawal(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('Admin not authenticated', 401);
      }

      const { id } = req.params;
      const withdrawal = await withdrawalService.approveWithdrawal(req.user._id.toString(), {
        withdrawalId: id,
        transactionId: req.body.transactionId,
        notes: req.body.notes,
      });

      ResponseHandler.success(res, withdrawal, 'Withdrawal approved successfully');
    } catch (error) {
      next(error);
    }
  }

  public static async completeWithdrawal(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('Admin not authenticated', 401);
      }

      const { id } = req.params;
      const withdrawal = await withdrawalService.completeWithdrawal(req.user._id.toString(), {
        withdrawalId: id,
        transactionId: req.body.transactionId,
        notes: req.body.notes,
      });

      ResponseHandler.success(res, withdrawal, 'Withdrawal marked as completed');
    } catch (error) {
      next(error);
    }
  }

  public static async rejectWithdrawal(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError('Admin not authenticated', 401);
      }

      const { id } = req.params;
      const withdrawal = await withdrawalService.rejectWithdrawal(req.user._id.toString(), {
        withdrawalId: id,
        reason: req.body.reason,
      });

      ResponseHandler.success(res, withdrawal, 'Withdrawal rejected successfully');
    } catch (error) {
      next(error);
    }
  }
}


