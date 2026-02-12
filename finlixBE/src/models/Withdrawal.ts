import mongoose, { Document, Schema } from 'mongoose';

export type WithdrawalStatus = 'pending' | 'approved' | 'completed' | 'failed' | 'cancelled';

export interface IWithdrawal extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  participationId: mongoose.Types.ObjectId;
  amount: number;
  coinsUsed: number;
  status: WithdrawalStatus;
  bankDetails: {
    accountNumber: string;
    ifscCode: string;
    accountHolderName: string;
    bankName?: string;
  };
  transactionId?: string;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  processedBy?: mongoose.Types.ObjectId;
  processedAt?: Date;
  failureReason?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const withdrawalSchema = new Schema<IWithdrawal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    participationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChallengeParticipation',
      required: [true, 'Participation ID is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Withdrawal amount is required'],
      min: [100, 'Withdrawal amount must be at least ₹100'],
      max: [1000000, 'Withdrawal amount cannot exceed ₹10,00,000'],
    },
    coinsUsed: {
      type: Number,
      required: [true, 'Coins used is required'],
      min: [1, 'Coins used must be at least 1'],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'completed', 'failed', 'cancelled'],
      default: 'pending',
      required: [true, 'Withdrawal status is required'],
    },
    bankDetails: {
      accountNumber: {
        type: String,
        required: [true, 'Account number is required'],
        trim: true,
        match: [/^[0-9]{9,18}$/, 'Invalid account number format'],
      },
      ifscCode: {
        type: String,
        required: [true, 'IFSC code is required'],
        trim: true,
        uppercase: true,
        match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code format'],
      },
      accountHolderName: {
        type: String,
        required: [true, 'Account holder name is required'],
        trim: true,
        minlength: [2, 'Account holder name must be at least 2 characters'],
        maxlength: [100, 'Account holder name cannot exceed 100 characters'],
      },
      bankName: {
        type: String,
        trim: true,
        maxlength: [100, 'Bank name cannot exceed 100 characters'],
      },
    },
    transactionId: {
      type: String,
      trim: true,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    processedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    processedAt: {
      type: Date,
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Failure reason cannot exceed 500 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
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

withdrawalSchema.pre('save', function (next) {
  if (this.status === 'approved' && !this.approvedAt) {
    this.approvedAt = new Date();
  }
  if ((this.status === 'completed' || this.status === 'failed') && !this.processedAt) {
    this.processedAt = new Date();
  }
  next();
});

// Index for better query performance
withdrawalSchema.index({ userId: 1 });
withdrawalSchema.index({ participationId: 1 });
withdrawalSchema.index({ status: 1 });
withdrawalSchema.index({ createdAt: -1 });

// Compound index for finding user withdrawals
withdrawalSchema.index({ userId: 1, status: 1 });

export const Withdrawal = mongoose.model<IWithdrawal>('Withdrawal', withdrawalSchema);
