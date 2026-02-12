import mongoose from 'mongoose';
import { ActivityEntityType } from '../../models/ActivityLog';

export interface ActivityLogPayload {
  entityType: ActivityEntityType;
  entityId: mongoose.Types.ObjectId | string;
  action: string;
  userId?: mongoose.Types.ObjectId | string;
  adminId?: mongoose.Types.ObjectId | string;
  message?: string;
  metadata?: Record<string, any>;
}

export interface ActivityLogServiceInterface {
  log(payload: ActivityLogPayload): Promise<void>;
}


