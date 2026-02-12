// Trading Platform Types

export type ChallengePhase = 'phase1' | 'phase2' | 'funded' | 'failed' | 'completed';
export type TradeType = 'buy' | 'sell';
export type TradeStatus = 'open' | 'closed' | 'cancelled';
export type PaymentMethod = 'razorpay' | 'stripe' | 'upi' | 'card' | 'wallet';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled';
export type WithdrawalStatus = 'pending' | 'completed' | 'failed' | 'cancelled';
export type NotificationType = 
  | 'phase_completion' 
  | 'drawdown_warning' 
  | 'challenge_failed' 
  | 'payment_success' 
  | 'trade_alert' 
  | 'withdrawal_processed' 
  | 'general';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';
export type DrawdownEventType = 'daily_drawdown' | 'max_drawdown';
export type Exchange = 'NSE' | 'BSE' | 'NSE_FO' | 'BSE_FO';
export type KycStatus = 'pending' | 'verified' | 'rejected';

// Trading Hours Interface
export interface TradingHours {
  start: string; // "09:15"
  end: string; // "15:30"
  timezone: string; // "Asia/Kolkata"
}

// Bank Details Interface
export interface BankDetails {
  accountNumber: string;
  ifscCode: string;
  accountHolderName: string;
  bankName?: string;
}

// Challenge Creation Request
export interface CreateChallengeRequest {
  name: string;
  description: string;
  accountSize: number;
  phase1Target: number;
  phase2Target: number;
  dailyDrawdownLimit: number;
  maxDrawdownLimit: number;
  timeLimit?: number;
  challengeCost: number;
  maxParticipants?: number;
  tradingHours?: TradingHours;
}

// Trade Creation Request
export interface CreateTradeRequest {
  symbol: string;
  tradeType: TradeType;
  quantity: number;
  price: number;
  phase: ChallengePhase;
}

// Payment Request
export interface PaymentRequest {
  challengeId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentId: string;
}

// Withdrawal Request
export interface WithdrawalRequest {
  participationId: string;
  amount: number;
  bankDetails: BankDetails;
}

// Market Data Update
export interface MarketDataUpdate {
  symbol: string;
  currentPrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  previousClose: number;
  volume: number;
  marketCap?: number;
  sector?: string;
  industry?: string;
}

// Trading Statistics
export interface TradingStats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalProfit: number;
  totalLoss: number;
  netPnl: number;
  maxDrawdown: number;
  averageWin: number;
  averageLoss: number;
  profitFactor: number;
}

// Challenge Progress
export interface ChallengeProgress {
  currentPhase: ChallengePhase;
  currentBalance: number;
  initialBalance: number;
  phase1Progress: {
    target: number;
    achieved: number;
    percentage: number;
  };
  phase2Progress: {
    target: number;
    achieved: number;
    percentage: number;
  };
  fundedPhaseProgress: {
    profit: number;
    withdrawable: number;
  };
  totalProfit: number;
  totalLoss: number;
  dailyDrawdown: number;
  maxDrawdown: number;
  isDrawdownViolated: boolean;
}

// API Response Types
export interface TradingApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Pagination Query
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// Search Query
export interface SearchQuery extends PaginationQuery {
  search?: string;
  phase?: ChallengePhase;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

// Filter Options
export interface FilterOptions {
  phase?: ChallengePhase[];
  status?: string[];
  dateRange?: {
    from: Date;
    to: Date;
  };
  minAmount?: number;
  maxAmount?: number;
  exchange?: Exchange[];
}

// Real-time Data
export interface RealTimePrice {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: Date;
}

// WebSocket Events
export interface WebSocketEvents {
  'price_update': RealTimePrice;
  'trade_executed': {
    userId: string;
    trade: any;
  };
  'drawdown_alert': {
    userId: string;
    participationId: string;
    drawdownPercent: number;
    limitPercent: number;
  };
  'phase_completed': {
    userId: string;
    participationId: string;
    phase: ChallengePhase;
  };
  'challenge_failed': {
    userId: string;
    participationId: string;
    reason: string;
  };
}

// Configuration Types
export interface TradingConfig {
  marketHours: TradingHours;
  maxDailyTrades: number;
  minTradeAmount: number;
  maxTradeAmount: number;
  supportedExchanges: Exchange[];
  drawdownCheckInterval: number; // in minutes
  priceUpdateInterval: number; // in seconds
}

// Error Types
export interface TradingError {
  code: string;
  message: string;
  details?: any;
}

// Validation Rules
export interface ValidationRules {
  minAccountSize: number;
  maxAccountSize: number;
  minPhaseTarget: number;
  maxPhaseTarget: number;
  minDrawdownLimit: number;
  maxDrawdownLimit: number;
  minChallengeCost: number;
  maxChallengeCost: number;
  minCoinsAwarded: number;
  maxCoinsAwarded: number;
  minWithdrawalAmount: number;
  maxWithdrawalAmount: number;
}
