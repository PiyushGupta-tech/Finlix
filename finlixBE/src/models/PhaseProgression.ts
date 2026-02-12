import mongoose, { Document, Schema } from 'mongoose';

export interface IPhaseProgression extends Document {
  participationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  phase: 'phase1' | 'phase2' | 'funded';
  startDate: Date;
  endDate?: Date;
  startBalance: number; // Always 500,000
  endBalance: number; // Balance at phase completion
  targetAmount: number; // Required profit (10% or 8%)
  achievedAmount: number; // Actual profit achieved
  isCompleted: boolean;
  completionDate?: Date;
  profitWithdrawn?: number; // Amount withdrawn from this phase
  createdAt: Date;
}

const phaseProgressionSchema = new Schema<IPhaseProgression>(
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
    phase: {
      type: String,
      enum: ['phase1', 'phase2', 'funded'],
      required: [true, 'Phase is required'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
      default: Date.now,
    },
    endDate: {
      type: Date,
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
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [0, 'Target amount cannot be negative'],
    },
    achievedAmount: {
      type: Number,
      required: [true, 'Achieved amount is required'],
      min: [0, 'Achieved amount cannot be negative'],
      default: 0,
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completionDate: {
      type: Date,
    },
    profitWithdrawn: {
      type: Number,
      min: [0, 'Profit withdrawn cannot be negative'],
      default: 0,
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

// Pre-save middleware to calculate achieved amount
phaseProgressionSchema.pre('save', function (next) {
  if (this.isModified('endBalance') || this.isModified('startBalance')) {
    this.achievedAmount = this.endBalance - this.startBalance;
  }
  next();
});

// Pre-save middleware to set completion status
phaseProgressionSchema.pre('save', function (next) {
  if (this.achievedAmount >= this.targetAmount && !this.isCompleted) {
    this.isCompleted = true;
    this.completionDate = new Date();
    this.endDate = new Date();
  }
  next();
});

// Index for better query performance
phaseProgressionSchema.index({ participationId: 1 });
phaseProgressionSchema.index({ userId: 1 });
phaseProgressionSchema.index({ phase: 1 });
phaseProgressionSchema.index({ isCompleted: 1 });
phaseProgressionSchema.index({ startDate: -1 });

// Compound index for finding phase progressions
phaseProgressionSchema.index({ participationId: 1, phase: 1 }, { unique: true });

export const PhaseProgression = mongoose.model<IPhaseProgression>(
  'PhaseProgression',
  phaseProgressionSchema
);
