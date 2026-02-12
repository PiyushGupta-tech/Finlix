import { Response, NextFunction } from 'express';
import { CustomRequest } from '../types';
import { ResponseHandler } from '../utils/response';
import { ActivityLog } from '../models';

export class ActivityLogController {
  public static async getLogs(req: CustomRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        entityType,
        userId,
        adminId,
        action,
        limit = 50,
        page = 1,
      } = req.query;

      const filter: any = {};
      if (entityType) filter.entityType = entityType;
      if (userId) filter.userId = userId;
      if (adminId) filter.adminId = adminId;
      if (action) filter.action = action;

      const logs = await ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .lean();

      ResponseHandler.success(res, {
        logs,
        pagination: {
          page: Number(page),
          limit: Number(limit),
        },
      }, 'Activity logs retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}


