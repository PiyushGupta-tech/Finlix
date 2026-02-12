import mongoose from 'mongoose';
import { User, ChallengeParticipation, Trade, Withdrawal, Challenge, ActivityLog } from '../models';
import { AppError } from '../middleware/errorHandler';
import { challengeParticipationService } from './ChallengeParticipationService';
import { withdrawalService } from './WithdrawalService';
import { PasswordUtils } from '../utils/password';

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const phaseLabelMap: Record<string, 'One' | 'Two' | 'Three'> = {
  phase1: 'One',
  phase2: 'Two',
  phase3: 'Three',
};

const marketTypeLabelMap: Record<string, 'Market' | 'Options' | 'Futures'> = {
  Equity: 'Market',
  Options: 'Options',
  Futures: 'Futures',
};

interface ChangeUserStatusPayload {
  userName: string;
  Name?: string;
}

interface AdminUserDecisionPayload {
  userName: string;
  Approved: boolean;
  Reasoning?: string;
  uuid: string;
}

interface AdminChallengeDecisionPayload extends AdminUserDecisionPayload {}

interface AdminDashboardData {
  totalUsers: {
    count: number;
    increaseSinceLastMonth: number;
  };
  usersInPhases: {
    phaseOne: {
      count: number;
      increaseSinceLastMonth: number;
    };
    phaseTwo: {
      count: number;
      increaseSinceLastMonth: number;
    };
    phaseThree: {
      count: number;
      increaseSinceLastMonth: number;
    };
  };
  userLoginsToday: {
    count: number;
    increaseSinceLastMonth: number;
  };
  monthWiseUserLogin: Array<Record<string, number>>;
}

interface AdminUserListItem {
  userName: string;
  name: string;
  totalPL: number;
  Profit: boolean;
  Joined: Date;
}

interface AdminWithdrawalHistoryItem {
  name: string;
  moneyRequested: number;
  statusOfUser: boolean;
  uuid: string;
}

interface AdminChallengeApprovalItem {
  name: string;
  challengeType: string;
  challengesBought: number;
  joined: Date | null;
  transactionID: string | null;
  uuid: string;
  // userName: string
}

interface AdminUserDetailResponse {
  Name: string;
  phoneNumber: number | null;
  Email: string;
  isActive: boolean;
  activeChallenges: number;
  totalChallengesBought: number;
  bankDetailsExist: boolean;
  connectedWithAngelOne: boolean;
  totalWithdrawal: number;
  transactionHistory: Array<{
    moneyRequested: number;
    Approved: boolean;
    Reasoning?: string;
    requestedAt: Date;
  }>;
  Challenges: Array<{
    Name: string;
    isActive: boolean;
    Phase: 'One' | 'Two' | 'Three';
    tradingHistory: Array<{
      stockSymbol: string;
      stockName: string;
      marketType: 'Futures' | 'Options' | 'Market';
      tradeType: 'Limit' | 'Market';
      boughtAt: number;
      soldAt?: number;
      earnedAmount: number;
      Profit: boolean;
    }>;
  }>;
}

interface AdminPhaseUserItem {
  name: string;
  activeChallenges: number;
  status: boolean;
  totalTrades: number;
}

interface AdminUsersInPhaseResponse {
  phaseOne: AdminPhaseUserItem[];
  phaseTwo: AdminPhaseUserItem[];
  phaseThree: AdminPhaseUserItem[];
}

type AdminNotificationType = 'challenge_purchase' | 'withdrawal_request';

interface AdminNotificationItem {
  id: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  createdAt: Date;
  user: {
    id: string | null;
    name: string;
    userName: string | null;
  };
  metadata?: Record<string, any>;
}

export class AdminService {
  public async getDashboardData(): Promise<AdminDashboardData> {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(startOfCurrentMonth.getTime());

    const [totalUsers, usersCurrentMonth, usersLastMonth] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ createdAt: { $gte: startOfCurrentMonth } }),
      User.countDocuments({ createdAt: { $gte: startOfLastMonth, $lt: startOfCurrentMonth } }),
    ]);

    const phaseCounts = await ChallengeParticipation.aggregate([
      {
        $match: {
          status: 'active',
        },
      },
      {
        $group: {
          _id: '$currentPhase',
          count: { $sum: 1 },
        },
      },
    ]);

    const phaseCountsCurrentMonth = await ChallengeParticipation.aggregate([
      {
        $match: {
          status: 'active',
          $or: [
            { startDate: { $gte: startOfCurrentMonth } },
            { createdAt: { $gte: startOfCurrentMonth } },
          ],
        },
      },
      {
        $group: {
          _id: '$currentPhase',
          count: { $sum: 1 },
        },
      },
    ]);

    const phaseCountsLastMonth = await ChallengeParticipation.aggregate([
      {
        $match: {
          status: 'active',
          $or: [
            { startDate: { $gte: startOfLastMonth, $lt: startOfCurrentMonth } },
            { createdAt: { $gte: startOfLastMonth, $lt: startOfCurrentMonth } },
          ],
        },
      },
      {
        $group: {
          _id: '$currentPhase',
          count: { $sum: 1 },
        },
      },
    ]);

    const phaseCountMap = this.buildCountMap(phaseCounts);
    const phaseCountCurrentMonthMap = this.buildCountMap(phaseCountsCurrentMonth);
    const phaseCountLastMonthMap = this.buildCountMap(phaseCountsLastMonth);

    const [userLoginsToday, userLoginsSameDayLastMonth] = await Promise.all([
      User.countDocuments({ lastLogin: { $gte: startOfToday } }),
      (async () => {
        const startOfSameDayLastMonth = new Date(startOfToday);
        startOfSameDayLastMonth.setMonth(startOfSameDayLastMonth.getMonth() - 1);
        const endOfSameDayLastMonth = new Date(startOfSameDayLastMonth);
        endOfSameDayLastMonth.setDate(endOfSameDayLastMonth.getDate() + 1);
        return User.countDocuments({
          lastLogin: { $gte: startOfSameDayLastMonth, $lt: endOfSameDayLastMonth },
        });
      })(),
    ]);

    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const monthlyLoginCounts = await User.aggregate([
      {
        $match: {
          lastLogin: { $gte: startOfYear },
        },
      },
      {
        $project: {
          month: { $month: '$lastLogin' },
        },
      },
      {
        $group: {
          _id: '$month',
          count: { $sum: 1 },
        },
      },
    ]);

    const monthCountObject: Record<string, number> = {};
    monthNames.forEach((month) => {
      monthCountObject[month] = 0;
    });
    monthlyLoginCounts.forEach((entry) => {
      const index = typeof entry._id === 'number' ? entry._id - 1 : null;
      if (index !== null && monthNames[index]) {
        monthCountObject[monthNames[index]] = entry.count;
      }
    });

    return {
      totalUsers: {
        count: totalUsers,
        increaseSinceLastMonth: usersCurrentMonth - usersLastMonth,
      },
      usersInPhases: {
        phaseOne: {
          count: phaseCountMap.get('phase1') ?? 0,
          increaseSinceLastMonth:
            (phaseCountCurrentMonthMap.get('phase1') ?? 0) - (phaseCountLastMonthMap.get('phase1') ?? 0),
        },
        phaseTwo: {
          count: phaseCountMap.get('phase2') ?? 0,
          increaseSinceLastMonth:
            (phaseCountCurrentMonthMap.get('phase2') ?? 0) - (phaseCountLastMonthMap.get('phase2') ?? 0),
        },
        phaseThree: {
          count: phaseCountMap.get('phase3') ?? 0,
          increaseSinceLastMonth:
            (phaseCountCurrentMonthMap.get('phase3') ?? 0) - (phaseCountLastMonthMap.get('phase3') ?? 0),
        },
      },
      userLoginsToday: {
        count: userLoginsToday,
        increaseSinceLastMonth: userLoginsToday - userLoginsSameDayLastMonth,
      },
      monthWiseUserLogin: [monthCountObject],
    };
  }

  public async listAllUsers(): Promise<AdminUserListItem[]> {
    const users = await User.find({})
      .select('userName firstName lastName createdAt')
      .lean();

    const participationStats = await ChallengeParticipation.aggregate([
      {
        $group: {
          _id: '$userId',
          totalProfit: { $sum: '$totalProfit' },
          totalLoss: { $sum: '$totalLoss' },
        },
      },
    ]);

    const statsMap = new Map<string, { totalProfit: number; totalLoss: number }>();
    participationStats.forEach((entry) => {
      if (entry._id) {
        statsMap.set(String(entry._id), {
          totalProfit: entry.totalProfit ?? 0,
          totalLoss: entry.totalLoss ?? 0,
        });
      }
    });

    return users.map((user) => {
      const stats = statsMap.get(String(user._id)) ?? { totalProfit: 0, totalLoss: 0 };
      const totalPL = Number((stats.totalProfit - stats.totalLoss).toFixed(2));
      return {
        userName: user.userName,
        name: `${user.firstName} ${user.lastName}`.trim(),
        totalPL,
        Profit: totalPL >= 0,
        Joined: user.createdAt,
      };
    });
  }

  public async changeUserStatus(payload: ChangeUserStatusPayload) {
    const user = await User.findOne({ userName: payload.userName });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    let newStatus: boolean | undefined;
    if (payload.Name) {
      const normalized = payload.Name.trim().toLowerCase();
      if (normalized === 'active') {
        newStatus = true;
      } else if (normalized === 'inactive' || normalized === 'disabled') {
        newStatus = false;
      }
    }

    if (typeof newStatus === 'undefined') {
      newStatus = !user.isActive;
    }

    user.isActive = newStatus;
    await user.save();

    return {
      userName: user.userName,
      name: `${user.firstName} ${user.lastName}`.trim(),
      isActive: user.isActive,
    };
  }

  public async getUserDetails(query: { userName?: string; userID?: string }): Promise<AdminUserDetailResponse> {
    const filter: mongoose.FilterQuery<typeof User> = {};
    if (query.userName) {
      filter.userName = query.userName;
    } else if (query.userID) {
      if (!mongoose.Types.ObjectId.isValid(query.userID)) {
        throw new AppError('Invalid user ID', 400);
      }
      filter._id = new mongoose.Types.ObjectId(query.userID);
    } else {
      throw new AppError('Either userName or userID is required', 400);
    }

    const user = await User.findOne(filter).lean();
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const [participations, withdrawals] = await Promise.all([
      ChallengeParticipation.find({ userId: user._id })
        .populate<{ challengeId: typeof Challenge.prototype }>('challengeId')
        .lean(),
      Withdrawal.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    ]);

    const activeChallenges = participations.filter((p) => p.status === 'active').length;
    const totalChallengesBought = participations.length;

    const totalWithdrawal = withdrawals
      .filter((w) => ['approved', 'completed'].includes(w.status))
      .reduce((sum, withdrawal) => sum + (withdrawal.amount ?? 0), 0);

    const transactionHistory = withdrawals.map((withdrawal) => ({
      moneyRequested: withdrawal.amount,
      Approved: ['approved', 'completed'].includes(withdrawal.status),
      Reasoning: withdrawal.failureReason || withdrawal.notes || undefined,
      requestedAt: withdrawal.createdAt,
    }));

    const participationIds = participations.map((p) => p._id);
    const trades = await Trade.find({
      challengeParticipationId: { $in: participationIds },
    })
      .sort({ createdAt: -1 })
      .lean();

    const tradesByParticipation = trades.reduce<Map<string, typeof trades>>((map, trade) => {
      const key = String(trade.challengeParticipationId);
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(trade);
      return map;
    }, new Map());

    const challenges = participations.map((participation) => {
      const challengeDoc = participation.challengeId as unknown as { name?: string } | null;
      const challengeName =
        challengeDoc && typeof challengeDoc.name === 'string' && challengeDoc.name.trim().length > 0
          ? challengeDoc.name
          : 'Unknown Challenge';
      const participationTrades = tradesByParticipation.get(String(participation._id)) ?? [];

      const tradingHistory = participationTrades.map((trade) => {
        const profitLoss = trade.profitLoss ?? 0;
        const tradeType: 'Limit' | 'Market' = trade.orderType === 'limit' ? 'Limit' : 'Market';
        return {
          stockSymbol: trade.symbol,
          stockName: trade.symbol,
          marketType: marketTypeLabelMap[trade.marketType] ?? 'Market',
          tradeType,
          boughtAt: trade.entryPrice,
          soldAt: trade.soldAtPrice ?? 0,
          earnedAmount: Number(profitLoss.toFixed(2)),
          Profit: profitLoss >= 0,
        };
      });

      return {
        Name: challengeName,
        isActive: participation.status === 'active',
        Phase: phaseLabelMap[participation.currentPhase] ?? 'One',
        tradingHistory,
      };
    });

    return {
      Name: `${user.firstName} ${user.lastName}`.trim(),
      phoneNumber: user.phoneNumber ? Number(user.phoneNumber) || null : null,
      Email: user.email,
      isActive: user.isActive,
      activeChallenges,
      totalChallengesBought,
      bankDetailsExist: Boolean(user.bankAccountVerified),
      connectedWithAngelOne: false,
      totalWithdrawal,
      transactionHistory,
      Challenges: challenges,
    };
  }

  public async getWithdrawalHistory(): Promise<{
    Pending: AdminWithdrawalHistoryItem[];
    Approved: AdminWithdrawalHistoryItem[];
    Rejected: AdminWithdrawalHistoryItem[];
  }> {
    const withdrawals = await Withdrawal.find({})
      .populate('userId')
      .sort({ createdAt: -1 })
      .lean();

    const result = {
      Pending: [] as AdminWithdrawalHistoryItem[],
      Approved: [] as AdminWithdrawalHistoryItem[],
      Rejected: [] as AdminWithdrawalHistoryItem[],
    };

    withdrawals.forEach((withdrawal) => {
      const userDoc = withdrawal.userId as any;
      const name = userDoc ? `${userDoc.firstName} ${userDoc.lastName}`.trim() : 'Unknown User';
      const statusOfUser = userDoc ? userDoc.isActive !== false : false;
      const item: AdminWithdrawalHistoryItem = {
        name,
        moneyRequested: withdrawal.amount,
        statusOfUser,
        uuid: String(withdrawal._id),
      };

      if (withdrawal.status === 'pending') {
        result.Pending.push(item);
      } else if (['approved', 'completed'].includes(withdrawal.status)) {
        result.Approved.push(item);
      } else {
        result.Rejected.push(item);
      }
    });

    return result;
  }

  public async getChallengeApprovalHistory(): Promise<{
    Pending: AdminChallengeApprovalItem[];
    Approved: AdminChallengeApprovalItem[];
    Rejected: AdminChallengeApprovalItem[];
  }> {
    const participations = await ChallengeParticipation.find({})
      .populate('userId')
      .populate('userName')
      .populate('challengeId')
      .populate('paymentId')
      .sort({ createdAt: -1 })
      .lean();
    const userParticipationCounts = await ChallengeParticipation.aggregate([
      {
        $group: {
          _id: '$userId',
          count: { $sum: 1 },
        },
      },
    ]);

    const participationCountMap = new Map<string, number>();
    userParticipationCounts.forEach((entry) => {
      participationCountMap.set(String(entry._id), entry.count ?? 0);
    });

    const result = {
      Pending: [] as AdminChallengeApprovalItem[],
      Approved: [] as AdminChallengeApprovalItem[],
      Rejected: [] as AdminChallengeApprovalItem[],
    };

    participations.forEach((participation) => {
      const userDoc = participation.userId as any;
      const challengeDoc = participation.challengeId as any;
      const paymentDoc = participation.paymentId as any;
      const item: AdminChallengeApprovalItem = {
        name: userDoc ? `${userDoc.firstName} ${userDoc.lastName}`.trim() : 'Unknown User',
        challengeType: challengeDoc ? challengeDoc.name : 'Unknown Challenge',
        challengesBought: participationCountMap.get(String(participation.userId)) ?? 0,
        joined: participation.startDate ?? participation.createdAt ?? null,
        transactionID: paymentDoc?.transactionId || paymentDoc?.paymentReference || null,
        uuid: String(participation._id),
        // userName: userDoc.userName
      };

      if (participation.status === 'pendingApproval') {
        result.Pending.push(item);
      } else if (['active', 'completed'].includes(participation.status)) {
        result.Approved.push(item);
      } else {
        result.Rejected.push(item);
      }
    });

    return result;
  }

  public async approveOrRejectWithdrawalRequest(adminId: string, payload: AdminUserDecisionPayload) {
    if (payload.Approved) {
      return withdrawalService.approveWithdrawal(adminId, {
        withdrawalId: payload.uuid,
        notes: payload.Reasoning,
      });
    }

    return withdrawalService.rejectWithdrawal(adminId, {
      withdrawalId: payload.uuid,
      reason: payload.Reasoning || 'Withdrawal rejected by admin',
    });
  }

  public async approveOrRejectChallengeBuyRequest(adminId: string, payload: AdminChallengeDecisionPayload) {
    if (payload.Approved) {
      return challengeParticipationService.approveChallengePurchase(adminId, {
        participationId: payload.uuid,
        notes: payload.Reasoning,
      });
    }

    return challengeParticipationService.rejectChallengePurchase(adminId, {
      participationId: payload.uuid,
      reason: payload.Reasoning || 'Challenge participation rejected by admin',
    });
  }

  public async getUsersInAllPhases(): Promise<AdminUsersInPhaseResponse> {
    const participations = await ChallengeParticipation.find({ status: 'active' })
      .populate('userId')
      .lean();

    const result: AdminUsersInPhaseResponse = {
      phaseOne: [],
      phaseTwo: [],
      phaseThree: [],
    };

    participations.forEach((participation) => {
      const userDoc = participation.userId as any;
      if (!userDoc) {
        return;
      }

      const item: AdminPhaseUserItem = {
        name: `${userDoc.firstName} ${userDoc.lastName}`.trim(),
        activeChallenges: 1,
        status: userDoc.isActive !== false,
        totalTrades: participation.totalTrades ?? 0,
      };

      if (participation.currentPhase === 'phase1') {
        result.phaseOne.push(item);
      } else if (participation.currentPhase === 'phase2') {
        result.phaseTwo.push(item);
      } else if (participation.currentPhase === 'phase3') {
        result.phaseThree.push(item);
      }
    });

    return result;
  }

  public async getNotifications(limit: number = 50): Promise<AdminNotificationItem[]> {
    const logs = await ActivityLog.find({
      action: { $in: ['challenge_purchase_requested', 'withdrawal_requested'] },
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('userId')
      .lean();

    return logs.map((log) => {
      const userDoc = log.userId as any;
      const userName = userDoc?.userName ?? null;
      const userFullName = userDoc ? `${userDoc.firstName ?? ''} ${userDoc.lastName ?? ''}`.trim() : 'Unknown User';
      const type: AdminNotificationType =
        log.action === 'challenge_purchase_requested' ? 'challenge_purchase' : 'withdrawal_request';

      let defaultMessage = '';
      let title = '';
      if (type === 'challenge_purchase') {
        title = 'New Challenge Purchase Request';
        defaultMessage = `${userFullName} requested to join a challenge.`;
      } else {
        title = 'New Withdrawal Request';
        defaultMessage = `${userFullName} requested a withdrawal.`;
      }

      return {
        id: String(log._id),
        type,
        title,
        message: log.message || defaultMessage,
        createdAt: log.createdAt,
        user: {
          id: log.userId ? String(log.userId) : null,
          name: userFullName || 'Unknown User',
          userName,
        },
        metadata: log.metadata || undefined,
      };
    });
  }

  public async changeUserPassword(payload: { userName?: string; userID?: string; newPassword: string }) {
    const filter: mongoose.FilterQuery<typeof User> = {};
    if (payload.userName) {
      filter.userName = payload.userName;
    } else if (payload.userID) {
      if (!mongoose.Types.ObjectId.isValid(payload.userID)) {
        throw new AppError('Invalid user ID', 400);
      }
      filter._id = new mongoose.Types.ObjectId(payload.userID);
    } else {
      throw new AppError('Either userName or userID is required', 400);
    }

    const user = await User.findOne(filter);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Validate password strength
    const passwordValidation = PasswordUtils.validatePasswordStrength(payload.newPassword);
    if (!passwordValidation.isValid) {
      throw new AppError(`Invalid password: ${passwordValidation.errors.join(', ')}`, 400);
    }

    // Set the plain password - the User model's pre-save hook will hash it automatically
    // This ensures consistent hashing behavior across all password updates
    user.password = payload.newPassword;
    await user.save();

    return {
      userName: user.userName,
      name: `${user.firstName} ${user.lastName}`.trim(),
      message: 'Password changed successfully',
    };
  }

  private buildCountMap(entries: Array<{ _id: string; count: number }>): Map<string, number> {
    return entries.reduce<Map<string, number>>((map, entry) => {
      if (entry?._id) {
        map.set(entry._id, entry.count ?? 0);
      }
      return map;
    }, new Map());
  }
}

export const adminService = new AdminService();

