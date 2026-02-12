import mongoose, { Document, Schema } from 'mongoose';

export type PaymentMethod =
  | 'offline'
  | 'razorpay'
  | 'stripe'
  | 'upi'
  | 'card'
  | 'wallet';

export type PaymentStatus =
  | 'pending'
  | 'approved'
  | 'completed'
  | 'failed'
  | 'refunded'
  | 'cancelled';

export interface IPayment extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  challengeId: mongoose.Types.ObjectId;
  amount: number;
  coinsAwarded: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentId?: string;
  transactionId?: string;
  status: PaymentStatus;
  approvalNotes?: string;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  refundAmount?: number;
  refundReason?: string;
  refundDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    challengeId: {
      type: Schema.Types.ObjectId,
      ref: 'Challenge',
      required: [true, 'Challenge ID is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [1, 'Payment amount must be at least ₹1'],
      max: [100000, 'Payment amount cannot exceed ₹1,00,000'],
    },
    coinsAwarded: {
      type: Number,
      required: [true, 'Coins awarded is required'],
      min: [1, 'Coins awarded must be at least 1'],
      max: [10000000, 'Coins awarded cannot exceed 1,00,00,000'],
    },
    paymentMethod: {
      type: String,
      enum: ['offline', 'razorpay', 'stripe', 'upi', 'card', 'wallet'],
      required: [true, 'Payment method is required'],
    },
    paymentReference: {
      type: String,
      trim: true,
      maxlength: [100, 'Payment reference cannot exceed 100 characters'],
    },
    paymentId: {
      type: String,
      trim: true,
    },
    transactionId: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'completed', 'failed', 'refunded', 'cancelled'],
      default: 'pending',
      required: [true, 'Payment status is required'],
    },
    approvalNotes: {
      type: String,
      trim: true,
      maxlength: [500, 'Approval notes cannot exceed 500 characters'],
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    refundAmount: {
      type: Number,
      min: [0, 'Refund amount cannot be negative'],
      max: [100000, 'Refund amount cannot exceed ₹1,00,000'],
    },
    refundReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Refund reason cannot exceed 500 characters'],
    },
    refundDate: {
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

paymentSchema.pre('save', function (next) {
  if (this.status === 'refunded' && !this.refundDate) {
    this.refundDate = new Date();
  }
  if (this.status === 'approved' && !this.approvedAt) {
    this.approvedAt = new Date();
  }
  next();
});

paymentSchema.index({ userId: 1 });
paymentSchema.index({ challengeId: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ paymentMethod: 1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ userId: 1, status: 1 });

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
