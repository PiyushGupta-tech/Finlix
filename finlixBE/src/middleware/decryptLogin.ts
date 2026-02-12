/**
 * Login decryption middleware
 * Decrypts login credentials BEFORE Joi validation runs
 */

import { Request, Response, NextFunction } from 'express';
import { decryptLoginPayload } from '../utils/loginDecryption';

/**
 * Middleware to decrypt login credentials before validation
 * If encryption is enabled and data looks encrypted, it will decrypt
 * Otherwise, it passes the data through unchanged
 */
export const decryptLoginCredentials = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      // No credentials provided, let validation handle it
      return next();
    }

    // Attempt to decrypt
    try {
      const decrypted = await decryptLoginPayload(email, password);
      
      // Replace body with decrypted credentials
      req.body = {
        ...req.body,
        email: decrypted.email,
        password: decrypted.password,
      };
    } catch (decryptError) {
      // If decryption fails, assume plain text and continue
      // Credentials will be used as-is
    }

    next();
  } catch (error) {
    console.error("❌ Error in decryption middleware:", error);
    // Don't block the request, let it continue
    next();
  }
};













