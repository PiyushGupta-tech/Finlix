import { Router } from 'express';
import Joi from 'joi';
import { OrderController } from '../controllers/orderController';
import { authenticate, validateBody, validateParams, validateQuery } from '../middleware';
import { orderSchemas } from '../schemas/orderSchemas';
import { tradeSchemas } from '../schemas/tradeSchemas';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Place order
router.post(
  '/place',
  validateBody(tradeSchemas.execute),
  OrderController.placeOrder
);

// Get watch entries for execution monitoring
// IMPORTANT: This must come BEFORE /:orderId route to avoid route conflicts
// GET /api/v1/orders/watch-entries?challengeParticipationId=xxx&token=xxx
router.get(
  '/watch-entries',
  OrderController.getWatchEntries
);

// Get order history
router.get(
  '/history',
  validateQuery(orderSchemas.orderHistory),
  OrderController.getOrderHistory
);

// Get pending orders
router.get(
  '/pending',
  validateQuery(orderSchemas.pendingOrders),
  OrderController.getPendingOrders
);

// Get executed orders
router.get(
  '/executed',
  validateQuery(orderSchemas.executedOrders),
  OrderController.getExecutedOrders
);

// Get order by ID
// IMPORTANT: This must come AFTER all specific routes like /watch-entries
router.get(
  '/:orderId',
  validateParams(orderSchemas.orderId),
  OrderController.getOrderById
);

// Modify order
router.patch(
  '/:orderId/modify',
  validateParams(orderSchemas.orderId),
  validateBody(orderSchemas.modify),
  OrderController.modifyOrder
);

// Cancel order
router.patch(
  '/:orderId/cancel',
  validateParams(orderSchemas.orderId),
  validateBody(tradeSchemas.cancel),
  OrderController.cancelOrder
);

// Equity orders with execution type
router.post(
  '/equity/:executionType',
  validateParams(orderSchemas.equityExecutionType),
  validateQuery(Joi.object({
    orderType: Joi.string().valid('Market', 'Limit').required(),
    side: Joi.string().valid('Buy', 'Sell').required(),
  })),
  OrderController.createEquityOrder
);

router.post(
  '/futures/:executionType',
  validateParams(orderSchemas.equityExecutionType),
  validateQuery(Joi.object({
    orderType: Joi.string().valid('Market', 'Limit').required(),
    side: Joi.string().valid('Buy', 'Sell').required(),
  })),
  OrderController.createFuturesOrder
);

// Options orders with execution type
router.post(
  '/options/:executionType',
  validateParams(orderSchemas.equityExecutionType),
  validateQuery(Joi.object({
    orderType: Joi.string().valid('Market', 'Limit').required(),
    side: Joi.string().valid('Buy', 'Sell').required(),
  })),
  OrderController.createOptionsOrder
);

// Delete limit order
router.delete(
  '/limit',
  validateBody(orderSchemas.deleteLimitOrder),
  OrderController.deleteLimitOrder
);

export { router as ordersRoutes };

