import mongoose, { Document, Schema } from 'mongoose';

export type ReferralEarningStatus = 'pending' | 'approved' | 'paid' | 'cancelled';

export interface IReferralEarning extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  referralUserId: mongoose.Types.ObjectId;
  referredUserId: mongoose.Types.ObjectId;
  challengeParticipationId: mongoose.Types.ObjectId;
  paymentId: mongoose.Types.ObjectId;
  challengeAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  status: ReferralEarningStatus;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const referralEarningSchema = new Schema<IReferralEarning>(
  {
    referralUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Referral user ID is required'],
    },
    referredUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Referred user ID is required'],
    },
    challengeParticipationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChallengeParticipation',
      required: [true, 'Challenge participation ID is required'],
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
      required: [true, 'Payment ID is required'],
    },
    challengeAmount: {
      type: Number,
      required: [true, 'Challenge amount is required'],
      min: [0, 'Challenge amount cannot be negative'],
    },
    commissionPercent: {
      type: Number,
      required: [true, 'Commission percent is required'],
      min: [0, 'Commission percent cannot be negative'],
      max: [100, 'Commission percent cannot exceed 100'],
    },
    commissionAmount: {
      type: Number,
      required: [true, 'Commission amount is required'],
      min: [0, 'Commission amount cannot be negative'],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'paid', 'cancelled'],
      default: 'pending',
      required: true,
    },
    paidAt: {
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

referralEarningSchema.index({ referralUserId: 1 });
referralEarningSchema.index({ referredUserId: 1 });
referralEarningSchema.index({ status: 1 });
referralEarningSchema.index({ createdAt: -1 });
referralEarningSchema.index({ referralUserId: 1, status: 1 });

export const ReferralEarning = mongoose.model<IReferralEarning>(
  'ReferralEarning',
  referralEarningSchema
);
