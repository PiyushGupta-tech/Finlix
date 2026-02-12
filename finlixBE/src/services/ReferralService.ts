import mongoose from 'mongoose';
import {
  User,
  ChallengeParticipation,
  ReferralEarning,
} from '../models';
import { AppError } from '../middleware/errorHandler';

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'REF-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function generateTempPassword(length = 10): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

function sanitizeUserNameSeed(email: string): string {
  const seed = email.split('@')[0] || 'referral';
  return seed.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20) || 'referral';
}

export class ReferralService {
  /**
   * Validate referral code (public - for signup)
   */
  async validateReferralCode(code: string): Promise<{ valid: boolean; name?: string }> {
    const trimmed = (code || '').trim().toUpperCase();
    if (!trimmed || trimmed.length < 3) {
      return { valid: false };
    }
    const referrer = await User.findOne({
      referralCode: trimmed,
      role: 'referral',
      referralIsActive: true,
      isActive: true,
    }).select('firstName lastName');
    if (!referrer) {
      return { valid: false };
    }
    return {
      valid: true,
      name: `${referrer.firstName} ${referrer.lastName}`,
    };
  }

  /**
   * Get referral dashboard stats
   */
  async getDashboard(referralUserId: string) {
    const [referredUsers, subReferrals] = await Promise.all([
      User.countDocuments({ referredBy: referralUserId }),
      User.countDocuments({ parentReferralId: referralUserId, role: 'referral' }),
    ]);
    const participations = await ChallengeParticipation.aggregate([
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $match: { 'user.referredBy': new mongoose.Types.ObjectId(referralUserId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        },
      },
    ]);
    const earnings = await ReferralEarning.aggregate([
      { $match: { referralUserId: new mongoose.Types.ObjectId(referralUserId) } },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$commissionAmount' },
          pendingAmount: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$commissionAmount', 0] },
          },
          approvedAmount: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, '$commissionAmount', 0] },
          },
          paidAmount: {
            $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$commissionAmount', 0] },
          },
        },
      },
    ]);
    const activeParticipations = await ChallengeParticipation.countDocuments({
      status: 'active',
      userId: { $in: await User.find({ referredBy: referralUserId }).distinct('_id') },
    });
    return {
      totalReferrals: referredUsers,
      totalSubReferrals: subReferrals,
      activeSubscriptions: activeParticipations,
      totalEarnings: earnings[0]?.totalEarnings ?? 0,
      pendingEarnings: earnings[0]?.pendingAmount ?? 0,
      approvedEarnings: earnings[0]?.approvedAmount ?? 0,
      paidEarnings: earnings[0]?.paidAmount ?? 0,
    };
  }

  /**
   * Get referred users list
   */
  async getReferredUsers(referralUserId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find({ referredBy: referralUserId })
        .select('firstName lastName email userName createdAt lastLogin kycStatus')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments({ referredBy: referralUserId }),
    ]);
    const userIds = users.map((u) => u._id);
    const participationCounts = await ChallengeParticipation.aggregate([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: '$userId', count: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } } } },
    ]);
    const countMap = new Map(participationCounts.map((p) => [p._id.toString(), p]));
    const enriched = users.map((u) => {
      const counts = countMap.get((u._id as any).toString()) || { count: 0, active: 0 };
      return {
        ...u,
        totalSubscriptions: counts.count,
        activeSubscriptions: counts.active,
      };
    });
    return {
      data: enriched,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Create a sub-referral under the current referral
   */
  async createSubReferral(
    referralUserId: string,
    payload: {
      firstName?: string;
      lastName?: string;
      email: string;
      phoneNumber?: string;
      userName?: string;
      password?: string;
      referralCode?: string;
      referralCommission?: number;
    }
  ) {
    const parent = await User.findOne({
      _id: referralUserId,
      role: 'referral',
      referralIsActive: true,
      isActive: true,
    });
    if (!parent) {
      throw new AppError('Referral account is not active', 403);
    }

    const existing = await User.findOne({
      $or: [{ email: payload.email }, { userName: payload.userName }],
    });
    if (existing) {
      throw new AppError(
        existing.email === payload.email ? 'Email already exists' : 'Username already taken',
        400
      );
    }

    if (payload.phoneNumber) {
      const phoneExists = await User.findOne({ phoneNumber: payload.phoneNumber });
      if (phoneExists) {
        throw new AppError('Phone number already exists', 400);
      }
    }

    let code = payload.referralCode?.trim().toUpperCase();
    if (code) {
      const taken = await User.findOne({ referralCode: code });
      if (taken) {
        throw new AppError('Referral code already in use', 400);
      }
    } else {
      let unique = false;
      while (!unique) {
        code = generateReferralCode();
        const taken = await User.findOne({ referralCode: code });
        if (!taken) unique = true;
      }
    }

    let userName = payload.userName?.trim();
    if (!userName) {
      const seed = sanitizeUserNameSeed(payload.email);
      let unique = false;
      while (!unique) {
        const candidate = `${seed}${Math.floor(Math.random() * 900 + 100)}`;
        const taken = await User.findOne({ userName: candidate });
        if (!taken) {
          userName = candidate;
          unique = true;
        }
      }
    }

    const generatedPassword = payload.password ? null : generateTempPassword();
    const password = payload.password ?? generatedPassword ?? generateTempPassword();

    const user = new User({
      firstName: payload.firstName?.trim() || sanitizeUserNameSeed(payload.email),
      lastName: payload.lastName?.trim() || 'Referral',
      email: payload.email,
      phoneNumber: payload.phoneNumber || undefined,
      userName,
      password,
      role: 'referral',
      parentReferralId: referralUserId,
      referralCode: code,
      referralCommission: payload.referralCommission ?? parent.referralCommission ?? 10,
      referralIsActive: true,
      dob: new Date('1990-01-01'),
    });
    await user.save();

    return {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      userName: user.userName,
      referralCode: user.referralCode,
      referralCommission: user.referralCommission,
      referralIsActive: user.referralIsActive,
      parentReferralId: user.parentReferralId,
      tempPassword: generatedPassword || undefined,
    };
  }

  /**
   * Get sub-referrals created by this referral
   */
  async getSubReferrals(referralUserId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find({ parentReferralId: referralUserId, role: 'referral' })
        .select('firstName lastName email userName referralCode referralCommission referralIsActive createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments({ parentReferralId: referralUserId, role: 'referral' }),
    ]);

    const ids = users.map((u) => u._id);
    const referralCounts = await User.aggregate([
      { $match: { referredBy: { $in: ids } } },
      { $group: { _id: '$referredBy', count: { $sum: 1 } } },
    ]);
    const refMap = new Map(referralCounts.map((r) => [r._id.toString(), r.count]));

    const enriched = users.map((u) => ({
      ...u,
      totalReferrals: refMap.get((u._id as any).toString()) ?? 0,
    }));

    return {
      data: enriched,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get referred user detail (subscriptions, payments)
   */
  async getReferredUserDetail(referralUserId: string, referredUserId: string) {
    const user = await User.findOne({
      _id: referredUserId,
      referredBy: referralUserId,
    }).select('-password');
    if (!user) {
      throw new AppError('User not found or not under your referrals', 404);
    }
    const participations = await ChallengeParticipation.find({ userId: referredUserId })
      .populate('challengeId', 'name accountSize challengeCost')
      .populate('paymentId', 'amount status paymentMethod createdAt')
      .sort({ createdAt: -1 })
      .lean();
    return {
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        userName: user.userName,
        phoneNumber: user.phoneNumber,
        kycStatus: user.kycStatus,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
      participations: participations.map((p) => ({
        id: p._id,
        challengeName: (p.challengeId as any)?.name,
        accountSize: (p.challengeId as any)?.accountSize,
        challengeCost: (p.challengeId as any)?.challengeCost,
        currentPhase: p.currentPhase,
        status: p.status,
        startDate: p.startDate,
        endDate: p.endDate,
        payment: p.paymentId
          ? {
              amount: (p.paymentId as any)?.amount,
              status: (p.paymentId as any)?.status,
              method: (p.paymentId as any)?.paymentMethod,
              createdAt: (p.paymentId as any)?.createdAt,
            }
          : null,
      })),
    };
  }

  /**
   * Get subscriptions (participations of referred users)
   */
  async getSubscriptions(referralUserId: string, page = 1, limit = 20) {
    const referredIds = await User.find({ referredBy: referralUserId }).distinct('_id');
    const skip = (page - 1) * limit;
    const [participations, total] = await Promise.all([
      ChallengeParticipation.find({ userId: { $in: referredIds } })
        .populate('userId', 'firstName lastName email userName')
        .populate('challengeId', 'name accountSize challengeCost')
        .populate('paymentId', 'amount status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ChallengeParticipation.countDocuments({ userId: { $in: referredIds } }),
    ]);
    return {
      data: participations.map((p) => ({
        id: p._id,
        user: p.userId
          ? {
              id: (p.userId as any)._id,
              name: `${(p.userId as any).firstName} ${(p.userId as any).lastName}`,
              email: (p.userId as any).email,
              userName: (p.userId as any).userName,
            }
          : null,
        challenge: (p.challengeId as any)
          ? { name: (p.challengeId as any).name, accountSize: (p.challengeId as any).accountSize }
          : null,
        phase: p.currentPhase,
        status: p.status,
        startDate: p.startDate,
        payment: p.paymentId
          ? { amount: (p.paymentId as any)?.amount, status: (p.paymentId as any)?.status }
          : null,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  /**
   * Get earnings
   */
  async getEarnings(referralUserId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [earnings, total] = await Promise.all([
      ReferralEarning.find({ referralUserId })
        .populate('referredUserId', 'firstName lastName email userName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReferralEarning.countDocuments({ referralUserId }),
    ]);
    return {
      data: earnings.map((e) => ({
        id: e._id,
        referredUser: e.referredUserId
          ? {
              name: `${(e.referredUserId as any).firstName} ${(e.referredUserId as any).lastName}`,
              email: (e.referredUserId as any).email,
            }
          : null,
        challengeAmount: e.challengeAmount,
        commissionPercent: e.commissionPercent,
        commissionAmount: e.commissionAmount,
        status: e.status,
        paidAt: e.paidAt,
        createdAt: e.createdAt,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  /**
   * Get referral code for current user
   */
  async getMyCode(referralUserId: string) {
    const user = await User.findById(referralUserId).select('referralCode firstName lastName');
    if (!user) {
      throw new AppError('User not found', 404);
    }
    if (!user.referralCode) {
      throw new AppError('You do not have a referral code', 403);
    }
    const baseUrl = process.env.FRONTEND_URL || 'https://finlix.com';
    return {
      code: user.referralCode,
      shareUrl: `${baseUrl}/services?ref=${user.referralCode}`,
      name: `${user.firstName} ${user.lastName}`,
    };
  }
}

export const referralService = new ReferralService();
