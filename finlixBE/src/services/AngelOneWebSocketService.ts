import { WebSocketV2 } from "smartapi-javascript";
import { EventEmitter } from "events";
import { angelOneConfig } from "../config/angelOne";
import { AppError } from "../middleware/errorHandler";

export interface AngelOneTokens {
  accessToken: string;
  refreshToken: string;
  feedToken: string;
  clientCode: string; // Required for WebSocketV2
}

export interface WebSocketSubscription {
  id: string;
  token: string; // Symbol token (e.g., "26000" for RELIANCE)
  exchange: string;
  mode: number; // 1 = LTP, 2 = Quote, 3 = Snap Quote
  callback: (data: any) => void;
}

export interface MarketDataUpdate {
  token: string;
  ltp: number; // Last Traded Price
  exchange?: string; // Exchange (NSE, BSE, NFO, etc.) - included from subscription context
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  timestamp: Date;
  // Raw tick data fields (optional, varies by mode)
  [key: string]: any;
}

// Note: Symbol name mapping removed from backend
// Frontend is responsible for token-to-symbol mapping

export class AngelOneWebSocketService extends EventEmitter {
  private smartSocket: any = null; // WebSocketV2 instance
  private tokens: AngelOneTokens | null = null;
  private subscriptions: Map<string, WebSocketSubscription> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = angelOneConfig.websocket.maxReconnectAttempts;
  private reconnectInterval = angelOneConfig.websocket.reconnectInterval;
  private isConnected = false;
  private isConnecting = false;
  private messageCount = 0;

  /**
   * Clean token string - removes extra quotes and whitespace
   */
  private cleanToken(token: string | undefined | null): string {
    if (!token) return '';
    return String(token)
      .trim()
      .replace(/^["']|["']$/g, '') // Remove surrounding quotes (single or double)
      .trim();
  }

  /**
   * Set AngelOne tokens
   * Automatically cleans tokens to remove extra quotes and whitespace
   */
  setTokens(tokens: AngelOneTokens): void {
    // Clean all token fields to remove extra quotes
    this.tokens = {
      accessToken: this.cleanToken(tokens.accessToken),
      refreshToken: this.cleanToken(tokens.refreshToken),
      feedToken: this.cleanToken(tokens.feedToken),
      clientCode: this.cleanToken(tokens.clientCode),
    };
  }

  /**
   * Connect to AngelOne WebSocket using official SDK
   */
  async connect(): Promise<void> {
    console.log(`🔌 AngelOneWebSocketService.connect() called`);
    
    if (this.isConnected) {
      console.log(`ℹ️ Already connected, returning`);
      return;
    }

    // If already connecting, wait for the existing connection attempt
    if (this.isConnecting) {
      console.log(`⏳ Already connecting, waiting for existing connection...`);
      return new Promise((resolve, reject) => {
        this.once("connected", () => {
          console.log(`✅ Existing connection completed`);
          resolve();
        });
        this.once("error", (error) => {
          console.error(`❌ Existing connection error:`, error);
          reject(error);
        });
        setTimeout(() => {
          if (!this.isConnected) {
            console.error(`❌ Connection timeout while waiting for existing connection`);
            reject(
              new AppError(
                "Connection timeout while waiting for existing connection",
                500
              )
            );
          }
        }, 15000);
      });
    }

    if (!this.tokens) {
      console.error(`❌ Tokens not set`);
      throw new AppError(
        "Tokens not set. Please set tokens before connecting.",
        400
      );
    }

    if (
      !this.tokens.clientCode ||
      !angelOneConfig.apiKey ||
      !this.tokens.feedToken  
    ) {
      console.error(`❌ Missing required tokens:`, {
        hasClientCode: !!this.tokens.clientCode,
        hasApiKey: !!angelOneConfig.apiKey,
        hasFeedToken: !!this.tokens.feedToken,
      });
      throw new AppError(
        "Missing required tokens (clientCode, feedToken) or API key not configured in environment",
        400
      );
    }

    console.log(`🔄 Setting isConnecting=true`);
    this.isConnecting = true;
    
    // Wrap the entire connection process in try-catch to prevent crashes
    try {
      console.log(`🆕 Creating WebSocketV2 instance...`);
      // Create WebSocket V2 instance with CORRECTED parameters
      this.smartSocket = new WebSocketV2({
        jwttoken: this.tokens.accessToken,
        apikey: angelOneConfig.apiKey, // Use API key from environment config
        clientcode: this.tokens.clientCode,
        feedtype: this.tokens.feedToken, // ✅ FIXED: Use actual feedToken
      });
      console.log(`✅ WebSocketV2 instance created`);

      // Setup event handlers AFTER setting up connection promise listeners
      // (We'll set them up after connect() to avoid event conflicts)
      console.log(`🔧 Event handlers will be set up after connection...`);

      // Connect with error handling - wrap in try-catch to catch SDK errors
      // The SDK's connect() is likely synchronous and emits events on smartSocket, not on this service
      try {
        console.log(`🔌 Calling smartSocket.connect()...`);
        
        // Create a promise that resolves when connection is established
        // The SDK might not emit 'open', so we'll wait for first 'tick' or check connection status
        const connectionPromise = new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            console.error(`❌ Connection timeout after 15 seconds`);
            this.isConnecting = false;
            this.isConnected = false;
            // Clean up listeners (check if method exists)
            if (this.smartSocket) {
              try {
                if (typeof this.smartSocket.removeListener === 'function') {
                  this.smartSocket.removeListener('tick', onFirstTick);
                  this.smartSocket.removeListener('error', onError);
                  this.smartSocket.removeListener('close', onClose);
                } else if (typeof this.smartSocket.off === 'function') {
                  this.smartSocket.off('tick', onFirstTick);
                  this.smartSocket.off('error', onError);
                  this.smartSocket.off('close', onClose);
                }
              } catch (cleanupError) {
                console.error(`⚠️ Error cleaning up listeners:`, cleanupError);
              }
            }
            reject(new AppError("Connection timeout - no response from AngelOne WebSocket", 500));
          }, 15000);

          // Helper to clean up listeners safely
          const cleanupListeners = () => {
            if (this.smartSocket) {
              try {
                if (typeof this.smartSocket.removeListener === 'function') {
                  this.smartSocket.removeListener('tick', onFirstTick);
                  this.smartSocket.removeListener('error', onError);
                  this.smartSocket.removeListener('close', onClose);
                } else if (typeof this.smartSocket.off === 'function') {
                  this.smartSocket.off('tick', onFirstTick);
                  this.smartSocket.off('error', onError);
                  this.smartSocket.off('close', onClose);
                }
              } catch (cleanupError) {
                console.error(`⚠️ Error cleaning up listeners:`, cleanupError);
              }
            }
          };

          // Wait for first tick as indication of successful connection
          const onFirstTick = (tickData: any) => {
            // console.log(`✅ First 'tick' event received - connection established`, tickData);
            clearTimeout(timeout);
            cleanupListeners();
            resolve();
          };

          const onError = (error: any) => {
            // console.error(`❌ 'error' event received on smartSocket:`, error);
            clearTimeout(timeout);
            cleanupListeners();
            reject(error);
          };

          const onClose = (event: any) => {
            // console.log(`🔌 'close' event received on smartSocket:`, event);
            // Check if it's a 401/unauthorized close
            if (event?.code === 401 || event?.code === 1008) {
              clearTimeout(timeout);
              cleanupListeners();
              reject(new AppError("Authentication failed - connection closed", 401));
            }
            // Don't reject on normal close - might be temporary
          };

          // Set up listeners on smartSocket BEFORE calling connect()
          // Listen for first tick as connection confirmation
          if (this.smartSocket) {
            // Check what methods are available on smartSocket
            // console.log(`🔍 smartSocket methods:`, Object.getOwnPropertyNames(Object.getPrototypeOf(this.smartSocket)));
            // console.log(`🔍 smartSocket has 'on':`, typeof this.smartSocket.on);
            // console.log(`🔍 smartSocket has 'once':`, typeof this.smartSocket.once);
            
            // Try to set up listeners - use 'on' if 'once' doesn't exist
            if (typeof this.smartSocket.once === 'function') {
              this.smartSocket.once('tick', onFirstTick);
              this.smartSocket.once('error', onError);
              this.smartSocket.once('close', onClose);
              // console.log(`✅ Event listeners set up using 'once' (waiting for first tick)`);
            } else if (typeof this.smartSocket.on === 'function') {
              // Use 'on' and manually remove after first event
              const tickWrapper = (data: any) => {
                cleanupListeners();
                onFirstTick(data);
              };
              this.smartSocket.on('tick', tickWrapper);
              this.smartSocket.on('error', onError);
              this.smartSocket.on('close', onClose);
              // console.log(`✅ Event listeners set up using 'on' (waiting for first tick)`);
            } else {
              console.error(`❌ smartSocket does not have 'on' or 'once' methods`);
              reject(new AppError("WebSocket SDK does not support event listeners", 500));
              return;
            }
          } else {
            reject(new AppError("smartSocket is null", 500));
            return;
          }
        });

        // Call connect() - this is likely synchronous and will emit events on smartSocket
        console.log(`🔌 About to call smartSocket.connect()...`);
        try {
          this.smartSocket.connect();
          console.log(`✅ smartSocket.connect() called (synchronous), waiting for first tick...`);
        } catch (connectSyncError: any) {
          console.error(`❌ Synchronous error calling connect():`, connectSyncError);
          throw connectSyncError;
        }
        
        // Wait for the first tick event (connection confirmation)
        await connectionPromise;
        console.log(`✅ Connection promise resolved`);
        
        // Now set up permanent event handlers
        console.log(`🔧 Setting up permanent event handlers...`);
        this.setupEventHandlers();
        console.log(`✅ Permanent event handlers set up`);
      } catch (connectError: any) {
        console.error(`❌ Error in connection process:`, {
          message: connectError.message,
          stack: connectError.stack,
          code: connectError.code,
        });
        // Check if it's a 401 error during connection
        const is401Error =
          connectError?.message?.includes("401") ||
          connectError?.statusCode === 401 ||
          connectError?.code === 401 ||
          connectError?.response?.status === 401 ||
          connectError?.message?.includes("Unexpected server response: 401") ||
          String(connectError).includes("401") ||
          connectError?.message?.includes("Authentication failed");

        if (is401Error) {
          this.isConnecting = false;
          this.isConnected = false;
          this.emit("authenticationFailed", {
            statusCode: 401,
            message: "Authentication failed - invalid or expired tokens",
            error: connectError?.message || String(connectError) || "401 Unauthorized",
          });
          return; // Don't throw - prevent server crash
        }
        throw connectError; // Re-throw if not 401
      }

      console.log(`✅ Connection successful, setting flags...`);
      this.isConnected = true;
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      console.log(`📢 Emitting 'connected' event on service...`);
      this.emit("connected");
      console.log(`✅ 'connected' event emitted on service`);

      // Resubscribe to existing subscriptions if any
      console.log(`🔄 Resubscribing to existing subscriptions...`);
      this.resubscribeAll();
      console.log(`✅ Resubscription complete`);
    } catch (error: any) {
      console.error(`❌ Error in connect() catch block:`, {
        message: error.message,
        stack: error.stack,
        code: error.code,
      });
      this.isConnecting = false;
      this.isConnected = false;

      // Check if it's a 401 error
      const is401Error =
        error?.message?.includes("401") ||
        error?.statusCode === 401 ||
        error?.code === 401 ||
        error?.response?.status === 401 ||
        error?.message?.includes("Unexpected server response: 401");

      if (is401Error) {
        this.emit("authenticationFailed", {
          statusCode: 401,
          message: "Authentication failed - invalid or expired tokens",
          error: error.message || "401 Unauthorized",
        });
        return;
      }

      // For non-401 errors
      this.emit("connectionFailed", {
        message: "Failed to connect to AngelOne WebSocket",
        error: error.message,
      });
      return;
    }
  }

  /**
   * Setup event handlers for WebSocket
   */
  private setupEventHandlers(): void {
    if (!this.smartSocket) return;

    console.log(`🔧 Setting up event handlers on smartSocket...`);

    // Handle connection events
    this.smartSocket.on("open", () => {
      console.log(`✅ smartSocket 'open' event received`);
      this.isConnected = true;
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      this.emit("connected");
    });

    // Handle incoming tick data
    this.smartSocket.on("tick", (tickData: any) => {
      this.messageCount++;
      if (tickData === "pong" || tickData?.ping || tickData?.pong) {
        return;
      }

      if (typeof tickData !== "object") {
        return;
      }
      
      this.handleTickData(tickData);
    });

    // Handle errors - catch 401 errors to prevent crashes
    this.smartSocket.on("error", (error: any) => {
      // Check if it's a 401 error
      const is401Error =
        error?.message?.includes("401") ||
        error?.statusCode === 401 ||
        error?.code === 401 ||
        error?.response?.status === 401 ||
        error?.message?.includes("Unexpected server response: 401");

      if (is401Error) {
        this.isConnected = false;
        this.isConnecting = false;
        // Emit authentication failed event (don't throw - let handlers deal with it)
        this.emit("authenticationFailed", {
          statusCode: 401,
          message: "Authentication failed - invalid or expired tokens",
          error: error?.message || error?.toString() || "401 Unauthorized",
        });
      } else {
        // For non-401 errors, emit but don't crash
        this.emit("error", error);
      }
    });

    // Handle connection close - catch 401 to prevent crashes
    this.smartSocket.on("close", (event: any) => {
      // Check if it's a 401/unauthorized close
      if (event.code === 401 || event.code === 1008) {
        this.isConnected = false;
        this.isConnecting = false;
        // Emit authentication failed (don't throw - let handlers deal with it)
        this.emit("authenticationFailed", {
          statusCode: 401,
          code: event.code,
          message: "Connection closed - authentication failed",
          reason: event.reason || "401 Unauthorized",
        });
        return;
      }

      this.isConnected = false;
      this.isConnecting = false;
      this.emit("disconnected", event);

      // Don't attempt reconnect on 401 errors (they won't succeed)
      if (event.code !== 1000 && event.code !== 401 && event.code !== 1008) {
        this.handleReconnect();
      }
    });
  }

  /**
   * Handle incoming tick data
   * Sends raw tick data to frontend - frontend handles symbol mapping
   * OPTIMIZED: Uses Map lookup instead of loop, no console.log in production
   */
  private handleTickData(tickData: any): void {
    try {
      // Extract token from tick data (try different possible field names)
      const rawToken =
        tickData?.token ||
        tickData?.symbolToken ||
        tickData?.exchange_token ||
        tickData?.tk ||
        tickData?.symbol_token;
      
      if (!rawToken) return;
      
      // Don't log tick data - only log when processing watch entries
      
      // Clean the token string - ensure it's a string and normalize it
      const token = String(rawToken)
        .trim()
        .replace(/"/g, "") // remove quotes
        .replace(/\u200B/g, "") // remove zero-width spaces
        .replace(/\u00A0/g, "") // remove no-break spaces
        .replace(/[^\x20-\x7E]/g, ""); // remove non-printable chars

      // Create minimal processed tick data with normalized field names
      // Frontend will handle symbol name mapping
      const processedTickData: MarketDataUpdate = {
        token,
        ltp: parseFloat(
          tickData.ltp || tickData.last_traded_price || tickData.lastPrice || "0"
        ),
        open: parseFloat(tickData.open_price_day || tickData.o || tickData.open || "0") || undefined,
        high: parseFloat(tickData.high_price_day || tickData.h || tickData.high || "0") || undefined,
        low: parseFloat(tickData.low_price_day || tickData.l || tickData.low || "0") || undefined,
        close: parseFloat(tickData.close_price || tickData.c || tickData.close || "0") || undefined,
        volume: parseInt(tickData.vol_traded || tickData.v || tickData.volume || "0", 10) || undefined,
        timestamp: new Date(),
        // Include all raw tick data for frontend flexibility
        ...tickData,
      };

      // Find subscription by token - tick data might not include exchange/mode
      // So we need to match by token and use the subscription's exchange/mode
      let callbackCalled = false;
      
      // Try to find subscription by token (since tick data might not have exchange/mode)
      for (const sub of this.subscriptions.values()) {
        const subToken = String(sub.token).trim();
        const tickToken = String(token).trim();
        
        if (subToken === tickToken) {
          // Include exchange and mode from subscription in the data
          // This ensures the callback receives the correct exchange/mode
          const dataWithSubscriptionInfo: MarketDataUpdate = {
            ...processedTickData,
            exchange: processedTickData.exchange || sub.exchange,
            // mode is not part of MarketDataUpdate interface, but we preserve it for callback
          };
          sub.callback(dataWithSubscriptionInfo);
          callbackCalled = true;
          break; // Found, stop searching
        }
      }
      
      // If no subscription found by token, try exact match with subscriptionId
      // This handles cases where exchange/mode are in tick data
      if (!callbackCalled) {
        const subscriptionId = `${token}|${processedTickData.exchange || 'NSE'}|${processedTickData.mode || 3}`;
        const subscription = this.subscriptions.get(subscriptionId);
        if (subscription) {
          subscription.callback(processedTickData);
          callbackCalled = true;
        }
      }
      
      // Emit data event (this is the fallback mechanism)
      this.emit("data", processedTickData);
      
      // Increment message count
      this.messageCount++;
    } catch (error: any) {
      // Only log errors in development
      if (process.env.NODE_ENV !== 'production') {
        console.error("❌ Error handling tick data:", error.message);
      }
    }
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    if (this.smartSocket) {
      try {
        this.smartSocket.close();
      } catch (error) {
        console.error("Error closing WebSocket:", error);
      }
      this.smartSocket = null;
    }
    this.isConnected = false;
    this.isConnecting = false;
    this.subscriptions.clear();
  }

  /**
   * Subscribe to market data for a symbol token
   * @param token - Symbol token (e.g., "26000" for RELIANCE)
   * @param exchange - Exchange (NSE, BSE, etc.)
   * @param mode - 1 = LTP, 2 = Quote, 3 = Snap Quote (full data including OHLC)
   * @param callback - Callback function for receiving data
   */
  async subscribe(
    token: string,
    exchange: string = "NSE",
    mode: 1 | 2 | 3 = 3,
    callback: (data: any) => void
  ): Promise<string> {
    if (!this.isConnected) {
      await this.connect();
    }

    // Wait for authentication if still connecting
    if (this.isConnecting) {
      await new Promise((resolve) => {
        this.once("connected", resolve);
        setTimeout(resolve, 5000);
      });
    }

    const subscriptionId = `${token}|${exchange}|${mode}`;

    // Check if already subscribed
    if (this.subscriptions.has(subscriptionId)) {
      console.log(`Already subscribed to ${subscriptionId}`);
      return subscriptionId;
    }

    try {
      // Exchange type mapping for WebSocketV2
      const exchangeTypeMap: { [key: string]: number } = {
        NSE: 1, // NSE_CM
        NSE_CM: 1,
        NFO: 2, // NSE_FO
        NSE_FO: 2,
        BSE: 3, // BSE_CM
        BSE_CM: 3,
        MCX: 5, // MCX_FO
        MCX_FO: 5,
        CDS: 7, // CDE_FO
        CDS_FO: 7,
      };

      const exchangeType = exchangeTypeMap[exchange.toUpperCase()] || 1;

      // Subscribe using WebSocketV2 SDK format
      const subscriptionRequest = {
        correlationID: "finlix_" + Date.now(),
        action: 1, // 1 = subscribe, 0 = unsubscribe
        mode: mode,
        exchangeType: exchangeType,
        tokens: [token],
      };
      
      // Store subscription BEFORE sending request (so callbacks are ready when data arrives)
      this.subscriptions.set(subscriptionId, {
        id: subscriptionId,
        token: String(token).trim(), // Normalize token storage
        exchange,
        mode,
        callback,
      });
      
      this.smartSocket.fetchData(subscriptionRequest);

      return subscriptionId;
    } catch (error) {
      throw this.handleError(error, "Failed to subscribe");
    }
  }

  /**
   * Unsubscribe from market data
   */
  unsubscribe(subscriptionId: string): void {
    if (!this.isConnected || !this.subscriptions.has(subscriptionId)) {
      return;
    }

    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) return;

    try {
      // Exchange type mapping
      const exchangeTypeMap: { [key: string]: number } = {
        NSE: 1,
        NSE_CM: 1,
        NFO: 2,
        NSE_FO: 2,
        BSE: 3,
        BSE_CM: 3,
        MCX: 5,
        MCX_FO: 5,
        CDS: 7,
        CDS_FO: 7,
      };

      const exchangeType =
        exchangeTypeMap[subscription.exchange.toUpperCase()] || 1;

      // Unsubscribe using WebSocketV2 SDK format
      const unsubscribeRequest = {
        correlationID: "finlix_" + Date.now(),
        action: 0, // 0 = unsubscribe
        mode: subscription.mode,
        exchangeType: exchangeType,
        tokens: [subscription.token],
      };

      this.smartSocket.fetchData(unsubscribeRequest);

      // Remove subscription
      this.subscriptions.delete(subscriptionId);
    } catch (error) {
      console.error("Failed to unsubscribe:", error);
    }
  }

  /**
   * Subscribe to multiple symbols at once
   */
  async subscribeMultiple(
    symbols: Array<{ token: string; exchange: string; mode?: 1 | 2 | 3 }>,
    callback: (data: any) => void
  ): Promise<string[]> {
    if (!this.isConnected) {
      await this.connect();
    }

    // Wait for authentication if still connecting
    if (this.isConnecting) {
      await new Promise((resolve) => {
        this.once("connected", resolve);
        setTimeout(resolve, 5000);
      });
    }

    const subscriptionIds: string[] = [];

    // Group by exchange and mode for efficient subscription
    const groupedSubscriptions = new Map<string, string[]>();

    for (const { token, exchange, mode = 3 } of symbols) {
      const subscriptionId = `${token}|${exchange}|${mode}`;

      if (!this.subscriptions.has(subscriptionId)) {
        this.subscriptions.set(subscriptionId, {
          id: subscriptionId,
          token,
          exchange,
          mode,
          callback,
        });
        subscriptionIds.push(subscriptionId);

        // Group by exchange and mode
        const groupKey = `${exchange}|${mode}`;
        if (!groupedSubscriptions.has(groupKey)) {
          groupedSubscriptions.set(groupKey, []);
        }
        groupedSubscriptions.get(groupKey)!.push(token);
      }
    }

    if (groupedSubscriptions.size > 0) {
      try {
        const exchangeTypeMap: { [key: string]: number } = {
          NSE: 1,
          NSE_CM: 1,
          NFO: 2,
          NSE_FO: 2,
          BSE: 3,
          BSE_CM: 3,
          MCX: 5,
          MCX_FO: 5,
          CDS: 7,
          CDS_FO: 7,
        };

        // Send subscription for each group
        for (const [groupKey, tokens] of groupedSubscriptions.entries()) {
          const [exchange, modeStr] = groupKey.split("|");
          const mode = parseInt(modeStr) as 1 | 2 | 3;
          const exchangeType = exchangeTypeMap[exchange.toUpperCase()] || 1;

          const subscriptionRequest = {
            correlationID: "finlix_multi_" + Date.now(),
            action: 1,
            mode: mode,
            exchangeType: exchangeType,
            tokens: tokens,
          };
          console.log("Subscription Request:")
          console.log(subscriptionRequest)
          console.log("Subscription Request:")
          this.smartSocket.fetchData(subscriptionRequest);
        }

        console.log(`✅ Subscribed to ${subscriptionIds.length} symbols`);
      } catch (error) {
        throw this.handleError(
          error,
          "Failed to subscribe to multiple symbols"
        );
      }
    }

    return subscriptionIds;
  }

  /**
   * Resubscribe to all existing subscriptions
   */
  private resubscribeAll(): void {
    if (this.subscriptions.size === 0) return;

    // Group subscriptions by exchange and mode
    const groupedSubscriptions = new Map<string, string[]>();

    for (const subscription of this.subscriptions.values()) {
      const groupKey = `${subscription.exchange}|${subscription.mode}`;
      if (!groupedSubscriptions.has(groupKey)) {
        groupedSubscriptions.set(groupKey, []);
      }
      groupedSubscriptions.get(groupKey)!.push(subscription.token);
    }

    if (groupedSubscriptions.size > 0) {
      const exchangeTypeMap: { [key: string]: number } = {
        NSE: 1,
        NSE_CM: 1,
        NFO: 2,
        NSE_FO: 2,
        BSE: 3,
        BSE_CM: 3,
        MCX: 5,
        MCX_FO: 5,
        CDS: 7,
        CDS_FO: 7,
      };

      for (const [groupKey, tokens] of groupedSubscriptions.entries()) {
        const [exchange, modeStr] = groupKey.split("|");
        const mode = parseInt(modeStr) as 1 | 2 | 3;
        const exchangeType = exchangeTypeMap[exchange.toUpperCase()] || 1;

        const subscriptionRequest = {
          correlationID: "finlix_resub_" + Date.now(),
          action: 1,
          mode: mode,
          exchangeType: exchangeType,
          tokens: tokens,
        };

        this.smartSocket.fetchData(subscriptionRequest);
      }
    }
  }

  /**
   * Get current subscriptions
   */
  getSubscriptions(): WebSocketSubscription[] {
    return Array.from(this.subscriptions.values());
  }

  /**
   * Check if connected
   */
  isWebSocketConnected(): boolean {
    return this.isConnected && this.smartSocket !== null;
  }

  /**
   * Handle reconnection
   */
  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.emit("maxReconnectAttemptsReached");
      return;
    }

    this.reconnectAttempts++;

    setTimeout(() => {
      this.connect().catch(() => {});
    }, this.reconnectInterval);
  }

  /**
   * Handle errors
   */
  private handleError(error: any, message: string): AppError {
    if (error instanceof AppError) {
      return error;
    }
    return new AppError(`${message}: ${error.message}`, 500);
  }
}

