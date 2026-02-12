import mongoose from 'mongoose';
import {
  Challenge,
  ChallengeParticipation,
  Payment,
  ReferralEarning,
  User,
  IChallengeParticipation,
  IChallenge,
} from '../models';
import { AppError } from '../middleware/errorHandler';
import { activityLogService } from './ActivityLogService';

export interface ChallengePurchaseRequest {
  challengeId?: string;
  transactionId: string;
  paymentReference?: string;
  amount?: number;
  notes?: string;
}

export interface ChallengePurchaseResult {
  participation: IChallengeParticipation;
  paymentId: string;
}

export interface ChallengeApprovalPayload {
  participationId: string;
  notes?: string;
}

export interface ChallengeRejectionPayload {
  participationId: string;
  reason: string;
}

export class ChallengeParticipationService {
  /**
   * Request a new challenge purchase (offline payment flow)
   */
  async requestChallengePurchase(
    userId: string,
    payload: ChallengePurchaseRequest
  ): Promise<ChallengePurchaseResult> {
    const challenge = payload.challengeId
      ? await Challenge.findById(payload.challengeId)
      : await Challenge.findOne({ isActive: true }).sort({ createdAt: 1 });

    if (!challenge || !challenge.isActive) {
      throw new AppError('No active challenge available for purchase', 404);
    }

    const initialBalance = challenge.accountSize;
    if (!initialBalance) {
      throw new AppError('Challenge configuration missing account size', 400);
    }

    const amount = payload.amount ?? challenge.challengeCost;
    if (!amount || amount <= 0) {
      throw new AppError('Invalid payment amount', 400);
    }

    const session = await mongoose.startSession();
    let transactionStarted = false;

    try {
      await session.startTransaction();
      transactionStarted = true;

      const result = await this.createChallengePurchaseRecords(
        userId,
        challenge,
        amount,
        initialBalance,
        payload,
        session
      );

      await session.commitTransaction();
      session.endSession();
      return result;
    } catch (error) {
      if (transactionStarted) {
        await session.abortTransaction().catch(() => undefined);
      }
      session.endSession();

      if (this.isTransactionNotSupportedError(error)) {
        try {
          return await this.createChallengePurchaseRecords(
            userId,
            challenge,
            amount,
            initialBalance,
            payload
          );
        } catch (fallbackError) {
          throw this.handleError(fallbackError);
        }
      }

      throw this.handleError(error);
    }
  }

  /**
   * Approve a pending challenge purchase (admin)
   */
  async approveChallengePurchase(
    adminId: string,
    payload: ChallengeApprovalPayload
  ): Promise<IChallengeParticipation> {
    const participation = await ChallengeParticipation.findById(payload.participationId).populate('challengeId');

    if (!participation) {
      throw new AppError('Challenge participation not found', 404);
    }

    if (participation.status !== 'pendingApproval') {
      throw new AppError('Challenge participation already processed', 400);
    }

    const payment = participation.paymentId ? await Payment.findById(participation.paymentId) : null;

    if (payment) {
      payment.status = 'approved';
      payment.approvedBy = new mongoose.Types.ObjectId(adminId);
      payment.approvalNotes = payload.notes;
      payment.approvedAt = new Date();
      await payment.save({ validateBeforeSave: false });
    }

    participation.status = 'active';
    participation.isActive = true;
    participation.currentPhase = 'phase1';
    participation.currentBalance = participation.initialBalance;
    participation.cashBalance = participation.initialBalance;
    participation.phase1StartBalance = participation.initialBalance;
    participation.phase1Profit = 0;
    participation.phase2Profit = 0;
    participation.phase3Profit = 0;
    participation.totalProfit = 0;
    participation.totalLoss = 0;
    participation.winTrades = 0;
    participation.lossTrades = 0;
    participation.totalTrades = 0;
    participation.drawdownToday = 0;
    participation.totalDrawdown = 0;
    participation.lastDrawdownReset = new Date();
    participation.approvedBy = new mongoose.Types.ObjectId(adminId);
    participation.approvedAt = new Date();
    participation.startDate = new Date();
    await participation.save({ validateBeforeSave: false });

    await activityLogService.log({
      entityType: 'challenge_participation',
      entityId: participation._id,
      userId: participation.userId,
      adminId,
      action: 'challenge_purchase_approved',
      message: payload.notes,
      metadata: {
        paymentId: payment?._id,
      },
    });

    if (payment) {
      await activityLogService.log({
        entityType: 'payment',
        entityId: payment._id,
        userId: participation.userId,
        adminId,
        action: 'payment_approved',
        message: payload.notes,
      });

      // Create referral earning if user was referred
      const referredUser = await User.findById(participation.userId).select('referredBy');
      if (referredUser?.referredBy) {
        const referrer = await User.findById(referredUser.referredBy).select('referralCommission referralIsActive role');
        if (referrer && referrer.role === 'referral' && referrer.referralIsActive !== false) {
          const commissionPercent = referrer.referralCommission ?? 10;
          const challengeAmount = payment.amount ?? 0;
          const commissionAmount = Math.round((challengeAmount * commissionPercent) / 100 * 100) / 100;
          if (commissionAmount > 0) {
            await ReferralEarning.create({
              referralUserId: referrer._id,
              referredUserId: participation.userId,
              challengeParticipationId: participation._id,
              paymentId: payment._id,
              challengeAmount,
              commissionPercent,
              commissionAmount,
              status: 'pending',
            });
          }
        }
      }
    }

    return participation;
  }

  /**
   * Reject a pending challenge purchase (admin)
   */
  async rejectChallengePurchase(
    adminId: string,
    payload: ChallengeRejectionPayload
  ): Promise<IChallengeParticipation> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const participation = await ChallengeParticipation.findById(payload.participationId)
        .session(session);

      if (!participation) {
        throw new AppError('Challenge participation not found', 404);
      }

      if (participation.status !== 'pendingApproval') {
        throw new AppError('Challenge participation already processed', 400);
      }

      participation.status = 'closed';
      participation.isActive = false;
      participation.failureReason = 'manual';
      participation.closedBy = new mongoose.Types.ObjectId(adminId);
      participation.closedAt = new Date();
      participation.endDate = new Date();
      await participation.save({ session });

      if (participation.paymentId) {
        await Payment.findByIdAndUpdate(
          participation.paymentId,
          {
            status: 'cancelled',
            approvalNotes: payload.reason,
            approvedBy: new mongoose.Types.ObjectId(adminId),
            approvedAt: new Date(),
          },
          { session }
        );
      }

      await activityLogService.log({
        entityType: 'challenge_participation',
        entityId: participation._id,
        userId: participation.userId,
        adminId,
        action: 'challenge_purchase_rejected',
        message: payload.reason,
      });

      await session.commitTransaction();
      session.endSession();

      return participation;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw this.handleError(error);
    }
  }

  async getPendingPurchases(): Promise<Array<Record<string, any>>> {
    const participations = await ChallengeParticipation.find({ status: 'pendingApproval' })
      .populate('challengeId')
      .populate('userId')
      .populate('paymentId')
      .sort({ createdAt: -1 });

    return participations.map((participation) => {
      const plain = participation.toObject({ virtuals: true });
      return {
        ...plain,
        participationId: participation._id.toString(),
      };
    });
  }

  private handleError(error: any): AppError {
    if (error instanceof AppError) {
      return error;
    }
    return new AppError(error.message || 'Challenge participation operation failed', 500, false);
  }

  private async createChallengePurchaseRecords(
    userId: string,
    challenge: IChallenge,
    amount: number,
    initialBalance: number,
    payload: ChallengePurchaseRequest,
    session?: mongoose.ClientSession
  ): Promise<ChallengePurchaseResult> {
    const payment = await Payment.create(
      [
        {
          userId,
          challengeId: challenge._id,
          amount,
          coinsAwarded: initialBalance,
          paymentMethod: 'offline',
          paymentReference: payload.paymentReference || payload.transactionId,
          paymentId: payload.paymentReference || payload.transactionId || new mongoose.Types.ObjectId().toHexString(),
          transactionId: payload.transactionId,
          status: 'pending',
        },
      ],
      session ? { session } : undefined
    );

    const participation = await ChallengeParticipation.create(
      [
        {
          userId,
          challengeId: challenge._id,
          paymentId: payment[0]._id,
          currentPhase: 'phase1',
          status: 'pendingApproval',
          currentBalance: initialBalance,
          cashBalance: initialBalance,
          initialBalance,
          phase1StartBalance: initialBalance,
          phase2StartBalance: undefined,
          phase3StartBalance: undefined,
          phase1Profit: 0,
          phase2Profit: 0,
          phase3Profit: 0,
          totalProfit: 0,
          totalLoss: 0,
          winTrades: 0,
          lossTrades: 0,
          totalTrades: 0,
          drawdownToday: 0,
          totalDrawdown: 0,
          lastDrawdownReset: new Date(),
          isActive: false,
          startDate: new Date(),
        },
      ],
      session ? { session } : undefined
    );

    await activityLogService.log({
      entityType: 'challenge_participation',
      entityId: participation[0]._id,
      userId,
      action: 'challenge_purchase_requested',
      message: payload.notes,
      metadata: {
        challengeId: challenge._id,
        paymentId: payment[0]._id,
        amount,
        transactionId: payload.transactionId,
      },
    });

    await activityLogService.log({
      entityType: 'payment',
      entityId: payment[0]._id,
      userId,
      action: 'offline_payment_recorded',
      metadata: {
        challengeId: challenge._id,
        amount,
        transactionId: payload.transactionId,
      },
    });

    return {
      participation: participation[0],
      paymentId: payment[0]._id.toString(),
    };
  }

  private isTransactionNotSupportedError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }

    const message = (error as { message?: unknown }).message;
    return typeof message === 'string' &&
      message.includes('Transaction numbers are only allowed on a replica set member or mongos');
  }
}

export const challengeParticipationService = new ChallengeParticipationService();
