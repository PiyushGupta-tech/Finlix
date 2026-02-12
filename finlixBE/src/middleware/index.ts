export { errorHandler, AppError } from './errorHandler';
export { notFound } from './notFound';
export { logger } from './logger';
export { rateLimiter } from './rateLimiter';
export { securityMiddleware } from './security';
export { authenticate, authorize, optionalAuth } from './auth';
export { validate, validateBody, validateQuery, validateParams, validateMultiple, validateObjectId, validatePagination, validateSearch } from './joiValidation';
export { decryptLoginCredentials } from './decryptLogin';
export { decryptPassword } from './decryptPassword';

// Import for aliases
import { authenticate } from './auth';
import { validate } from './joiValidation';

// Alias for backward compatibility
export const auth = authenticate;
export const joiValidation = validate;
