import Joi from 'joi';

// Market data validation schemas
export const marketDataSchemas = {
  // Get market data query parameters
  getMarketData: Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .messages({
        'number.base': 'Page must be a number',
        'number.integer': 'Page must be an integer',
        'number.min': 'Page must be at least 1',
      }),

    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.base': 'Limit must be a number',
        'number.integer': 'Limit must be an integer',
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100',
      }),

    sort: Joi.string()
      .valid('symbol', 'name', 'currentPrice', 'changePercent', 'volume', 'lastUpdated')
      .default('lastUpdated')
      .messages({
        'any.only': 'Sort field must be one of: symbol, name, currentPrice, changePercent, volume, lastUpdated',
      }),

    order: Joi.string()
      .valid('asc', 'desc')
      .default('desc')
      .messages({
        'any.only': 'Order must be either "asc" or "desc"',
      }),

    search: Joi.string()
      .min(1)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Search term must be at least 1 character',
        'string.max': 'Search term cannot exceed 100 characters',
      }),

    exchange: Joi.string()
      .valid('NSE', 'BSE', 'NSE_FO', 'BSE_FO', 'MCX', 'CDS')
      .optional()
      .messages({
        'any.only': 'Exchange must be one of: NSE, BSE, NSE_FO, BSE_FO, MCX, CDS',
      }),

    isActive: Joi.boolean()
      .optional()
      .messages({
        'boolean.base': 'isActive must be a boolean value',
      }),

    sector: Joi.string()
      .min(1)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Sector must be at least 1 character',
        'string.max': 'Sector cannot exceed 100 characters',
      }),

    industry: Joi.string()
      .min(1)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Industry must be at least 1 character',
        'string.max': 'Industry cannot exceed 100 characters',
      }),

    minPrice: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum price cannot be negative',
      }),

    maxPrice: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum price cannot be negative',
      }),

    minVolume: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum volume cannot be negative',
      }),

    maxVolume: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum volume cannot be negative',
      }),
  }),

  // Symbol parameter
  symbol: Joi.object({
    symbol: Joi.string()
      .min(1)
      .required()
      .messages({
        'string.min': 'Symbol must be at least 1 character',
        'any.required': 'Symbol is required',
      }),

    exchange: Joi.string()
      .valid('NSE', 'BSE', 'NSE_FO', 'BSE_FO', 'MCX', 'CDS')
      .default('NSE')
      .messages({
        'any.only': 'Exchange must be one of: NSE, BSE, NSE_FO, BSE_FO, MCX, CDS',
      }),
  }),

  // Search symbols query
  searchSymbols: Joi.object({
    q: Joi.string()
      .min(1)
      .max(100)
      .required()
      .messages({
        'string.min': 'Search query must be at least 1 character',
        'string.max': 'Search query cannot exceed 100 characters',
        'any.required': 'Search query is required',
      }),
  }),

  // Historical data query
  historicalData: Joi.object({
    interval: Joi.string()
      .valid('ONE_MINUTE', 'THREE_MINUTE', 'FIVE_MINUTE', 'FIFTEEN_MINUTE', 'THIRTY_MINUTE', 'ONE_HOUR', 'ONE_DAY')
      .default('ONE_MINUTE')
      .messages({
        'any.only': 'Interval must be one of: ONE_MINUTE, THREE_MINUTE, FIVE_MINUTE, FIFTEEN_MINUTE, THIRTY_MINUTE, ONE_HOUR, ONE_DAY',
      }),

    fromDate: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required()
      .messages({
        'string.pattern.base': 'fromDate must be in YYYY-MM-DD format',
        'any.required': 'fromDate is required',
      }),

    toDate: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required()
      .messages({
        'string.pattern.base': 'toDate must be in YYYY-MM-DD format',
        'any.required': 'toDate is required',
      }),
  }),

  // Bulk update request
  bulkUpdate: Joi.object({
    symbols: Joi.array()
      .items(
        Joi.object({
          symbol: Joi.string()
            .min(1)
            .required()
            .messages({
              'string.min': 'Symbol must be at least 1 character',
              'any.required': 'Symbol is required',
            }),
          exchange: Joi.string()
            .valid('NSE', 'BSE', 'NSE_FO', 'BSE_FO', 'MCX', 'CDS')
            .default('NSE')
            .messages({
              'any.only': 'Exchange must be one of: NSE, BSE, NSE_FO, BSE_FO, MCX, CDS',
            }),
        })
      )
      .min(1)
      .max(50)
      .required()
      .messages({
        'array.min': 'At least one symbol is required',
        'array.max': 'Cannot update more than 50 symbols at once',
        'any.required': 'Symbols array is required',
      }),
  }),

  // Limit query parameter
  limit: Joi.object({
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.base': 'Limit must be a number',
        'number.integer': 'Limit must be an integer',
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit cannot exceed 100',
      }),
  }),
};
