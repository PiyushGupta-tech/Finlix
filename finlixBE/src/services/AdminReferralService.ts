import mongoose from 'mongoose';
import { User, ChallengeParticipation, ReferralEarning } from '../models';
import { AppError } from '../middleware/errorHandler';

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'REF-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export class AdminReferralService {
  /**
   * Get affiliate summary: total affiliates count, total sales from affiliates
   */
  async getAffiliateSummary() {
    const [totalAffiliates, salesAgg] = await Promise.all([
      User.countDocuments({ role: 'referral' }),
      ReferralEarning.aggregate([
        { $group: { _id: null, totalSales: { $sum: '$challengeAmount' } } },
      ]),
    ]);
    const totalSalesFromAffiliates = salesAgg[0]?.totalSales ?? 0;
    return {
      totalAffiliates,
      totalSalesFromAffiliates,
    };
  }

  async createReferralUser(payload: {
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    password: string;
    dob?: string;
    referralCode?: string;
    referralCommission?: number;
  }) {
    const existing = await User.findOne({
      $or: [{ email: payload.email }, { userName: payload.userName }],
    });
    if (existing) {
      throw new AppError(
        existing.email === payload.email ? 'Email already exists' : 'Username already taken',
        400
      );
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

    const dob = payload.dob ? new Date(payload.dob) : new Date('1990-01-01');
    const user = new User({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      userName: payload.userName,
      password: payload.password,
      role: 'referral',
      referralCode: code,
      referralCommission: payload.referralCommission ?? 10,
      referralIsActive: true,
      dob,
    });
    await user.save();

    return {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      userName: user.userName,
      referralCode: user.referralCode,
      referralCommission: user.referralCommission,
      referralIsActive: user.referralIsActive,
      createdAt: user.createdAt,
    };
  }

  async listReferralUsers(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find({ role: 'referral' })
        .select('firstName lastName email userName referralCode referralCommission referralIsActive isActive createdAt parentReferralId')
        .populate('parentReferralId', 'firstName lastName userName referralCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments({ role: 'referral' }),
    ]);

    const ids = users.map((u) => u._id);
    const [referralCounts, earningSums, subReferralCounts] = await Promise.all([
      User.aggregate([
        { $match: { referredBy: { $in: ids } } },
        { $group: { _id: '$referredBy', count: { $sum: 1 } } },
      ]),
      ReferralEarning.aggregate([
        { $match: { referralUserId: { $in: ids } } },
        {
          $group: {
            _id: '$referralUserId',
            totalEarnings: { $sum: '$commissionAmount' },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$commissionAmount', 0] } },
          },
        },
      ]),
      User.aggregate([
        { $match: { parentReferralId: { $in: ids }, role: 'referral' } },
        { $group: { _id: '$parentReferralId', count: { $sum: 1 } } },
      ]),
    ]);

    const refMap = new Map(referralCounts.map((r) => [r._id.toString(), r.count]));
    const earnMap = new Map(
      earningSums.map((e) => [e._id.toString(), { total: e.totalEarnings, pending: e.pending }])
    );
    const subRefMap = new Map(subReferralCounts.map((r) => [r._id.toString(), r.count]));

    const enriched = users.map((u) => {
      const id = (u._id as any).toString();
      return {
        ...u,
        totalReferrals: refMap.get(id) ?? 0,
        totalSubReferrals: subRefMap.get(id) ?? 0,
        totalEarnings: earnMap.get(id)?.total ?? 0,
        pendingEarnings: earnMap.get(id)?.pending ?? 0,
      };
    });

    return {
      data: enriched,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async updateReferralUser(
    referralId: string,
    payload: { referralIsActive?: boolean; referralCommission?: number }
  ) {
    const user = await User.findOne({ _id: referralId, role: 'referral' });
    if (!user) {
      throw new AppError('Referral user not found', 404);
    }
    if (payload.referralIsActive !== undefined) {
      user.referralIsActive = payload.referralIsActive;
    }
    if (payload.referralCommission !== undefined) {
      if (payload.referralCommission < 0 || payload.referralCommission > 100) {
        throw new AppError('Commission must be between 0 and 100', 400);
      }
      user.referralCommission = payload.referralCommission;
    }
    await user.save({ validateBeforeSave: false });
    return {
      id: user._id,
      referralCode: user.referralCode,
      referralIsActive: user.referralIsActive,
      referralCommission: user.referralCommission,
    };
  }

  async getReferralStats(referralId: string) {
    const user = await User.findOne({ _id: referralId, role: 'referral' })
      .select('firstName lastName email userName referralCode referralCommission referralIsActive parentReferralId')
      .populate('parentReferralId', 'firstName lastName userName referralCode');
    if (!user) {
      throw new AppError('Referral user not found', 404);
    }

    const referredIds = await User.find({ referredBy: referralId }).distinct('_id');
    const [totalReferrals, participations, earningsAgg, salesAgg, referredUsers, earningsList, subReferrals] =
      await Promise.all([
        User.countDocuments({ referredBy: referralId }),
        ChallengeParticipation.aggregate([
          { $match: { userId: { $in: referredIds } } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        ReferralEarning.aggregate([
          { $match: { referralUserId: new mongoose.Types.ObjectId(referralId) } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              amount: { $sum: '$commissionAmount' },
            },
          },
        ]),
        ReferralEarning.aggregate([
          { $match: { referralUserId: new mongoose.Types.ObjectId(referralId) } },
          { $group: { _id: null, totalSales: { $sum: '$challengeAmount' } } },
        ]),
        User.find({ referredBy: referralId })
          .select('firstName lastName email userName createdAt')
          .sort({ createdAt: -1 })
          .lean(),
        ReferralEarning.find({ referralUserId: referralId })
          .populate('referredUserId', 'firstName lastName email userName')
          .sort({ createdAt: -1 })
          .limit(50)
          .lean(),
        User.find({ parentReferralId: referralId, role: 'referral' })
          .select('firstName lastName email userName referralCode referralCommission referralIsActive createdAt')
          .sort({ createdAt: -1 })
          .lean(),
      ]);

    const activeParticipations = participations.find((p) => p._id === 'active')?.count ?? 0;
    const totalSales = salesAgg[0]?.totalSales ?? 0;
    const totalCommission =
      earningsAgg.reduce((sum, e) => sum + (e.amount ?? 0), 0);
    const earningsByStatus = earningsAgg.reduce(
      (acc, e) => {
        acc[e._id] = { count: e.count, amount: e.amount };
        return acc;
      },
      {} as Record<string, { count: number; amount: number }>
    );

    const customers = referredUsers.map((u) => ({
      id: (u as any)._id,
      firstName: (u as any).firstName,
      lastName: (u as any).lastName,
      email: (u as any).email,
      userName: (u as any).userName,
      joinedAt: (u as any).createdAt,
    }));

    return {
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        userName: user.userName,
        referralCode: user.referralCode,
        referralCommission: user.referralCommission,
        referralIsActive: user.referralIsActive,
        parentReferral: (user as any).parentReferralId
          ? {
              id: (user as any).parentReferralId._id,
              firstName: (user as any).parentReferralId.firstName,
              lastName: (user as any).parentReferralId.lastName,
              userName: (user as any).parentReferralId.userName,
              referralCode: (user as any).parentReferralId.referralCode,
            }
          : null,
      },
      stats: {
        totalCustomers: totalReferrals,
        totalSales,
        totalCommission,
        activeSubscriptions: activeParticipations,
        totalSubReferrals: subReferrals.length,
        earnings: earningsByStatus,
      },
      customers,
      subReferrals: subReferrals.map((r) => ({
        id: (r as any)._id,
        firstName: (r as any).firstName,
        lastName: (r as any).lastName,
        email: (r as any).email,
        userName: (r as any).userName,
        referralCode: (r as any).referralCode,
        referralCommission: (r as any).referralCommission,
        referralIsActive: (r as any).referralIsActive,
        createdAt: (r as any).createdAt,
      })),
      recentEarnings: earningsList.map((e: any) => ({
        id: e._id,
        referredUser: e.referredUserId
          ? {
              name: `${e.referredUserId.firstName} ${e.referredUserId.lastName}`,
              email: e.referredUserId.email,
            }
          : null,
        challengeAmount: e.challengeAmount,
        commissionAmount: e.commissionAmount,
        commissionPercent: e.commissionPercent,
        status: e.status,
        createdAt: e.createdAt,
      })),
    };
  }
}

export const adminReferralService = new AdminReferralService();
