import { Request, Response, NextFunction } from 'express';
import { ResponseHandler } from '../utils/response';
import { UserService } from '../services';
import { CustomRequest } from '../types';

export class UserController {
  private static userService = new UserService();

  /**
   * Get all users with pagination and filtering
   */
  public static async getAllUsers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        page = 1,
        limit = 10,
        sort = 'createdAt',
        order = 'desc',
        search,
        role,
        isActive,
        isTradingEnabled,
        kycStatus,
        bankAccountVerified,
      } = req.query;

      const filterOptions = {
        search: search as string,
        role: role as 'user' | 'admin',
        isActive: isActive ? isActive === 'true' : undefined,
        isTradingEnabled: isTradingEnabled ? isTradingEnabled === 'true' : undefined,
        kycStatus: kycStatus as 'pending' | 'verified' | 'rejected',
        bankAccountVerified: bankAccountVerified ? bankAccountVerified === 'true' : undefined,
      };

      const paginationOptions = {
        page: Number(page),
        limit: Number(limit),
        sort: sort as string,
        order: order as 'asc' | 'desc',
      };

      const result = await UserController.userService.getUsers(filterOptions, paginationOptions);
      ResponseHandler.success(res, result, 'Users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user by ID
   */
  public static async getUserById(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await UserController.userService.getUserById(id);
      ResponseHandler.success(res, user, 'User retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create new user
   */
  public static async createUser(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userData = req.body;
      const user = await UserController.userService.createUser(userData);
      ResponseHandler.success(res, user, 'User created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user
   */
  public static async updateUser(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const user = await UserController.userService.updateUser(id, updateData);
      ResponseHandler.success(res, user, 'User updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete user (soft delete)
   */
  public static async deleteUser(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await UserController.userService.updateUserStatus(id, false);
      ResponseHandler.success(res, null, 'User deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user profile (for authenticated users)
   */
  public static async updateProfile(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const updateData = req.body;
      const user = await UserController.userService.updateProfile(req.user._id, updateData);
      ResponseHandler.success(res, user, 'Profile updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Change password
   */
  public static async changePassword(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('User not authenticated');
      }

      const { currentPassword, newPassword } = req.body;
      await UserController.userService.changePassword(req.user._id, currentPassword, newPassword);
      ResponseHandler.success(res, null, 'Password changed successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user status (activate/deactivate)
   */
  public static async updateUserStatus(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { isActive } = req.body;
      const user = await UserController.userService.updateUserStatus(id, isActive);
      const status = isActive ? 'activated' : 'deactivated';
      ResponseHandler.success(res, user, `User ${status} successfully`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update KYC status
   */
  public static async updateKycStatus(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { kycStatus } = req.body;
      const user = await UserController.userService.updateKycStatus(id, kycStatus);
      ResponseHandler.success(res, user, 'KYC status updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update trading status
   */
  public static async updateTradingStatus(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { isTradingEnabled } = req.body;
      const user = await UserController.userService.updateTradingStatus(id, isTradingEnabled);
      const status = isTradingEnabled ? 'enabled' : 'disabled';
      ResponseHandler.success(res, user, `Trading ${status} successfully`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update bank account verification status
   */
  public static async updateBankAccountStatus(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { bankAccountVerified } = req.body;
      const user = await UserController.userService.updateBankAccountStatus(id, bankAccountVerified);
      const status = bankAccountVerified ? 'verified' : 'unverified';
      ResponseHandler.success(res, user, `Bank account ${status} successfully`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get users by role
   */
  public static async getUsersByRole(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { role } = req.params;
      const users = await UserController.userService.getUsersByRole(role as 'user' | 'admin');
      ResponseHandler.success(res, users, 'Users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get active users
   */
  public static async getActiveUsers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await UserController.userService.getActiveUsers();
      ResponseHandler.success(res, users, 'Active users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get trading enabled users
   */
  public static async getTradingEnabledUsers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await UserController.userService.getTradingEnabledUsers();
      ResponseHandler.success(res, users, 'Trading enabled users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get users with verified KYC
   */
  public static async getVerifiedKycUsers(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await UserController.userService.getVerifiedKycUsers();
      ResponseHandler.success(res, users, 'Verified KYC users retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}