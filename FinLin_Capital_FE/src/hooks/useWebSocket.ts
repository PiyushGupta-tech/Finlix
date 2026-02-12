import { useEffect, useRef, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/store/store";
import {
  getWebSocketService,
  type MarketDataUpdate,
  type AngelOneTokens,
  cleanToken,
} from "@/services/WebSocketService";

export interface UseWebSocketOptions {
  userId: string;
  angelOneTokens?: AngelOneTokens;
  autoConnect?: boolean;
  requireUserRoute?: boolean; // If true, only connect on /user/* routes (default: true)
}

export interface UseWebSocketReturn {
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  error: string | null;
}

/**
 * Hook to manage WebSocket connection
 * Only connects when:
 * 1. User is authenticated
 * 2. On /user/* route (if requireUserRoute is true, which is default)
 * 3. autoConnect is true
 */
export const useWebSocket = (options: UseWebSocketOptions): UseWebSocketReturn => {
  const { userId, angelOneTokens, autoConnect = true, requireUserRoute = true } = options;
  const pathname = usePathname();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  
  // Check if on /user/* route
  const isUserRoute = pathname?.startsWith("/user");
  
  // Determine if connection should be allowed
  const shouldAllowConnection = isAuthenticated 
  
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsService = useRef(getWebSocketService());
  const isConnectingRef = useRef(false);
  
  // Log connection eligibility on every render  
  useEffect(() => {
    if (autoConnect) {
      const serviceConnected = wsService.current.isWebSocketConnected();
      
    }
  }, [isAuthenticated, isUserRoute, requireUserRoute, userId, pathname, shouldAllowConnection, autoConnect, isConnected]);

  const connect = useCallback(async () => {
    
    if (isConnectingRef.current) {
      return;
    }

    try {
      isConnectingRef.current = true;
      setError(null);
      await wsService.current.connect(userId, angelOneTokens);
      
      setIsConnected(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Connection failed";
      console.error("❌ Connection error in useWebSocket.connect():", err);
      setError(errorMessage);
    } finally {
      isConnectingRef.current = false;
    }
  }, [userId, angelOneTokens]);

  const disconnect = useCallback(() => {
    wsService.current.disconnect();
    setIsConnected(false);
    setError(null);
  }, []);

  useEffect(() => {
    
    // Set up event listeners
    const removeConnectionListener = wsService.current.onConnection(() => {
      setIsConnected(true);
      setError(null);
    });

    const removeDisconnectionListener = wsService.current.onDisconnection(() => {
      setIsConnected(false);
    });

    const removeErrorListener = wsService.current.onError((err) => {
      setError(err.message);
    });

    // Handle AngelOne authentication failures
    const removeAuthFailedListener = wsService.current.onAuthenticationFailed((errorData) => {
      setError(errorData.message || "Authentication failed - invalid or expired tokens");
      
      // Emit custom event for components to listen to
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('angelone-auth-failed', {
          detail: errorData
        }));
      }
    });

    // Auto-connect only if:
    // 1. autoConnect is enabled
    // 2. User is authenticated
    // 3. On /user/* route (if required)
    // 4. Not already connected
    const wsServiceInstance = wsService.current;
    const isServiceConnected = wsServiceInstance.isWebSocketConnected();
    
   
    
    if (autoConnect && shouldAllowConnection && !isServiceConnected) {
      
      connect().catch((error) => {
        console.error("❌ WebSocket connection failed:", error);
        setError(error.message || "Connection failed");
      });
    } else if (autoConnect && !shouldAllowConnection) {
      
      
      // Disconnect if conditions no longer met
      if (wsServiceInstance.isWebSocketConnected()) {
        wsServiceInstance.disconnect();
        setIsConnected(false);
      }
    } else if (autoConnect && isServiceConnected) {
    } else if (!autoConnect) {
    }

    return () => {
      removeConnectionListener();
      removeDisconnectionListener();
      removeErrorListener();
      removeAuthFailedListener();
      
      // Disconnect on unmount only
      if (wsServiceInstance.isWebSocketConnected()) {
        wsServiceInstance.disconnect();
        setIsConnected(false);
      }
    };
  }, [shouldAllowConnection, autoConnect, connect, isAuthenticated, isUserRoute, requireUserRoute, pathname, userId, angelOneTokens]);

  return {
    isConnected,
    connect,
    disconnect,
    error,
  };
};

export interface UseMarketDataOptions {
  token?: string; // Token number (e.g., "26000") - preferred method
  symbol?: string; // Symbol name (e.g., "RELIANCE") - legacy, requires token mapping
  exchange?: string;
  mode?: 1 | 2 | 3; // 1 = LTP, 2 = Quote, 3 = Snap Quote (default: 3)
  enabled?: boolean;
}

export interface UseMarketDataReturn {
  data: MarketDataUpdate | null;
  isSubscribed: boolean;
  subscribe: () => void;
  unsubscribe: () => void;
}

/**
 * Hook to subscribe to market data for a single symbol/token
 * Prefer using token over symbol for better reliability
 */
export const useMarketData = (options: UseMarketDataOptions): UseMarketDataReturn => {
  const { token, symbol, exchange = "NSE", mode = 3, enabled = true } = options;
  const [data, setData] = useState<MarketDataUpdate | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const wsService = useRef(getWebSocketService());
  
  // Use ref to store the latest callback to avoid stale closures
  const callbackRef = useRef<((marketData: MarketDataUpdate) => void) | null>(null);
  
  // Create a stable callback that always uses the latest setData
  useEffect(() => {
    callbackRef.current = (marketData: MarketDataUpdate) => {
      
      // Use functional update to ensure we always have the latest state
      setData((prevData) => {
        // Only update if data actually changed to avoid unnecessary re-renders
        if (prevData && 
            prevData.token === marketData.token && 
            prevData.currentPrice === marketData.currentPrice &&
            prevData.ltp === marketData.ltp) {
          return prevData;
        }
        
        
        return marketData;
      });
    };
  }, []); // Empty deps - callback ref doesn't need to change

  const subscribe = useCallback(() => {
    if (!wsService.current.isWebSocketConnected()) {
      console.warn("WebSocket not connected. Cannot subscribe.");
      return;
    }

    if (!token && !symbol) {
      console.error("Either token or symbol must be provided");
      return;
    }

    if (!callbackRef.current) {
      console.error("Callback ref not initialized");
      return;
    }

 

    if (token) {
      // Use token-based subscription (preferred)
      wsService.current.subscribeByToken(token, exchange, mode, callbackRef.current);
    } else if (symbol) {
      // Use symbol-based subscription (legacy, requires token mapping)
      wsService.current.subscribe(symbol, exchange, mode, callbackRef.current);
    }

    setIsSubscribed(true);
  }, [token, symbol, exchange, mode]);

  const unsubscribe = useCallback(() => {
    if (token) {
      wsService.current.unsubscribeByToken(token, exchange, mode);
    } else if (symbol) {
      wsService.current.unsubscribe(symbol, exchange, mode);
    }
    setIsSubscribed(false);
  }, [token, symbol, exchange, mode]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let didSubscribe = false;
    let subscribeTimeout: NodeJS.Timeout | null = null;
    let connectionCleanup: (() => void) | null = null;

    const attemptSubscribe = () => {
      if (didSubscribe || !enabled) {
        return;
      }

      if (!wsService.current.isWebSocketConnected()) {
        return;
      }

      didSubscribe = true;
      subscribe();
    };

    if (wsService.current.isWebSocketConnected()) {
      subscribeTimeout = setTimeout(attemptSubscribe, 100);
    } else {
      connectionCleanup = wsService.current.onConnection(() => {
        subscribeTimeout = setTimeout(attemptSubscribe, 0);
      });
    }

    return () => {
      if (subscribeTimeout) {
        clearTimeout(subscribeTimeout);
      }
      if (connectionCleanup) {
        connectionCleanup();
      }
      if (didSubscribe) {
        unsubscribe();
      }
    };
  }, [token, symbol, exchange, mode, enabled, subscribe, unsubscribe]);

  return {
    data,
    isSubscribed,
    subscribe,
    unsubscribe,
  };
};

export interface UseMultipleMarketDataOptions {
  tokens?: Array<{ token: string; exchange?: string; mode?: 1 | 2 | 3 }>; // Preferred: token-based
  symbols?: Array<{ symbol: string; exchange?: string; mode?: 1 | 2 | 3 }>; // Legacy: symbol-based
  enabled?: boolean;
}

export interface UseMultipleMarketDataReturn {
  data: Map<string, MarketDataUpdate>;
  isSubscribed: boolean;
  subscribe: () => void;
  unsubscribe: () => void;
}

/**
 * Hook to subscribe to market data for multiple symbols/tokens
 * Prefer using tokens over symbols for better reliability
 */
export const useMultipleMarketData = (
  options: UseMultipleMarketDataOptions
): UseMultipleMarketDataReturn => {
  const { tokens, symbols, enabled = true } = options;
  const [data, setData] = useState<Map<string, MarketDataUpdate>>(new Map());
  const [isSubscribed, setIsSubscribed] = useState(false);
  const wsService = useRef(getWebSocketService());
  
  // Use ref to store callback to avoid stale closures
  const callbackRef = useRef<((marketData: MarketDataUpdate) => void) | null>(null);
  
  // Create stable callback that always uses the latest setData
  useEffect(() => {
    callbackRef.current = (marketData: MarketDataUpdate) => {
      // Use token as primary key, fallback to symbol
      // Include exchange in key to differentiate same symbols on different exchanges
      const exchange = marketData.exchange || "NSE";
      const cleanedToken = marketData.token ? cleanToken(marketData.token) : '';
      const key = cleanedToken 
        ? `${cleanedToken}|${exchange}`
        : `${marketData.symbol}|${exchange}`;
      
     
      
      setData((prevData) => {
        const newData = new Map(prevData);
        const prevPrice = newData.get(key)?.currentPrice;
        const prevDataForToken = newData.get(key);
        newData.set(key, marketData);
        
        // Log if price changed or if this is token 3441
        const cleanedToken = cleanToken(marketData.token);
        if (cleanedToken === "3441" || (prevPrice !== undefined && prevPrice !== marketData.currentPrice)) {
       
        }
        
        return newData;
      });
    };
  }, []); // Empty deps - callback ref doesn't need to change

  const subscribe = useCallback(() => {
    if (!wsService.current.isWebSocketConnected()) {
      console.warn("WebSocket not connected. Cannot subscribe.");
      return;
    }

    if (!tokens && !symbols) {
      console.error("Either tokens or symbols must be provided");
      return;
    }
    
    if (!callbackRef.current) {
      console.error("Callback ref not initialized");
      return;
    }

    if (tokens && tokens.length > 0) {
      // Use token-based subscription (preferred)
      // subscribeMultipleByTokens will only subscribe to new tokens, existing ones are skipped
      wsService.current.subscribeMultipleByTokens(tokens, callbackRef.current);
    } else if (symbols && symbols.length > 0) {
      // Use symbol-based subscription (legacy)
      wsService.current.subscribeMultiple(symbols, callbackRef.current);
    }

    setIsSubscribed(true);
  }, [tokens, symbols]);

  const unsubscribe = useCallback(() => {
    if (tokens && tokens.length > 0) {
      tokens.forEach(({ token, exchange = "NSE", mode = 3 }) => {
        wsService.current.unsubscribeByToken(token, exchange, mode);
      });
    } else if (symbols && symbols.length > 0) {
      symbols.forEach(({ symbol, exchange = "NSE", mode = 3 }) => {
        wsService.current.unsubscribe(symbol, exchange, mode);
      });
    }
    setIsSubscribed(false);
    setData(new Map());
  }, [tokens, symbols]);

  // Store previous tokens to detect changes
  const prevTokensRef = useRef<string>("");
  
  useEffect(() => {
    const hasSubscriptions = (tokens && tokens.length > 0) || (symbols && symbols.length > 0);
    if (!enabled || !hasSubscriptions) {
      return;
    }

    // Create a string representation of tokens to detect changes
    const tokensKey = tokens 
      ? JSON.stringify(tokens.map(t => `${t.token}|${t.exchange}|${t.mode}`).sort())
      : "";
    
    // Check if tokens actually changed
    const tokensChanged = prevTokensRef.current !== tokensKey;
    prevTokensRef.current = tokensKey;

    let subscribeTimeout: NodeJS.Timeout | null = null;
    let connectionCleanup: (() => void) | null = null;

    const attemptSubscribe = () => {
      if (!enabled) {
        return;
      }

      if (!wsService.current.isWebSocketConnected()) {
        return;
      }

      // Always subscribe - subscribeMultipleByTokens will handle duplicates
     
      subscribe();
      setIsSubscribed(true);
    };

    if (wsService.current.isWebSocketConnected()) {
      subscribeTimeout = setTimeout(attemptSubscribe, 100);
    } else {
      connectionCleanup = wsService.current.onConnection(() => {
        subscribeTimeout = setTimeout(attemptSubscribe, 0);
      });
    }

    return () => {
      if (subscribeTimeout) {
        clearTimeout(subscribeTimeout);
      }
      if (connectionCleanup) {
        connectionCleanup();
      }
      // Don't unsubscribe on cleanup - we want to keep subscriptions active
      // They will be cleaned up when component unmounts or tokens are removed
    };
  }, [tokens, symbols, enabled, subscribe]);

  return {
    data,
    isSubscribed,
    subscribe,
    unsubscribe,
  };
};

/**
 * Hook to get market status
 */
export const useMarketStatus = () => {
  const wsService = useRef(getWebSocketService());

  const getStatus = useCallback(() => {
    if (wsService.current.isWebSocketConnected()) {
      wsService.current.getMarketStatus();
    }
  }, []);

  return {
    getStatus,
  };
};

