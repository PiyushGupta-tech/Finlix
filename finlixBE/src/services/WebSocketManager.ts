import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MarketDataService } from "./MarketDataService";
import { AngelOneTokens } from "./AngelOneWebSocketService";
import { User } from "../models";
import { AppError } from "../middleware/errorHandler";
import { config } from "../config";
import { tradingService } from "./TradingService";
import { SubscriptionManager } from "./SubscriptionManager";

export interface UserSocketConnection {
  userId: string;
  socket: Socket;
  subscriptions: Set<string>; // token|exchange|mode format (e.g., "26000|NSE|3")
  isAuthenticated: boolean;
  lastActivity: Date;
}

// Re-export MarketDataUpdate for compatibility
export type { MarketDataUpdate } from "./AngelOneWebSocketService";

export class WebSocketManager {
  private io: SocketIOServer;
  private userConnections: Map<string, UserSocketConnection> = new Map();
  private subscriptionManager: SubscriptionManager;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private dbQueryInterval: NodeJS.Timeout | null = null;
  private readonly isProduction = process.env.NODE_ENV === "production";

  constructor(httpServer: HttpServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.CORS_ORIGIN || "*",
        methods: ["GET", "POST"],
        credentials: true,
      },
      path: "/socket.io",
      // CRITICAL: Configure transports to prefer WebSocket and limit polling
      // This prevents CPU exhaustion from excessive HTTP polling requests
      transports: ["websocket", "polling"], // Allow both but prefer websocket
      allowEIO3: true, // Backward compatibility
      // Connection timeout
      connectTimeout: 45000, // 45 seconds
      // Ping/pong settings for connection health
      pingTimeout: 20000, // 20 seconds
      pingInterval: 25000, // 25 seconds
      // Upgrade timeout - how long to wait for upgrade from polling to websocket
      upgradeTimeout: 10000, // 10 seconds
      // Maximum HTTP buffer size (prevent memory issues)
      maxHttpBufferSize: 1e6, // 1MB
      // Allow only one connection per user
      allowRequest: (req, callback) => {
        // Allow all connections - authentication happens in middleware
        callback(null, true);
      },
    });

    if (!this.isProduction) {
      console.log("🔌 WebSocket Manager initialized with configuration:", {
        transports: ["websocket", "polling"],
        path: "/socket.io",
        pingTimeout: "20s",
        pingInterval: "25s",
        upgradeTimeout: "10s",
        note: "WebSocket transport preferred, polling as fallback only",
      });
    }

    this.subscriptionManager = new SubscriptionManager(this.io);

    // Setup authentication middleware first (runs before connection handlers)
    this.setupAuthenticationMiddleware();

    this.setupSocketHandlers();
    this.startCleanupInterval();
    
    // Initialize watch entry subscriptions on startup (async, don't block)
    this.subscriptionManager.initializeWatchEntrySubscriptions().catch((error) => {
      console.error('❌ Failed to initialize watch entry subscriptions on startup:', error);
    });
  }

  /**
   * Setup Socket.IO authentication middleware
   */
  private setupAuthenticationMiddleware(): void {
    this.io.use(async (socket: Socket, next) => {
      function extractToken(cookieString: string) {
}
      try {
        // Extract token from handshake auth or query
        const token =
          socket.handshake.auth?.token ||
          socket.handshake.query?.token ||
          socket.handshake.headers?.cookie?.split(";")[0].split("token=")[1];
        if (!token || typeof token !== "string") {
          if (!this.isProduction) {
            console.log(
              `⚠️ Socket ${socket.id} connected without authentication token`
            );
          }
          // Allow connection but mark as unauthenticated
          (socket as any).userId = null;
          return next();
        }

        // Verify JWT token
        const decoded = jwt.verify(token, config.jwt.secret) as {
          id: string;
          email: string;
          role: string;
        };

        // Get user from database
        const user = await User.findById(decoded.id).select("-password");
        if (!user || !user.isActive) {
          if (!this.isProduction) {
            console.log(`❌ Invalid user for socket ${socket.id}`);
          }
          (socket as any).userId = null;
          return next();
        }

        // Store userId on socket for later use
        (socket as any).userId = user._id?.toString() || decoded.id;
        (socket as any).user = user;

        if (!this.isProduction) {
          console.log(
            `✅ Socket ${socket.id} authenticated for user: ${
              (socket as any).userId
            }`
          );
        }
        next();
      } catch (error: any) {
        if (!this.isProduction) {
          console.log(
            `❌ Socket authentication error for ${socket.id}:`,
            error.message
          );
        }
        // Allow connection but mark as unauthenticated
        (socket as any).userId = null;
        next();
      }
    });
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupSocketHandlers(): void {
    this.io.on("connection", (socket: Socket) => {
      console.log(`🔌 NEW SOCKET CONNECTION: ${socket.id}`);
      const jwtUserId = (socket as any).userId;
      console.log(`📋 Socket ${socket.id} - JWT UserId: ${jwtUserId || 'none'}`);

      // Authentication handler - Accepts userId from event data or uses JWT-authenticated userId
      socket.on(
        "authenticate",
        async (data: { userId?: string; tokens?: AngelOneTokens }) => {
          console.log(`🔐 AUTHENTICATE EVENT RECEIVED:`, {
            socketId: socket.id,
            providedUserId: data.userId,
            jwtUserId: jwtUserId,
            hasTokens: !!data.tokens,
          });

          try {
            // Use userId from event data if provided, otherwise fall back to JWT-authenticated userId
            const userId = data.userId || jwtUserId;

            if (!userId) {
              console.error(`❌ No userId available for socket ${socket.id}`);
              throw new AppError(
                "User not authenticated. Please provide userId in authenticate event or connect with JWT token in handshake auth.",
                401
              );
            }
            // Store userId on socket for future reference
            (socket as any).userId = userId;

            console.log(`✅ Authenticating socket ${socket.id} for user ${userId}`);
            // Automatically fetch tokens from database using userId
            // Only use provided tokens if explicitly passed (override)
            await this.handleAuthentication(socket, userId, data.tokens);
            console.log(`✅ Authentication successful for socket ${socket.id}, user ${userId}`);
          } catch (error: any) {
            console.error(`❌ Authentication error for socket ${socket.id}:`, error.message);
            socket.emit("error", {
              message: "Authentication failed",
              error: error.message,
            });
          }
        }
      );

      // Auto-authenticate if user is already authenticated via JWT (no need to call authenticate event)
      if (jwtUserId) {
        console.log(`🔐 Auto-authenticating socket ${socket.id} for user ${jwtUserId}`);
        this.handleAuthentication(socket, jwtUserId).catch((error: any) => {
          console.error(`❌ Auto-authentication failed:`, error.message);
          socket.emit("error", {
            message: "Failed to initialize connection",
            error: error.message,
          });
        });
      } else {
        console.log(`⚠️ Socket ${socket.id} connected without JWT authentication - user must call authenticate event`);
      }

      // Subscribe to market data (token-based)
      socket.on(
        "subscribe",
        async (data: {
          token: string;
          exchange?: string;
          mode?: 1 | 2 | 3;
        }) => {
          console.log(`🔔 SUBSCRIBE EVENT RECEIVED:`, {
            socketId: socket.id,
            userId: (socket as any).userId,
            token: data.token,
            exchange: data.exchange || "NSE",
            mode: data.mode || 3,
            hasTokens: !!(socket as any).angelOneTokens,
          });
          
          try {
            // Validate token
            if (
              !data.token ||
              data.token === "undefined" ||
              data.token === "null"
            ) {
              console.error(`❌ Invalid token in subscribe event:`, data.token);
              socket.emit("subscription_error", { message: "Invalid token" });
              return;
            }

            await this.handleSubscription(
              socket,
              data.token,
              data.exchange || "NSE",
              data.mode || 3
            );
            
            console.log(`✅ SUBSCRIBE HANDLED SUCCESSFULLY for token: ${data.token}`);
          } catch (error: any) {
            console.error(`❌ SUBSCRIBE ERROR:`, {
              error: error.message,
              stack: error.stack,
              socketId: socket.id,
              userId: (socket as any).userId,
            });
            socket.emit("subscription_error", {
              message: "Subscription failed",
              error: error.message,
            });
          }
        }
      );

      // Unsubscribe from market data
      socket.on(
        "unsubscribe",
        async (data: {
          token: string;
          exchange?: string;
          mode?: 1 | 2 | 3;
        }) => {
          try {
            await this.handleUnsubscription(
              socket,
              data.token,
              data.exchange || "NSE",
              data.mode || 3
            );
          } catch (error: any) {
            socket.emit("unsubscription_error", {
              message: "Unsubscription failed",
              error: error.message,
            });
          }
        }
      );

      // Subscribe to multiple symbols (token-based)
      socket.on(
        "subscribe_multiple",
        async (data: {
          tokens: Array<{ token: string; exchange?: string; mode?: 1 | 2 | 3 }>;
        }) => {
          try {
            // Filter out invalid tokens
            const validTokens = data.tokens.filter(
              (t) => t.token && t.token !== "undefined" && t.token !== "null"
            );

            if (validTokens.length === 0) {
              socket.emit("subscription_error", {
                message: "No valid tokens provided",
              });
              return;
            }

            await this.handleMultipleSubscription(socket, validTokens);
          } catch (error: any) {
            socket.emit("subscription_error", {
              message: "Multiple subscription failed",
              error: error.message,
            });
          }
        }
      );


      // Get market status
      socket.on("get_market_status", async () => {
        try {
          await this.handleGetMarketStatus(socket);
        } catch (error: any) {
          socket.emit("error", {
            message: "Get market status failed",
            error: error.message,
          });
        }
      });

      // Disconnect handler
      socket.on("disconnect", () => {
        this.handleDisconnection(socket);
      });
    });
  }

  /**
   * Handle user authentication
   * Automatically fetches tokens from database if not provided
   * NO LONGER creates AngelOne connection - SubscriptionManager handles it lazily
   */
  private async handleAuthentication(
    socket: Socket,
    userId: string,
    tokens?: AngelOneTokens
  ): Promise<void> {
    try {
      let tokensToUse: AngelOneTokens | null = null;

      // If tokens are provided, use them; otherwise fetch from database
      if (tokens) {
        if (!tokens.accessToken || !tokens.refreshToken || !tokens.feedToken) {
          throw new AppError(
            "All three tokens (accessToken, refreshToken, feedToken) are required",
            400
          );
        }
        tokensToUse = tokens;
      } else {
        // Fetch tokens from database
        const user = await User.findById(userId).select('smartAPIKey angelOneClientID');
        if (user && user.smartAPIKey && user.angelOneClientID) {
          // Note: We need accessToken, refreshToken, and feedToken
          // These are typically stored separately or need to be refreshed
          // For now, we'll check if they exist in the user model
          // If not, the frontend should provide them via the authenticate event
          if (!this.isProduction) {
            console.log(`ℹ️ User ${userId} has smartAPIKey and angelOneClientID, but accessToken/refreshToken/feedToken need to be provided via authenticate event`);
          }
        }
      }

      // Store user connection (NO AngelOne connection created here - lazy connection)
      const userConnection: UserSocketConnection = {
        userId,
        socket,
        subscriptions: new Set(),
        isAuthenticated: true,
        lastActivity: new Date(),
      };

      // Store tokens on socket for SubscriptionManager to use
      if (tokensToUse) {
        (socket as any).angelOneTokens = tokensToUse;
      }

      this.userConnections.set(userId, userConnection);

      socket.emit("authenticated", {
        success: true,
        message: "Authentication successful",
        angelOneConnected: tokensToUse !== null,
        hasTokens: tokensToUse !== null,
      });
    } catch (error) {
      throw this.handleError(error, "Authentication failed");
    }
  }

  /**
   * Handle market data subscription (token-based)
   * Uses SubscriptionManager for efficient subscription handling
   */
  private async handleSubscription(
    socket: Socket,
    token: string,
    exchange: string,
    mode: 1 | 2 | 3 = 3
  ): Promise<void> {
    console.log(`🔍 handleSubscription called:`, {
      socketId: socket.id,
      token,
      exchange,
      mode,
    });
    
    const userConnection = this.getUserConnection(socket);
    if (!userConnection) {
      console.error(`❌ User connection not found for socket ${socket.id}`);
      throw new AppError("User not authenticated", 401);
    }

    console.log(`✅ User connection found: userId=${userConnection.userId}`);

    const subscriptionKey = `${token}|${exchange}|${mode}`;
    console.log(`🔑 Subscription key: ${subscriptionKey}`);

    // Check if already subscribed (deduplication)
    if (userConnection.subscriptions.has(subscriptionKey)) {
      console.log(`ℹ️ Already subscribed to ${subscriptionKey}`);
      socket.emit("subscribed", {
        token,
        exchange,
        mode,
        alreadySubscribed: true,
      });
      return;
    }

    // Get tokens from socket
    const tokens: AngelOneTokens | undefined = (socket as any).angelOneTokens;

    console.log(`🔑 Token check:`, {
      hasTokens: !!tokens,
      hasAccessToken: !!tokens?.accessToken,
      hasRefreshToken: !!tokens?.refreshToken,
      hasFeedToken: !!tokens?.feedToken,
      hasClientCode: !!tokens?.clientCode,
    });

    if (!tokens) {
      console.error(`❌ AngelOne tokens not available for socket ${socket.id}`);
      throw new AppError(
        "AngelOne tokens not available. Please authenticate first.",
        401
      );
    }

    try {
      console.log(`📞 Calling SubscriptionManager.subscribe for ${subscriptionKey}`);
      // Use SubscriptionManager (handles lazy connection, deduplication, Socket.IO rooms)
      await this.subscriptionManager.subscribe(
        userConnection.userId,
        socket,
        tokens,
        subscriptionKey,
        token,
        exchange,
        mode
      );

      console.log(`✅ SubscriptionManager.subscribe completed for ${subscriptionKey}`);

      // Track subscription locally
      userConnection.subscriptions.add(subscriptionKey);
      userConnection.lastActivity = new Date();

      socket.emit("subscribed", { token, exchange, mode });

      console.log(`✅ Subscribed to ${subscriptionKey} and emitted 'subscribed' event`);
    } catch (error: any) {
      // Check if it's a 401 authentication error
      const is401Error =
        error?.message?.includes("401") ||
        error?.statusCode === 401 ||
        error?.code === 401 ||
        error?.message?.includes("authentication failed") ||
        error?.message?.includes("Authentication failed");

      if (is401Error) {
        // Emit authentication error to frontend (don't throw - let frontend handle it)
        socket.emit("angelone_authentication_failed", {
          type: "authentication_failed",
          statusCode: 401,
          message: "Authentication failed - invalid or expired tokens",
          error: error.message || "401 Unauthorized",
        });
        
        // Broadcast to all clients to delete cookies
        this.broadcast("angelone_token_expired", {
          message: "Angel One tokens have expired. Please re-authenticate.",
          action: "clear_cookies",
          cookies: ["authToken", "refreshToken"]
        });
        
        return; // Don't throw - frontend will handle
      }

      // For other errors, emit to frontend
      socket.emit("subscription_error", {
        message: "Subscription failed",
        error: error.message,
      });
      // Don't throw - let frontend handle the error
    }
  }

  /**
   * Handle market data unsubscription
   */
  private async handleUnsubscription(
    socket: Socket,
    token: string,
    exchange: string,
    mode: 1 | 2 | 3 = 3
  ): Promise<void> {
    const userConnection = this.getUserConnection(socket);
    if (!userConnection) {
      throw new AppError("User not authenticated", 401);
    }

    const subscriptionKey = `${token}|${exchange}|${mode}`;

    if (!userConnection.subscriptions.has(subscriptionKey)) {
      socket.emit("unsubscribed", {
        token,
        exchange,
        mode,
        notSubscribed: true,
      });
      return;
    }

    try {
      // Use SubscriptionManager
      await this.subscriptionManager.unsubscribe(
        userConnection.userId,
        subscriptionKey
      );

      // Remove from local tracking
      userConnection.subscriptions.delete(subscriptionKey);
      userConnection.lastActivity = new Date();

      socket.emit("unsubscribed", { token, exchange, mode });
    } catch (error) {
      throw this.handleError(error, "Unsubscription failed");
    }
  }

  /**
   * Handle multiple symbol subscription (token-based)
   */
  private async handleMultipleSubscription(
    socket: Socket,
    tokens: Array<{ token: string; exchange?: string; mode?: 1 | 2 | 3 }>
  ): Promise<void> {
    const userConnection = this.getUserConnection(socket);
    if (!userConnection) {
      throw new AppError("User not authenticated", 401);
    }

    // Get tokens from socket
    const angelOneTokens: AngelOneTokens | undefined = (socket as any)
      .angelOneTokens;
      console.log(angelOneTokens)
    if (!angelOneTokens) {
      throw new AppError(
        "AngelOne tokens not available. Please authenticate first.",
        401
      );
    }

    try {
      // Subscribe to each token using SubscriptionManager
      const subscriptionKeys: string[] = [];
      let has401Error = false;

      for (const tokenData of tokens) {
        const subscriptionKey = `${tokenData.token}|${
          tokenData.exchange || "NSE"
        }|${tokenData.mode || 3}`;

        // Skip if already subscribed
        if (userConnection.subscriptions.has(subscriptionKey)) {
          continue;
        }

        try {
          await this.subscriptionManager.subscribe(
            userConnection.userId,
            socket,
            angelOneTokens,
            subscriptionKey,
            tokenData.token,
            tokenData.exchange || "NSE",
            tokenData.mode || 3
          );

          userConnection.subscriptions.add(subscriptionKey);
          subscriptionKeys.push(subscriptionKey);
        } catch (subError: any) {
          // Check if it's a 401 error
          const is401Error =
            subError?.message?.includes("401") ||
            subError?.statusCode === 401 ||
            subError?.code === 401 ||
            subError?.message?.includes("authentication failed") ||
            subError?.message?.includes("Authentication failed");

          if (is401Error) {
            has401Error = true;
            // Emit authentication error to frontend
            socket.emit("angelone_authentication_failed", {
              type: "authentication_failed",
              statusCode: 401,
              message: "Authentication failed - invalid or expired tokens",
              error: subError.message || "401 Unauthorized",
            });
            
            // Broadcast to all clients to delete cookies
            this.broadcast("angelone_token_expired", {
              message: "Angel One tokens have expired. Please re-authenticate.",
              action: "clear_cookies",
              cookies: ["authToken", "refreshToken"]
            });
            
            break; // Stop trying other subscriptions
          }
          // For other errors, continue with other subscriptions
        }
      }

      userConnection.lastActivity = new Date();

      if (has401Error) {
        // Don't emit subscribed_multiple if there was a 401 error
        return;
      }

      socket.emit("subscribed_multiple", { tokens });

      if (!this.isProduction) {
        console.log(`✅ Subscribed to ${subscriptionKeys.length} tokens`);
      }
    } catch (error: any) {
      // Check if it's a 401 error
      const is401Error =
        error?.message?.includes("401") ||
        error?.statusCode === 401 ||
        error?.code === 401 ||
        error?.message?.includes("authentication failed") ||
        error?.message?.includes("Authentication failed");

      if (is401Error) {
        socket.emit("angelone_authentication_failed", {
          type: "authentication_failed",
          statusCode: 401,
          message: "Authentication failed - invalid or expired tokens",
          error: error.message || "401 Unauthorized",
        });
        
        // Broadcast to all clients to delete cookies
        this.broadcast("angelone_token_expired", {
          message: "Angel One tokens have expired. Please re-authenticate.",
          action: "clear_cookies",
          cookies: ["authToken", "refreshToken"]
        });
        
        return; // Don't throw - frontend will handle
      }

      // For other errors, emit to frontend
      socket.emit("subscription_error", {
        message: "Multiple subscription failed",
        error: error.message,
      });
      // Don't throw - let frontend handle the error
    }
  }

  /**
   * Handle get market data request
   */


  /**
   * Handle get market status request
   */
  private async handleGetMarketStatus(socket: Socket): Promise<void> {
    const userConnection = this.getUserConnection(socket);
    if (!userConnection) {
      throw new AppError("User not authenticated", 401);
    }

    try {
      // Note: Market status API integration is not configured
      socket.emit("market_status", {
        message: "Market status API integration is not configured",
      });

      userConnection.lastActivity = new Date();
    } catch (error) {
      throw this.handleError(error, "Get market status failed");
    }
  }

  /**
   * CRITICAL FIX: Database query throttling
   * Process pending orders every 5 seconds (NOT every tick!)
   * This was causing the server to hang
   */
 
  /**
   * Handle user disconnection
   */
  private handleDisconnection(socket: Socket): void {
    const userConnection = this.getUserConnection(socket);
    if (userConnection) {
      // Cleanup using SubscriptionManager
      this.subscriptionManager.cleanupUser(userConnection.userId);

      // Clean up local subscriptions
      userConnection.subscriptions.clear();
      this.userConnections.delete(userConnection.userId);
    }
  }

  /**
   * Get user connection by socket
   */
  private getUserConnection(socket: Socket): UserSocketConnection | undefined {
    for (const connection of this.userConnections.values()) {
      if (connection.socket === socket) {
        return connection;
      }
    }
    return undefined;
  }

  /**
   * Start cleanup interval for inactive connections
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      const now = new Date();
      const inactiveThreshold = 30 * 60 * 1000; // 30 minutes

      for (const [userId, connection] of this.userConnections.entries()) {
        if (
          now.getTime() - connection.lastActivity.getTime() >
          inactiveThreshold
        ) {
          // Cleanup using SubscriptionManager
          this.subscriptionManager.cleanupUser(userId);

          connection.subscriptions.clear();
          connection.socket.disconnect();
          this.userConnections.delete(userId);
        }
      }
    }, 5 * 60 * 1000); // Check every 5 minutes
  }

  /**
   * Get connection statistics
   */
  getConnectionStats(): {
    totalConnections: number;
    authenticatedConnections: number;
    totalSubscriptions: number;
    subscriptionManagerStats: ReturnType<SubscriptionManager["getStats"]>;
  } {
    let totalSubscriptions = 0;
    let authenticatedConnections = 0;

    for (const connection of this.userConnections.values()) {
      if (connection.isAuthenticated) {
        authenticatedConnections++;
        totalSubscriptions += connection.subscriptions.size;
      }
    }

    return {
      totalConnections: this.userConnections.size,
      authenticatedConnections,
      totalSubscriptions,
      subscriptionManagerStats: this.subscriptionManager.getStats(),
    };
  }

  /**
   * Broadcast message to all connected users
   */
  broadcast(event: string, data: any): void {
    this.io.emit(event, data);
  }

  /**
   * Send message to specific user
   */
  sendToUser(userId: string, event: string, data: any): void {
    const userConnection = this.userConnections.get(userId);
    if (userConnection) {
      userConnection.socket.emit(event, data);
    }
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

  /**
   * Get subscription manager instance (for external access)
   */
  getSubscriptionManager(): SubscriptionManager {
    return this.subscriptionManager;
  }

  /**
   * Subscribe to a watch entry automatically
   * Called when a watch entry is created with tokens
   */
  async subscribeWatchEntry(entry: {
    id: string;
    userId: string;
    token: string;
    authToken?: string;
    refreshToken?: string;
    clientCode?: string;
    feedToken?: string;
    marketType: 'Equity' | 'Options' | 'Futures';
  }): Promise<void> {
    // Get user's socket connection if available
    const userConnection = this.userConnections.get(entry.userId);
    if (!userConnection || !userConnection.socket) {
      // User not connected yet, will be handled when they connect
      if (!this.isProduction) {
        console.log(`⚠️ User ${entry.userId} not connected, watch entry ${entry.id} will be subscribed when user connects`);
      }
      return;
    }

    // Subscribe using SubscriptionManager
    await this.subscriptionManager.subscribeWatchEntry(entry);
  }

  /**
   * Cleanup on shutdown
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    if (this.dbQueryInterval) {
      clearInterval(this.dbQueryInterval);
    }
    this.subscriptionManager.destroy();
  }
}
