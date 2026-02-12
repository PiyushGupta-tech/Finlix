import mongoose, { Document, Schema } from 'mongoose';

export interface IMarketData extends Document {
  symbol: string;
  name: string;
  currentPrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  lastUpdated: Date;
  isActive: boolean;
  exchange: 'NSE' | 'BSE' | 'NSE_FO' | 'BSE_FO';
  sector?: string;
  industry?: string;
  createdAt: Date;
}

const marketDataSchema = new Schema<IMarketData>(
  {
    symbol: {
      type: String,
      required: [true, 'Symbol is required'],
      trim: true,
      uppercase: true,
      unique: true,
      minlength: [1, 'Symbol must be at least 1 character'],
    },
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [200, 'Company name cannot exceed 200 characters'],
    },
    currentPrice: {
      type: Number,
      required: [true, 'Current price is required'],
      min: [0.01, 'Current price must be at least ₹0.01'],
      max: [100000, 'Current price cannot exceed ₹1,00,000'],
    },
    openPrice: {
      type: Number,
      required: [true, 'Open price is required'],
      min: [0.01, 'Open price must be at least ₹0.01'],
      max: [100000, 'Open price cannot exceed ₹1,00,000'],
    },
    highPrice: {
      type: Number,
      required: [true, 'High price is required'],
      min: [0.01, 'High price must be at least ₹0.01'],
      max: [100000, 'High price cannot exceed ₹1,00,000'],
    },
    lowPrice: {
      type: Number,
      required: [true, 'Low price is required'],
      min: [0.01, 'Low price must be at least ₹0.01'],
      max: [100000, 'Low price cannot exceed ₹1,00,000'],
    },
    previousClose: {
      type: Number,
      required: [true, 'Previous close is required'],
      min: [0.01, 'Previous close must be at least ₹0.01'],
      max: [100000, 'Previous close cannot exceed ₹1,00,000'],
    },
    change: {
      type: Number,
      required: [true, 'Change is required'],
    },
    changePercent: {
      type: Number,
      required: [true, 'Change percent is required'],
      min: [-100, 'Change percent cannot be less than -100%'],
      max: [1000, 'Change percent cannot exceed 1000%'],
    },
    volume: {
      type: Number,
      required: [true, 'Volume is required'],
      min: [0, 'Volume cannot be negative'],
    },
    marketCap: {
      type: Number,
      min: [0, 'Market cap cannot be negative'],
    },
    lastUpdated: {
      type: Date,
      required: [true, 'Last updated is required'],
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    exchange: {
      type: String,
      enum: ['NSE', 'BSE', 'NSE_FO', 'BSE_FO'],
      required: [true, 'Exchange is required'],
      default: 'NSE',
    },
    sector: {
      type: String,
      trim: true,
      maxlength: [100, 'Sector cannot exceed 100 characters'],
    },
    industry: {
      type: String,
      trim: true,
      maxlength: [100, 'Industry cannot exceed 100 characters'],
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

// Pre-save middleware to calculate change and change percent
marketDataSchema.pre('save', function (next) {
  this.change = this.currentPrice - this.previousClose;
  this.changePercent = (this.change / this.previousClose) * 100;
  next();
});

// Index for better query performance
// Note: symbol already has index from unique: true
marketDataSchema.index({ isActive: 1 });
marketDataSchema.index({ exchange: 1 });
marketDataSchema.index({ sector: 1 });
marketDataSchema.index({ lastUpdated: -1 });

// Compound index for active symbols
marketDataSchema.index({ isActive: 1, exchange: 1 });

export const MarketData = mongoose.model<IMarketData>('MarketData', marketDataSchema);
