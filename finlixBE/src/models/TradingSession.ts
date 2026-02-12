import mongoose, { Document, Schema } from 'mongoose';

export interface ITradingSession extends Document {
  participationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  sessionDate: Date; // Trading date
  phase: 'phase1' | 'phase2' | 'funded';
  startBalance: number; // Balance at start of day
  endBalance: number; // Balance at end of day
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalProfit: number;
  totalLoss: number;
  netPnl: number; // endBalance - startBalance
  dailyDrawdown: number; // Max drawdown during the day
  isDrawdownViolated: boolean;
  isMarketOpen: boolean; // Whether market was open for trading
  createdAt: Date;
}

const tradingSessionSchema = new Schema<ITradingSession>(
  {
    participationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChallengeParticipation',
      required: [true, 'Participation ID is required'],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    sessionDate: {
      type: Date,
      required: [true, 'Session date is required'],
    },
    phase: {
      type: String,
      enum: ['phase1', 'phase2', 'funded'],
      required: [true, 'Phase is required'],
    },
    startBalance: {
      type: Number,
      required: [true, 'Start balance is required'],
      min: [0, 'Start balance cannot be negative'],
    },
    endBalance: {
      type: Number,
      required: [true, 'End balance is required'],
      min: [0, 'End balance cannot be negative'],
    },
    totalTrades: {
      type: Number,
      required: [true, 'Total trades is required'],
      min: [0, 'Total trades cannot be negative'],
      default: 0,
    },
    winningTrades: {
      type: Number,
      required: [true, 'Winning trades is required'],
      min: [0, 'Winning trades cannot be negative'],
      default: 0,
    },
    losingTrades: {
      type: Number,
      required: [true, 'Losing trades is required'],
      min: [0, 'Losing trades cannot be negative'],
      default: 0,
    },
    totalProfit: {
      type: Number,
      required: [true, 'Total profit is required'],
      min: [0, 'Total profit cannot be negative'],
      default: 0,
    },
    totalLoss: {
      type: Number,
      required: [true, 'Total loss is required'],
      min: [0, 'Total loss cannot be negative'],
      default: 0,
    },
    netPnl: {
      type: Number,
      required: [true, 'Net P&L is required'],
      default: 0,
    },
    dailyDrawdown: {
      type: Number,
      required: [true, 'Daily drawdown is required'],
      min: [0, 'Daily drawdown cannot be negative'],
      max: [1, 'Daily drawdown cannot exceed 100%'],
      default: 0,
    },
    isDrawdownViolated: {
      type: Boolean,
      default: false,
    },
    isMarketOpen: {
      type: Boolean,
      required: [true, 'Market open status is required'],
      default: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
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

// Pre-save middleware to calculate net P&L
tradingSessionSchema.pre('save', function (next) {
  this.netPnl = this.endBalance - this.startBalance;
  next();
});

// Pre-save middleware to validate trade counts
tradingSessionSchema.pre('save', function (next) {
  if (this.winningTrades + this.losingTrades !== this.totalTrades) {
    next(new Error('Winning trades + losing trades must equal total trades'));
  } else {
    next();
  }
});

// Index for better query performance
tradingSessionSchema.index({ participationId: 1 });
tradingSessionSchema.index({ userId: 1 });
tradingSessionSchema.index({ sessionDate: -1 });
tradingSessionSchema.index({ phase: 1 });
tradingSessionSchema.index({ isDrawdownViolated: 1 });

// Compound index for unique session per participation per date
tradingSessionSchema.index(
  { participationId: 1, sessionDate: 1 },
  { unique: true }
);

export const TradingSession = mongoose.model<ITradingSession>(
  'TradingSession',
  tradingSessionSchema
);
