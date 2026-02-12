import mongoose from 'mongoose';
import { Withdrawal, ChallengeParticipation, Holding } from '../models';
import { AppError } from '../middleware/errorHandler';
import { activityLogService } from './ActivityLogService';

interface BankDetailsPayload {
  accountNumber: string;
  ifscCode: string;
  accountHolderName: string;
  bankName?: string;
}

export interface WithdrawalRequestPayload {
  challengeParticipationId: string;
  amount: number;
  bankDetails: BankDetailsPayload;
  notes?: string;
}

export interface WithdrawalApprovalPayload {
  withdrawalId: string;
  transactionId?: string;
  notes?: string;
}

export interface WithdrawalCompletionPayload {
  withdrawalId: string;
  transactionId?: string;
  notes?: string;
}

export interface WithdrawalRejectionPayload {
  withdrawalId: string;
  reason: string;
}

export class WithdrawalService {
  async requestWithdrawal(userId: string, payload: WithdrawalRequestPayload) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const participation = await ChallengeParticipation.findOne({
        _id: payload.challengeParticipationId,
        userId,
      })
        .session(session)
        .populate('challengeId');

      if (!participation) {
        throw new AppError('Challenge participation not found', 404);
      }

      if (participation.status !== 'active' || participation.currentPhase !== 'phase3') {
        throw new AppError('Withdrawals are allowed only in phase 3 of active challenges', 400);
      }

      const holdingsCount = await Holding.countDocuments({
        challengeParticipationId: participation._id,
        userId: participation.userId,
      }).session(session);

      if (holdingsCount > 0) {
        throw new AppError('Please close all open positions before requesting withdrawal', 400);
      }

      if (payload.amount <= 0) {
        throw new AppError('Withdrawal amount must be greater than zero', 400);
      }

      const availableProfit = participation.cashBalance - participation.initialBalance;
      if (availableProfit <= 0) {
        throw new AppError('No withdrawable profit available', 400);
      }

      if (payload.amount > availableProfit) {
        throw new AppError('Requested amount exceeds available profit', 400);
      }

      participation.cashBalance -= payload.amount;
      participation.currentBalance = participation.cashBalance;
      await participation.save({ session });

      const withdrawal = await Withdrawal.create(
        [
          {
            userId,
            participationId: participation._id,
            amount: payload.amount,
            coinsUsed: payload.amount,
            status: 'pending',
            bankDetails: payload.bankDetails,
            notes: payload.notes,
          },
        ],
        { session }
      );

      await activityLogService.log({
        entityType: 'withdrawal',
        entityId: withdrawal[0]._id,
        userId,
        action: 'withdrawal_requested',
        message: payload.notes,
        metadata: {
          participationId: participation._id,
          amount: payload.amount,
        },
      });

      await session.commitTransaction();
      session.endSession();
      return withdrawal[0];
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  async getPendingWithdrawals() {
    return Withdrawal.find({ status: 'pending' })
      .populate('participationId')
      .populate('userId')
      .sort({ createdAt: -1 })
      .lean();
  }

  async approveWithdrawal(adminId: string, payload: WithdrawalApprovalPayload) {
    const withdrawal = await Withdrawal.findById(payload.withdrawalId);
    if (!withdrawal) {
      throw new AppError('Withdrawal request not found', 404);
    }

    if (withdrawal.status !== 'pending') {
      throw new AppError('Withdrawal request already processed', 400);
    }

    withdrawal.status = 'approved';
    withdrawal.approvedBy = new mongoose.Types.ObjectId(adminId);
    withdrawal.approvedAt = new Date();
    withdrawal.transactionId = payload.transactionId;
    if (payload.notes) {
      withdrawal.notes = payload.notes;
    }

    await withdrawal.save();

    await activityLogService.log({
      entityType: 'withdrawal',
      entityId: withdrawal._id,
      userId: withdrawal.userId,
      adminId,
      action: 'withdrawal_approved',
      message: payload.notes,
      metadata: {
        amount: withdrawal.amount,
        transactionId: payload.transactionId,
      },
    });

    return withdrawal;
  }

  async completeWithdrawal(adminId: string, payload: WithdrawalCompletionPayload) {
    const withdrawal = await Withdrawal.findById(payload.withdrawalId);
    if (!withdrawal) {
      throw new AppError('Withdrawal request not found', 404);
    }

    if (!['pending', 'approved'].includes(withdrawal.status)) {
      throw new AppError('Withdrawal request cannot be completed', 400);
    }

    withdrawal.status = 'completed';
    withdrawal.processedBy = new mongoose.Types.ObjectId(adminId);
    withdrawal.processedAt = new Date();
    if (payload.transactionId) {
      withdrawal.transactionId = payload.transactionId;
    }
    if (payload.notes) {
      withdrawal.notes = payload.notes;
    }

    await withdrawal.save();

    await activityLogService.log({
      entityType: 'withdrawal',
      entityId: withdrawal._id,
      userId: withdrawal.userId,
      adminId,
      action: 'withdrawal_completed',
      message: payload.notes,
      metadata: {
        amount: withdrawal.amount,
        transactionId: withdrawal.transactionId,
      },
    });

    return withdrawal;
  }

  async rejectWithdrawal(adminId: string, payload: WithdrawalRejectionPayload) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const withdrawal = await Withdrawal.findById(payload.withdrawalId).session(session);
      if (!withdrawal) {
        throw new AppError('Withdrawal request not found', 404);
      }

      if (withdrawal.status !== 'pending') {
        throw new AppError('Withdrawal request already processed', 400);
      }

      const participation = await ChallengeParticipation.findById(withdrawal.participationId)
        .session(session);

      if (!participation) {
        throw new AppError('Challenge participation not found', 404);
      }

      participation.cashBalance += withdrawal.amount;
      participation.currentBalance = participation.cashBalance;
      await participation.save({ session });

      withdrawal.status = 'failed';
      withdrawal.failureReason = payload.reason;
      withdrawal.processedBy = new mongoose.Types.ObjectId(adminId);
      withdrawal.processedAt = new Date();
      await withdrawal.save({ session });

      await activityLogService.log({
        entityType: 'withdrawal',
        entityId: withdrawal._id,
        userId: withdrawal.userId,
        adminId,
        action: 'withdrawal_rejected',
        message: payload.reason,
        metadata: {
          amount: withdrawal.amount,
        },
      });

      await session.commitTransaction();
      session.endSession();

      return withdrawal;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  private handleError(error: any): AppError {
    if (error instanceof AppError) {
      return error;
    }
    return new AppError(error.message || 'Withdrawal operation failed', 500, false);
  }
}

export const withdrawalService = new WithdrawalService();


