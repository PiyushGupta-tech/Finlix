import mongoose, { Document, Schema } from 'mongoose';

export interface IUserAccount extends Document {
  userId: mongoose.Types.ObjectId;
  totalCoins: number;
  availableCoins: number; // Coins available for withdrawal
  lockedCoins: number; // Coins locked in active challenges
  totalEarnings: number; // Total profit from all trades
  totalLosses: number; // Total losses from all trades
  totalWithdrawn: number; // Total amount withdrawn
  createdAt: Date;
  updatedAt: Date;
}

const userAccountSchema = new Schema<IUserAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
    },
    totalCoins: {
      type: Number,
      required: [true, 'Total coins is required'],
      min: [0, 'Total coins cannot be negative'],
      default: 0,
    },
    availableCoins: {
      type: Number,
      required: [true, 'Available coins is required'],
      min: [0, 'Available coins cannot be negative'],
      default: 0,
    },
    lockedCoins: {
      type: Number,
      required: [true, 'Locked coins is required'],
      min: [0, 'Locked coins cannot be negative'],
      default: 0,
    },
    totalEarnings: {
      type: Number,
      required: [true, 'Total earnings is required'],
      min: [0, 'Total earnings cannot be negative'],
      default: 0,
    },
    totalLosses: {
      type: Number,
      required: [true, 'Total losses is required'],
      min: [0, 'Total losses cannot be negative'],
      default: 0,
    },
    totalWithdrawn: {
      type: Number,
      required: [true, 'Total withdrawn is required'],
      min: [0, 'Total withdrawn cannot be negative'],
      default: 0,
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

// Validation to ensure available + locked coins equals total coins
userAccountSchema.pre('save', function (next) {
  if (this.availableCoins + this.lockedCoins !== this.totalCoins) {
    next(new Error('Available coins + locked coins must equal total coins'));
  } else {
    next();
  }
});

// Index for better query performance
// Note: userId already has index from unique: true
userAccountSchema.index({ totalCoins: -1 });
userAccountSchema.index({ createdAt: -1 });

export const UserAccount = mongoose.model<IUserAccount>('UserAccount', userAccountSchema);
