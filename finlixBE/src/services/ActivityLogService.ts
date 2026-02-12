import { ActivityLogServiceInterface, ActivityLogPayload } from './types/ActivityLogServiceTypes';
import { ActivityLog } from '../models';
import { AppError } from '../middleware/errorHandler';

export class ActivityLogService implements ActivityLogServiceInterface {
  async log(payload: ActivityLogPayload): Promise<void> {
    try {
      await ActivityLog.create({
        entityType: payload.entityType,
        entityId: payload.entityId,
        userId: payload.userId,
        adminId: payload.adminId,
        action: payload.action,
        message: payload.message,
        metadata: payload.metadata,
      });
    } catch (error) {
      throw new AppError('Failed to log activity', 500, false);
    }
  }
}

export const activityLogService = new ActivityLogService();

