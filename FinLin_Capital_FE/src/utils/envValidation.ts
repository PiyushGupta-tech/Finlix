/**
 * Environment variable validation for production
 * Ensures all required environment variables are set
 */

import { logger } from './logger';

const requiredEnvVars = [
  'NEXT_PUBLIC_BACKEND_URL',
  'NEXT_PUBLIC_ANGEL_ONE_API_KEY',
  'NEXT_PUBLIC_LOGIN_ENCRYPTION_KEY',
];

const optionalEnvVars: string[] = [
  // Add optional environment variables here
];

// Check if we're in production mode
const isProduction = () => {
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

export function validateEnvironmentVariables() {
  const missingVars: string[] = [];
  const warnings: string[] = [];

  // Check required variables
  requiredEnvVars.forEach((varName) => {
    if (!process.env[varName]) {
      missingVars.push(varName);
    }
  });

  // Check optional variables (just warnings)
  optionalEnvVars.forEach((varName) => {
    if (!process.env[varName]) {
      warnings.push(varName);
    }
  });

  const production = isProduction();

  // In production, fail fast if required vars are missing
  if (production && missingVars.length > 0) {
    logger.error('❌ Missing required environment variables:');
    missingVars.forEach((varName) => {
      logger.error(`   - ${varName}`);
    });
    throw new Error('Missing required environment variables. Application cannot start.');
  }

  // In development, just warn
  if (!production) {
    if (missingVars.length > 0) {
      logger.warn('⚠️  Missing required environment variables (development mode):');
      missingVars.forEach((varName) => {
        logger.warn(`   - ${varName}`);
      });
    }

    if (warnings.length > 0) {
      logger.warn('⚠️  Missing optional environment variables:');
      warnings.forEach((varName) => {
        logger.warn(`   - ${varName}`);
      });
    }
  }

  return {
    isValid: missingVars.length === 0,
    missingVars,
    warnings,
  };
}

// Validate on module load (only in browser)
if (typeof window !== 'undefined') {
  validateEnvironmentVariables();
}

