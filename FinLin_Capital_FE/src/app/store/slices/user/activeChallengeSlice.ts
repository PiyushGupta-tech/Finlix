import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// Backend API returns this format
export interface TradingHistoryEntry {
  stockSymbol: string;
  stockName: string;
  boughtOn: string;
  soldOn: string | null;
  totalPL: number;
  totalPLPercentage: number;
  marketType: "Equity" | "Options" | "Futures";
}

export interface ActiveChallengeData {
  id: string;
  uuid: string;
  challengeId: string;
  userId: string;
  phase: string;
  status: string;
  currentBalance: number;
  initialBalance: number;
  totalPL: number;
  totalPLPercentage: number;
  totalTrades: number;
  winRate: number;
  target: number;
  targetAchieved: number;
  targetRemaining: number;
  maxLossAllowed: number;
  totalLoss: number;
  maxDailyDrawdown: number;
  drawdownToday: number;
  active: boolean;
  tradingHistory?: TradingHistoryEntry[]; // Use our backend format
  createdAt?: string;
  updatedAt?: string;
}

export interface ActiveChallengeState {
  challenge: ActiveChallengeData | null;
  isLoading: boolean;
  lastUpdated: number | null;
}

const initialState: ActiveChallengeState = {
  challenge: null,
  isLoading: false,
  lastUpdated: null,
};

export const activeChallengeSlice = createSlice({
  name: "activeChallenge",
  initialState,
  reducers: {
    setActiveChallenge: (state, action: PayloadAction<ActiveChallengeData>) => {
      state.challenge = action.payload;
      state.lastUpdated = Date.now();
      
      if (typeof window !== "undefined") {
        console.log("💼 Active challenge set:", {
          uuid: action.payload.uuid,
          currentBalance: action.payload.currentBalance,
          phase: action.payload.phase,
          tradingHistoryCount: action.payload.tradingHistory?.length || 0,
        });
      }
    },
    
    updateChallengeBalance: (state, action: PayloadAction<number>) => {
      if (state.challenge) {
        const oldBalance = state.challenge.currentBalance;
        state.challenge.currentBalance = action.payload;
        state.lastUpdated = Date.now();
        
        if (typeof window !== "undefined") {
          console.log("💰 Challenge balance updated:", {
            from: oldBalance,
            to: action.payload,
            change: action.payload - oldBalance,
          });
        }
      }
    },
    
    updateChallengePL: (
      state,
      action: PayloadAction<{ totalPL: number; totalPLPercentage: number }>
    ) => {
      if (state.challenge) {
        state.challenge.totalPL = action.payload.totalPL;
        state.challenge.totalPLPercentage = action.payload.totalPLPercentage;
        state.lastUpdated = Date.now();
      }
    },
    
    incrementTradeCount: (state) => {
      if (state.challenge) {
        state.challenge.totalTrades += 1;
        state.lastUpdated = Date.now();
      }
    },
    
    clearActiveChallenge: (state) => {
      state.challenge = null;
      state.lastUpdated = null;
      
      if (typeof window !== "undefined") {
        console.log("🗑️ Active challenge cleared");
      }
    },
    
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const {
  setActiveChallenge,
  updateChallengeBalance,
  updateChallengePL,
  incrementTradeCount,
  clearActiveChallenge,
  setLoading,
} = activeChallengeSlice.actions;

export default activeChallengeSlice.reducer;

