"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Button, Field, Input, Label } from "@headlessui/react";
import clsx from "clsx";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import { 
  useExecuteTradeMutation,
  useExecuteEquityTradeMutation,
  useExecuteFuturesTradeMutation,
  useExecuteOptionsTradeMutation,
  type ExecuteTradeByTypePayload,
} from "@/app/store/apis/user/tradeApi";
import { formatRupees } from "@/utils/numberFormat";
import { logger } from "@/utils/logger";
import {
  incrementTradeCount,
  updateChallengeBalance,
} from "@/app/store/slices/user/activeChallengeSlice";
import { setMarketType, setTradeInfo, type TradeState } from "@/app/store/slices/user/tradeSlice";
import { AppDispatch, RootState } from "@/app/store/store";
import StockSearchAutocomplete from "@/components/trade/StockSearchAutocomplete";
import type { MarketLeadersInterface } from "@/components/trade/MarketLeaders.data";
import type { ScripMasterEntry } from "@/services/scripMasterService";
import scripMasterService from "@/services/scripMasterService";
import { useMarketData } from "@/hooks/useWebSocket";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { cleanToken } from "@/services/WebSocketService";
import {
  isFutures,
  isOptions,
  getLotSize,
  calculateFOTotalCost,
  calculateFOTotalQuantity,
  formatContractName,
  formatExpiryDate,
  getOptionType,
} from "@/utils/futuresOptionsUtils";

import type { MarketInstrument, RecordOrderPayload } from "../types";
import { selectUserDetails } from "@/app/store/slices/user/authSlice";
import { getCookieValue } from "@/utils/cookieUtils";
import type { HoldingRow } from "@/components/trade/MyHoldings";

export type TradeExecutionFormHandle = {
  prefillInstrument: (instrument: MarketLeadersInterface) => void;
  scrollIntoView: () => void;
};

type TradeExecutionFormProps = {
  instruments: MarketInstrument[];
  availableBalance: number;
  recordOrder: (payload: RecordOrderPayload) => void;
  onQuickSell: (instrument: MarketLeadersInterface) => void;
  challengeSlug: string;
  holdings?: HoldingRow[]; // Holdings data to check if it's first equity trade
  isMarketOpen:boolean
};

const TradeExecutionForm = forwardRef<TradeExecutionFormHandle, TradeExecutionFormProps>(
  ({ instruments, availableBalance, recordOrder, onQuickSell, challengeSlug, holdings = [],isMarketOpen }, ref) => {
    const dispatch = useDispatch<AppDispatch>();
    const tradeData = useSelector((state: RootState) => state.tradeReducer);
    const { quantity, stockSymbol, tradeType, marketType } = tradeData;
    const [executeTrade, { isLoading: isExecutingTrade }] = useExecuteTradeMutation();
    const [executeEquityTrade, { isLoading: isExecutingEquityTrade }] = useExecuteEquityTradeMutation();
    const [executeFuturesTrade, { isLoading: isExecutingFuturesTrade }] = useExecuteFuturesTradeMutation();
    const [executeOptionsTrade, { isLoading: isExecutingOptionsTrade }] = useExecuteOptionsTradeMutation();
    
    // Combined loading state for all trade execution mutations
    const isExecutingAnyTrade = isExecutingTrade || isExecutingEquityTrade || isExecutingFuturesTrade || isExecutingOptionsTrade;

    const [limitPrice, setLimitPrice] = useState<number>(0);
    const [limit, setLimit] = useState<number>(0);
    const [stopLoss, setStopLoss] = useState<number>(0);
    const [stopLossError, setStopLossError] = useState<string | null>(null);
    const [targetError, setTargetError] = useState<string | null>(null);
    const [limitError, setLimitError] = useState<string | null>(null);
    const [selectedScrip, setSelectedScrip] = useState<ScripMasterEntry | null>(null);
    const [livePrice, setLivePrice] = useState<number>(0);
    const [isLoadingStockData, setIsLoadingStockData] = useState(false);
    const [stockDataError, setStockDataError] = useState<string | null>(null);
    // For options: underlying equity stock and its price
    const [underlyingEquityStock, setUnderlyingEquityStock] = useState<ScripMasterEntry | null>(null);
    const [underlyingEquityPrice, setUnderlyingEquityPrice] = useState<number>(0);
    const formRef = useRef<HTMLDivElement>(null);
    const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [selectedExchange, setSelectedExchange] = useState("NSE");
    const [isLimitPriceManuallySet, setIsLimitPriceManuallySet] = useState(false);
    const [activeTab, setActiveTab] = useState<"buy" | "sell">("buy");
    // Use WebSocket connection from context (managed by page)
    const { isConnected } = useWebSocketContext();
    const user = useSelector(selectUserDetails)
    // Subscribe to live market data for the selected scrip
    // Ensure correct exchange for F&O stocks (should be NFO, not NSE)
    const marketDataExchange = useMemo(() => {
      if (!selectedScrip) return "NSE";
      
      // For F&O contracts, ensure exchange is NFO
      if (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype)) {
        return selectedScrip.exch_seg === "NFO" ? "NFO" : "NFO"; // Force NFO for F&O
      }
      
      // For Equity, use the scrip's exchange or default to NSE
      return selectedScrip.exch_seg || "NSE";
    }, [selectedScrip]);

    // Clean token before subscribing to ensure consistent matching
    const cleanedToken = selectedScrip?.token ? cleanToken(selectedScrip.token) : undefined;
    
    const { data: marketData, isSubscribed } = useMarketData({
      token: cleanedToken,
      exchange: marketDataExchange,
      mode: 3,
      enabled: isConnected && !!cleanedToken,
    });

    // For options: subscribe to underlying equity stock price when in SNBL tab
    const underlyingEquityExchange = useMemo(() => {
      if (!underlyingEquityStock) return "NSE";
      return underlyingEquityStock.exch_seg || "NSE";
    }, [underlyingEquityStock]);

    const cleanedUnderlyingToken = underlyingEquityStock?.token ? cleanToken(underlyingEquityStock.token) : undefined;
    
    // Log token extraction for debugging - token will be used for WebSocket subscription
    useEffect(() => {
      if (underlyingEquityStock && cleanedUnderlyingToken) {
        logger.warn("🔑 Token extracted from equitySymbol - using for WebSocket subscription:", {
          symbol: underlyingEquityStock.symbol,
          token: underlyingEquityStock.token,
          cleanedToken: cleanedUnderlyingToken,
          exchange: underlyingEquityExchange,
        });
      }
    }, [underlyingEquityStock, cleanedUnderlyingToken, underlyingEquityExchange]);
    
    const { data: underlyingEquityMarketData } = useMarketData({
      token: cleanedUnderlyingToken,
      exchange: underlyingEquityExchange,
      mode: 3,
      enabled: isConnected && !!cleanedUnderlyingToken && marketType === "Options" && activeTab === "sell" && isOptions(selectedScrip?.instrumenttype || ""),
    });

    // Log when underlying equity stock is set and WebSocket subscription should start
    useEffect(() => {
      if (marketType === "Options" && activeTab === "sell" && underlyingEquityStock && cleanedUnderlyingToken) {
        logger.debug("📡 Underlying equity stock set - WebSocket subscription should start:", {
          symbol: underlyingEquityStock.symbol,
          token: underlyingEquityStock.token,
          cleanedToken: cleanedUnderlyingToken,
          exchange: underlyingEquityExchange,
          isConnected,
          enabled: isConnected && !!cleanedUnderlyingToken && marketType === "Options" && activeTab === "sell" && isOptions(selectedScrip?.instrumenttype || ""),
        });
      }
    }, [marketType, activeTab, underlyingEquityStock, cleanedUnderlyingToken, underlyingEquityExchange, isConnected, selectedScrip]);

    // Log subscription state
    useEffect(() => {
      if (selectedScrip) {
        const correctExchange = (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype)) 
          ? "NFO" 
          : (selectedScrip.exch_seg || "NSE");
        
        logger.debug("📡 WebSocket subscription state:", {
          token: selectedScrip.token,
          symbol: selectedScrip.symbol,
          exchange: selectedScrip.exch_seg,
          correctExchange,
          instrumentType: selectedScrip.instrumenttype,
          isSubscribed,
          isConnected,
          hasMarketData: !!marketData,
          marketDataPrice: marketData?.currentPrice,
          marketDataToken: marketData?.token,
          marketDataSymbol: marketData?.symbol,
          marketDataExchange: marketData?.exchange,
        });
      }
    }, [selectedScrip, isSubscribed, marketData, isConnected]);

    const handleInputChange = useCallback(
      <Key extends keyof TradeState>(key: Key, value: TradeState[Key]) => {
        dispatch(setTradeInfo({ [key]: value } as Partial<TradeState>));
      },
      [dispatch],
    );

    // Clear search when market type changes
    useEffect(() => {
      logger.debug("🔄 Market type changed to:", marketType);
      // Clear stock symbol and selected scrip when market type changes
      handleInputChange("stockSymbol", "");
      setSelectedScrip(null);
      setLivePrice(0);
      setLimitPrice(0);
      setLimit(0);
      setStopLoss(0);
      setLimitError(null);
      setTargetError(null);
      setStopLossError(null);
      setIsLimitPriceManuallySet(false);
      // Clear underlying equity stock when market type changes
      setUnderlyingEquityStock(null);
      setUnderlyingEquityPrice(0);
    }, [marketType, handleInputChange]);

    // Clear underlying equity stock when tab changes or fetch when switching to sell tab with option
    useEffect(() => {
      if (activeTab !== "sell") {
        setUnderlyingEquityStock(null);
        setUnderlyingEquityPrice(0);
      } else if (activeTab === "sell" && marketType === "Options" && selectedScrip && isOptions(selectedScrip.instrumenttype)) {
        // Re-fetch underlying equity when switching to sell tab with option selected
        // This ensures stockPrice is fetched immediately when "Sell Now Buy Later" is selected
        const fetchUnderlying = async () => {
          try {
            // Extract underlying symbol from option symbol following pattern: <UNDERLYING><YY><MON><STRIKE><OPTION_TYPE>
            const extractBaseSymbol = (optionSymbol: string): string => {
              // Pattern: <UNDERLYING><YY><MON><STRIKE><OPTION_TYPE>
              // Match everything before the first occurrence of 2 digits followed by 3 letters
              const pattern = /^([A-Z]+)(\d{2}[A-Z]{3})/;
              const match = optionSymbol.match(pattern);
              if (match) {
                return match[1].toUpperCase();
              }
              // Fallback: extract all letters at the start
              const letterMatch = optionSymbol.match(/^([A-Z]+)/);
              return letterMatch ? letterMatch[1].toUpperCase() : optionSymbol.toUpperCase();
            };
            
            const underlyingSymbol = extractBaseSymbol(selectedScrip.symbol);
            // If underlying symbol is NIFTY, append "1" to it
            const symbolWithSuffix = underlyingSymbol === "NIFTY" ? `${underlyingSymbol}1` : underlyingSymbol;
            // Append "-EQ" to the underlying symbol for equity search
            const equitySymbol = `${symbolWithSuffix}-EQ`;
            
            logger.debug("🔍 Fetching underlying equity for option (Sell Now Buy Later tab selected):", {
              optionSymbol: selectedScrip.symbol,
              underlyingSymbol,
              symbolWithSuffix,
              equitySymbol,
            });
            
            const allScrips = await scripMasterService.getScripMaster();
            const equityStock = allScrips.find(
              (s) => 
                s.symbol.toUpperCase() === equitySymbol.toUpperCase() &&
                (s.exch_seg === "NSE" || s.exch_seg === "BSE")
            );
            
            if (equityStock) {
              logger.info("💰 Underlying equity stock found - token extracted for WebSocket subscription:", {
                symbol: equityStock.symbol,
                token: equityStock.token,
                exchange: equityStock.exch_seg,
              });
              // Set the equity stock - WebSocket will use its token to get live price immediately
              setUnderlyingEquityStock(equityStock);
            } else {
              // Try searching without -EQ suffix as fallback
              const fallbackStock = allScrips.find(
                (s) => 
                  s.symbol.toUpperCase() === underlyingSymbol.toUpperCase() &&
                  s.instrumenttype === "EQ" &&
                  (s.exch_seg === "NSE" || s.exch_seg === "BSE")
              );
              
              if (fallbackStock) {
                logger.info("💰 Underlying equity stock found (without -EQ suffix) - token extracted for WebSocket subscription:", {
                  symbol: fallbackStock.symbol,
                  token: fallbackStock.token,
                  exchange: fallbackStock.exch_seg,
                });
                setUnderlyingEquityStock(fallbackStock);
              } else {
                logger.warn("⚠️ Could not find underlying equity stock for:", {
                  underlyingSymbol,
                  equitySymbol,
                });
              }
            }
          } catch (error) {
            logger.error("❌ Error fetching underlying equity stock:", error);
          }
        };
        fetchUnderlying();
      }
    }, [activeTab, marketType, selectedScrip]);

    const selectedStock = useMemo(() => {
      if (!stockSymbol) {
        return undefined;
      }

      return instruments.find(
        (inst) => inst.symbol.toLowerCase() === stockSymbol.toLowerCase(),
      );
    }, [stockSymbol, instruments]);

    const instrumentTypeFilter = useMemo(() => {
      switch (marketType) {
        case "Equity":
          return "EQ";
        case "Futures":
          return ["FUTSTK", "FUTIDX"]; // Stock Futures and Index Futures
        case "Options":
          return ["OPTSTK", "OPTIDX"]; // Stock Options and Index Options
        default:
          return undefined;
      }
    }, [marketType]);

    const exchangeFilter = useMemo(() => {
      // Use user-selected exchange, but for F&O use NFO (F&O only on NFO)
      if (marketType === "Futures" || marketType === "Options") {
        return "NFO"; // National Stock Exchange F&O (F&O contracts are only on NFO)
      }
      // For Equity, use user-selected exchange
      return selectedExchange;
    }, [marketType, selectedExchange]);

    // effectivePrice should ALWAYS be the current market price (from WebSocket)
    // It should NOT be affected by target (limitPrice) or limit order price
    // Target is just a trigger condition, not the execution price
    const effectivePrice = useMemo(() => {
      // Always use the live price from WebSocket as the current price
      // This is the actual current market price of the stock
      return livePrice > 0 ? livePrice : selectedStock?.price ?? 0;
    }, [livePrice, selectedStock]);
    
    // Separate calculation for execution price (used in Limit orders)
    // This is the price that will be used for the actual trade execution
    const executionPrice = useMemo(() => {
      if (tradeType === "Limit" && limit > 0) {
        // For Limit orders: use limit price if set
        return limit;
      }
      // For Market orders: always use current price
      return effectivePrice;
    }, [tradeType, limit, effectivePrice]);

    // Re-validate stop-loss and target when price changes
    useEffect(() => {
      const currentPrice = livePrice > 0 ? livePrice : selectedStock?.price ?? 0;
      
      if (currentPrice > 0) {
        // Determine execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
        const isBNSL = activeTab === "buy"; // Buy Now Sell Later
        const isSNBL = activeTab === "sell"; // Sell Now Buy Later

        // Check if this is an Options trade
        const isOptionsTrade = marketType === "Options" && selectedScrip && isOptions(selectedScrip.instrumenttype);

        // Re-validate stop-loss based on execution type
        if (stopLoss > 0) {
          let hasError = false;
          let errorMessage = "";

          if (isOptionsTrade) {
            // Options validation: BNSL = SL < currentPrice, SNBL = SL > currentPrice
            if (isBNSL && stopLoss >= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
            } else if (isSNBL && stopLoss <= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
            }
          } else {
            // Non-Options validation (existing logic)
            if (isBNSL && stopLoss >= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
            } else if (isSNBL && stopLoss <= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be more than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
            }
          }

          if (hasError) {
            setStopLossError(errorMessage);
          } else if (stopLossError) {
            setStopLossError(null);
          }
        } else if (stopLossError) {
          setStopLossError(null);
        }

        // Re-validate limit price (for Limit orders)
        if (tradeType === "Limit" && limit > 0) {
          let hasError = false;
          let errorMessage = "";

          if (isOptionsTrade) {
            // Options validation: BNSL = Limit < currentPrice, SNBL = Limit > currentPrice
            if (isBNSL && limit >= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
            } else if (isSNBL && limit <= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
            }
          } else {
            // Non-Options validation (existing logic)
            if (isBNSL && limit >= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
            } else if (isSNBL && limit <= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
            }
          }

          if (hasError) {
            setLimitError(errorMessage);
          } else if (limitError) {
            setLimitError(null);
          }
        } else if (limitError && (tradeType !== "Limit" || limit === 0)) {
          setLimitError(null);
        }

        // Re-validate target (limitPrice) based on execution type
        if (limitPrice > 0) {
          let hasError = false;
          let errorMessage = "";

          if (isOptionsTrade) {
            // Options validation: BNSL = Target > currentPrice, SNBL = Target < currentPrice
            if (isBNSL && limitPrice <= currentPrice) {
              hasError = true;
              errorMessage = `Target price (${limitPrice.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
            } else if (isSNBL && limitPrice >= currentPrice) {
              hasError = true;
              errorMessage = `Target price (${limitPrice.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
            }
          } else {
            // Non-Options validation (existing logic)
            if (isBNSL && limitPrice <= currentPrice) {
              hasError = true;
              errorMessage = `Target price (${limitPrice.toFixed(2)}) must be more than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
            } else if (isSNBL && limitPrice >= currentPrice) {
              hasError = true;
              errorMessage = `Target price (${limitPrice.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
            }
          }

          if (hasError) {
            setTargetError(errorMessage);
          } else if (targetError) {
            setTargetError(null);
          }
        } else if (targetError && limitPrice === 0) {
          setTargetError(null);
        }
      }
    }, [livePrice, selectedStock?.price, stopLoss, limit, limitPrice, tradeType, activeTab, marketType, selectedScrip]);

    // Calculate lot size for F&O contracts
    const lotSize = useMemo(() => {
      if (selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))) {
        return getLotSize(selectedScrip);
      }
      return 1; // Equity uses quantity directly
    }, [selectedScrip]);

    // Commission per order
    const COMMISSION = 15;

    // Total quantity for F&O (lots × lot size), or just quantity for equity
    const totalQuantity = useMemo(() => {
      if (selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))) {
        return calculateFOTotalQuantity(quantity, lotSize);
      }
      return quantity;
    }, [quantity, lotSize, selectedScrip]);

    // For F&O: total cost = lots × lot size × price × 0.3 (30% margin) + commission
    // For Equity: total cost = quantity × price + commission
    // For Options SNBL: total cost = ((stockPrice * lotSize * lots) * 0.3) + 15
    const totalCost = useMemo(() => {
      if (quantity <= 0) {
        return 0;
      }

      // For Options SNBL: use stockPrice instead of effectivePrice
      const isOptionsSNBL = marketType === "Options" && activeTab === "sell" && isOptions(selectedScrip?.instrumenttype || "");
      const stockPrice = isOptionsSNBL && underlyingEquityStock
        ? (underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0
            ? underlyingEquityMarketData.currentPrice
            : (underlyingEquityPrice > 0 ? underlyingEquityPrice : 0))
        : 0;

      // For Options SNBL, we need stockPrice to be available
      if (isOptionsSNBL && stockPrice <= 0) {
        return 0;
      }

      // Use stockPrice for Options SNBL, effectivePrice for others
      const priceToUse = isOptionsSNBL ? stockPrice : effectivePrice;
      
      if (priceToUse <= 0) {
        return 0;
      }

      let baseCost = 0;
      if (selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))) {
        // F&O: lots × lot size × price × 0.3 (30% margin)
        if (isFutures(selectedScrip.instrumenttype)){
          baseCost = calculateFOTotalCost(quantity, lotSize, priceToUse) * 0.3;
        }
        else if (isOptionsSNBL) {
          // Options SNBL: ((stockPrice * lotSize * lots) * 0.3) + 15
          baseCost = calculateFOTotalCost(quantity, lotSize, priceToUse) * 0.3;
        }
        else {
          baseCost = calculateFOTotalCost(quantity, lotSize, priceToUse);
        }
      } else {
        // Equity: quantity × price
        baseCost = quantity * priceToUse;
      }

      // Add commission to base cost
        return Number((baseCost + COMMISSION).toFixed(2));
    }, [quantity, effectivePrice, selectedScrip, lotSize, marketType, activeTab, underlyingEquityStock, underlyingEquityMarketData?.currentPrice, underlyingEquityPrice]);

    // Calculate totalAmount for API payload based on market type
    // Equity: (price * quantity) + 15
    // Futures: (lots * lotSize * price * 0.3)
    // Options: (quantity * price) + 15 (where quantity is totalQuantity for Options)
    // Options SNBL: ((stockPrice * lotSize * lots) * 0.3) + 15
    const totalAmount = useMemo(() => {
      if (quantity <= 0) {
        return 0;
      }

      // For Options SNBL: use stockPrice instead of effectivePrice
      const isOptionsSNBL = marketType === "Options" && activeTab === "sell" && isOptions(selectedScrip?.instrumenttype || "");
      const stockPrice = isOptionsSNBL && underlyingEquityStock
        ? (underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0
            ? underlyingEquityMarketData.currentPrice
            : (underlyingEquityPrice > 0 ? underlyingEquityPrice : 0))
        : 0;

      // Use stockPrice for Options SNBL, effectivePrice for others
      const priceToUse = isOptionsSNBL ? stockPrice : effectivePrice;
      
      if (priceToUse <= 0) {
        return 0;
      }

      if (selectedScrip && isFutures(selectedScrip.instrumenttype)) {
        // Futures: (lots * lotSize * price * 0.3)
        return Number((calculateFOTotalCost(quantity, lotSize, priceToUse) * 0.3).toFixed(2));
      } else if (selectedScrip && isOptions(selectedScrip.instrumenttype)) {
        if (isOptionsSNBL) {
          // Options SNBL: ((stockPrice * lotSize * lots) * 0.3) + 15
          return Number((calculateFOTotalCost(quantity, lotSize, priceToUse) * 0.3 + COMMISSION).toFixed(2));
        } else {
          // Options: (quantity * price) + 15, where quantity is totalQuantity
          const optionsQuantity = totalQuantity; // totalQuantity = lots * lotSize
          return Number(((optionsQuantity * priceToUse) + COMMISSION).toFixed(2));
        }
      } else {
        // Equity: (price * quantity) + 15
        return Number(((priceToUse * quantity) + COMMISSION).toFixed(2));
      }
    }, [quantity, effectivePrice, selectedScrip, lotSize, totalQuantity, marketType, activeTab, underlyingEquityStock, underlyingEquityMarketData?.currentPrice, underlyingEquityPrice]);

    // Check if stockPrice is available for Options SNBL trades
    const isStockPriceAvailable = useMemo(() => {
      if (marketType === "Options" && activeTab === "sell" && underlyingEquityStock) {
        // Check if we have price from WebSocket or state
        const hasWebSocketPrice = underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0;
        const hasStatePrice = underlyingEquityPrice > 0;
        return hasWebSocketPrice || hasStatePrice;
      }
      // For non-Options SNBL trades, stockPrice is not required
      return true;
    }, [marketType, activeTab, underlyingEquityStock, underlyingEquityMarketData?.currentPrice, underlyingEquityPrice]);

    const canExecute = useMemo(() => {
      // Can execute if we have either a selectedScrip (from search) or selectedStock (from Market Leaders)
      const hasValidStock = Boolean(selectedScrip || selectedStock);
      // For Options SNBL trades, also require stockPrice to be available
      const stockPriceCheck = marketType === "Options" && activeTab === "sell" ? isStockPriceAvailable : true;
      // For Limit orders, require limit to be set
      const limitCheck = tradeType === "Limit" ? limit > 0 : true;
      return hasValidStock && quantity > 0 && effectivePrice > 0 && totalCost <= availableBalance && stockPriceCheck && limitCheck;
    }, [availableBalance, effectivePrice, quantity, selectedScrip, selectedStock, totalCost, marketType, activeTab, isStockPriceAvailable, tradeType, limit]);

    const handleStockSelect = async (symbol: string, scrip: ScripMasterEntry | null) => {
      logger.debug("🎯 Stock selected:", { symbol, scrip });
      
      // Clear any existing timeout
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      
      // Clear underlying equity stock when selection changes
      setUnderlyingEquityStock(null);
      setUnderlyingEquityPrice(0);
      
      if (scrip) {
        // Show loading state when stock is selected
        setIsLoadingStockData(true);
        setStockDataError(null);
        setSelectedScrip(scrip);
        
        // For Options in "Sell Now Buy Later" tab: fetch underlying equity stock
        if (isOptions(scrip.instrumenttype) && activeTab === "sell" && marketType === "Options") {
          try {
            // Extract underlying symbol from option symbol following pattern: <UNDERLYING><YY><MON><STRIKE><OPTION_TYPE>
            // Example: "NIFTY24JAN22000CE" -> "NIFTY", "RELIANCE24JAN2500CE" -> "RELIANCE"
            const extractBaseSymbol = (optionSymbol: string): string => {
              // Pattern: <UNDERLYING><YY><MON><STRIKE><OPTION_TYPE>
              // Match everything before the first occurrence of 2 digits followed by 3 letters
              const pattern = /^([A-Z]+)(\d{2}[A-Z]{3})/;
              const match = optionSymbol.match(pattern);
              if (match) {
                return match[1].toUpperCase();
              }
              // Fallback: extract all letters at the start
              const letterMatch = optionSymbol.match(/^([A-Z]+)/);
              return letterMatch ? letterMatch[1].toUpperCase() : optionSymbol.toUpperCase();
            };
            
            const underlyingSymbol = extractBaseSymbol(scrip.symbol);
            // If underlying symbol is NIFTY, append "1" to it
            const symbolWithSuffix = underlyingSymbol === "NIFTY" ? `${underlyingSymbol}1` : underlyingSymbol;
            // Append "-EQ" to the underlying symbol for equity search
            const equitySymbol = `${symbolWithSuffix}-EQ`;
            
            logger.debug("🔍 Extracting underlying equity for option:", {
              optionSymbol: scrip.symbol,
              underlyingSymbol,
              symbolWithSuffix,
              equitySymbol,
            });
            
            // Search for the underlying equity stock using equitySymbol to extract token
            const allScrips = await scripMasterService.getScripMaster();
            const equityStock = allScrips.find(
              (s) => 
                s.symbol.toUpperCase() === equitySymbol.toUpperCase() &&
                s.instrumenttype === "EQ" &&
                (s.exch_seg === "NSE" || s.exch_seg === "BSE")
            );
            
            if (equityStock) {
              logger.debug("✅ Found underlying equity stock:", {
                symbol: equityStock.symbol,
                name: equityStock.name,
                token: equityStock.token,
                exchange: equityStock.exch_seg,
              });
              logger.warn("💰 Underlying equity stock found - token extracted for WebSocket:", {
                symbol: equityStock.symbol,
                token: equityStock.token,
                exchange: equityStock.exch_seg,
              });
              // Set the equity stock - WebSocket will use its token to get live price
              setUnderlyingEquityStock(equityStock);
            } else {
              // Try searching without -EQ suffix as fallback
              const fallbackStock = allScrips.find(
                (s) => 
                  s.symbol.toUpperCase() === underlyingSymbol.toUpperCase() &&
                  s.instrumenttype === "EQ" &&
                  (s.exch_seg === "NSE" || s.exch_seg === "BSE")
              );
              
              if (fallbackStock) {
                logger.debug("✅ Found underlying equity stock (without -EQ suffix):", {
                  symbol: fallbackStock.symbol,
                  name: fallbackStock.name,
                  token: fallbackStock.token,
                  exchange: fallbackStock.exch_seg,
                });
                logger.warn("💰 Underlying equity stock found - token extracted for WebSocket:", {
                  symbol: fallbackStock.symbol,
                  token: fallbackStock.token,
                  exchange: fallbackStock.exch_seg,
                });
                setUnderlyingEquityStock(fallbackStock);
              } else {
                const similarSymbols = allScrips.filter(s => s.instrumenttype === "EQ" && s.symbol.toUpperCase().includes(underlyingSymbol.toUpperCase())).map(s => s.symbol).slice(0, 5);
                logger.warn("⚠️ Could not find underlying equity stock for:", {
                  underlyingSymbol,
                  equitySymbol,
                  searchedSymbols: similarSymbols,
                });
              }
            }
          } catch (error) {
            logger.error("❌ Error fetching underlying equity stock:", error);
          }
        }
        
        // Determine correct exchange
        const correctExchange = (isFutures(scrip.instrumenttype) || isOptions(scrip.instrumenttype)) 
          ? "NFO" 
          : (scrip.exch_seg || "NSE");
        
        logger.debug("📡 Requesting market data:", {
          token: scrip.token,
          symbol: scrip.symbol,
          exchange: scrip.exch_seg,
          correctExchange,
          instrumentType: scrip.instrumenttype,
          isConnected,
          isFutures: isFutures(scrip.instrumenttype),
          isOptions: isOptions(scrip.instrumenttype),
        });
        
        if (!isConnected) {
          logger.warn("⚠️ WebSocket not connected yet. Subscription will start once connection is ready.");
        }
        
        // Set a timeout to handle cases where data doesn't arrive
        loadingTimeoutRef.current = setTimeout(() => {
          if (isLoadingStockData) {
            logger.warn("⚠️ Market data fetch timeout for token:", scrip.token, "exchange:", correctExchange);
            setIsLoadingStockData(false);
            setStockDataError("Unable to fetch live data. Please try again or use fallback price.");
          }
        }, 15000); // Increased to 15 seconds to allow for authentication retries
      } else {
        // Clear selection
        setSelectedScrip(null);
        setLivePrice(0);
        setIsLoadingStockData(false);
        setStockDataError(null);
      }
      
      handleInputChange("stockSymbol", symbol);
      setSelectedScrip(scrip);
      
      // Set initial price from instruments if available (fallback until WebSocket data arrives)
      // This ensures prices are visible immediately
      const instrument = instruments.find(
        (inst) => inst.symbol.toLowerCase() === symbol.toLowerCase(),
      );
      const fallbackPrice = instrument?.price || 0;
      setLivePrice(fallbackPrice);
      
      // Reset manual flag when stock changes (new stock selected or cleared) so new stock can auto-set limit price
      setIsLimitPriceManuallySet(false);
    };

    const handlePriceUpdate = useCallback(
      (price: number) => {
        if (price <= 0) {
          return;
        }

        setLivePrice(price);
        // Don't auto-set limit price - user must explicitly enter it
      },
      [],
    );

    // Update price and loading state when market data arrives
    useEffect(() => {
      if (!marketData || !selectedScrip) {
        return;
      }

      // Use the same cleanToken function from WebSocketService for consistent token cleaning
      const marketDataToken = cleanToken(marketData.token);
      const selectedToken = cleanToken(selectedScrip.token);
      
      // Determine if this is an F&O stock
      const isFO = isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype);
      
      // For F&O, token matching is CRITICAL - symbols can be very different
      // For Equity, both token and symbol should match
      const tokenMatches = marketDataToken === selectedToken;
      
      // Symbol matching (less critical for F&O, but useful for Equity)
      const symbolMatches = marketData.symbol?.toUpperCase().trim() === selectedScrip.symbol.toUpperCase().trim();
      
      // For F&O: Token matching is CRITICAL - if tokens match exactly, always accept
      // For Equity: Require token OR symbol match
      const matches = isFO
        ? tokenMatches // For F&O, only accept if token matches exactly
        : (tokenMatches || symbolMatches);
      
      if (!matches) {
        // Don't update if data doesn't match - wait for correct data
        return;
      }
      
      // Clear timeout since we got data
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      
      // Update price immediately if we have valid data
      if (marketData.currentPrice > 0) {
        setLivePrice(marketData.currentPrice);
        
        // For Options SNBL: Only clear loading state if underlying equity data is also available
        // For other cases: Clear loading state immediately
        const isOptionsSNBL = marketType === "Options" && activeTab === "sell" && isOptions(selectedScrip.instrumenttype);
        const hasUnderlyingPrice = isOptionsSNBL 
          ? (underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0) || underlyingEquityPrice > 0
          : true;
        
        if (hasUnderlyingPrice) {
          setIsLoadingStockData(false);
          setStockDataError(null);
        }
      } else {
        setIsLoadingStockData(false);
        setStockDataError("Received data but price is unavailable");
      }
    }, [marketData, selectedScrip, marketType, activeTab, underlyingEquityMarketData?.currentPrice, underlyingEquityPrice]);
    
    // Separate effect for Options SNBL underlying price check to avoid blocking price updates
    useEffect(() => {
      if (marketType === "Options" && activeTab === "sell" && selectedScrip && isOptions(selectedScrip.instrumenttype)) {
        const isOptionsSNBL = true;
        const hasUnderlyingPrice = (underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0) || underlyingEquityPrice > 0;
        
        if (hasUnderlyingPrice && isLoadingStockData) {
          setIsLoadingStockData(false);
          setStockDataError(null);
        }
      }
    }, [marketType, activeTab, selectedScrip, underlyingEquityMarketData?.currentPrice, underlyingEquityPrice, isLoadingStockData]);

    // Update underlying equity price from WebSocket data
    useEffect(() => {
      if (underlyingEquityMarketData && underlyingEquityStock) {
        const marketDataToken = cleanToken(underlyingEquityMarketData.token);
        const equityToken = cleanToken(underlyingEquityStock.token);
        
        if (marketDataToken === equityToken && underlyingEquityMarketData.currentPrice > 0) {
          logger.warn("💰 Underlying equity price from WebSocket:", {
            symbol: underlyingEquityStock.symbol,
            price: underlyingEquityMarketData.currentPrice,
          });
          setUnderlyingEquityPrice(underlyingEquityMarketData.currentPrice);
          
          // Clear loading state when underlying equity market data arrives for Options SNBL
          // This ensures the loading state is cleared even if the option's own market data hasn't arrived yet
          if (marketType === "Options" && activeTab === "sell" && isOptions(selectedScrip?.instrumenttype || "")) {
            if (loadingTimeoutRef.current) {
              clearTimeout(loadingTimeoutRef.current);
              loadingTimeoutRef.current = null;
            }
            setIsLoadingStockData(false);
            setStockDataError(null);
          }
        }
      }
    }, [underlyingEquityMarketData, underlyingEquityStock, marketType, activeTab, selectedScrip]);

    // Cleanup timeout on unmount
    useEffect(() => {
      return () => {
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
        }
      };
    }, []);

    const handleLimitPriceChange = (event: ChangeEvent<HTMLInputElement>) => {
      const inputValue = event.target.value;
      // Mark that user has manually interacted with the field
      setIsLimitPriceManuallySet(true);
      // Allow empty string for clearing the field
      if (inputValue === "" || inputValue === null || inputValue === undefined) {
        setLimitPrice(0);
        setTargetError(null);
        return;
      }
      const value = Number(inputValue);
      if (Number.isNaN(value)) {
        setLimitPrice(0);
        setTargetError(null);
        return;
      }
      
      // Get current price for validation
      const currentPrice = livePrice > 0 ? livePrice : selectedStock?.price ?? 0;
      
      // Determine execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
      const isBNSL = activeTab === "buy"; // Buy Now Sell Later
      const isSNBL = activeTab === "sell"; // Sell Now Buy Later

      // Check if this is an Options trade
      const isOptionsTrade = marketType === "Options" && selectedScrip && isOptions(selectedScrip.instrumenttype);
      
      // Validate target based on execution type
      if (currentPrice > 0) {
        let hasError = false;
        let errorMessage = "";

        if (isOptionsTrade) {
          // Options validation: BNSL = Target > currentPrice, SNBL = Target < currentPrice
          if (isBNSL && value <= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${value.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
          } else if (isSNBL && value >= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
          }
        } else {
          // Non-Options validation (existing logic)
          if (isBNSL && value <= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${value.toFixed(2)}) must be more than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
          } else if (isSNBL && value >= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
          }
        }

        if (hasError) {
          setTargetError(errorMessage);
          setLimitPrice(value); // Still set the value but show error
        } else {
          setTargetError(null);
          setLimitPrice(value);
        }
      } else {
        setTargetError(null);
        setLimitPrice(value);
      }
    };

    const handleQuantityChange = (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = Number(event.target.value);
      handleInputChange("quantity", Number.isNaN(nextValue) ? 0 : nextValue);
    };

    const handleLimitChange = (event: ChangeEvent<HTMLInputElement>) => {
      const inputValue = event.target.value;
      // Allow empty string for clearing the field
      if (inputValue === "" || inputValue === null || inputValue === undefined) {
        setLimit(0);
        setLimitError(null);
        return;
      }
      const value = Number(inputValue);
      if (Number.isNaN(value)) {
        setLimit(0);
        setLimitError(null);
        return;
      }
      
      // Get current price for validation
      const currentPrice = livePrice > 0 ? livePrice : selectedStock?.price ?? 0;
      
      // Determine execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
      const isBNSL = activeTab === "buy"; // Buy Now Sell Later
      const isSNBL = activeTab === "sell"; // Sell Now Buy Later

      // Check if this is an Options trade and get option type
      const isOptionsTrade = marketType === "Options" && selectedScrip && isOptions(selectedScrip.instrumenttype);
      const optionType = isOptionsTrade ? getOptionType(selectedScrip.symbol) : null;
      
      // Validate limit price based on execution type and option type
      if (currentPrice > 0) {
        let hasError = false;
        let errorMessage = "";

        if (isOptionsTrade && optionType) {
          // Options-specific validation
          if (optionType === "CE" && isBNSL) {
            // CE + BNSL: Limit should be less than currentPrice
            if (value >= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Call Option (Buy Now Sell Later)`;
            }
          } else if (optionType === "PE" && isBNSL) {
            // PE + BNSL: Limit should be greater than currentPrice
            if (value <= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${value.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Put Option (Buy Now Sell Later)`;
            }
          } else if (optionType === "CE" && isSNBL) {
            // CE + SNBL: Limit should be greater than currentPrice
            if (value <= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${value.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Call Option (Sell Now Buy Later)`;
            }
          } else if (optionType === "PE" && isSNBL) {
            // PE + SNBL: Limit should be less than currentPrice
            if (value >= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Put Option (Sell Now Buy Later)`;
            }
          }
        } else {
          // Non-Options validation (existing logic)
          if (isBNSL && value >= currentPrice) {
            hasError = true;
            errorMessage = `Limit price (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
          } else if (isSNBL && value <= currentPrice) {
            hasError = true;
            errorMessage = `Limit price (${value.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
          }
        }

        if (hasError) {
          setLimitError(errorMessage);
          setLimit(value); // Still set the value but show error
        } else {
          setLimitError(null);
          setLimit(value);
        }
      } else {
        setLimitError(null);
        setLimit(value);
      }
    };

    const handleStopLossChange = (event: ChangeEvent<HTMLInputElement>) => {
      const inputValue = event.target.value;
      // Allow empty string for clearing the field
      if (inputValue === "" || inputValue === null || inputValue === undefined) {
        setStopLoss(0);
        setStopLossError(null);
        return;
      }
      const value = Number(inputValue);
      if (Number.isNaN(value) || value < 0) {
        setStopLoss(0);
        setStopLossError(null);
        return;
      }
      
      // Get current price for validation
      const currentPrice = livePrice > 0 ? livePrice : selectedStock?.price ?? 0;
      
      // Determine execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
      const isBNSL = activeTab === "buy"; // Buy Now Sell Later
      const isSNBL = activeTab === "sell"; // Sell Now Buy Later

      // Check if this is an Options trade and get option type
      const isOptionsTrade = marketType === "Options" && selectedScrip && isOptions(selectedScrip.instrumenttype);
      const optionType = isOptionsTrade ? getOptionType(selectedScrip.symbol) : null;
      
      // Validate stop-loss based on execution type and option type
      if (currentPrice > 0) {
        let hasError = false;
        let errorMessage = "";

        if (isOptionsTrade && optionType) {
          // Options-specific validation
          if (optionType === "CE" && isBNSL) {
            // CE + BNSL: SL should be less than currentPrice
            if (value >= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Call Option (Buy Now Sell Later)`;
            }
          } else if (optionType === "PE" && isBNSL) {
            // PE + BNSL: SL should be greater than currentPrice
            if (value <= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${value.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Put Option (Buy Now Sell Later)`;
            }
          } else if (optionType === "CE" && isSNBL) {
            // CE + SNBL: SL should be greater than currentPrice (opposite of CE+BNSL)
            if (value <= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${value.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Call Option (Sell Now Buy Later)`;
            }
          } else if (optionType === "PE" && isSNBL) {
            // PE + SNBL: SL should be less than currentPrice (opposite of PE+BNSL)
            if (value >= currentPrice) {
              hasError = true;
              errorMessage = `Stop-loss (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Put Option (Sell Now Buy Later)`;
            }
          }
        } else {
          // Non-Options validation (existing logic)
          if (isBNSL && value >= currentPrice) {
            hasError = true;
            errorMessage = `Stop-loss (${value.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
          } else if (isSNBL && value <= currentPrice) {
            hasError = true;
            errorMessage = `Stop-loss (${value.toFixed(2)}) must be more than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
          }
        }

        if (hasError) {
          setStopLossError(errorMessage);
          setStopLoss(value); // Still set the value but show error
        } else {
          setStopLossError(null);
          setStopLoss(value);
        }
      } else {
        setStopLossError(null);
        setStopLoss(value);
      }
    };

    // Removed auto-set limit price for selectedStock - user must explicitly enter it

    // Removed automatic fallback - user should explicitly select stock
    // No fallback to prevent wrong stock being selected

    const handleExecuteTrade = async (isSell: boolean = false) => {
      // Use selectedScrip if available (from search), otherwise fall back to selectedStock (from Market Leaders)
      const stockToTrade = selectedScrip || selectedStock;
      // For Options SNBL trades, ensure stockPrice is available before proceeding
      if (marketType === "Options" && activeTab === "sell" && underlyingEquityStock) {
        const stockPriceValue = underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0
          ? underlyingEquityMarketData.currentPrice
          : (underlyingEquityPrice > 0 ? underlyingEquityPrice : undefined);
        
        if (!stockPriceValue || stockPriceValue <= 0) {
          toast.error("Please wait for the underlying stock price to load before executing the trade.");
          logger.warn("⚠️ Cannot execute Options SNBL trade - stockPrice not available:", {
            underlyingEquityStock: underlyingEquityStock.symbol,
            underlyingEquityMarketDataPrice: underlyingEquityMarketData?.currentPrice,
            underlyingEquityPrice,
            isConnected,
          });
          return;
        }
      }
      
      if (!canExecute || !stockToTrade || isExecutingAnyTrade) {
        logger.warn("⚠️ Cannot execute trade:", {
          canExecute,
          hasStockToTrade: !!stockToTrade,
          isExecutingAnyTrade,
          selectedScrip: selectedScrip?.symbol,
          selectedStock: selectedStock?.symbol,
          isStockPriceAvailable,
        });
        return;
      }

      // Get current price for validation
      const currentPrice = livePrice > 0 ? livePrice : selectedStock?.price ?? 0;

      // Determine execution type: BNSL (Buy Now Sell Later) or SNBL (Sell Now Buy Later)
      const isBNSL = activeTab === "buy"; // Buy Now Sell Later
      const isSNBL = activeTab === "sell"; // Sell Now Buy Later

      // Check if this is an Options trade
      const isOptionsTrade = marketType === "Options" && selectedScrip && isOptions(selectedScrip.instrumenttype);

      // Validate stop-loss based on execution type
      if (stopLoss > 0 && currentPrice > 0) {
        let hasError = false;
        let errorMessage = "";

        if (isOptionsTrade) {
          // Options validation: BNSL = SL < currentPrice, SNBL = SL > currentPrice
          if (isBNSL && stopLoss >= currentPrice) {
            hasError = true;
            errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
          } else if (isSNBL && stopLoss <= currentPrice) {
            hasError = true;
            errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
          }
        } else {
          // Non-Options validation (existing logic)
          if (isBNSL && stopLoss >= currentPrice) {
            hasError = true;
            errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) cannot be more than current price (${currentPrice.toFixed(2)})`;
          } else if (isSNBL && stopLoss <= currentPrice) {
            hasError = true;
            errorMessage = `Stop-loss (${stopLoss.toFixed(2)}) must be more than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
          }
        }

        if (hasError) {
          toast.error(errorMessage);
          setStopLossError(errorMessage);
          return;
        }
      }

      // Validate limit price (for Limit orders) based on execution type
      if (tradeType === "Limit") {
        if (limit <= 0) {
          toast.error("Please set a limit price for Limit orders");
          return;
        }
        if (currentPrice > 0) {
          let hasError = false;
          let errorMessage = "";

          if (isOptionsTrade) {
            // Options validation: BNSL = Limit < currentPrice, SNBL = Limit > currentPrice
            if (isBNSL && limit >= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
            } else if (isSNBL && limit <= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
            }
          } else {
            // Non-Options validation (existing logic)
            if (isBNSL && limit >= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Buy Now Sell Later`;
            } else if (isSNBL && limit <= currentPrice) {
              hasError = true;
              errorMessage = `Limit price (${limit.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
            }
          }

          if (hasError) {
            toast.error(errorMessage);
            setLimitError(errorMessage);
            return;
          }
        }
      }

      // Validate target (limitPrice) based on execution type
      if (limitPrice > 0 && currentPrice > 0) {
        let hasError = false;
        let errorMessage = "";

        if (isOptionsTrade) {
          // Options validation: BNSL = Target > currentPrice, SNBL = Target < currentPrice
          if (isBNSL && limitPrice <= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${limitPrice.toFixed(2)}) must be greater than current price (${currentPrice.toFixed(2)}) for Options (Buy Now Sell Later)`;
          } else if (isSNBL && limitPrice >= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${limitPrice.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Options (Sell Now Buy Later)`;
          }
        } else {
          // Non-Options validation (existing logic)
          if (isBNSL && limitPrice <= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${limitPrice.toFixed(2)}) cannot be less than current price (${currentPrice.toFixed(2)})`;
          } else if (isSNBL && limitPrice >= currentPrice) {
            hasError = true;
            errorMessage = `Target price (${limitPrice.toFixed(2)}) must be less than current price (${currentPrice.toFixed(2)}) for Sell Now Buy Later`;
          }
        }

        if (hasError) {
          toast.error(errorMessage);
          setTargetError(errorMessage);
          return;
        }
      }

      // Get the symbol from either selectedScrip or selectedStock
      const symbolToUse = selectedScrip ? selectedScrip.symbol : (selectedStock ? selectedStock.symbol : "");
      
      if (!symbolToUse) {
        logger.error("❌ No valid symbol to execute trade");
        return;
      }

      try {
        const challengeParticipationId = challengeSlug;
        
        // Get the token from either selectedScrip or find it from Market Leaders
        const tokenToUse = selectedScrip ? selectedScrip.token : (selectedStock ? "0" : "0"); // Use "0" as fallback if no token available
        
        // For F&O: send quantity (lots), for Equity: send quantity
        // The lotSize is sent separately, so backend can calculate totalQuantity if needed
        const quantityToSend = quantity;

        // Determine execution type based on active tab
        // "Buy Now Sell Later" = BNSL, "Sell Now Buy Later" = SNBL
        const executionType: "BNSL" | "SNBL" = activeTab === "buy" ? "BNSL" : "SNBL";

        // Prepare payload for execution type endpoints
        // IMPORTANT: When tradeType is "Market", both target (from limitPrice input) and stopLoss are sent to backend if provided
        // For Limit orders: limitPrice (limit field), target (limitPrice field), and stopLoss are also sent if provided
        
        // Extract stockPrice from WebSocket for options in SNBL
        // Priority: 1) underlyingEquityMarketData.currentPrice (direct from WebSocket), 2) underlyingEquityPrice (state), 3) undefined
        let stockPriceForPayload: number | undefined = undefined;
        if (marketType === "Options" && activeTab === "sell" && underlyingEquityStock) {
          if (underlyingEquityMarketData?.currentPrice && underlyingEquityMarketData.currentPrice > 0) {
            stockPriceForPayload = underlyingEquityMarketData.currentPrice;
            logger.debug("📊 Using WebSocket price for stockPrice:", {
              price: stockPriceForPayload,
              symbol: underlyingEquityStock.symbol,
              source: "underlyingEquityMarketData.currentPrice",
            });
          } else if (underlyingEquityPrice > 0) {
            stockPriceForPayload = underlyingEquityPrice;
            logger.debug("📊 Using state price for stockPrice:", {
              price: stockPriceForPayload,
              symbol: underlyingEquityStock.symbol,
              source: "underlyingEquityPrice state",
            });
          } else {
            logger.warn("⚠️ No stockPrice available for options SNBL trade:", {
              underlyingEquityStock: underlyingEquityStock.symbol,
              underlyingEquityMarketDataPrice: underlyingEquityMarketData?.currentPrice,
              underlyingEquityPrice,
            });
          }
        }

        // Check if this is the first equity trade execution
        // First equity trade = user has no existing equity holdings for this challenge
        // Check both the transformed holdings (for display) and raw holdings data
        const hasEquityHoldings = holdings && holdings.length > 0 
          ? holdings.some((holding: HoldingRow) => holding.market === "Equity")
          : false;
        const isFirstEquityTrade = marketType === "Equity" && !hasEquityHoldings;

        logger.debug("🔍 First equity trade check:", {
          marketType,
          hasEquityHoldings,
          isFirstEquityTrade,
          holdingsCount: holdings?.length || 0,
        });

        // Fetch AngelOne authentication tokens from cookies
        // Send tokens on:
        // 1. First equity trade execution (Market or Limit)
        // 2. All Limit orders (any market type) - when tradeType is "Limit"
        // 3. When stopLoss is set (any market type)
        // 4. When target is set (limitPrice > 0) - any market type (Equity, Futures, Options)
        const hasStopLoss = stopLoss && stopLoss > 0;
        const hasTarget = limitPrice && limitPrice > 0;
        const shouldSendTokens = 
          isFirstEquityTrade || 
          tradeType === "Limit" || 
          hasStopLoss || 
          hasTarget;
        const authToken = shouldSendTokens ? getCookieValue("authToken") : undefined;
        const refreshToken = shouldSendTokens ? getCookieValue("refreshToken") : undefined;
        const feedToken = shouldSendTokens ? getCookieValue("feedToken") : undefined;
        const clientCode = shouldSendTokens ? getCookieValue("clientCode") : undefined;

        logger.debug("🍪 Fetched AngelOne cookies for trade execution:", {
          isFirstEquityTrade,
          tradeType,
          marketType,
          hasStopLoss,
          hasTarget,
          stopLoss,
          limitPrice,
          shouldSendTokens,
          hasAuthToken: !!authToken,
          hasRefreshToken: !!refreshToken,
          hasFeedToken: !!feedToken,
          hasClientCode: !!clientCode,
          willSendTokens: shouldSendTokens,
        });
        
        // Determine limitPrice based on tradeType
        // When tradeType is "Limit", always send the "Limit" field value (limit state) as limitPrice
        // For Market orders, limitPrice is NOT sent to the backend
        const limitPriceForPayload = tradeType === "Limit" ? limit : undefined;

        // Build payload - only include target and stopLoss if they are not 0 or undefined
        // Send both stockSymbol and symbol to backend
        // For Options SNBL Sell: send challengeId (not challengeParticipationId)
        // For other operations: send challengeId
        const isOptionsSNBLSell = marketType === "Options" && executionType === "SNBL";
        // Determine if this is Equity, Futures, or Options BNSL/SNBL Market order (should not send currentPrice)
        // Also exclude for Equity BNSL Limit orders
        const isEquityBNSLMarket = marketType === "Equity" && executionType === "BNSL" && tradeType === "Market";
        const isEquitySNBLMarket = marketType === "Equity" && executionType === "SNBL" && tradeType === "Market";
        const isEquityBNSLLimit = marketType === "Equity" && executionType === "BNSL" && tradeType === "Limit";
        const isFuturesBNSLMarket = marketType === "Futures" && executionType === "BNSL" && tradeType === "Market";
        const isFuturesSNBLMarket = marketType === "Futures" && executionType === "SNBL" && tradeType === "Market";
        const isOptionsBNSLMarket = marketType === "Options" && executionType === "BNSL" && tradeType === "Market";
        const isOptionsSNBLMarket = marketType === "Options" && executionType === "SNBL" && tradeType === "Market";
        const shouldExcludeCurrentPrice = isEquityBNSLMarket || isEquitySNBLMarket || isEquityBNSLLimit || isFuturesBNSLMarket || isFuturesSNBLMarket || isOptionsBNSLMarket || isOptionsSNBLMarket;
        
        const executionPayload: ExecuteTradeByTypePayload = {
          // For Options SNBL Sell: send challengeId instead of challengeParticipationId
          challengeId: challengeParticipationId,
          // Include both stockSymbol and symbol
          stockSymbol: symbolToUse.toUpperCase(),
          symbol: symbolToUse.toUpperCase(),
          quantity: quantityToSend, // Send lots for F&O, quantity for Equity
          price: executionPrice, // Send the execution price (limit price for Limit orders, current price for Market orders)
          // Only send currentPrice if it's NOT a Market order (Equity, Futures, or Options BNSL/SNBL Market orders exclude currentPrice)
          ...(!shouldExcludeCurrentPrice ? { currentPrice: effectivePrice } : {}),
          token: tokenToUse, // Send the token identifier
          // Only include target (from Target field) if it's not 0 or undefined
          ...(limitPrice && limitPrice > 0 ? { target: limitPrice } : {}),
          // Only include limitPrice when tradeType is "Limit" (explicit check to ensure Market orders don't send it)
          ...(tradeType === "Limit" && limit > 0 ? { limitPrice: limit } : {}),
          // Only include stopLoss if it's not 0 or undefined
          ...(stopLoss && stopLoss > 0 ? { stopLoss } : {}),
          expiry: selectedScrip?.expiry || undefined,
          stockPrice: stockPriceForPayload,
          // Always include lotSize for Futures and Options trades
          ...(marketType === "Futures" || marketType === "Options" ? { lotSize } : {}),
          time: (new Date()).toISOString(),
          userId: user?.id,
          // Include AngelOne authentication tokens from cookies on:
          // 1. First equity trade execution
          // 2. All Limit orders (any market type) - when tradeType is "Limit"
          // 3. When stopLoss is set (any market type)
          // 4. When target is set (limitPrice > 0) - any market type (Equity, Futures, Options)
          ...(shouldSendTokens && authToken ? { authToken } : {}),
          ...(shouldSendTokens && refreshToken ? { refreshToken } : {}),
          ...(shouldSendTokens && feedToken ? { feedToken } : {}),
          ...(shouldSendTokens && clientCode ? { clientCode } : {}),
        };

        logger.debug("📦 Trade execution payload:", {
          tradeType,
          limitPrice: limitPriceForPayload,
          limit: limit, // The value from the "Limit" field
          target: limitPrice && limitPrice > 0 ? limitPrice : undefined,
          stopLoss: stopLoss && stopLoss > 0 ? stopLoss : undefined,
          hasAuthToken: !!authToken,
          hasRefreshToken: !!refreshToken,
          hasFeedToken: !!feedToken,
          hasClientCode: !!clientCode,
        });
        const executionParams: {side:"Buy" | "Sell", orderType: "Market" | "Limit"} = {
          side: executionType === "BNSL" ? "Buy" : "Sell",
          orderType: tradeType,
        }

        let result;
        if (marketType === "Equity") {
          result = await executeEquityTrade({
            executionType,
            payload: executionPayload,
            executionParams
          }).unwrap();
        } else if (marketType === "Futures") {
          result = await executeFuturesTrade({
            executionType,
            payload: executionPayload,
            executionParams
          }).unwrap();
        } else if (marketType === "Options") {
          result = await executeOptionsTrade({
            executionType,
            payload: executionPayload,
            executionParams
          }).unwrap();
        } else {
          // Fallback to original endpoint if marketType doesn't match
          result = await executeTrade({
            challengeParticipationId,
            marketType,
            stockSymbol: symbolToUse.toUpperCase(),
            symbol: symbolToUse.toUpperCase(),
            quantity: quantityToSend,
            orderType: tradeType,
            side: "Buy",
            boughtAtPrice: effectivePrice,
            token: tokenToUse,
            limitPrice: limitPrice > 0 ? limitPrice : 0,
            stopLoss: stopLoss > 0 ? stopLoss : 0,
            totalAmount,
            // isQuick: isSell ? true : undefined,
          }).unwrap();
        }

        logger.debug("✅ Trade executed successfully:", result);

        const stockName = selectedScrip ? selectedScrip.name : (selectedStock ? selectedStock.name : symbolToUse);
        const resultExecutionPrice = result.data.executionPrice || executionPrice;
        const totalValue = result.data.totalValue || totalCost;

        const displayQuantity = selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))
          ? `${quantity} lots (${totalQuantity} shares)`
          : `${quantity} shares`;

        toast.success(
          `✅ ${stockName} ${isSell ? "sold" : "purchased"} successfully!\n${selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype)) ? "Lots" : "Quantity"}: ${displayQuantity}\nTotal: ₹${totalValue.toLocaleString(
            "en-IN",
          )}`,
          {
            position: "top-center",
            autoClose: 5000,
          },
        );

        const updatedBalance = Number(Math.max(availableBalance - totalCost, 0).toFixed(2));
        dispatch(updateChallengeBalance(updatedBalance));
        dispatch(incrementTradeCount());

        // For F&O: record totalQuantity (lots × lot size), for Equity: record quantity
        const quantityToRecord = selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))
          ? totalQuantity
          : quantity;

        // Use the executionType already determined above (line 1062)
        recordOrder({
          symbol: symbolToUse,
          quantity: quantityToRecord, // Record totalQuantity for F&O, quantity for Equity
          tradeType,
          marketType,
          executionPrice: resultExecutionPrice,
          side: "Buy",
          executionType, // Use executionType from line 1062
        });

        // Holdings and challenges will be refetched via recordOrder callback
        handleInputChange("quantity", 0);
      } catch (error: unknown) {
        const errorMessage =
          (error as { data?: { message?: string }; message?: string })?.data?.message ||
          (error as { message?: string })?.message ||
          `Failed to execute ${isSell ? "sell" : "trade"}. Please try again.`;

        toast.error(errorMessage, {
          position: "top-center",
          autoClose: 5000,
        });
      }
    };


    const handleSNBLTab = () => {
      if(marketType === "Options") {
        toast.error("Options SNBL is not supported yet, will come in next update");
        return;
      }
      setActiveTab("sell");
    }

    useImperativeHandle(
      ref,
      () => ({
        prefillInstrument: (instrument: MarketLeadersInterface) => {
          dispatch(setMarketType({ marketType: instrument.market }));
          dispatch(
            setTradeInfo({
              stockSymbol: instrument.symbol,
              tradeType: "Market",
              quantity: 1,
            }),
          );
          setLimitPrice(0); // Default to 0 - user must explicitly enter it
          setLimit(0);
          setStopLoss(0);
          setLimitError(null);
          setTargetError(null);
          setStopLossError(null);
          setSelectedScrip(null);
          setLivePrice(instrument.price);
          setIsLimitPriceManuallySet(false); // Reset flag when prefilling
        },
        scrollIntoView: () => {
          formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
      }),
      [dispatch],
    );

    return (
      <div
        ref={formRef}
        className="rounded-3xl border border-white/10 bg-white/5 p-6 text-white shadow-2xl backdrop-blur-sm"
        aria-label="Trade execution"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200">Trade execution</p>
            <p className="mt-1 text-sm text-white/80">
              Configure order routing details, validate cost, and push the trade live.
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-5">
          <div className="flex gap-2 border-b border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab("buy")}
              className={clsx(
                "flex-1 px-4 py-3 text-sm font-semibold transition focus:outline-none",
                activeTab === "buy"
                  ? "border-b-2 border-emerald-400 text-emerald-300"
                  : "text-white/60 hover:text-white/80"
              )}
            >
              Buy Now Sell later
            </button>
            <button
              type="button"
              onClick={() => handleSNBLTab()}
              className={clsx(
                "flex-1 px-4 py-3 text-sm font-semibold transition focus:outline-none",
                activeTab === "sell"
                  ? "border-b-2 border-red-400 text-red-300"
                  : "text-white/60 hover:text-white/80"
              )}
            >
              Sell now buy later
            </button>
          </div>
        </div>

        <Field className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
              Stock Symbol
            </Label>
            {/* Exchange selector - only show for Equity (F&O is always NFO) */}
            {marketType === "Equity" && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-white/60">Exchange:</span>
                <div className="flex gap-1 rounded-lg border border-white/10 bg-slate-900/60 p-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedExchange("NSE")}
                    className={clsx(
                      "rounded-md px-3 py-1 text-xs font-semibold transition",
                      selectedExchange === "NSE"
                        ? "bg-emerald-400/20 text-emerald-300"
                        : "text-white/60 hover:text-white/80"
                    )}
                  >
                    NSE
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedExchange("BSE")}
                    className={clsx(
                      "rounded-md px-3 py-1 text-xs font-semibold transition",
                      selectedExchange === "BSE"
                        ? "bg-emerald-400/20 text-emerald-300"
                        : "text-white/60 hover:text-white/80"
                    )}
                  >
                    BSE
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="mt-2">
            <StockSearchAutocomplete
              value={stockSymbol}
              onChange={handleStockSelect}
              onPriceUpdate={handlePriceUpdate}
              exchange={exchangeFilter}
              instrumentType={instrumentTypeFilter}
              placeholder={`Search ${marketType.toLowerCase()} symbol (e.g. ${
                marketType === "Equity" ? "RELIANCE" : marketType === "Futures" ? "NIFTY" : "NIFTY CE"
              })`}
              isWebSocketConnecting={!isConnected} // Show loading until WebSocket connects
            />
            {selectedScrip && (
              <div className="mt-3 rounded-xl border border-white/10 bg-slate-900/60 p-3">
                {isLoadingStockData || !marketData || (marketData && marketData.currentPrice === 0) ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent"></div>
                      <div>
                        <p className="font-semibold text-white">{selectedScrip.symbol}</p>
                        <p className="text-xs text-slate-300">{selectedScrip.name}</p>
                        <p className="text-xs text-slate-500 mt-1">Token: {selectedScrip.token} • {selectedScrip.exch_seg}</p>
                        <p className="text-xs text-emerald-400 mt-1">
                          {isLoadingStockData 
                            ? "Loading market data..." 
                            : !marketData 
                            ? "Waiting for subscription..." 
                            : marketData.currentPrice === 0 
                            ? "Waiting for price data..." 
                            : "Loading..."}
                        </p>
                        {process.env.NEXT_PUBLIC_NODE_ENV === "development" && (
                          <p className="text-xs text-yellow-400 mt-1">
                            Subscribed: {String(isSubscribed)}, Connected: {String(isConnected)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : stockDataError ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-400">⚠️</span>
                      <p className="text-xs text-yellow-400">{stockDataError}</p>
                    </div>
                    <div className="text-xs text-slate-400">
                      <p className="font-semibold text-white">{selectedScrip.symbol}</p>
                      <p>{selectedScrip.name}</p>
                      <p className="text-slate-600 mt-1">Token: {selectedScrip.token} • {selectedScrip.exch_seg}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStockDataError(null);
                        setIsLoadingStockData(true);
                        // Trigger re-subscription by setting scrip again
                        const currentScrip = selectedScrip;
                        setSelectedScrip(null);
                        setTimeout(() => setSelectedScrip(currentScrip), 100);
                      }}
                      className="text-xs text-emerald-400 hover:text-emerald-300 underline"
                    >
                      Retry
                    </button>
                  </div>
                ) : marketData && marketData.currentPrice > 0 ? (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype)
                            ? formatContractName(selectedScrip)
                            : selectedScrip.symbol}
                        </p>
                        <p className="text-xs text-slate-400">{selectedScrip.name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-xs font-semibold text-emerald-300">Live</span>
                      </div>
                    </div>
                    
                    {/* F&O Contract Details */}
                    {(isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype)) && (
                      <div className="rounded-lg border border-white/10 bg-white/5 p-2 space-y-1">
                        <div className="flex items-center gap-3 text-xs">
                          {selectedScrip.expiry && (
                            <div>
                              <span className="text-slate-400">Expiry:</span>
                              <span className="ml-1 font-semibold text-orange-300">{formatExpiryDate(selectedScrip.expiry)}</span>
                            </div>
                          )}
                          {isOptions(selectedScrip.instrumenttype) && selectedScrip.strike && (
                            <div>
                              <span className="text-slate-400">Strike:</span>
                              <span className="ml-1 font-semibold text-blue-300">₹{(parseFloat(selectedScrip.strike) / 100).toLocaleString()}</span>
                            </div>
                          )}
                          {lotSize > 1 && (
                            <div>
                              <span className="text-slate-400">Lot Size:</span>
                              <span className="ml-1 font-semibold text-purple-300">{lotSize}</span>
                            </div>
                          )}
                          {isOptions(selectedScrip.instrumenttype) && (
                            <div>
                              <span className={clsx(
                                "px-1.5 py-0.5 rounded text-xs font-semibold",
                                getOptionType(selectedScrip.symbol) === "CE"
                                  ? "bg-green-500/20 text-green-300"
                                  : "bg-red-500/20 text-red-300"
                              )}>
                                {getOptionType(selectedScrip.symbol) || "OPT"}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-slate-400">Price</p>
                        <p 
                          key={`price-${marketData.currentPrice}-${marketData.token}`}
                          className="font-semibold text-white transition-all duration-200"
                        >
                          {formatRupees(marketData.currentPrice)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Change</p>
                        <p 
                          key={`change-${marketData.changePercent}-${marketData.token}`}
                          className={clsx(
                            "font-semibold transition-all duration-200",
                            (marketData.changePercent || 0) >= 0 ? "text-emerald-300" : "text-red-300"
                          )}
                        >
                          {(marketData.changePercent || 0) >= 0 ? "+" : ""}{(marketData.changePercent || 0).toFixed(2)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">High</p>
                        <p 
                          key={`high-${marketData.highPrice}-${marketData.token}`}
                          className="font-semibold text-white transition-all duration-200"
                        >
                          {formatRupees(marketData.highPrice || 0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Low</p>
                        <p 
                          key={`low-${marketData.lowPrice}-${marketData.token}`}
                          className="font-semibold text-white transition-all duration-200"
                        >
                          {formatRupees(marketData.lowPrice || 0)}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 pt-1 border-t border-white/10">
                      Token: {selectedScrip.token} • {selectedScrip.exch_seg}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-blue-400">ℹ️</span>
                      <p className="text-xs text-blue-400">Waiting for live data...</p>
                    </div>
                    <div className="text-xs text-slate-400">
                      <p className="font-semibold text-white">{selectedScrip.symbol}</p>
                      <p>{selectedScrip.name}</p>
                      <p className="text-slate-600 mt-1">Token: {selectedScrip.token} • {selectedScrip.exch_seg}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Field>

        <Field className="mt-6">
          <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
            Trade Type
          </Label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {["Market", "Limit"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleInputChange("tradeType", type as TradeState["tradeType"])}
                className={clsx(
                  "rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold transition",
                  tradeType === type
                    ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-300/50"
                    : "text-slate-200 hover:bg-white/5",
                )}
              >
                {type}
              </button>
            ))}
          </div>
        </Field>

        {tradeType === "Limit" && (
          <Field className="mt-6">
            <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
              Limit
            </Label>
            <Input
              placeholder="Set limit price"
              value={limit > 0 ? limit : ""}
              onChange={handleLimitChange}
              type="number"
              min={0}
              step="0.01"
              className={clsx(
                "mt-2 w-full rounded-xl border bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2",
                limitError && limit > 0
                  ? "border-red-500/50 focus-visible:ring-red-400"
                  : "border-white/10 focus-visible:ring-emerald-300"
              )}
            />
            {limitError && limit > 0 ? (
              <p className="mt-1 text-xs text-red-300">{limitError}</p>
            ) : (
              <p className="mt-1 text-xs text-white/70">
                Set the limit price for this order.
              </p>
            )}
          </Field>
        )}

        <Field className="mt-6">
          <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
            {tradeType === "Limit" ? "Target Price (auto-trigger)" : "Target (optional)"}
          </Label>
          <Input
            placeholder={tradeType === "Limit" ? "Set trigger price" : "Set maximum price (leave empty for market price)"}
            value={limitPrice > 0 ? limitPrice : ""}
            onChange={handleLimitPriceChange}
            type="number"
            min={0}
            step="0.01"
            className={clsx(
              "mt-2 w-full rounded-xl border bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2",
              targetError
                ? "border-red-500/50 focus-visible:ring-red-400"
                : "border-white/10 focus-visible:ring-emerald-300"
            )}
          />
          {targetError ? (
            <p className="mt-1 text-xs text-red-300">{targetError}</p>
          ) : (
            <p className="mt-1 text-xs text-white/70">
              {tradeType === "Limit" 
                ? "Order will execute automatically once the stock reaches this price."
                : "Optional: Set a maximum price limit. Order will execute at market price, but won't exceed this limit. Leave empty to execute at current market price."}
            </p>
          )}
        </Field>

        {/* Stop Loss - Available for both Market and Limit orders */}
        <Field className="mt-6">
          <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
            Stop Loss (optional)
          </Label>
          <Input
            placeholder="Set stop loss price"
            value={stopLoss > 0 ? stopLoss : ""}
            onChange={handleStopLossChange}
            type="number"
            min={0}
            step="0.01"
            className={clsx(
              "mt-2 w-full rounded-xl border bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2",
              stopLossError
                ? "border-red-500/50 focus-visible:ring-red-500"
                : "border-white/10 focus-visible:ring-red-400"
            )}
          />
          {stopLossError ? (
            <p className="mt-1 text-xs text-red-300">{stopLossError}</p>
          ) : (
            <p className="mt-1 text-xs text-red-300">
              Stock will be automatically sold if price drops to this level.
            </p>
          )}
        </Field>

        <Field className="mt-6">
          <Label className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
            {selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))
              ? "Lots"
              : "Quantity"}
          </Label>
          <div className="mt-2 space-y-2">
            <Input
              placeholder={
                selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype))
                  ? "Enter number of lots"
                  : "Enter quantity"
              }
              value={quantity}
              onChange={handleQuantityChange}
              type="number"
              min={0}
              className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            />
            {selectedScrip && (isFutures(selectedScrip.instrumenttype) || isOptions(selectedScrip.instrumenttype)) && quantity > 0 && lotSize > 1 && (
              <p className="text-xs text-slate-400">
                Total Quantity: <span className="font-semibold text-white">{totalQuantity.toLocaleString()}</span> shares ({quantity} lots × {lotSize} lot size)
              </p>
            )}
          </div>
        </Field>

        <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white/85">
          <div className="flex items-center justify-between">
            <p>Live Price</p>
            {isLoadingStockData ? (
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent"></div>
                <p className="text-xs text-slate-400">Loading...</p>
              </div>
            ) : (
              <p 
                key={`effective-price-${effectivePrice}-${selectedScrip?.token || stockSymbol}`}
                className="font-semibold text-white transition-all duration-200"
              >
                {formatRupees(effectivePrice)}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between">
            <p>Total Cost</p>
            {isLoadingStockData ? (
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent"></div>
                <p className="text-xs text-slate-400">Calculating...</p>
              </div>
            ) : (
              <div className="text-right">
                <p className="font-semibold text-emerald-300">{formatRupees(totalCost)}</p>
                <p className="text-xs text-slate-400 mt-1">Commission: 15 INR</p>
              </div>
            )}
          </div>
          
        </div>

        {/* Tab Content - Execute Buttons */}
        <div className="mt-6">
          {activeTab === "buy" && (
            <Button
              onClick={() => handleExecuteTrade(false)}
              disabled={!canExecute || isExecutingAnyTrade || isLoadingStockData || !isMarketOpen}
              className={clsx(
                "w-full rounded-xl px-5 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300",
                canExecute && !isExecutingAnyTrade && !isLoadingStockData && isMarketOpen
                  ? "bg-emerald-400 text-slate-900 hover:bg-emerald-300"
                  : "cursor-not-allowed bg-white/10 text-slate-400",
              )}
            >
              {isLoadingStockData ? "Loading..." : isExecutingAnyTrade ? "Executing..." : "Execute Buy"}
            </Button>
          )}

          {activeTab === "sell" && (
            <Button
              onClick={() => handleExecuteTrade(true)}
              disabled={!canExecute || isExecutingAnyTrade || isLoadingStockData || !isMarketOpen}
              className={clsx(
                "w-full rounded-xl px-5 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300",
                canExecute && !isExecutingAnyTrade && !isLoadingStockData && isMarketOpen
                  ? "bg-red-400 text-slate-900 hover:bg-red-300"
                  : "cursor-not-allowed bg-white/10 text-slate-400",
              )}
            >
              {isLoadingStockData ? "Loading..." : isExecutingAnyTrade ? "Executing..." : "Execute Sell"}
            </Button>
          )}
        </div>

        {isLoadingStockData && (
          <p className="mt-3 text-xs text-blue-300 flex items-center gap-2">
            Fetching live market data...
          </p>
        )}
        {!canExecute && !isLoadingStockData && (
          <p className="mt-3 text-xs text-red-300">
            {marketType === "Options" && activeTab === "sell" && !isStockPriceAvailable
              ? "Please wait for the underlying stock price to load before executing the trade."
              : "Ensure a symbol, quantity, and price are selected and the total cost is within your balance."}
          </p>
        )}
      </div>
    );
  },
);

TradeExecutionForm.displayName = "TradeExecutionForm";

export default TradeExecutionForm;


