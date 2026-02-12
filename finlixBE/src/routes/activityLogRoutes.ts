import { Router } from 'express';
import { ActivityLogController } from '../controllers';
import { authenticate, authorize } from '../middleware';

const router = Router();

router.get(
  '/',
  authenticate,
  authorize('admin'),
  ActivityLogController.getLogs
);

export { router as activityLogRoutes };


