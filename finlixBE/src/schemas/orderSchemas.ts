import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

export const orderSchemas = {
  orderId: Joi.object({
    orderId: objectId.required(),
  }),
  modify: Joi.object({
    // Quantity validation removed max limit - will be validated in service based on order side
    quantity: Joi.number().integer().positive().optional(),
    limitPrice: Joi.number().positive().max(1000000).optional(),
    stopLoss: Joi.number().positive().max(1000000).optional(),
    target: Joi.number().positive().max(1000000).optional(),
  }).min(1).messages({
    'object.min': 'At least one field must be provided for modification',
  }),
  orderHistory: Joi.object({
    challengeParticipationId: objectId.required(),
    page: Joi.number().integer().positive().default(1).optional(),
    limit: Joi.number().integer().positive().max(100).default(50).optional(),
    status: Joi.string().valid('open', 'filled', 'partially_filled', 'cancelled').optional(),
    side: Joi.string().valid('buy', 'sell').optional(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
  }),
  pendingOrders: Joi.object({
    challengeParticipationId: objectId.required(),
  }),
  executedOrders: Joi.object({
    challengeParticipationId: objectId.required(),
    page: Joi.number().integer().positive().default(1).optional(),
    limit: Joi.number().integer().positive().max(100).default(50).optional(),
  }),
  equityExecutionType: Joi.object({
    executionType: Joi.string().valid('BNSL', 'SNBL').required(),
  }),
  equityBuyBNSL: Joi.object({
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().optional(), // Optional - accepted from payload but not used for buy orders
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    token: Joi.string().optional(),
    challengeId: objectId.required(),
    userId: objectId.required(),
    quantity: Joi.number().integer().positive().required(),
    time: Joi.date().allow(null, '').optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    limitPrice: Joi.number().positive().allow(null).optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    currentPrice: Joi.optional(), // Explicitly forbidden for Equity BNSL Buy orders
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  equitySellBNSL: Joi.object({
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().required(),
    currentPrice: Joi.number().positive().optional(), // Required for BNSL Sell orders - current stock price
    challengeParticipationId: objectId.required(),
    userId: objectId.required(),
    token: Joi.string().required(),
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    quantity: Joi.number().positive().required(),
    tradeId: objectId.optional(), // Optional - if provided, updates the specific trade
    soldAtPrice: Joi.number().positive().optional(), // Optional - price at which the stock was sold (for BNSL)
    time: Joi.date().allow(null, '').optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  optionsBuyBNSL: Joi.object({
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().optional(), // Optional - accepted from payload but not used for buy orders
    stockPrice: Joi.number().positive().optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    token: Joi.string().optional(),
    challengeId: objectId.required(),
    userId: objectId.required(),
    quantity: Joi.number().integer().positive().required(),
    lotSize: Joi.number().positive().required(),
    expiry: Joi.date().required(),
    time: Joi.date().allow(null, '').optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    limitPrice: Joi.number().positive().allow(null).optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    currentPrice: Joi.number().positive().optional(), // Required for BNSL Sell orders - current stock price
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  optionsBuySNBL: Joi.object({
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().required(), // Required for SNBL Buy orders - used to calculate and update profit/loss
    currentPrice: Joi.number().positive().optional(), // Required for Options SNBL Buy orders - used to calculate proceeds
    stockPrice: Joi.number().positive().optional(), // Optional - will be retrieved from Holdings schema for SNBL Options
    tradeId: objectId.optional(), // Optional - if provided, updates the specific trade
    boughtAtPrice: Joi.number().positive().optional(), // Optional - price at which the stock was bought (for SNBL)
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    token: Joi.string().optional(),
    challengeId: objectId.required(),
    userId: objectId.required(),
    quantity: Joi.number().integer().positive().required(),
    lotSize: Joi.number().positive().required(),
    expiry: Joi.date().optional(), // Optional - will be retrieved from Holdings schema for SNBL Options
    time: Joi.date().allow(null, '').optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    limitPrice: Joi.number().positive().allow(null).optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  optionsSellBNSL: Joi.object({
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().required(),
    currentPrice: Joi.number().positive().optional(), // Required for BNSL Sell orders - current stock price
    challengeParticipationId: objectId.required(),
    userId: objectId.required(),
    token: Joi.string().required(),
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    quantity: Joi.number().positive().required(),
    tradeId: objectId.optional(), // Optional - if provided, updates the specific trade
    soldAtPrice: Joi.number().positive().optional(), // Optional - price at which the stock was sold (for BNSL)
    lotSize: Joi.number().positive().required(), // Required for Options - lot size for calculations
    expiry: Joi.alternatives().try(Joi.date(), Joi.string()).optional(), // Optional - can be retrieved from holding, accepts date or string
    stockPrice: Joi.number().positive().optional(), // Optional - can be retrieved from holding
    time: Joi.date().allow(null, '').optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  optionsSellSNBL: Joi.object({
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().optional(), // Optional for SNBL Sell orders - backend will calculate if not provided
    currentPrice: Joi.number().positive().optional(), // Required for SNBL Options sell orders - current stock price
    challengeId: objectId.required(), // Required - frontend sends challengeId
    challengeParticipationId: objectId.optional(), // Optional - will be converted from challengeId if not provided
    limitPrice: Joi.number().positive().allow(null).optional(),
    userId: objectId.required(),
    token: Joi.string().required(),
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    quantity: Joi.number().positive().required(),
    lotSize: Joi.number().positive().required(), // Required for Options - lot size for calculations
    expiry: Joi.alternatives().try(Joi.date(), Joi.string()).optional(), // Optional - can be retrieved from holding, accepts date or string
    stockPrice: Joi.number().positive().optional(), // Optional - can be retrieved from holding
    time: Joi.date().allow(null, '').optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
  }).custom((value, helpers) => {
    // Convert challengeId to challengeParticipationId if challengeId is provided but challengeParticipationId is not
    if (value.challengeId && !value.challengeParticipationId) {
      value.challengeParticipationId = value.challengeId;
    }
    
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  equityBuySNBL: Joi.object({
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().required(), // Required for SNBL Buy orders - used to calculate and update profit/loss
    currentPrice: Joi.optional(), // Required for Equity SNBL Buy orders - used to calculate proceeds
    totalAmount: Joi.number().positive().optional(), // Optional - accepted but not validated
    tradeId: objectId.optional(), // Optional - if provided, updates the specific trade
    boughtAtPrice: Joi.number().positive().optional(), // Optional - price at which the stock was bought (for SNBL)
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    token: Joi.string().optional(),
    challengeId: objectId.required(),
    userId: objectId.required(),
    quantity: Joi.number().integer().positive().required(),
    time: Joi.date().allow(null, '').optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    limitPrice: Joi.number().positive().allow(null).optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  equitySellSNBL: Joi.object({
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().optional(), // Optional for SNBL Sell orders - backend will calculate if not provided
    currentPrice: Joi.number().positive().optional(), // Required for SNBL Equity sell orders - used to calculate proceeds
    challengeParticipationId: objectId.required(),
    userId: objectId.required(),
    token: Joi.string().required(),
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    quantity: Joi.number().positive().required(),
    time: Joi.date().allow(null, '').optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  futuresBuyBNSL: Joi.object({
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    currentPrice: Joi.number().positive().optional(), // Required for BNSL Sell orders - current stock price
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().optional(), // Optional - accepted from payload but not used for buy orders
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    token: Joi.string().optional(),
    challengeId: objectId.required(),
    userId: objectId.required(),
    quantity: Joi.number().integer().positive().required(),
    lotSize: Joi.number().positive().required(),
    expiry: Joi.date().required(),
    time: Joi.date().allow(null, '').optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    limitPrice: Joi.number().positive().allow(null).optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  futuresBuySNBL: Joi.object({
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().required(), // Required for SNBL Buy orders - used to calculate and update profit/loss
    currentPrice: Joi.number().positive().optional(), // Required for Futures SNBL Buy orders - used to calculate proceeds
    tradeId: objectId.optional(), // Optional - if provided, updates the specific trade
    boughtAtPrice: Joi.number().positive().optional(), // Optional - price at which the stock was bought (for SNBL)
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    token: Joi.string().optional(),
    challengeId: objectId.required(),
    userId: objectId.required(),
    quantity: Joi.number().integer().positive().required(),
    lotSize: Joi.number().positive().required(),
    expiry: Joi.alternatives().try(Joi.date(), Joi.string()).optional(), // Optional - can be retrieved from holding, accepts date or string
    time: Joi.date().allow(null, '').optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    limitPrice: Joi.number().positive().allow(null).optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  futuresSellBNSL: Joi.object({
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().required(),
    currentPrice: Joi.number().positive().optional(), // Required for BNSL Sell orders - current stock price
    challengeParticipationId: objectId.required(),
    userId: objectId.required(),
    token: Joi.string().required(),
    stockSymbol: Joi.string().trim().required(),
    symbol: Joi.string().trim().required(),
    quantity: Joi.number().positive().required(),
    tradeId: objectId.optional(), // Optional - if provided, updates the specific trade
    soldAtPrice: Joi.number().positive().optional(), // Optional - price at which the stock was sold (for BNSL)
    time: Joi.date().allow(null, '').optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
  deleteLimitOrder: Joi.object({
    userId: objectId.required(),
    challengeId: objectId.required(),
    _id: objectId.required(),
  }),
  futuresSellSNBL: Joi.object({
    price: Joi.number().positive().required(),
    profitLoss: Joi.number().optional(), // Optional for SNBL Sell orders - backend will calculate if not provided
    challengeParticipationId: objectId.required(),
    userId: objectId.required(),
    token: Joi.string().required(),
    stockSymbol: Joi.string().trim().required(),
    currentPrice: Joi.number().positive().optional(), // Required for BNSL Sell orders - current stock price
    symbol: Joi.string().trim().required(),
    quantity: Joi.number().positive().required(),
    time: Joi.date().allow(null, '').optional(),
    target: Joi.number().positive().allow(null).optional(),
    stopLoss: Joi.number().positive().allow(null).optional(),
    shouldWatch: Joi.boolean().optional(),
    orderType: Joi.string().valid('Market', 'Limit').optional(),
    authToken: Joi.string().trim().optional(),
    refreshToken: Joi.string().trim().optional(),
    clientCode: Joi.string().trim().optional(),
    feedToken: Joi.string().trim().optional(),
    isExecutingLimitOrder: Joi.boolean().optional(), // Flag to indicate executing existing limit order (prevents duplicate watch entries)
  }).custom((value, helpers) => {
    // Normalize targetPrice to target if provided
    if (value.targetPrice !== undefined && value.target === undefined) {
      value.target = value.targetPrice;
    }
    
    const hasTarget = (value.target !== undefined && value.target !== null && value.target > 0) ||
                      (value.targetPrice !== undefined && value.targetPrice !== null && value.targetPrice > 0);
    const hasStopLoss = value.stopLoss !== undefined && value.stopLoss !== null && value.stopLoss > 0;
    const hasLimitPrice = value.limitPrice !== undefined && value.limitPrice !== null && value.limitPrice > 0;
    const isLimitOrder = value.orderType === 'Limit' || hasLimitPrice; // Treat as Limit if limitPrice is provided
    
    // Check if tokens are missing
    const missingTokens: string[] = [];
    if (!value.authToken || (typeof value.authToken === 'string' && value.authToken.trim() === '')) {
      missingTokens.push('authToken');
    }
    if (!value.refreshToken || (typeof value.refreshToken === 'string' && value.refreshToken.trim() === '')) {
      missingTokens.push('refreshToken');
    }
    if (!value.clientCode || (typeof value.clientCode === 'string' && value.clientCode.trim() === '')) {
      missingTokens.push('clientCode');
    }
    if (!value.feedToken || (typeof value.feedToken === 'string' && value.feedToken.trim() === '')) {
      missingTokens.push('feedToken');
    }
    
    // For Limit orders: tokens are optional even when target or stopLoss is provided
    // The system will create the watch entry, but price monitoring for target/stopLoss won't work without tokens
    // No validation error for Limit orders - tokens are optional
    
    // For Market orders: tokens are required if target or stopLoss is provided (for price monitoring)
    if (!isLimitOrder && (hasTarget || hasStopLoss) && missingTokens.length > 0) {
      const missingFields = [];
      if (hasTarget) missingFields.push('target');
      if (hasStopLoss) missingFields.push('stopLoss');
      const errorMessage = `authToken, refreshToken, clientCode, and feedToken are required when ${missingFields.join(' or ')} is provided. Missing tokens: ${missingTokens.join(', ')}`;
      return helpers.error('any.custom', { message: errorMessage });
    }
    
    return value;
  }),
};

