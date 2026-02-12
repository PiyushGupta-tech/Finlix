import mongoose, { Document, Schema } from 'mongoose';

export interface IChallenge extends Document {
  name: string;
  description: string;
  accountSize: number; // ₹500,000
  phase1Target: number; // 10% (10)
  phase2Target: number; // 8% (8)
  dailyDrawdown: number; // 3% (3)
  maxDrawdown: number; // 6% (6)
  timeLimit?: number; // in days, null for unlimited
  challengeCost: number; // ₹5000
  isActive: boolean;
  maxParticipants?: number;
  tradingHours: {
    start: string; // "09:15"
    end: string; // "15:30"
    timezone: string; // "Asia/Kolkata"
  };
  createdAt: Date;
  updatedAt: Date;
}

const challengeSchema = new Schema<IChallenge>(
  {
    name: {
      type: String,
      required: [true, 'Challenge name is required'],
      trim: true,
      minlength: [3, 'Challenge name must be at least 3 characters'],
      maxlength: [100, 'Challenge name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Challenge description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    accountSize: {
      type: Number,
      required: [true, 'Account size is required'],
      min: [1000, 'Account size must be at least ₹1,000'],
      max: [10000000, 'Account size cannot exceed ₹1,00,00,000'],
    },
    phase1Target: {
      type: Number,
      required: [true, 'Phase 1 target is required'],
      min: [1, 'Phase 1 target must be at least 1%'],
      max: [100, 'Phase 1 target cannot exceed 100%'],
    },
    phase2Target: {
      type: Number,
      required: [true, 'Phase 2 target is required'],
      min: [1, 'Phase 2 target must be at least 1%'],
      max: [100, 'Phase 2 target cannot exceed 100%'],
    },
    dailyDrawdown: {
      type: Number,
      required: [true, 'Daily drawdown limit is required'],
      min: [1, 'Daily drawdown limit must be at least 1%'],
      max: [50, 'Daily drawdown limit cannot exceed 50%'],
    },
    maxDrawdown: {
      type: Number,
      required: [true, 'Max drawdown limit is required'],
      min: [1, 'Max drawdown limit must be at least 1%'],
      max: [50, 'Max drawdown limit cannot exceed 50%'],
    },
    timeLimit: {
      type: Number,
      min: [1, 'Time limit must be at least 1 day'],
      max: [365, 'Time limit cannot exceed 365 days'],
      default: null,
    },
    challengeCost: {
      type: Number,
      required: [true, 'Challenge cost is required'],
      min: [100, 'Challenge cost must be at least ₹100'],
      max: [100000, 'Challenge cost cannot exceed ₹1,00,000'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    maxParticipants: {
      type: Number,
      min: [1, 'Max participants must be at least 1'],
      max: [10000, 'Max participants cannot exceed 10,000'],
    },
    tradingHours: {
      start: {
        type: String,
        required: [true, 'Trading start time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'],
        default: '09:15',
      },
      end: {
        type: String,
        required: [true, 'Trading end time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'],
        default: '15:30',
      },
      timezone: {
        type: String,
        required: [true, 'Timezone is required'],
        default: 'Asia/Kolkata',
      },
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

// Validation to ensure max drawdown is greater than daily drawdown
challengeSchema.pre('save', function (next) {
  if (this.maxDrawdown <= this.dailyDrawdown) {
    next(new Error('Max drawdown limit must be greater than daily drawdown limit'));
  } else {
    next();
  }
});

// Index for better query performance
challengeSchema.index({ isActive: 1 });
challengeSchema.index({ challengeCost: 1 });
challengeSchema.index({ createdAt: -1 });

export const Challenge = mongoose.model<IChallenge>('Challenge', challengeSchema);
