import { Request, Response, NextFunction } from 'express';
import { ResponseHandler } from '../utils/response';
import { ChallengeService } from '../services';
import { CustomRequest } from '../types';

export class ChallengeController {
  private static challengeService = new ChallengeService();

  /**
   * Create a new challenge
   */
  public static async createChallenge(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const challengeData = req.body;
      const challenge = await ChallengeController.challengeService.createChallenge(challengeData);
      ResponseHandler.success(res, challenge, 'Challenge created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all challenges with pagination and filtering
   */
  public static async getAllChallenges(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        page = 1,
        limit = 10,
        sort = 'createdAt',
        order = 'desc',
        search,
        isActive,
        minAccountSize,
        maxAccountSize,
        minCost,
        maxCost,
      } = req.query;

      const filterOptions = {
        search: search as string,
        isActive: isActive ? isActive === 'true' : true, // Convert string to boolean, default to true
        minAccountSize: minAccountSize ? Number(minAccountSize) : undefined,
        maxAccountSize: maxAccountSize ? Number(maxAccountSize) : undefined,
        minCost: minCost ? Number(minCost) : undefined,
        maxCost: maxCost ? Number(maxCost) : undefined,
      };

      const paginationOptions = {
        page: Number(page),
        limit: Number(limit),
        sort: sort as string,
        order: order as 'asc' | 'desc',
      };

      const result = await ChallengeController.challengeService.getChallenges(filterOptions, paginationOptions);
      ResponseHandler.success(res, result, 'Challenges retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get challenge by ID
   */
  public static async getChallengeById(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const challenge = await ChallengeController.challengeService.getChallengeById(id);
      ResponseHandler.success(res, challenge, 'Challenge retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update challenge
   */
  public static async updateChallenge(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const challenge = await ChallengeController.challengeService.updateChallenge(id, updateData);
      ResponseHandler.success(res, challenge, 'Challenge updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete challenge (soft delete)
   */
  public static async deleteChallenge(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await ChallengeController.challengeService.deleteChallenge(id);
      ResponseHandler.success(res, null, 'Challenge deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Hard delete challenge (permanent deletion)
   */
  public static async hardDeleteChallenge(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await ChallengeController.challengeService.hardDeleteChallenge(id);
      ResponseHandler.success(res, null, 'Challenge permanently deleted');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update challenge status (activate/deactivate)
   */
  public static async updateChallengeStatus(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { isActive } = req.body;
      const challenge = await ChallengeController.challengeService.updateChallengeStatus(id, isActive);
      const status = isActive ? 'activated' : 'deactivated';
      ResponseHandler.success(res, challenge, `Challenge ${status} successfully`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk update challenges
   */
  public static async bulkUpdateChallenges(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { challengeIds, updateData } = req.body;
      const result = await ChallengeController.challengeService.bulkUpdateChallenges(challengeIds, updateData);
      ResponseHandler.success(res, result, 'Challenges updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get challenge statistics
   */
  public static async getChallengeStats(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await ChallengeController.challengeService.getChallengeStats();
      ResponseHandler.success(res, stats, 'Challenge statistics retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}