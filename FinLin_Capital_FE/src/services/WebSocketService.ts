import { TOKEN_TO_SYMBOL_MAP } from "@/config/marketLeaders.config";
import { getCookieValue, deleteCookie } from "@/utils/cookieUtils";
import { getAuthToken } from "@/lib/auth";
import { io, type Socket } from "socket.io-client";
import { logger } from "@/utils/logger";

/**
 * Clean token string - removes quotes, trims whitespace, handles JSON encoding
 * Handles cases like: '"2885"', "'2885'", "2885", 2885
 */
export function cleanToken(token: unknown): string {
  if (token === null || token === undefined) {
    return "";
  }
  
  let cleaned = String(token).trim();
  
  // Remove surrounding quotes iteratively until no more quotes remain
  // Handles nested quotes like: '"2885"' -> "2885" -> 2885
  let previousLength = 0;
  while (cleaned.length !== previousLength) {
    previousLength = cleaned.length;
    
    // Remove outer quotes if they match
    if ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
        (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }
  
  // Final cleanup: remove any remaining leading/trailing quotes
  cleaned = cleaned.replace(/^["']+|["']+$/g, '');
  
  return cleaned.trim();
}

// Raw tick data from backend
export interface RawMarketData {
  token: string;
  ltp: number; // Last Traded Price
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  timestamp: Date;
  exchange?: string; // Exchange from backend (NSE, NFO, BSE, etc.)
  symbol?: string; // Symbol from backend if available
  // Raw tick data fields (optional, varies by mode)
  [key: string]: unknown;
}

// Enriched market data for frontend use
export interface MarketDataUpdate extends RawMarketData {
  symbol?: string; // Mapped from token
  name?: string; // Mapped from token
  exchange?: string; // Mapped from token
  currentPrice: number; // Alias for ltp
  openPrice?: number; // Alias for open
  highPrice?: number; // Alias for high
  lowPrice?: number; // Alias for low
  previousClose?: number; // Alias for close
  change?: number; // Calculated: ltp - close
  changePercent?: number; // Calculated: (change / close) * 100
}

// Token mapping interface
export interface TokenInfo {
  token: string;
  symbol: string;
  name: string;
  exchange: string;
  instrumentType?: string;
  isin?: string;
}

export interface SubscriptionOptions {
  token: string; // Token number (e.g., "26000" for RELIANCE)
  exchange?: string;
  mode?: 1 | 2 | 3; // 1 = LTP, 2 = Quote, 3 = Snap Quote (default: 3)
}

// Legacy symbol-based subscription (will be converted to token internally)
export interface SymbolSubscriptionOptions {
  symbol: string;
  exchange?: string;
  mode?: 1 | 2 | 3;
}

export interface AngelOneTokens {
  accessToken: string;
  refreshToken: string;
  feedToken: string;
  clientCode?: string; // Optional: Required for WebSocketV2
  apiKey?: string; // Optional: Required for WebSocketV2
}

type MarketDataCallback = (data: MarketDataUpdate) => void;
type ErrorCallback = (error: { message: string; error?: string }) => void;
type ConnectionCallback = () => void;
type AuthenticationFailedCallback = (error: { 
  type: string; 
  statusCode: number; 
  message: string; 
  error: string 
}) => void;

// Message types for Node.js WebSocket service
interface WSMessage {
  type: string;
  [key: string]: unknown;
}

interface AuthenticateMessage extends WSMessage {
  type: "authenticate";
  token: string;
  tokens?: {
    accessToken: string;
    feedToken: string;
    refreshToken: string;
    clientCode?: string;
  };
  // Legacy field name for backwards compatibility
  angelOneTokens?: {
    accessToken: string;
    feedToken: string;
    refreshToken: string;
    clientCode?: string;
  };
}

interface SubscribeMessage extends WSMessage {
  type: "subscribe";
  token: string;
  exchange: string;
  mode: number;
}

interface SubscribeMultipleMessage extends WSMessage {
  type: "subscribe_multiple";
  tokens: Array<{
    token: string;
    exchange: string;
    mode: number;
  }>;
}

interface UnsubscribeMessage extends WSMessage {
  type: "unsubscribe";
  token: string;
  exchange: string;
  mode: number;
}

interface MarketDataUpdateMessage extends WSMessage {
  type: "market_data_update";
  token: string;
  ltp: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  timestamp?: Date;
  symbol?: string;
  exchange?: string;
  [key: string]: unknown;
}

interface ErrorMessage extends WSMessage {
  type: "error";
  message?: string;
  error?: string;
  [key: string]: unknown;
}

interface AngelOneAuthFailedMessage extends WSMessage {
  type: "angelone_authentication_failed";
  message?: string;
  error?: string;
  statusCode?: number;
  [key: string]: unknown;
}

interface AngelOneErrorMessage extends WSMessage {
  type: "angelone_error";
  message?: string;
  error?: string;
  [key: string]: unknown;
}

interface SubscriptionErrorMessage extends WSMessage {
  type: "subscription_error";
  message?: string;
  error?: string;
  [key: string]: unknown;
}

export class WebSocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private isConnecting = false;
  private subscribers = new Map<string, Set<MarketDataCallback>>(); // Key format: "token|exchange|mode"
  private symbolToTokenMap = new Map<string, string>(); // Cache for symbol -> token mapping
  private errorCallbacks = new Set<ErrorCallback>();
  private connectionCallbacks = new Set<ConnectionCallback>();
  private disconnectionCallbacks = new Set<ConnectionCallback>();
  private authenticationFailedCallbacks = new Set<AuthenticationFailedCallback>();
  private jwtToken: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: NodeJS.Timeout | null = null;

  /**
   * Initialize WebSocket connection to Node.js backend
   */
  connect(
    userId: string,
    angelOneTokens?: AngelOneTokens
  ): Promise<void> {
 
    
    if (this.isConnected || this.isConnecting) {
      return Promise.resolve();
    }

    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        // Get JWT token from cookies (set during login)
        if (typeof window !== 'undefined') {

          
          const storedToken = getAuthToken();
       
          
          // Also check localStorage as fallback (for backwards compatibility)
          const localStorageToken = localStorage.getItem('token');
          
          
          // Try to get token from cookies directly as well (debugging)
          const cookies = document.cookie.split(';');
          const tokenCookie = cookies.find(c => c.trim().startsWith('token='));
         
          
          if (storedToken) {
            this.jwtToken = storedToken;
          } else if (localStorageToken) {
            this.jwtToken = localStorageToken;
          } else if (tokenCookie) {
            // Try to extract token directly from cookie string
            try {
              const tokenValue = tokenCookie.split('=')[1];
              if (tokenValue) {
                this.jwtToken = decodeURIComponent(tokenValue);
              }
            } catch (e) {
              console.error("❌ Failed to decode token from cookie:", e);
            }
          }
        }

        if (!this.jwtToken) {
          console.error("❌ JWT token not found in cookies or localStorage");
          console.error("💡 Debugging info:", {
            allCookies: typeof document !== 'undefined' ? document.cookie : 'N/A',
            cookieCount: typeof document !== 'undefined' ? document.cookie.split(';').length : 0,
            tokenCookie: typeof document !== 'undefined' 
              ? document.cookie.split(';').find(c => c.trim().startsWith('token='))
              : 'N/A',
            localStorageKeys: typeof window !== 'undefined' ? Object.keys(localStorage) : [],
            getAuthTokenResult: typeof window !== 'undefined' ? getAuthToken() : 'N/A',
          });
          throw new Error("JWT token not found. Please login first.");
        }

        // Extract AngelOne tokens from cookies if not provided
        let finalAngelOneTokens = angelOneTokens;
        if (!finalAngelOneTokens && typeof window !== 'undefined') {
          
          try {
            // Helper function to safely get cookie value
            // Cookies are stored as plain strings (no JSON.stringify), so just decode
            const getCookieString = (value: string | null): string | null => {
              if (!value) return null;
              // getCookieValue already does decodeURIComponent, so value is already decoded
              // If it was stored with JSON.stringify, try to parse it (backwards compatibility)
              try {
                // Check if it looks like JSON (starts and ends with quotes)
                if (value.startsWith('"') && value.endsWith('"')) {
                  const parsed = JSON.parse(value);
                  return typeof parsed === 'string' ? parsed : value;
                }
                // Otherwise, return as-is (plain string)
                return value;
              } catch {
                // If parsing fails, return as-is
                return value;
              }
            };

            const authTokenCookie = getCookieValue("authToken");
            const feedTokenCookie = getCookieValue("feedToken");
            const refreshTokenCookie = getCookieValue("refreshToken");
            const clientCodeCookie = getCookieValue("clientCode");

            // Get cookie values as plain strings
            const accessToken = getCookieString(authTokenCookie);
            const feedToken = getCookieString(feedTokenCookie);
            const refreshToken = getCookieString(refreshTokenCookie);
            const clientCode = getCookieString(clientCodeCookie);

            if (accessToken && feedToken && refreshToken) {
              finalAngelOneTokens = {
                accessToken,
                feedToken,
                refreshToken,
                clientCode: clientCode || undefined,
              };
           
            } else {
              console.warn("⚠️ Some AngelOne tokens missing from cookies:", {
                hasAccessToken: !!accessToken,
                hasFeedToken: !!feedToken,
                hasRefreshToken: !!refreshToken,
                hasClientCode: !!clientCode,
                rawAuthTokenCookie: authTokenCookie ? `${authTokenCookie.substring(0, 50)}...` : 'null',
                rawFeedTokenCookie: feedTokenCookie ? `${feedTokenCookie.substring(0, 50)}...` : 'null',
                rawRefreshTokenCookie: refreshTokenCookie ? `${refreshTokenCookie.substring(0, 50)}...` : 'null',
              });
            }
          } catch (error) {
            console.error("❌ Failed to parse AngelOne tokens from cookies:", error);
            // Continue without AngelOne tokens - connection can still work
          }
        }

        // Use NEXT_PUBLIC_BACKEND_URL or NEXT_PUBLIC_WS_URL for Node.js Socket.IO service
        // Backend uses Socket.IO at /socket.io path
        const backendUrl = process.env.NEXT_PUBLIC_WS_URL 
          ? process.env.NEXT_PUBLIC_WS_URL.replace(/^ws(s)?:\/\//, 'http$1://') // Convert ws:// to http://
          : process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";
        
        // console.log(`🔑 AngelOne tokens available: ${!!finalAngelOneTokens}`);

        // Create Socket.IO connection
        this.socket = io(backendUrl, {
          path: "/socket.io",
          transports: ["websocket", "polling"],
          timeout: 30000,
          reconnection: false, // We handle reconnection manually
          withCredentials: true, // Send cookies with connection
        });

        // Connection timeout - 30 seconds
        const timeoutId = setTimeout(() => {
          if (this.isConnecting) {
            this.isConnecting = false;
            
            if (this.socket) {
              this.socket.disconnect();
            }
            reject(
              new Error(
                "Socket.IO authentication timeout - Node.js backend did not respond within 30 seconds",
              ),
            );
          }
        }, 30000);

        // Store AngelOne tokens for authentication
        const angelOneTokensForAuth = finalAngelOneTokens;

        // Handle Socket.IO connection
        this.socket.on("connect", () => {

          
          // Send authentication event (Socket.IO uses events, not JSON messages)
          const authPayload = {
            userId: userId,
            ...(angelOneTokensForAuth && {
              tokens: {
                accessToken: angelOneTokensForAuth.accessToken,
                feedToken: angelOneTokensForAuth.feedToken,
                refreshToken: angelOneTokensForAuth.refreshToken,
                ...(angelOneTokensForAuth.clientCode && {
                  clientCode: angelOneTokensForAuth.clientCode,
                }),
              },
            }),
          };
          
         
          
          try {
            this.socket!.emit("authenticate", authPayload);
          } catch (error) {
            console.error("❌ Failed to send authentication event:", error);
            reject(error instanceof Error ? error : new Error("Failed to send authentication"));
          }
        });

        // Handle Socket.IO events
        this.socket.on("authenticated", (data: { success: boolean; message: string; angelOneConnected?: boolean }) => {
          clearTimeout(timeoutId);
          this.isConnected = true;
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.connectionCallbacks.forEach((callback) => callback());
          resolve();
        });

        this.socket.on("subscribed", (data: unknown) => {
          console.log(`✅ Subscribed:`, data);
        });

        // Handle market data updates - backend emits "market_data_update"
        const handleMarketDataEvent = (data: MarketDataUpdateMessage) => {
          
          
          // Convert Socket.IO event data to RawMarketData format
          // Ensure token is always a string for consistent matching
          // Preserve exchange and symbol from backend if available
          const cleanedToken = cleanToken(data.token);
          const marketData: RawMarketData = {
            token: cleanedToken,
            ltp: data.ltp || 0,
            open: data.open,
            high: data.high,
            low: data.low,
            close: data.close,
            volume: data.volume,
            timestamp: new Date(),
            exchange: data.exchange, // Preserve exchange from backend
            symbol: data.symbol, // Preserve symbol from backend
          };
          
          
          
          this.handleMarketDataUpdate(marketData);
        };

        // Listen for market_data_update event (backend emits this)
        this.socket.on("market_data_update", handleMarketDataEvent);

        this.socket.on("error", (error: ErrorMessage) => {
          console.error("❌ Socket.IO error from Node.js backend:", error);
          clearTimeout(timeoutId);
          this.errorCallbacks.forEach((callback) => 
            callback({ message: error.message || "Socket.IO error" })
          );
          if (this.isConnecting) {
            this.isConnecting = false;
            this.isConnected = false;
            reject(new Error(error.message || "Socket.IO authentication failed"));
          }
        });

        this.socket.on("angelone_authentication_failed", (authErrorData: AngelOneAuthFailedMessage) => {
          console.error("❌ AngelOne authentication failed:", authErrorData);
          clearTimeout(timeoutId);
          // Emit authentication failed event to all error callbacks
          this.errorCallbacks.forEach((callback) => 
            callback({ 
              message: authErrorData.message || "Authentication failed - invalid or expired tokens",
              error: authErrorData.error || "401 Unauthorized"
            })
          );
          // Notify all authentication failed callbacks
          const authFailedError = {
            type: authErrorData.type || "angelone_authentication_failed",
            statusCode: authErrorData.statusCode || 401,
            message: authErrorData.message || "Authentication failed - invalid or expired tokens",
            error: authErrorData.error || "401 Unauthorized"
          };
          this.authenticationFailedCallbacks.forEach((callback) => 
            callback(authFailedError)
          );
          // Emit custom event for frontend to handle
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('angelone-auth-failed', {
              detail: authErrorData
            }));
          }
          // Don't reject connection - let frontend handle it gracefully
          if (this.isConnecting) {
            this.isConnecting = false;
            this.isConnected = false;
            // Resolve instead of reject to prevent crash
            resolve();
          }
        });

        this.socket.on("angelone_error", (errorData: AngelOneErrorMessage) => {
          console.error("❌ AngelOne connection error:", errorData);
          this.errorCallbacks.forEach((callback) => 
            callback({ 
              message: errorData.message || "AngelOne connection error",
              error: errorData.error
            })
          );
          // Emit custom event for frontend
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('angelone-error', {
              detail: errorData
            }));
          }
        });

        // Handle angelone_token_expired broadcast
        this.socket.on("angelone_token_expired", (data: { message?: string }) => {
          console.warn("⚠️ AngelOne token expired broadcast received:", data);
          
          // Delete AngelOne cookies when token expires
          if (typeof window !== "undefined") {
            deleteCookie("authToken");
            deleteCookie("refreshToken");
            deleteCookie("clientCode");
            deleteCookie("feedToken");
            
            
            
            // Emit custom event for frontend to handle if needed
            window.dispatchEvent(new CustomEvent('angelone-token-expired', {
              detail: data
            }));
          }
        });

        this.socket.on("subscription_error", (subErrorData: SubscriptionErrorMessage) => {
          // Check if it's a 401 error
          const is401Error = 
            subErrorData.error?.includes("401") || 
            subErrorData.error?.includes("authentication") ||
            subErrorData.message?.includes("401") ||
            subErrorData.message?.includes("authentication");
          
          if (is401Error) {
            // Treat as authentication failure
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('angelone-auth-failed', {
                detail: {
                  type: 'authentication_failed',
                  statusCode: 401,
                  message: 'Authentication failed - invalid or expired tokens',
                  error: subErrorData.error || '401 Unauthorized'
                }
              }));
            }
          } else {
            // Regular subscription error
            this.errorCallbacks.forEach((callback) => 
              callback({ 
                message: subErrorData.message || "Subscription failed",
                error: subErrorData.error
              })
            );
          }
        });

        // Handle connection errors
        this.socket.on("connect_error", (error: Error) => {
          console.error("❌ Socket.IO connection error:", error.message);
          clearTimeout(timeoutId);
          this.isConnecting = false;
          this.isConnected = false;
          this.errorCallbacks.forEach((callback) => 
            callback({ message: `Connection failed: ${error.message}` })
          );
          reject(new Error(`Socket.IO connection failed: ${error.message}`));
        });

        // Handle disconnects
        this.socket.on("disconnect", (reason: string) => {
          this.isConnected = false;
          this.isConnecting = false;
          this.disconnectionCallbacks.forEach((callback) => callback());

          // Attempt reconnection if not a normal closure
          if (reason !== "io client disconnect" && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.attemptReconnect(userId, angelOneTokens);
          }
        });
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * Attempt to reconnect to WebSocket
   */
  private attemptReconnect(userId: string, angelOneTokens?: AngelOneTokens): void {
    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect(userId, angelOneTokens).catch((error) => {
        console.error("Reconnection failed:", error);
      });
    }, delay);
  }

  /**
   * Disconnect WebSocket
   */
  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnected = false;
    this.isConnecting = false;
    this.subscribers.clear();
    this.jwtToken = null;
    this.reconnectAttempts = 0;
  }

  /**
   * Subscribe to market data using token (backend API format)
   * @param token - Token number (e.g., "26000" for RELIANCE)
   * @param exchange - Exchange (default: "NSE")
   * @param mode - 1 = LTP, 2 = Quote, 3 = Snap Quote (default: 3)
   * @param callback - Callback function for market data updates
   */
  subscribeByToken(
    token: string,
    exchange: string = "NSE",
    mode: 1 | 2 | 3 = 3,
    callback: MarketDataCallback
  ): void {
    // Clean token - remove quotes, trim whitespace
    const tokenStr = cleanToken(token);
    const key = `${tokenStr}|${exchange}|${mode}`;
    
    
    
    if (!this.isConnected || !this.socket) {
      console.warn("Socket.IO not connected. Cannot subscribe.");
      return;
    }

    // Add callback to subscribers
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }
    this.subscribers.get(key)!.add(callback);

    // Send subscription event if first subscriber for this token
    if (this.subscribers.get(key)!.size === 1) {
      this.socket.emit("subscribe", {
        token: tokenStr,
        exchange,
        mode
      });
    } else {
      console.log(`ℹ️ Already subscribed to token ${tokenStr}, skipping backend subscription`);
    }
  }

  /**
   * Subscribe to market data for a symbol (legacy method - converts symbol to token)
   */
  subscribe(
    symbol: string,
    exchange: string = "NSE",
    mode: 1 | 2 | 3 = 3,
    callback: MarketDataCallback
  ): void {
    // Try to get token from cache
    const cacheKey = `${symbol}|${exchange}`;
    const token = this.symbolToTokenMap.get(cacheKey);

    if (token) {
      this.subscribeByToken(token, exchange, mode, callback);
      return;
    }

    console.warn(
      `Token not found for symbol ${symbol}. Please use subscribeByToken() with token number.`
    );
  }

  /**
   * Unsubscribe from market data using token
   */
  unsubscribeByToken(
    token: string,
    exchange: string = "NSE",
    mode: 1 | 2 | 3 = 3,
    callback?: MarketDataCallback
  ): void {
    if (!this.isConnected || !this.socket) {
      return;
    }

    const key = `${token}|${exchange}|${mode}`;
    const subscribers = this.subscribers.get(key);

    if (!subscribers) {
      return;
    }

    if (callback) {
      subscribers.delete(callback);
      if (subscribers.size === 0) {
        this.subscribers.delete(key);
        this.socket.emit("unsubscribe", {
          token,
          exchange,
          mode
        });
      }
    } else {
      this.subscribers.delete(key);
      this.socket.emit("unsubscribe", {
        token,
        exchange,
        mode
      });
    }
  }

  /**
   * Unsubscribe from market data for a symbol (legacy method)
   */
  unsubscribe(
    symbol: string,
    exchange: string = "NSE",
    mode: 1 | 2 | 3 = 3,
    callback?: MarketDataCallback
  ): void {
    const cacheKey = `${symbol}|${exchange}`;
    const token = this.symbolToTokenMap.get(cacheKey);

    if (token) {
      this.unsubscribeByToken(token, exchange, mode, callback);
    }
  }

  /**
   * Subscribe to multiple tokens at once (backend API format)
   */
  subscribeMultipleByTokens(
    tokens: SubscriptionOptions[],
    callback: MarketDataCallback
  ): void {
    
    if (!this.isConnected || !this.socket) {
      console.warn("Socket.IO not connected");
      return;
    }

    // Add callbacks to subscribers
    const tokensToSubscribe: Array<{token: string; exchange: string; mode: number}> = [];
    
    tokens.forEach(({ token, exchange = "NSE", mode = 3 }) => {
      const key = `${token}|${exchange}|${mode}`;
      
      if (!this.subscribers.has(key)) {
        this.subscribers.set(key, new Set());
        tokensToSubscribe.push({ token, exchange, mode });
      }
      
      this.subscribers.get(key)!.add(callback);
    });


    // Send subscription event for new tokens
    if (tokensToSubscribe.length > 0) {
      this.socket.emit("subscribe_multiple", {
        tokens: tokensToSubscribe
      });
    }
  }

  /**
   * Subscribe to multiple symbols at once (legacy method)
   */
  subscribeMultiple(
    symbols: SymbolSubscriptionOptions[],
    callback: MarketDataCallback
  ): void {
    if (!this.isConnected) {
      console.warn("WebSocket not connected");
      return;
    }

    // Convert symbols to tokens where possible
    const tokensToSubscribe: SubscriptionOptions[] = [];

    symbols.forEach(({ symbol, exchange = "NSE", mode = 3 }) => {
      const cacheKey = `${symbol}|${exchange}`;
      const token = this.symbolToTokenMap.get(cacheKey);

      if (token) {
        tokensToSubscribe.push({ token, exchange, mode });
      } else {
        console.warn(`Token not found for symbol ${symbol}`);
      }
    });

    // Send subscription messages
    if (tokensToSubscribe.length > 0) {
      this.subscribeMultipleByTokens(tokensToSubscribe, callback);
    }
  }

  /**
   * Get market data for a symbol (one-time request)
   * Note: Node.js backend may not support this - use subscription instead
   */
  getMarketData(symbol: string, exchange: string = "NSE"): void {
    console.warn("getMarketData not supported by Node.js backend. Use subscription instead.");
  }

  /**
   * Get market status
   * Note: Node.js backend may not support this
   */
  getMarketStatus(): void {
    console.warn("getMarketStatus not supported by Node.js backend.");
  }

  /**
   * Handle incoming market data updates from Node.js backend
   */
  private handleMarketDataUpdate(rawData: RawMarketData): void {
    

    // Clean the token - ensure it's a string, trimmed, and quotes removed
    const cleanedData = {
      ...rawData,
      token: cleanToken(rawData.token),
      // Ensure timestamp is a Date object
      timestamp: rawData.timestamp instanceof Date ? rawData.timestamp : new Date(rawData.timestamp),
    };

    

    const enrichedData = this.enrichMarketData(cleanedData);
    
    
    
    // Try to match by token
    // Strategy: Try exact match first, then try all common exchanges and modes
    if (cleanedData.token) {
      let foundMatch = false;
      
      // Build list of exchanges to try, prioritizing:
      // 1. Exchange from backend (if available in raw data)
      // 2. Exchange from enriched data (from config)
      // 3. Common exchanges (NSE, NFO, BSE)
      const exchangesToTry = new Set<string>();
      if (cleanedData.exchange) {
        exchangesToTry.add(cleanedData.exchange); // Backend exchange (most reliable)
      }
      if (enrichedData.exchange) {
        exchangesToTry.add(enrichedData.exchange); // Config exchange
      }
      // Also try common exchanges (NSE, NFO, BSE) to handle exchange mismatches
      exchangesToTry.add('NSE');
      exchangesToTry.add('NFO');
      exchangesToTry.add('BSE');
      
   
      
      // Try all modes (1, 2, 3) and all exchanges
      for (const mode of [1, 2, 3] as const) {
        for (const exchange of Array.from(exchangesToTry)) {
          const key = `${cleanedData.token}|${exchange}|${mode}`;
          const subscribers = this.subscribers.get(key);
          if (subscribers && subscribers.size > 0) {
            foundMatch = true;
            let callbackIndex = 0;
            subscribers.forEach((callback) => {
              callbackIndex++;
              try {
                // console.log(`📞 Calling callback ${callbackIndex}/${subscribers.size} with data:`, {
                //   token: enrichedData.token,
                //   symbol: enrichedData.symbol,
                //   price: enrichedData.currentPrice,
                //   exchange: enrichedData.exchange,
                // });
                callback(enrichedData);
                // console.log(`✅ Callback ${callbackIndex} executed successfully`);
              } catch (error) {
                // console.error(`❌ Error in market data callback ${callbackIndex}:`, error);
              }
            });
            // Break after first successful match to avoid duplicate callbacks
            // (though each key should only have one set of callbacks)
            break;
          } else {
            // console.log(`⚠️ No subscribers found for key: "${key}"`);
          }
        }
        // If we found a match, no need to try other modes
        if (foundMatch) break;
      }
      
      if (!foundMatch) {
        // Last resort: try to find any subscriber with matching token (ignore exchange/mode)
        ("🔍 Trying fallback: searching for any subscriber with matching token...");
        for (const [key, subscribers] of this.subscribers.entries()) {
          const [keyToken] = key.split('|');
          if (keyToken === cleanedData.token && subscribers.size > 0) {
            foundMatch = true;
            let callbackIndex = 0;
            subscribers.forEach((callback) => {
              callbackIndex++;
              try {
                
                callback(enrichedData);
              } catch (error) {
                console.error(`❌ Error in fallback callback ${callbackIndex}:`, error);
              }
            });
            break;
          }
        }
      }
      
      if (!foundMatch) {
        console.warn("⚠️ No matching subscribers found for token:", {
          token: cleanedData.token,
          tokenType: typeof cleanedData.token,
          enrichedExchange: enrichedData.exchange,
          availableKeys: Array.from(this.subscribers.keys()),
          suggestion: "Check if token format matches (string vs number) and exchange matches",
        });
      }
    } else {
      console.warn("⚠️ No token in market data, cannot match subscribers");
    }
  }

  /**
   * Enrich raw market data with symbol information and calculated fields
   */
  /**
   * Convert price from paise to rupees
   * WebSocket sends prices in paise (1 rupee = 100 paise)
   */
  private convertPaiseToRupees(priceInPaise: number | undefined): number {
    if (priceInPaise === undefined || priceInPaise === null || isNaN(priceInPaise)) {
      return 0;
    }
    // Convert paise to rupees by dividing by 100
    return priceInPaise / 100;
  }

  private enrichMarketData(rawData: RawMarketData): MarketDataUpdate {
    // Ensure token is clean before lookup
    const cleanTokenValue = cleanToken(rawData.token);
    
    // Look up token info from config file
    const tokenInfo = TOKEN_TO_SYMBOL_MAP[cleanTokenValue];
    
    if (!tokenInfo) {
      console.warn(`⚠️ Token ${cleanTokenValue} not found in MARKET_LEADER_STOCKS config`);
    }

    // Convert all prices from paise to rupees
    const ltpInRupees = this.convertPaiseToRupees(rawData.ltp);
    const openInRupees = this.convertPaiseToRupees(rawData.open);
    const highInRupees = this.convertPaiseToRupees(rawData.high);
    const lowInRupees = this.convertPaiseToRupees(rawData.low);
    const closeInRupees = this.convertPaiseToRupees(rawData.close);

    // Calculate change and changePercent using converted prices (in rupees)
    const change = closeInRupees > 0 ? ltpInRupees - closeInRupees : 0;
    const changePercent = closeInRupees > 0 ? (change / closeInRupees) * 100 : 0;

    // Prioritize exchange from backend, then config, then default to NSE
    const exchange = rawData.exchange || tokenInfo?.exchange || 'NSE';
    
    // Prioritize symbol from backend, then config
    const symbol = rawData.symbol || tokenInfo?.symbol;

    const enriched: MarketDataUpdate = {
      ...rawData,
      token: cleanTokenValue, // Ensure token is clean in enriched data
      symbol: symbol,
      name: tokenInfo?.name,
      exchange: exchange, // Use backend exchange if available, otherwise config, otherwise NSE
      ltp: ltpInRupees, // Store converted ltp in rupees
      open: openInRupees, // Store converted open in rupees
      high: highInRupees, // Store converted high in rupees
      low: lowInRupees, // Store converted low in rupees
      close: closeInRupees, // Store converted close in rupees
      currentPrice: ltpInRupees, // Map ltp (Last Traded Price) to currentPrice, both in rupees
      openPrice: openInRupees,
      highPrice: highInRupees,
      lowPrice: lowInRupees,
      previousClose: closeInRupees,
      change,
      changePercent,
    };
    
    return enriched;
  }

  /**
   * Get token for a symbol (from cache)
   */
  getTokenForSymbol(symbol: string, exchange: string = "NSE"): string | undefined {
    const key = `${symbol}|${exchange}`;
    return this.symbolToTokenMap.get(key);
  }

  /**
   * Add error callback
   */
  onError(callback: ErrorCallback): () => void {
    this.errorCallbacks.add(callback);
    return () => this.errorCallbacks.delete(callback);
  }

  /**
   * Add connection callback
   */
  onConnection(callback: ConnectionCallback): () => void {
    this.connectionCallbacks.add(callback);
    return () => this.connectionCallbacks.delete(callback);
  }

  /**
   * Add disconnection callback
   */
  onDisconnection(callback: ConnectionCallback): () => void {
    this.disconnectionCallbacks.add(callback);
    return () => this.disconnectionCallbacks.delete(callback);
  }

  /**
   * Add authentication failed callback
   */
  onAuthenticationFailed(callback: AuthenticationFailedCallback): () => void {
    this.authenticationFailedCallbacks.add(callback);
    return () => this.authenticationFailedCallbacks.delete(callback);
  }

  /**
   * Check if connected
   */
  isWebSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }

  /**
   * Get subscribed symbols
   */
  getSubscriptions(): string[] {
    return Array.from(this.subscribers.keys());
  }

  /**
   * Clear all subscriptions
   */
  clearAllSubscriptions(): void {
    this.subscribers.clear();
  }
}

// Singleton instance
let webSocketServiceInstance: WebSocketService | null = null;

export const getWebSocketService = (): WebSocketService => {
  if (!webSocketServiceInstance) {
    webSocketServiceInstance = new WebSocketService();
  }
  return webSocketServiceInstance;
};

export default getWebSocketService;
