import { Router } from 'express';
import { WithdrawalController } from '../controllers';
import { authenticate, authorize, validateBody, validateParams } from '../middleware';
import { withdrawalSchemas } from '../schemas';

const router = Router();

router.post(
  '/',
  authenticate,
  validateBody(withdrawalSchemas.request),
  WithdrawalController.requestWithdrawal
);

router.get(
  '/pending',
  authenticate,
  authorize('admin'),
  WithdrawalController.getPendingWithdrawals
);

router.patch(
  '/:id/approve',
  authenticate,
  authorize('admin'),
  validateParams(withdrawalSchemas.params),
  validateBody(withdrawalSchemas.approve),
  WithdrawalController.approveWithdrawal
);

router.patch(
  '/:id/complete',
  authenticate,
  authorize('admin'),
  validateParams(withdrawalSchemas.params),
  validateBody(withdrawalSchemas.complete),
  WithdrawalController.completeWithdrawal
);

router.patch(
  '/:id/reject',
  authenticate,
  authorize('admin'),
  validateParams(withdrawalSchemas.params),
  validateBody(withdrawalSchemas.reject),
  WithdrawalController.rejectWithdrawal
);

export { router as withdrawalRoutes };


