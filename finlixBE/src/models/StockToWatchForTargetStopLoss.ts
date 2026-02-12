import mongoose, { Document, Schema } from 'mongoose';

export type TradeOrderType = 'Market' | 'Limit';
export type TradeSide = 'Buy' | 'Sell';
export type MarketType = 'Equity' | 'Options' | 'Futures';

export interface IStockToWatchForTargetStopLoss extends Document<mongoose.Types.ObjectId> {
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
  target?: number; // Target price for profit taking
  stopLoss?: number; // Stop loss price
  executionType?: 'BNSL' | 'SNBL'; // Execution type for watch entries
  holdingId?: mongoose.Types.ObjectId; // Reference to Holding (for Market orders with target/stopLoss)
  tradeId?: mongoose.Types.ObjectId; // Reference to Trade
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

const stockToWatchForTargetStopLossSchema = new Schema<IStockToWatchForTargetStopLoss>(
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
    target: {
      type: Number,
      min: [0, 'Target cannot be negative'],
    },
    stopLoss: {
      type: Number,
      min: [0, 'Stop loss cannot be negative'],
    },
    executionType: {
      type: String,
      enum: ['BNSL', 'SNBL'],
    },
    tradeId: {
      type: Schema.Types.ObjectId,
      ref: 'Trade',
      index: true,
    },
    holdingId: {
      type: Schema.Types.ObjectId,
      ref: 'Holding',
      index: true,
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
stockToWatchForTargetStopLossSchema.index({ isActive: 1, executed: 1 });
stockToWatchForTargetStopLossSchema.index({ token: 1, isActive: 1 });
stockToWatchForTargetStopLossSchema.index({ challengeParticipationId: 1, isActive: 1 });
stockToWatchForTargetStopLossSchema.index({ userId: 1, isActive: 1 });
stockToWatchForTargetStopLossSchema.index({ stockSymbol: 1, token: 1, isActive: 1 });
stockToWatchForTargetStopLossSchema.index({ holdingId: 1, isActive: 1 });
stockToWatchForTargetStopLossSchema.index({ tradeId: 1, isActive: 1 });
stockToWatchForTargetStopLossSchema.index({ userId: 1, challengeParticipationId: 1, holdingId: 1, isActive: 1 });

export const StockToWatchForTargetStopLoss = mongoose.model<IStockToWatchForTargetStopLoss>(
  'StockToWatchForTargetStopLoss',
  stockToWatchForTargetStopLossSchema
);

