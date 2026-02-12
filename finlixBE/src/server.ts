import express from 'express';
import { createServer } from 'http';
import compression from 'compression';
import { config } from './config';
import { connectDatabase } from './config/database';
import { securityMiddleware, logger, errorHandler, notFound } from './middleware';
import { WebSocketManager } from './services/WebSocketManager';
import routes from './routes';
import { scheduleDailyDrawdownReset, stopDailyDrawdownReset } from './jobs/dailyDrawdownReset';
import { scheduleMarketCloseLiquidation, stopMarketCloseLiquidation } from './jobs/marketCloseLiquidation';

class Server {
  private app: express.Application;
  private server: any;
  private port: number;
  private wsManager: WebSocketManager | null = null;

  constructor() {
    this.app = express();
    this.port = config.port;
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(securityMiddleware);

    // Compression middleware
    this.app.use(compression());

    // Logging middleware
    this.app.use(logger);

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Request ID middleware
    this.app.use((req, res, next) => {
      req.headers['x-request-id'] = req.headers['x-request-id'] || 
        Math.random().toString(36).substring(2, 15);
      next();
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use('/api/v1', routes);

    // Root route
    this.app.get('/', (req, res) => {
      res.json({
        success: true,
        message: 'Welcome to Finlix API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
      });
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFound);

    // Global error handler
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Connect to database
      await connectDatabase();

      // Drop old tradeId index if it exists (leftover from previous schema)
      try {
        const { StockToWatchForLimit } = await import('./models/StockToWatchForLimit');
        await StockToWatchForLimit.collection.dropIndex('tradeId_1').catch((error: any) => {
          if (error.code !== 27 && error.codeName !== 'IndexNotFound') {
            console.warn('⚠️ Could not drop tradeId_1 index:', error.message);
          } else {
            console.log('ℹ️ tradeId_1 index does not exist (already removed or never created)');
          }
        });
        console.log('✅ Attempted to drop old tradeId_1 index');
      } catch (error) {
        console.warn('⚠️ Could not access StockToWatchForLimit collection to drop index:', error);
      }

      // Create HTTP server
      this.server = createServer(this.app);

      // Initialize WebSocket Manager
      this.wsManager = new WebSocketManager(this.server);

      // Setup global error handlers AFTER wsManager is initialized
      // This allows error handlers to broadcast events to connected clients
      this.setupGlobalErrorHandlers();

      await scheduleDailyDrawdownReset();
      await scheduleMarketCloseLiquidation();

      // Start server
      this.server.listen(this.port, () => {
        console.log(`🚀 Server running on port ${this.port}`);
        console.log(`📊 Environment: ${config.nodeEnv}`);
        console.log(`🌐 API URL: http://localhost:${this.port}/api/v1`);
        console.log(`🔌 WebSocket URL: ws://localhost:${this.port}/socket.io`);
      });

      // Graceful shutdown
      this.setupGracefulShutdown();
    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  /**
   * Setup global error handlers to catch unhandled errors and prevent crashes
   * This is especially important for catching errors from third-party SDKs
   */
  private setupGlobalErrorHandlers(): void {
    // Catch unhandled promise rejections (like from SDK errors)
    process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
      // Check if it's a 401 error from AngelOne SDK
      const errorMessage = reason?.message || String(reason) || '';
      const is401Error = 
        errorMessage.includes('401') || 
        errorMessage.includes('Unexpected server response: 401') ||
        reason?.statusCode === 401 ||
        reason?.code === 401;

      if (is401Error) {
        // Log but don't crash - this is expected when tokens are invalid
        console.error('⚠️ Uncaught 401 error from AngelOne (tokens may be expired): Unexpected server response: 401');
        
        // Notify all connected WebSocket clients to delete cookies
        if (this.wsManager) {
          this.wsManager.broadcast('angelone_token_expired', {
            message: 'Angel One tokens have expired. Please re-authenticate.',
            action: 'clear_cookies',
            cookies: ['authToken', 'refreshToken']
          });
        }
        
        // Don't exit - let the error handlers in services deal with it
        return;
      }

      // For other unhandled rejections, log but don't crash in production
      console.error('⚠️ Unhandled Promise Rejection:', reason);
      if (config.nodeEnv === 'development') {
        console.error('Promise:', promise);
      }
    });

    // Catch uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      // Check if it's a 401 error from AngelOne SDK
      const errorMessage = error.message || String(error);
      const is401Error = 
        errorMessage.includes('401') || 
        errorMessage.includes('Unexpected server response: 401');

      if (is401Error) {
        // Log but don't crash - this is expected when tokens are invalid
        console.error('⚠️ Uncaught 401 error from AngelOne (tokens may be expired): Unexpected server response: 401');
        
        // Notify all connected WebSocket clients to delete cookies
        if (this.wsManager) {
          this.wsManager.broadcast('angelone_token_expired', {
            message: 'Angel One tokens have expired. Please re-authenticate.',
            action: 'clear_cookies',
            cookies: ['authToken', 'refreshToken']
          });
        }
        
        // Don't exit - let the error handlers in services deal with it
        return;
      }

      // For other uncaught exceptions, log and exit (these are serious)
      console.error('❌ Uncaught Exception:', error);
      console.error('Stack:', error.stack);
      
      // In production, we might want to exit, but in development, let it continue
      if (config.nodeEnv === 'production') {
        process.exit(1);
      }
    });
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
      
      try {
        // Close WebSocket connections
        if (this.wsManager) {
          console.log('🔌 Closing WebSocket connections...');
          // WebSocket cleanup would be handled by the manager
        }

        stopDailyDrawdownReset();
        stopMarketCloseLiquidation();

        // Close HTTP server
        if (this.server) {
          this.server.close(() => {
            console.log('🌐 HTTP server closed');
          });
        }

        // Close database connection
        const { disconnectDatabase } = await import('./config/database');
        await disconnectDatabase();
        
        console.log('✅ Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

// Start the server
const server = new Server();
server.start().catch((error) => {
  console.error('❌ Server startup failed:', error);
  process.exit(1);
});
