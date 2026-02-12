import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type TradeState = {
  stockSymbol: string;
  quantity: number;
  challengeUniqueIdentifier: string;
  tradeType: "Limit" | "Market";
  marketType: "Equity" | "Options" | "Futures";
  showChallengesDialog: boolean;
};

const initialState: TradeState = {
  stockSymbol: "",
  quantity: 0,
  challengeUniqueIdentifier: "challenge_one",
  tradeType: "Market",
  marketType: "Equity",
  showChallengesDialog: false,
};

export const tradeSlice = createSlice({
  name: "trade",
  initialState,
  reducers: {
    getTradeInfo: (state) => {
      return state;
    },
    setStockSymbol: (state, action: PayloadAction<{ stockSymbol: string }>) => {
      state.stockSymbol = action.payload.stockSymbol;
    },
    setTradeInfo: (state, action: PayloadAction<Partial<TradeState>>) => {
      return { ...state, ...action.payload };
    },

    setMarketType: (
      state,
      action: PayloadAction<{ marketType: "Equity" | "Options" | "Futures" }>
    ) => {
      state.marketType = action.payload.marketType;
    },
    showChallengesDialog: (state) => {
      state.showChallengesDialog = !state.showChallengesDialog;
    },
  },
});

export const {
  getTradeInfo,
  setStockSymbol,
  setTradeInfo,
  setMarketType,
  showChallengesDialog,
} = tradeSlice.actions;
export default tradeSlice.reducer;
