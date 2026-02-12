import mongoose, { Document, Schema } from 'mongoose';

export type TradeOrderType = 'Market' | 'Limit';
export type TradeSide = 'Buy' | 'Sell';
export type MarketType = 'Equity' | 'Options' | 'Futures';

export interface IStockToWatchForLimit extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  challengeParticipationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  marketType: MarketType;
  stockSymbol: string;
  quantity: number;
  orderType: TradeOrderType;
  side: TradeSide;
  entryPrice: number;
  token: string;
  profitLoss: number;
  totalAmount?: number;
  limitPrice: number;
  stopLoss: number;
  target?: number; // Target price for profit taking
  executionType?: 'BNSL' | 'SNBL'; // Execution type for watch entries
  holdingId?: mongoose.Types.ObjectId; // Reference to Holding (for Market orders with target/stopLoss)
  tradeId?: mongoose.Types.ObjectId; // Reference to Trade (for Market orders with target/stopLoss - stores original tradeId to update exitPrice)
  authToken?: string; // AngelOne access token for WebSocket connection
  refreshToken?: string; // AngelOne refresh token
  clientCode?: string; // AngelOne client code
  feedToken?: string; // AngelOne feed token
  lotSize?: number; // Lot size for Options and Futures
  expiry?: Date; // Expiry date for Options and Futures
  stockPrice?: number; // Stock price for Options SNBL
  isActive: boolean; // Whether this watch is still active
  executed: boolean; // Whether the order has been executed
  executedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const stockToWatchForLimitSchema = new Schema<IStockToWatchForLimit>(
  {
    challengeParticipationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChallengeParticipation',
      required: [true, 'Challenge participation ID is required'],
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    marketType: {
      type: String,
      enum: ['Equity', 'Options', 'Futures'],
      required: [true, 'Market type is required'],
      index: true,
    },
    stockSymbol: {
      type: String,
      required: [true, 'Stock symbol is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    orderType: {
      type: String,
      enum: ['Market', 'Limit'],
      required: [true, 'Order type is required'],
      index: true,
    },
    side: {
      type: String,
      enum: ['Buy', 'Sell'],
      required: [true, 'Trade side is required'],
      index: true,
    },
    entryPrice: {
      type: Number,
      required: [true, 'Entry price is required'],
      min: [0.01, 'Entry price must be at least ₹0.01'],
    },
    token: {
      type: String,
      required: [true, 'Token is required'],
      trim: true,
      index: true,
    },
    profitLoss: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    limitPrice: {
      type: Number,
      default: 0, // Default to 0 - only required for Limit orders
      min: [0, 'Limit price cannot be negative'],
    },
    stopLoss: {
      type: Number,
      default: 0, // Make stopLoss optional with default 0
      min: [0, 'Stop loss cannot be negative'],
    },
    target: {
      type: Number,
      default: 0, // Make target optional with default 0
      min: [0, 'Target cannot be negative'],
    },
    executionType: {
      type: String,
      enum: ['BNSL', 'SNBL'],
    },
    authToken: {
      type: String,
      trim: true,
    },
    refreshToken: {
      type: String,
      trim: true,
    },
    clientCode: {
      type: String,
      trim: true,
    },
    feedToken: {
      type: String,
      trim: true,
    },
    lotSize: {
      type: Number,
      min: [1, 'Lot size must be at least 1'],
    },
    expiry: {
      type: Date,
    },
    stockPrice: {
      type: Number,
      min: [0.01, 'Stock price must be at least ₹0.01'],
    },
    holdingId: {
      type: Schema.Types.ObjectId,
      ref: 'Holding',
      index: true,
    },
    tradeId: {
      type: Schema.Types.ObjectId,
      ref: 'Trade',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    executed: {
      type: Boolean,
      default: false,
      index: true,
    },
    executedAt: {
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

// Compound indexes for efficient queries
stockToWatchForLimitSchema.index({ isActive: 1, executed: 1 });
stockToWatchForLimitSchema.index({ token: 1, isActive: 1 });
stockToWatchForLimitSchema.index({ challengeParticipationId: 1, isActive: 1 });
stockToWatchForLimitSchema.index({ userId: 1, isActive: 1 });
stockToWatchForLimitSchema.index({ stockSymbol: 1, token: 1, isActive: 1 });
// Indexes for fast lookup by holdingId (for holdings route)
stockToWatchForLimitSchema.index({ holdingId: 1, isActive: 1 });
stockToWatchForLimitSchema.index({ userId: 1, challengeParticipationId: 1, holdingId: 1, isActive: 1 });

export const StockToWatchForLimit = mongoose.model<IStockToWatchForLimit>(
  'StockToWatchForLimit',
  stockToWatchForLimitSchema
);

/**
 * Drop the old tradeId index if it exists (leftover from previous schema)
 * Call this after database connection is established
 */
export async function dropTradeIdIndex(): Promise<void> {
  try {
    await StockToWatchForLimit.collection.dropIndex('tradeId_1');
    console.log('✅ Dropped old tradeId_1 index from stocktowatchforlimits collection');
  } catch (error: any) {
    // Index doesn't exist or already dropped - ignore error
    if (error.code === 27 || error.codeName === 'IndexNotFound') {
      console.log('ℹ️ tradeId_1 index does not exist (already removed or never created)');
    } else {
      console.warn('⚠️ Could not drop tradeId_1 index:', error.message);
    }
  }
}

// Drop the old tradeId index if it exists (leftover from previous schema)
StockToWatchForLimit.collection.dropIndex('tradeId_1').catch((error: any) => {
  // Index doesn't exist or already dropped - ignore error
  if (error.code !== 27 && error.codeName !== 'IndexNotFound') {
    console.warn('⚠️ Could not drop tradeId_1 index:', error.message);
  }
});

