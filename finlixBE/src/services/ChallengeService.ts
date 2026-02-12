import { Challenge, IChallenge } from '../models';
import { BaseService, PaginationOptions, FilterOptions, PaginatedResult } from './BaseService';
import { AppError } from '../middleware/errorHandler';
import mongoose from 'mongoose';

export interface ChallengeCreateData {
  name: string;
  description: string;
  accountSize: number;
  phase1Target: number;
  phase2Target: number;
  dailyDrawdown: number;
  maxDrawdown: number;
  timeLimit?: number;
  challengeCost: number;
  maxParticipants?: number;
  tradingHours?: {
    start: string;
    end: string;
    timezone: string;
  };
}

export interface ChallengeUpdateData {
  name?: string;
  description?: string;
  accountSize?: number;
  phase1Target?: number;
  phase2Target?: number;
  dailyDrawdown?: number;
  maxDrawdown?: number;
  timeLimit?: number;
  challengeCost?: number;
  maxParticipants?: number;
  tradingHours?: {
    start: string;
    end: string;
    timezone: string;
  };
  isActive?: boolean;
}

export interface ChallengeFilterOptions extends FilterOptions {
  isActive?: boolean;
  minAccountSize?: number;
  maxAccountSize?: number;
  minCost?: number;
  maxCost?: number;
}

export class ChallengeService extends BaseService<IChallenge> {
  constructor() {
    super(Challenge);
  }

  /**
   * Create a new challenge with validation
   */
  async createChallenge(data: ChallengeCreateData): Promise<IChallenge> {
    // Validate business rules
    this.validateChallengeData(data);

    // Check for duplicate name
    const existingChallenge = await this.exists({
      name: data.name,
      isActive: true,
    });

    if (existingChallenge) {
      throw new AppError('Challenge with this name already exists', 400);
    }

    // Set default trading hours if not provided
    const challengeData = {
      ...data,
      tradingHours: data.tradingHours || {
        start: '09:15',
        end: '15:30',
        timezone: 'Asia/Kolkata',
      },
    };

    return await this.create(challengeData);
  }

  /**
   * Get challenges with advanced filtering
   */
  async getChallenges(
    filterOptions: ChallengeFilterOptions = {},
    paginationOptions: PaginationOptions = { page: 1, limit: 10 }
  ): Promise<PaginatedResult<IChallenge>> {
    const filter = this.buildChallengeFilter(filterOptions);
    return await this.findWithPagination(filter, paginationOptions);
  }

  /**
   * Get challenge by ID
   */
  async getChallengeById(id: string): Promise<IChallenge> {
    this.validateObjectId(id);
    return await this.findByIdOrThrow(id, 'Challenge not found');
  }

  /**
   * Update challenge with validation
   */
  async updateChallenge(id: string, updateData: ChallengeUpdateData): Promise<IChallenge> {
    this.validateObjectId(id);

    // Check if challenge exists
    const existingChallenge = await this.findByIdOrThrow(id, 'Challenge not found');

    // Validate business rules if relevant fields are being updated
    if (updateData.maxDrawdown || updateData.dailyDrawdown) {
      const maxDrawdown = updateData.maxDrawdown || existingChallenge.maxDrawdown;
      const dailyDrawdown = updateData.dailyDrawdown || existingChallenge.dailyDrawdown;

      if (maxDrawdown <= dailyDrawdown) {
        throw new AppError('Max drawdown limit must be greater than daily drawdown limit', 400);
      }
    }

    // Check for duplicate name if name is being updated
    if (updateData.name && updateData.name !== existingChallenge.name) {
      const duplicateChallenge = await this.exists({
        name: updateData.name,
        _id: { $ne: id },
        isActive: true,
      });

      if (duplicateChallenge) {
        throw new AppError('Challenge with this name already exists', 400);
      }
    }

    return await this.updateByIdOrThrow(id, updateData, 'Challenge not found');
  }

  /**
   * Soft delete challenge (set isActive to false)
   */
  async deleteChallenge(id: string): Promise<boolean> {
    this.validateObjectId(id);

    // Check if challenge exists
    await this.findByIdOrThrow(id, 'Challenge not found');

    // Check if challenge has active participations
    const { ChallengeParticipation } = await import('../models');
    const activeParticipations = await ChallengeParticipation.countDocuments({
      challengeId: id,
      isActive: true,
    });

    if (activeParticipations > 0) {
      throw new AppError(
        `Cannot delete challenge. It has ${activeParticipations} active participations. Please deactivate it instead.`,
        400
      );
    }

    return await this.deleteById(id, 'isActive');
  }

  /**
   * Hard delete challenge (permanent deletion)
   */
  async hardDeleteChallenge(id: string): Promise<boolean> {
    this.validateObjectId(id);

    // Check if challenge exists
    await this.findByIdOrThrow(id, 'Challenge not found');

    // Check if challenge has any participations
    const { ChallengeParticipation } = await import('../models');
    const participations = await ChallengeParticipation.countDocuments({
      challengeId: id,
    });

    if (participations > 0) {
      throw new AppError(
        `Cannot permanently delete challenge. It has ${participations} participations. Please use soft delete instead.`,
        400
      );
    }

    return await this.hardDeleteById(id);
  }

  /**
   * Update challenge status (activate/deactivate)
   */
  async updateChallengeStatus(id: string, isActive: boolean): Promise<IChallenge> {
    this.validateObjectId(id);
    return await this.updateByIdOrThrow(
      id,
      { isActive },
      'Challenge not found'
    );
  }

  /**
   * Bulk update challenges
   */
  async bulkUpdateChallenges(
    challengeIds: string[],
    updateData: Partial<ChallengeUpdateData>
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    // Validate all challenge IDs
    const invalidIds = challengeIds.filter(id => !this.isValidObjectId(id));
    if (invalidIds.length > 0) {
      throw new AppError(`Invalid challenge IDs: ${invalidIds.join(', ')}`, 400);
    }

    return await this.bulkUpdate(
      { _id: { $in: challengeIds } },
      updateData
    );
  }

  /**
   * Get challenge statistics
   */
  async getChallengeStats(): Promise<any[]> {
    try {
      const { ChallengeParticipation } = await import('../models');

      return await Challenge.aggregate([
        {
          $lookup: {
            from: 'challengeparticipations',
            localField: '_id',
            foreignField: 'challengeId',
            as: 'participations',
          },
        },
        {
          $project: {
            name: 1,
            accountSize: 1,
            challengeCost: 1,
            isActive: 1,
            totalParticipations: { $size: '$participations' },
            activeParticipations: {
              $size: {
                $filter: {
                  input: '$participations',
                  cond: { $eq: ['$$this.isActive', true] },
                },
              },
            },
            completedParticipations: {
              $size: {
                $filter: {
                  input: '$participations',
                  cond: { $eq: ['$$this.currentPhase', 'completed'] },
                },
              },
            },
            failedParticipations: {
              $size: {
                $filter: {
                  input: '$participations',
                  cond: { $eq: ['$$this.currentPhase', 'failed'] },
                },
              },
            },
          },
        },
        {
          $sort: { totalParticipations: -1 },
        },
      ]);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get active challenges only
   */
  async getActiveChallenges(): Promise<IChallenge[]> {
    return await this.findAll({ isActive: true });
  }

  /**
   * Check if challenge is available for participation
   */
  async isChallengeAvailable(id: string): Promise<boolean> {
    this.validateObjectId(id);

    const challenge = await this.findById(id);
    if (!challenge || !challenge.isActive) {
      return false;
    }

    // Check if challenge has reached max participants
    if (challenge.maxParticipants) {
      const { ChallengeParticipation } = await import('../models');
      const currentParticipants = await ChallengeParticipation.countDocuments({
        challengeId: id,
        isActive: true,
      });

      return currentParticipants < challenge.maxParticipants;
    }

    return true;
  }

  /**
   * Build filter for challenge queries
   */
  private buildChallengeFilter(options: ChallengeFilterOptions): any {
    const filter: any = {};

    // Search filter
    if (options.search) {
      filter.$or = [
        { name: { $regex: options.search, $options: 'i' } },
        { description: { $regex: options.search, $options: 'i' } },
      ];
    }

    // Active status filter
    if (options.isActive !== undefined) {
      filter.isActive = options.isActive;
    }

    // Account size range filter
    if (options.minAccountSize !== undefined || options.maxAccountSize !== undefined) {
      filter.accountSize = {};
      if (options.minAccountSize !== undefined) {
        filter.accountSize.$gte = options.minAccountSize;
      }
      if (options.maxAccountSize !== undefined) {
        filter.accountSize.$lte = options.maxAccountSize;
      }
    }

    // Cost range filter
    if (options.minCost !== undefined || options.maxCost !== undefined) {
      filter.challengeCost = {};
      if (options.minCost !== undefined) {
        filter.challengeCost.$gte = options.minCost;
      }
      if (options.maxCost !== undefined) {
        filter.challengeCost.$lte = options.maxCost;
      }
    }

    return filter;
  }

  /**
   * Validate challenge data
   */
  private validateChallengeData(data: ChallengeCreateData): void {
    if (data.maxDrawdown <= data.dailyDrawdown) {
      throw new AppError('Max drawdown limit must be greater than daily drawdown limit', 400);
    }

    if (data.phase1Target < 1 || data.phase1Target > 100) {
      throw new AppError('Phase 1 target must be between 1 and 100', 400);
    }

    if (data.phase2Target < 1 || data.phase2Target > 100) {
      throw new AppError('Phase 2 target must be between 1 and 100', 400);
    }

    if (data.dailyDrawdown < 1 || data.dailyDrawdown > 50) {
      throw new AppError('Daily drawdown limit must be between 1 and 50', 400);
    }

    if (data.maxDrawdown < 1 || data.maxDrawdown > 50) {
      throw new AppError('Max drawdown limit must be between 1 and 50', 400);
    }
  }

  /**
   * Validate ObjectId format
   */
  private validateObjectId(id: string): void {
    if (!this.isValidObjectId(id)) {
      throw new AppError('Invalid challenge ID format', 400);
    }
  }

  /**
   * Check if string is valid ObjectId
   */
  private isValidObjectId(id: string): boolean {
    return mongoose.Types.ObjectId.isValid(id);
  }
}
