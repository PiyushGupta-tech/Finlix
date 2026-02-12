import mongoose, { Document, Schema } from 'mongoose';

export interface IHolding extends Document<mongoose.Types.ObjectId> {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  challengeParticipationId: mongoose.Types.ObjectId;
  symbol: string;
  token?: string; // Token can be string or number (stored as string)
  marketType: 'Equity' | 'Options' | 'Futures';
  orderType?: 'market' | 'limit'; // Order type to keep market and limit orders separate (optional for migration, defaults to 'market')
  tradeId?: mongoose.Types.ObjectId; // Reference to the buy trade document
  isQuick?: boolean; // Flag to indicate if this is a quick sell order
  quantity: number;
  averagePrice: number;
  boughtAtPrice: number; // Price at which the holding was initially bought
  soldAtPrice?: number; // Price at which the holding was last sold (optional, only if partially/fully sold)
  stockPrice?: number; // Stock price for Options SNBL orders
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
  executionType?: "BNSL" | "SNBL";
  lotSize?: number;
  expiry?: Date;
}

const holdingSchema = new Schema<IHolding>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    challengeParticipationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChallengeParticipation',
      required: true,
    },
    symbol: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: [1, 'Symbol must be at least 1 character'],
    },
    token: {
      type: String,
      trim: true,
    },
    marketType: {
      type: String,
      enum: ['Equity', 'Options', 'Futures'],
      required: true,
    },
    orderType: {
      type: String,
      enum: ['market', 'limit'],
      required: false, // Temporarily optional for migration, will be set to 'market' by default
      default: 'market', // Default to 'market' for existing holdings
    },
    tradeId: {
      type: Schema.Types.ObjectId,
      ref: 'Trade',
    },
    isQuick: {
      type: Boolean,
      default: false,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative'],
    },
    averagePrice: {
      type: Number,
      required: true,
      min: [0, 'Average price cannot be negative'],
    },
    boughtAtPrice: {
      type: Number,
      min: [0, 'Bought at price cannot be negative'],
    },
    soldAtPrice: {
      type: Number,
      min: [0, 'Sold at price cannot be negative'],
    },
    stockPrice: {
      type: Number,
      min: [0, 'Stock price cannot be negative'],
    },
    executionType: {
      type: String,
      required: true
    },
    lastUpdated: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    lotSize:{
      type: Number,
      default:0
    },
    expiry: {
      type: Date,
      default: () => new Date()
    }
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

holdingSchema.index({ userId: 1 });
holdingSchema.index({ challengeParticipationId: 1 });
holdingSchema.index({ symbol: 1 });
// holdingSchema.index({ userId: 1, challengeParticipationId: 1, symbol: 1, marketType: 1, orderType: 1 }, { unique: true });

export const Holding = mongoose.model<IHolding>('Holding', holdingSchema);

// Migration function: Drop old unique index and update existing holdings
export async function migrateHoldingsOrderTypeIndex(): Promise<void> {
  try {
    const collection = Holding.collection;
    
    // Drop old unique index if it exists
    try {
      await collection.dropIndex('userId_1_challengeParticipationId_1_symbol_1');
      console.log('✅ Dropped old unique index: userId_1_challengeParticipationId_1_symbol_1');
    } catch (error: any) {
      if (error.code === 27 || error.codeName === 'IndexNotFound' || error.code === 26) {
        // Index doesn't exist, that's fine
      } else {
        console.warn('⚠️  Could not drop old index:', error.message);
      }
    }
    
    // Update existing holdings without orderType
    const updateResult = await collection.updateMany(
      { orderType: { $exists: false } },
      { $set: { orderType: 'market' } }
    );
    if (updateResult.modifiedCount > 0) {
      console.log(`✅ Updated ${updateResult.modifiedCount} holdings with orderType: "market"`);
    }
  } catch (error) {
    console.warn('⚠️  Migration check failed:', error);
  }
}


