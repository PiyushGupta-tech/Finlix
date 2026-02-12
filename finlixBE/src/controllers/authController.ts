import { Request, Response, NextFunction } from "express";
import { User } from "../models";
import { JWTUtils } from "../utils/jwt";
import { ResponseHandler } from "../utils/response";
import { AppError } from "../middleware/errorHandler";
import { CustomRequest } from "../types";

export class AuthController {
  /**
   * Register a new user
   */
  public static async register(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        firstName,
        lastName,
        email,
        phoneNumber,
        dob,
        userName,
        password,
        role,
        termsAccepted,
        referralCode,
      } = req.body;

      // Validate terms acceptance
      if (!termsAccepted || termsAccepted !== true) {
        throw new AppError("You must accept the Terms & Conditions to proceed", 400);
      }

      // Resolve referral code to referredBy (if provided)
      let referredBy: string | undefined;
      if (referralCode && typeof referralCode === 'string') {
        const trimmedCode = referralCode.trim().toUpperCase();
        if (trimmedCode) {
          const referrer = await User.findOne({
            referralCode: trimmedCode,
            role: 'referral',
            referralIsActive: true,
            isActive: true,
          });
          if (referrer) {
            referredBy = (referrer._id as any).toString();
          }
          // If code invalid, we simply don't set referredBy (silent fail)
        }
      }

      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [{ email }, { userName }],
      });
      if (existingUser) {
        if (existingUser.email === email) {
          throw new AppError("User with this email already exists", 400);
        }
        if (existingUser.userName === userName) {
          throw new AppError("Username already taken", 400);
        }
      }

      // Create new user
      const userData: Record<string, unknown> = {
        firstName,
        lastName,
        email,
        phoneNumber: phoneNumber || undefined,
        dob,
        userName,
        password,
        role: role || "user",
        termsAccepted: true,
        termsAcceptedAt: new Date(),
      };
      if (referredBy) {
        userData.referredBy = referredBy;
      }
      const user = new User(userData);

      await user.save();

      // Generate JWT token
      const token = JWTUtils.generateToken({
        id: (user._id as any).toString(),
        email: user.email,
        role: user.role || "user",
      });

      const refreshToken = JWTUtils.generateRefreshToken({
        id: (user._id as any).toString(),
        email: user.email,
        role: user.role || "user",
      });

      const response = {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          dob: user.dob,
          userName: user.userName,
          role: user.role || "user",
          isActive: user.isActive,
          isTradingEnabled: user.isTradingEnabled,
          kycStatus: user.kycStatus,
          panNumber: user.panNumber,
          bankAccountVerified: user.bankAccountVerified,
          upiInfo: user.upiInfo,
          accountNumber: user.accountNumber,
          accountHolderName: user.accountHolderName,
          ifscCode: user.ifscCode,
          bankName: user.bankName,
          smartAPIKey: user.smartAPIKey,
          angelOneClientID: user.angelOneClientID,
          createdAt: user.createdAt,
        },
        token,
        refreshToken,
      };

      ResponseHandler.success(
        res,
        response,
        "User registered successfully",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login user
   * Note: Credentials are decrypted in middleware before reaching here
   */
  public static async login(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { email, password } = req.body;

      // Credentials are already decrypted by middleware
      // They arrive here as plain text, ready to use

      // Normalize email (trim and lowercase for consistent matching)
      const normalizedEmail = email?.trim().toLowerCase();
      
      if (!normalizedEmail) {
        throw new AppError("Email is required", 400);
      }
      
      // Try exact match first (most efficient)
      let user = await User.findOne({ email: normalizedEmail });
      
      // If not found, try case-insensitive search (for old records)
      if (!user) {
        user = await User.findOne({ 
          email: { $regex: new RegExp(`^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        });
      }
      
      if (!user) {
        throw new AppError("Invalid email or password", 401);
      }

      // Check if user is active
      if (!user.isActive) {
        throw new AppError("Account is deactivated", 401);
      }

      // Check password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });

      // Generate JWT token
      const token = JWTUtils.generateToken({
        id: (user._id as any).toString(),
        email: user.email,
        role: user.role || "user",
      });

      const refreshToken = JWTUtils.generateRefreshToken({
        id: (user._id as any).toString(),
        email: user.email,
        role: user.role || "user",
      });

      const response = {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          dob: user.dob,
          userName: user.userName,
          role: user.role || "user",
          isActive: user.isActive,
          lastLogin: user.lastLogin,
          isTradingEnabled: user.isTradingEnabled,
          kycStatus: user.kycStatus,
          panNumber: user.panNumber,
          bankAccountVerified: user.bankAccountVerified,
          upiInfo: user.upiInfo,
          accountNumber: user.accountNumber,
          accountHolderName: user.accountHolderName,
          ifscCode: user.ifscCode,
          bankName: user.bankName,
          smartAPIKey: user.smartAPIKey,
          angelOneClientID: user.angelOneClientID,
        },
        token,
        refreshToken,
      };

      ResponseHandler.success(res, response, "Login successful");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user profile
   */
  public static async getProfile(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError("User not authenticated", 401);
      }

      ResponseHandler.success(res, req.user, "Profile retrieved successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user profile
   */
  public static async updateProfile(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError("User not authenticated", 401);
      }

      const {
        firstName,
        lastName,
        email,
        phoneNumber,
        dob,
        userName,
      } = req.body;

      // Check if email is already taken by another user
      if (email) {
        const existingUser = await User.findOne({
          email,
          _id: { $ne: req.user._id },
        });
        if (existingUser) {
          throw new AppError("Email is already taken", 400);
        }
      }

      // Check if userName is already taken by another user
      if (userName) {
        const existingUser = await User.findOne({
          userName,
          _id: { $ne: req.user._id },
        });
        if (existingUser) {
          throw new AppError("Username is already taken", 400);
        }
      }

      // Check if phone number is already taken by another user (if provided)
      if (phoneNumber !== undefined && phoneNumber && phoneNumber.trim() !== "") {
        const existingUser = await User.findOne({
          phoneNumber,
          _id: { $ne: req.user._id },
        });
        if (existingUser) {
          throw new AppError("Phone number is already taken", 400);
        }
      }

      const user = await User.findByIdAndUpdate(req.user._id, req.body, {
        new: true,
        runValidators: true,
      }).select("-password");

      if (!user) {
        throw new AppError("User not found", 404);
      }

      ResponseHandler.success(res, user, "Profile updated successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Change password
   */
  public static async changePassword(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError("User not authenticated", 401);
      }

      const { currentPassword, newPassword } = req.body;

      // Get user with password
      const user = await User.findById(req.user._id);
      if (!user) {
        throw new AppError("User not found", 404);
      }

      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(
        currentPassword
      );
      if (!isCurrentPasswordValid) {
        throw new AppError("Current password is incorrect", 400);
      }

      // Update password
      user.password = newPassword;
      await user.save();

      ResponseHandler.success(res, null, "Password changed successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Refresh token
   */
  public static async refreshToken(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        throw new AppError("Refresh token is required", 400);
      }

      // Verify refresh token
      const decoded = JWTUtils.verifyToken(refreshToken);

      // Get user
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) {
        throw new AppError("Invalid refresh token", 401);
      }

      // Generate new tokens
      const newToken = JWTUtils.generateToken({
        id: (user._id as any).toString(),
        email: user.email,
        role: user.role || "user",
      });

      const newRefreshToken = JWTUtils.generateRefreshToken({
        id: (user._id as any).toString(),
        email: user.email,
        role: user.role || "user",
      });

      const response = {
        token: newToken,
        refreshToken: newRefreshToken,
      };

      ResponseHandler.success(res, response, "Token refreshed successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Logout (client-side token removal)
   */
  public static async logout(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      ResponseHandler.success(res, null, "Logout successful");
    } catch (error) {
      next(error);
    }
  }
}
