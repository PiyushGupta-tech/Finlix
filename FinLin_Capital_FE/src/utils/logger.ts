/**
 * Production-safe logging utility
 * - Errors and warnings are always logged (even in production)
 * - Debug/info/log messages are only logged in development
 */

// Check environment - works in both server and client
const getIsProduction = () => {
  if (typeof window !== 'undefined') {
    // Client-side: check NEXT_PUBLIC_NODE_ENV or infer from NODE_ENV
    return (
      process.env.NEXT_PUBLIC_NODE_ENV === 'production' ||
      process.env.NODE_ENV === 'production'
    );
  }
  // Server-side: use NODE_ENV
  return process.env.NODE_ENV === 'production';
};

const isProduction = getIsProduction();
const isDevelopment = !isProduction;

export const logger = {
  // Debug logs - only in development
  log: (...args: unknown[]) => {
    if (isDevelopment) {
      console.log(...args);
    }
  },
  
  // Errors - always logged (critical for production debugging)
  error: (...args: unknown[]) => {
    console.error(...args);
  },
  
  // Warnings - always logged (important for production monitoring)
  warn: (...args: unknown[]) => {
    console.warn(...args);
  },
  
  // Info - only in development
  info: (...args: unknown[]) => {
    if (isDevelopment) {
      console.info(...args);
    }
  },
  
  // Debug - only in development
  debug: (...args: unknown[]) => {
    if (isDevelopment) {
      console.debug(...args);
    }
  },
};

// Export individual functions for convenience
export const { log, error, warn, info, debug } = logger;


