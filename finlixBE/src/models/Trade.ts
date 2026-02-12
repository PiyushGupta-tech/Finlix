import mongoose, { Document, Schema } from 'mongoose';

export type TradeSide = 'buy' | 'sell';
export type TradeOrderType = 'market' | 'limit';
export type TradeStatus = 'open' | 'filled' | 'partially_filled' | 'cancelled';
export type TradePhase = 'phase1' | 'phase2' | 'phase3';
export type MarketType = 'Equity' | 'Options' | 'Futures';

export interface ITrade extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  challengeParticipationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  symbol: string;
  marketType: MarketType;
  side: TradeSide;
  orderType: TradeOrderType;
  orderStatus: TradeStatus;
  quantity: number;
  filledQuantity: number;
  entryPrice: number;
  exitPrice?: number;
  soldAtPrice?: number; // Actual price at which stock was sold (from frontend)
  stockPrice?: number; // Stock price for Options SNBL orders
  limitPrice?: number;
  totalAmount?: number;
  currentPrice?: number;
  profitLoss?: number;
  fees?: number;
  isQuick?: boolean; // Flag to indicate if this is a quick sell order
  target?: number; // Target price for the trade
  stopLoss?: number; // Stop loss price for the trade
  shouldWatch?: boolean; // Flag to indicate if trade should be watched
  time?: Date; // Time when the trade was placed
  executionType?: 'BNSL' | 'SNBL'; // Execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
  lotSize?: number; // Lot size for Options and Futures
  phase: TradePhase;
  openedAt: Date;
  closedAt?: Date;
  tradingDate: Date;
  createdAt: Date;
  updatedAt: Date;
  averagePrice: number;
}

const tradeSchema = new Schema<ITrade>(
  {
    challengeParticipationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChallengeParticipation',
      required: [true, 'Challenge participation ID is required'],
    },
    averagePrice: {
      type: Number,
      default: 0
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    symbol: {
      type: String,
      required: [true, 'Stock symbol is required'],
      trim: true,
      uppercase: true,
      minlength: [1, 'Symbol must be at least 1 character'],
    },
    marketType: {
      type: String,
      enum: ['Equity', 'Options', 'Futures'],
      required: [true, 'Market type is required'],
    },
    side: {
      type: String,
      enum: ['buy', 'sell'],
      required: [true, 'Trade side is required'],
    },
    orderType: {
      type: String,
      enum: ['market', 'limit'],
      default: 'market',
      required: [true, 'Order type is required'],
    },
    orderStatus: {
      type: String,
      enum: ['open', 'filled', 'partially_filled', 'cancelled'],
      default: 'open',
      required: [true, 'Order status is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      // No max limit in schema - validation handled in application layer
      // For sell orders: no max limit
      // For buy orders: max limit of 1,000,000 (enforced in TradingService)
    },
    filledQuantity: {
      type: Number,
      required: [true, 'Filled quantity is required'],
      min: [0, 'Filled quantity cannot be negative'],
      default: 0,
    },
    entryPrice: {
      type: Number,
      required: [true, 'Entry price is required'],
      min: [0.01, 'Entry price must be at least ₹0.01'],
      max: [1000000, 'Entry price cannot exceed ₹10,00,000'],
    },
    exitPrice: {
      type: Number,
      min: [0.01, 'Exit price must be at least ₹0.01'],
      max: [1000000, 'Exit price cannot exceed ₹10,00,000'],
    },
    soldAtPrice: {
      type: Number,
      min: [0.01, 'Sold at price must be at least ₹0.01'],
      max: [1000000, 'Sold at price cannot exceed ₹10,00,000'],
    },
    stockPrice: {
      type: Number,
      min: [0.01, 'Stock price must be at least ₹0.01'],
      max: [1000000, 'Stock price cannot exceed ₹10,00,000'],
    },
    limitPrice: {
      type: Number,
      min: [0.01, 'Limit price must be at least ₹0.01'],
      max: [1000000, 'Limit price cannot exceed ₹10,00,000'],
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    currentPrice: {
      type: Number,
      min: [0.01, 'Current price must be at least ₹0.01'],
      max: [1000000, 'Current price cannot exceed ₹10,00,000'],
    },
    profitLoss: {
      type: Number,
    },
    fees: {
      type: Number,
      default: 0,
      min: [0, 'Fees cannot be negative'],
    },
    isQuick: {
      type: Boolean,
      default: false,
    },
    target: {
      type: Number,
      min: [0.01, 'Target price must be at least ₹0.01'],
      max: [1000000, 'Target price cannot exceed ₹10,00,000'],
    },
    stopLoss: {
      type: Number,
      min: [0.01, 'Stop loss price must be at least ₹0.01'],
      max: [1000000, 'Stop loss price cannot exceed ₹10,00,000'],
    },
    shouldWatch: {
      type: Boolean,
      default: false,
    },
    time: {
      type: Date,
    },
    executionType: {
      type: String,
      enum: ['BNSL', 'SNBL'],
    },
    lotSize: {
      type: Number,
      min: [0, 'Lot size cannot be negative'],
    },
    phase: {
      type: String,
      enum: ['phase1', 'phase2', 'phase3'],
      required: [true, 'Phase is required'],
    },
    openedAt: {
      type: Date,
      required: [true, 'Opened at timestamp is required'],
      default: Date.now,
    },
    closedAt: {
      type: Date,
    },
    tradingDate: {
      type: Date,
      required: [true, 'Trading date is required'],
      default: Date.now,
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

tradeSchema.pre('save', function (next) {
  // Only calculate totalAmount if not already set and we have the required fields
  if ((this.isModified('quantity') || this.isModified('entryPrice')) && 
      (this.totalAmount === undefined || this.totalAmount === null || this.totalAmount === 0) &&
      this.quantity && this.entryPrice) {
    this.totalAmount = this.quantity * this.entryPrice;
  }
  next();
});

tradeSchema.pre('save', function (next) {
  // Only calculate profitLoss if it's not already set (to preserve frontend-provided values)
  if (this.orderStatus === 'filled' && this.exitPrice !== undefined && (this.profitLoss === undefined || this.profitLoss === null)) {
    // For both buy and sell orders: profit = (exitPrice - entryPrice) * quantity
    // For buy orders: positive if exitPrice > entryPrice (profit), negative if loss
    // For sell orders: positive if exitPrice > entryPrice (profit), negative if loss
    const priceDifference = this.exitPrice - this.entryPrice;
    this.profitLoss = priceDifference * this.filledQuantity - (this.fees || 0);
  }
  next();
});

tradeSchema.index({ challengeParticipationId: 1 });
tradeSchema.index({ userId: 1 });
tradeSchema.index({ symbol: 1 });
tradeSchema.index({ marketType: 1 });
tradeSchema.index({ orderStatus: 1 });
tradeSchema.index({ phase: 1 });
tradeSchema.index({ tradingDate: -1 });
tradeSchema.index({ createdAt: -1 });
tradeSchema.index({ orderType: 1, symbol: 1, orderStatus: 1 });

export const Trade = mongoose.model<ITrade>('Trade', tradeSchema);
