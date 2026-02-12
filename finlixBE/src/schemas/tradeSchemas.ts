import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

export const tradeSchemas = {
  execute: Joi.object({
    challengeParticipationId: objectId.required(),
    marketType: Joi.string().valid('Equity', 'Options', 'Futures').required(),
    stockSymbol: Joi.string().trim().uppercase().min(1).required(),
    token: Joi.alternatives().try(Joi.string(), Joi.number()).optional(),
    quantity: Joi.when('side', {
      is: 'Sell',
      then: Joi.number().integer().positive().required(), // No max limit for sell orders
      otherwise: Joi.number().integer().positive().max(1000000).required(), // Keep max limit for buy orders
    }),
    orderType: Joi.string().valid('Market', 'Limit').required(),
    side: Joi.string().valid('Buy', 'Sell').required(),
    limitPrice: Joi.when('orderType', {
      is: 'Limit',
      then: Joi.number().positive().max(1000000).required(),
      otherwise: Joi.number().positive().max(1000000).optional(), // Allow limitPrice for Market orders as optional (maximum price limit)
    }),
    triggerPrice: Joi.when('orderType', {
      is: 'Limit',
      then: Joi.number().positive().max(1000000).optional(),
      otherwise: Joi.forbidden(),
    }),
    stopLoss: Joi.number().positive().max(1000000).optional(), // Available for both Market and Limit orders
    target: Joi.number().positive().max(1000000).optional(), // Target price for profit taking (available for Equity, Options, and Futures)
    authToken: Joi.string().trim().optional(), // AngelOne access token for WebSocket connection
    refreshToken: Joi.string().trim().optional(), // AngelOne refresh token
    clientCode: Joi.string().trim().optional(), // AngelOne client code
    feedToken: Joi.string().trim().optional(), // AngelOne feed token
    boughtAtPrice: Joi.when('side', {
      is: 'Buy',
      then: Joi.number().positive().max(1000000).required(),
      otherwise: Joi.forbidden(),
    }),
    soldAtPrice: Joi.when('side', {
      is: 'Sell',
      then: Joi.number().positive().max(1000000).required(),
      otherwise: Joi.forbidden(),
    }),
    // New fields from frontend for sell orders
    entryPrice: Joi.when('side', {
      is: 'Sell',
      then: Joi.number().positive().max(1000000).optional(),
      otherwise: Joi.forbidden(),
    }),
    profitLoss: Joi.when('side', {
      is: 'Sell',
      then: Joi.number().max(1000000).optional(),
      otherwise: Joi.forbidden(),
    }),
    totalAmount: Joi.number().positive().max(1000000000).optional(), // Total transaction amount (includes 30% margin for F&O and commission)
    tradeId: Joi.when('side', {
      is: 'Sell',
      then: objectId.optional(), // ID of existing buy trade to update when selling
      otherwise: Joi.forbidden(),
    }),
    isQuick: Joi.boolean().optional(), // Flag to indicate if this is a quick sell order
    lotSize: Joi.when('marketType', {
      is: Joi.string().valid('Options', 'Futures'),
      then: Joi.number().positive().required(),
      otherwise: Joi.number().positive().optional(),
    }),
  }),
  tradeId: Joi.object({
    id: objectId.required(),
  }),
  cancel: Joi.object({
    reason: Joi.string().trim().max(500).optional().allow('', null),
  }),
};


