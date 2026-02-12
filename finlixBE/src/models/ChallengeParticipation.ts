import mongoose, { Document, Schema } from 'mongoose';

export type ChallengePhase = 'phase1' | 'phase2' | 'phase3';
export type ChallengeStatus = 'pendingApproval' | 'active' | 'closed' | 'completed';
export type ChallengeFailureReason =
  | 'daily_drawdown'
  | 'max_drawdown'
  | 'time_limit'
  | 'manual';

export interface IChallengeParticipation extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  challengeId: mongoose.Types.ObjectId;
  paymentId?: mongoose.Types.ObjectId;
  currentPhase: ChallengePhase;
  status: ChallengeStatus;
  currentBalance: number;
  cashBalance: number;
  initialBalance: number;
  phase1StartBalance: number;
  phase2StartBalance?: number;
  phase3StartBalance?: number;
  phase1Profit: number;
  phase2Profit: number;
  phase3Profit: number;
  totalProfit: number;
  totalLoss: number;
  winTrades: number;
  lossTrades: number;
  totalTrades: number;
  drawdownToday: number;
  totalDrawdown: number;
  lastDrawdownReset: Date;
  lastTradingDate?: Date;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  closedBy?: mongoose.Types.ObjectId;
  closedAt?: Date;
  failureReason?: ChallengeFailureReason;
  isActive: boolean;
  startDate: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
  userName: string;
}

const challengeParticipationSchema = new Schema<IChallengeParticipation>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    userName: {
      type: Schema.Types.String,
      ref: 'User',
    },
    challengeId: {
      type: Schema.Types.ObjectId,
      ref: 'Challenge',
      required: [true, 'Challenge ID is required'],
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
    currentPhase: {
      type: String,
      enum: ['phase1', 'phase2', 'phase3'],
      default: 'phase1',
      required: [true, 'Current phase is required'],
    },
    status: {
      type: String,
      enum: ['pendingApproval', 'active', 'closed', 'completed'],
      default: 'pendingApproval',
      required: [true, 'Status is required'],
    },
    currentBalance: {
      type: Number,
      required: [true, 'Current balance is required'],
      min: [0, 'Current balance cannot be negative'],
    },
    cashBalance: {
      type: Number,
      required: [true, 'Cash balance is required'],
      min: [0, 'Cash balance cannot be negative'],
    },
    initialBalance: {
      type: Number,
      required: [true, 'Initial balance is required'],
      min: [0, 'Initial balance cannot be negative'],
    },
    phase1StartBalance: {
      type: Number,
      required: [true, 'Phase 1 start balance is required'],
      min: [0, 'Phase 1 start balance cannot be negative'],
    },
    phase2StartBalance: {
      type: Number,
      min: [0, 'Phase 2 start balance cannot be negative'],
    },
    phase3StartBalance: {
      type: Number,
      min: [0, 'Phase 3 start balance cannot be negative'],
    },
    phase1Profit: {
      type: Number,
      required: [true, 'Phase 1 profit is required'],
      default: 0,
    },
    phase2Profit: {
      type: Number,
      required: [true, 'Phase 2 profit is required'],
      default: 0,
    },
    phase3Profit: {
      type: Number,
      required: [true, 'Phase 3 profit is required'],
      default: 0,
    },
    totalProfit: {
      type: Number,
      required: [true, 'Total profit is required'],
      default: 0,
    },
    totalLoss: {
      type: Number,
      required: [true, 'Total loss is required'],
      default: 0,
    },
    winTrades: {
      type: Number,
      required: [true, 'Win trades count is required'],
      default: 0,
      min: [0, 'Win trades cannot be negative'],
    },
    lossTrades: {
      type: Number,
      required: [true, 'Loss trades count is required'],
      default: 0,
      min: [0, 'Loss trades cannot be negative'],
    },
    totalTrades: {
      type: Number,
      required: [true, 'Total trades count is required'],
      default: 0,
      min: [0, 'Total trades cannot be negative'],
    },
    drawdownToday: {
      type: Number,
      required: [true, 'Daily drawdown amount is required'],
      default: 0,
    },
    totalDrawdown: {
      type: Number,
      required: [true, 'Total drawdown amount is required'],
      default: 0,
    },
    lastDrawdownReset: {
      type: Date,
      required: [true, 'Last drawdown reset date is required'],
      default: () => new Date(),
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
      default: Date.now,
    },
    endDate: {
      type: Date,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    closedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    closedAt: {
      type: Date,
    },
    failureReason: {
      type: String,
      enum: ['daily_drawdown', 'max_drawdown', 'time_limit', 'manual'],
    },
    lastTradingDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc: any, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

challengeParticipationSchema.index({ userId: 1, challengeId: 1 });
challengeParticipationSchema.index({ userId: 1, status: 1 });
challengeParticipationSchema.index({ currentPhase: 1 });
challengeParticipationSchema.index({ isActive: 1 });
challengeParticipationSchema.index({ startDate: -1 });
challengeParticipationSchema.index({ lastDrawdownReset: -1 });

challengeParticipationSchema.pre('save', function (next) {
  if (this.currentPhase === 'phase2' && !this.phase2StartBalance) {
    this.phase2StartBalance = this.initialBalance;
  }
  if (this.currentPhase === 'phase3' && !this.phase3StartBalance) {
    this.phase3StartBalance = this.initialBalance;
  }
  if (!this.lastDrawdownReset) {
    this.lastDrawdownReset = new Date();
  }
  next();
});

export const ChallengeParticipation = mongoose.model<IChallengeParticipation>(
  'ChallengeParticipation',
  challengeParticipationSchema
);
