import mongoose, { Document, Schema } from 'mongoose';

export interface IDrawdownEvent extends Document {
  participationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  eventType: 'daily_drawdown' | 'max_drawdown';
  currentBalance: number;
  drawdownAmount: number;
  drawdownPercent: number;
  limitPercent: number;
  isViolated: boolean;
  eventDate: Date;
  phase: 'phase1' | 'phase2' | 'funded';
  createdAt: Date;
}

const drawdownEventSchema = new Schema<IDrawdownEvent>(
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
    eventType: {
      type: String,
      enum: ['daily_drawdown', 'max_drawdown'],
      required: [true, 'Event type is required'],
    },
    currentBalance: {
      type: Number,
      required: [true, 'Current balance is required'],
      min: [0, 'Current balance cannot be negative'],
    },
    drawdownAmount: {
      type: Number,
      required: [true, 'Drawdown amount is required'],
      min: [0, 'Drawdown amount cannot be negative'],
    },
    drawdownPercent: {
      type: Number,
      required: [true, 'Drawdown percent is required'],
      min: [0, 'Drawdown percent cannot be negative'],
      max: [1, 'Drawdown percent cannot exceed 100%'],
    },
    limitPercent: {
      type: Number,
      required: [true, 'Limit percent is required'],
      min: [0, 'Limit percent cannot be negative'],
      max: [1, 'Limit percent cannot exceed 100%'],
    },
    isViolated: {
      type: Boolean,
      required: [true, 'Violation status is required'],
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
      default: Date.now,
    },
    phase: {
      type: String,
      enum: ['phase1', 'phase2', 'funded'],
      required: [true, 'Phase is required'],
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

// Pre-save middleware to determine if drawdown is violated
drawdownEventSchema.pre('save', function (next) {
  this.isViolated = this.drawdownPercent > this.limitPercent;
  next();
});

// Index for better query performance
drawdownEventSchema.index({ participationId: 1 });
drawdownEventSchema.index({ userId: 1 });
drawdownEventSchema.index({ eventType: 1 });
drawdownEventSchema.index({ isViolated: 1 });
drawdownEventSchema.index({ phase: 1 });
drawdownEventSchema.index({ eventDate: -1 });

// Compound index for finding violation events
drawdownEventSchema.index({ participationId: 1, isViolated: 1 });

export const DrawdownEvent = mongoose.model<IDrawdownEvent>(
  'DrawdownEvent',
  drawdownEventSchema
);
