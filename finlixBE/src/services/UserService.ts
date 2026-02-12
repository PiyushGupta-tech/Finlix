import { User, IUser } from '../models';
import { BaseService, PaginationOptions, FilterOptions, PaginatedResult } from './BaseService';
import { AppError } from '../middleware/errorHandler';
import { PasswordUtils } from '../utils/password';
import mongoose from 'mongoose';

export interface UserCreateData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  dob: Date;
  userName: string;
  password: string;
  role?: 'user' | 'admin';
}

export interface UserUpdateData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  dob?: Date;
  userName?: string;
  role?: 'user' | 'admin';
  isActive?: boolean;
  isTradingEnabled?: boolean;
  kycStatus?: 'pending' | 'verified' | 'rejected';
  panNumber?: string;
  bankAccountVerified?: boolean;
}

export interface UserFilterOptions extends FilterOptions {
  role?: 'user' | 'admin';
  isActive?: boolean;
  isTradingEnabled?: boolean;
  kycStatus?: 'pending' | 'verified' | 'rejected';
  bankAccountVerified?: boolean;
}

export class UserService extends BaseService<IUser> {
  constructor() {
    super(User);
  }

  /**
   * Create a new user with password hashing
   */
  async createUser(data: UserCreateData): Promise<IUser> {
    // Check if user with email already exists
    const existingUser = await this.exists({ email: data.email });
    if (existingUser) {
      throw new AppError('User with this email already exists', 400);
    }

    // Check if user with phone number already exists (if provided)
    if (data.phoneNumber) {
      const existingPhoneUser = await this.exists({ phoneNumber: data.phoneNumber });
      if (existingPhoneUser) {
        throw new AppError('User with this phone number already exists', 400);
      }
    }

    // Hash password
    const hashedPassword = await PasswordUtils.hashPassword(data.password);

    const userData = {
      ...data,
      password: hashedPassword,
      role: data.role || 'user',
    };

    return await this.create(userData);
  }

  /**
   * Get users with advanced filtering
   */
  async getUsers(
    filterOptions: UserFilterOptions = {},
    paginationOptions: PaginationOptions = { page: 1, limit: 10 }
  ): Promise<PaginatedResult<IUser>> {
    const filter = this.buildUserFilter(filterOptions);
    return await this.findWithPagination(filter, paginationOptions);
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<IUser> {
    this.validateObjectId(id);
    return await this.findByIdOrThrow(id, 'User not found');
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<IUser | null> {
    return await this.model.findOne({ email: email.toLowerCase() });
  }

  /**
   * Update user with validation
   */
  async updateUser(id: string, updateData: UserUpdateData): Promise<IUser> {
    this.validateObjectId(id);

    // Check if user exists
    const existingUser = await this.findByIdOrThrow(id, 'User not found');

    // Check for duplicate email if email is being updated
    if (updateData.email && updateData.email !== existingUser.email) {
      const duplicateUser = await this.exists({
        email: updateData.email.toLowerCase(),
        _id: { $ne: id },
      });

      if (duplicateUser) {
        throw new AppError('User with this email already exists', 400);
      }

      // Convert email to lowercase
      updateData.email = updateData.email.toLowerCase();
    }

    // Check for duplicate phone number if phone number is being updated
    if (updateData.phoneNumber && updateData.phoneNumber !== existingUser.phoneNumber) {
      const duplicatePhoneUser = await this.exists({
        phoneNumber: updateData.phoneNumber,
        _id: { $ne: id },
      });

      if (duplicatePhoneUser) {
        throw new AppError('User with this phone number already exists', 400);
      }
    }

    return await this.updateByIdOrThrow(id, updateData, 'User not found');
  }

  /**
   * Change user password
   */
  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<void> {
    this.validateObjectId(id);

    const user = await this.model.findById(id).select('+password');
    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Verify current password
    const isCurrentPasswordValid = await PasswordUtils.comparePassword(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new AppError('Current password is incorrect', 400);
    }

    // Hash new password
    const hashedNewPassword = await PasswordUtils.hashPassword(newPassword);

    // Update password
    await this.model.findByIdAndUpdate(id, { password: hashedNewPassword });
  }

  /**
   * Update user profile (for authenticated users)
   */
  async updateProfile(id: string, updateData: Partial<UserUpdateData>): Promise<IUser> {
    this.validateObjectId(id);

    // Remove fields that shouldn't be updated via profile update
    const { role, isActive, isTradingEnabled, ...allowedFields } = updateData;

    return await this.updateByIdOrThrow(id, allowedFields, 'User not found');
  }

  /**
   * Activate/deactivate user
   */
  async updateUserStatus(id: string, isActive: boolean): Promise<IUser> {
    this.validateObjectId(id);
    return await this.updateByIdOrThrow(id, { isActive }, 'User not found');
  }

  /**
   * Update KYC status
   */
  async updateKycStatus(id: string, kycStatus: 'pending' | 'verified' | 'rejected'): Promise<IUser> {
    this.validateObjectId(id);
    return await this.updateByIdOrThrow(id, { kycStatus }, 'User not found');
  }

  /**
   * Update trading status
   */
  async updateTradingStatus(id: string, isTradingEnabled: boolean): Promise<IUser> {
    this.validateObjectId(id);
    return await this.updateByIdOrThrow(id, { isTradingEnabled }, 'User not found');
  }

  /**
   * Update bank account verification status
   */
  async updateBankAccountStatus(id: string, bankAccountVerified: boolean): Promise<IUser> {
    this.validateObjectId(id);
    return await this.updateByIdOrThrow(id, { bankAccountVerified }, 'User not found');
  }

  /**
   * Get users by role
   */
  async getUsersByRole(role: 'user' | 'admin'): Promise<IUser[]> {
    return await this.findAll({ role });
  }

  /**
   * Get active users
   */
  async getActiveUsers(): Promise<IUser[]> {
    return await this.findAll({ isActive: true });
  }

  /**
   * Get trading enabled users
   */
  async getTradingEnabledUsers(): Promise<IUser[]> {
    return await this.findAll({ isTradingEnabled: true, isActive: true });
  }

  /**
   * Get users with verified KYC
   */
  async getVerifiedKycUsers(): Promise<IUser[]> {
    return await this.findAll({ kycStatus: 'verified', isActive: true });
  }

  /**
   * Build filter for user queries
   */
  private buildUserFilter(options: UserFilterOptions): any {
    const filter: any = {};

    // Search filter
    if (options.search) {
      filter.$or = [
        { name: { $regex: options.search, $options: 'i' } },
        { email: { $regex: options.search, $options: 'i' } },
        { phoneNumber: { $regex: options.search, $options: 'i' } },
      ];
    }

    // Role filter
    if (options.role) {
      filter.role = options.role;
    }

    // Active status filter
    if (options.isActive !== undefined) {
      filter.isActive = options.isActive;
    }

    // Trading enabled filter
    if (options.isTradingEnabled !== undefined) {
      filter.isTradingEnabled = options.isTradingEnabled;
    }

    // KYC status filter
    if (options.kycStatus) {
      filter.kycStatus = options.kycStatus;
    }

    // Bank account verification filter
    if (options.bankAccountVerified !== undefined) {
      filter.bankAccountVerified = options.bankAccountVerified;
    }

    return filter;
  }

  /**
   * Validate ObjectId format
   */
  private validateObjectId(id: string): void {
    if (!this.isValidObjectId(id)) {
      throw new AppError('Invalid user ID format', 400);
    }
  }

  /**
   * Check if string is valid ObjectId
   */
  private isValidObjectId(id: string): boolean {
    return mongoose.Types.ObjectId.isValid(id);
  }
}
