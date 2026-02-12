import mongoose, { Document, Schema } from 'mongoose';
import { PasswordUtils } from '../utils/password';

export interface BankDetails {
  accountNumber?: number | string;
  accountHolderName?: string;
  ifscCode?: string;
  bankName?: string;
}

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  dob: Date;
  userName: string;
  password: string;
  role?: 'user' | 'admin' | 'referral';
  isActive: boolean;
  // Referral: users referred by this user
  referredBy?: mongoose.Types.ObjectId;
  // Referral: if this referral was created by another referral
  parentReferralId?: mongoose.Types.ObjectId;
  // Referral: if this user is a referral, their unique code
  referralCode?: string;
  referralCommission?: number; // % commission (0-100)
  referralIsActive?: boolean; // Can be disabled by admin
  lastLogin?: Date;
  // Trading platform specific fields
  isTradingEnabled: boolean;
  kycStatus: 'pending' | 'verified' | 'rejected';
  panNumber?: string;
  bankAccountVerified: boolean;
  lastTradingActivity?: Date;
  // Banking information
  upiInfo?: string;
  accountNumber?: string;
  accountHolderName?: string;
  ifscCode?: string;
  bankName?: string;
  bankDetails?: BankDetails;
  // AngelOne credentials
  smartAPIKey?: string;
  angelOneClientID?: string;
  // Terms and Conditions
  termsAccepted?: boolean;
  termsAcceptedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters'],
      maxlength: [50, 'First name cannot exceed 50 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [2, 'Last name must be at least 2 characters'],
      maxlength: [50, 'Last name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email'],
    },
    phoneNumber: {
      type: String,
      required: false,
      trim: true,
      match: [/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number'],
      sparse: true, // Allows multiple null values but enforces uniqueness for non-null values
    },
    dob: {
      type: Date,
      required: [true, 'Date of birth is required'],
      validate: {
        validator: function(this: IUser, value: Date) {
          const today = new Date();
          const age = today.getFullYear() - value.getFullYear();
          return age >= 18 && age <= 100;
        },
        message: 'Age must be between 18 and 100 years'
      }
    },
    userName: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'referral'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    // Trading platform specific fields
    isTradingEnabled: {
      type: Boolean,
      default: false,
    },
    kycStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    panNumber: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please enter a valid PAN number'],
      sparse: true,
    },
    bankAccountVerified: {
      type: Boolean,
      default: false,
    },
    lastTradingActivity: {
      type: Date,
    },
    // Banking information
    upiInfo: {
      type: String,
      trim: true,
      sparse: true,
    },
    bankDetails: {
      accountNumber: {
        type: Schema.Types.Mixed,
      },
      accountHolderName: {
        type: String,
        trim: true,
        minlength: [2, 'Account holder name must be at least 2 characters'],
        maxlength: [100, 'Account holder name cannot exceed 100 characters'],
      },
      ifscCode: {
        type: String,
        trim: true,
        uppercase: true,
      },
      bankName: {
        type: String,
        trim: true,
        maxlength: [100, 'Bank name cannot exceed 100 characters'],
      },
    },
    accountNumber: {
      type: String,
      trim: true,
      sparse: true,
    },
    accountHolderName: {
      type: String,
      trim: true,
      minlength: [2, 'Account holder name must be at least 2 characters'],
      maxlength: [100, 'Account holder name cannot exceed 100 characters'],
    },
    ifscCode: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
    },
    bankName: {
      type: String,
      trim: true,
      maxlength: [100, 'Bank name cannot exceed 100 characters'],
    },
    // AngelOne credentials
    smartAPIKey: {
      type: String,
      trim: true,
      sparse: true,
    },
    angelOneClientID: {
      type: String,
      trim: true,
      sparse: true,
    },
    // Terms and Conditions
    termsAccepted: {
      type: Boolean,
      default: false,
    },
    termsAcceptedAt: {
      type: Date,
    },
    // Referral fields
    referredBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
    },
  parentReferralId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    sparse: true,
  },
    referralCode: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    referralCommission: {
      type: Number,
      min: [0, 'Commission must be at least 0%'],
      max: [100, 'Commission cannot exceed 100%'],
      default: 10,
    },
    referralIsActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc: any, ret: any) {
        delete ret.password;
        return ret;
      },
    },
  }
);

// Pre-save middleware to hash password
userSchema.pre('save', async function (this: IUser, next: any) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();

  try {
    // Hash the password with cost of 12
    this.password = await PasswordUtils.hashPassword(this.password);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return PasswordUtils.comparePassword(candidatePassword, this.password);
};

// Index for better query performance
// Note: email and userName already have indexes from unique: true
userSchema.index({ createdAt: -1 });
userSchema.index({ isTradingEnabled: 1 });
userSchema.index({ kycStatus: 1 });
userSchema.index({ panNumber: 1 }); // sparse index for optional field
userSchema.index({ bankAccountVerified: 1 });
userSchema.index({ referredBy: 1 });
userSchema.index({ parentReferralId: 1 });
userSchema.index({ referralCode: 1 });

export const User = mongoose.model<IUser>('User', userSchema);
