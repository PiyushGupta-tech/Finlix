/**
 * Password decryption middleware
 * Decrypts password field sent from frontend (for admin password change)
 */

import { Request, Response, NextFunction } from 'express';
import { decryptLoginCredential } from '../utils/loginDecryption';

/**
 * Middleware to decrypt password field before validation
 * If encryption is enabled and data looks encrypted, it will decrypt
 * Otherwise, it passes the data through unchanged
 */
export const decryptPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { newPassword } = req.body;

    if (!newPassword) {
      // No password provided, let validation handle it
      return next();
    }

    // Attempt to decrypt
    try {
      const decryptedPassword = await decryptLoginCredential(newPassword);
      
      // Replace body with decrypted password
      req.body = {
        ...req.body,
        newPassword: decryptedPassword,
      };
    } catch (decryptError) {
      // If decryption fails, assume plain text and continue
      // Password will be used as-is
    }

    next();
  } catch (error) {
    console.error("❌ Error in password decryption middleware:", error);
    // Don't block the request, let it continue
    next();
  }
};

