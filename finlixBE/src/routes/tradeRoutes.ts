import { Router } from 'express';
import { TradeController } from '../controllers';
import { authenticate, validateBody, validateParams } from '../middleware';
import { tradeSchemas } from '../schemas';

const router = Router();

router.post(
  '/execute',
  authenticate,
  validateBody(tradeSchemas.execute),
  TradeController.executeTrade
);

router.patch(
  '/:id/cancel',
  authenticate,
  validateParams(tradeSchemas.tradeId),
  validateBody(tradeSchemas.cancel),
  TradeController.cancelTrade
);

export { router as tradeRoutes };


