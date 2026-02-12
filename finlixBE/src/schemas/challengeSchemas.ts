import Joi from 'joi';

// Common validation patterns
const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
const percentagePattern = /^(0(\.\d{1,2})?|1(\.0{1,2})?)$/; // 0.00 to 1.00

// Base challenge schema for reuse
const baseChallengeSchema = {
  name: Joi.string()
    .min(3)
    .max(100)
    .trim()
    .required()
    .messages({
      'string.min': 'Challenge name must be at least 3 characters long',
      'string.max': 'Challenge name cannot exceed 100 characters',
      'any.required': 'Challenge name is required',
    }),

  description: Joi.string()
    .min(10)
    .max(500)
    .trim()
    .required()
    .messages({
      'string.min': 'Description must be at least 10 characters long',
      'string.max': 'Description cannot exceed 500 characters',
      'any.required': 'Description is required',
    }),

  accountSize: Joi.number()
    .min(1000)
    .max(10000000)
    .required()
    .messages({
      'number.min': 'Account size must be at least ₹1,000',
      'number.max': 'Account size cannot exceed ₹1,00,00,000',
      'any.required': 'Account size is required',
    }),

  phase1Target: Joi.number()
    .min(1)
    .max(100)
    .required()
    .messages({
      'number.min': 'Phase 1 target must be at least 1%',
      'number.max': 'Phase 1 target cannot exceed 100%',
      'any.required': 'Phase 1 target is required',
    }),

  phase2Target: Joi.number()
    .min(1)
    .max(100)
    .required()
    .messages({
      'number.min': 'Phase 2 target must be at least 1%',
      'number.max': 'Phase 2 target cannot exceed 100%',
      'any.required': 'Phase 2 target is required',
    }),

  dailyDrawdown: Joi.number()
    .min(1)
    .max(50)
    .required()
    .messages({
      'number.min': 'Daily drawdown limit must be at least 1%',
      'number.max': 'Daily drawdown limit cannot exceed 50%',
      'any.required': 'Daily drawdown limit is required',
    }),

  maxDrawdown: Joi.number()
    .min(1)
    .max(50)
    .required()
    .messages({
      'number.min': 'Max drawdown limit must be at least 1%',
      'number.max': 'Max drawdown limit cannot exceed 50%',
      'any.required': 'Max drawdown limit is required',
    }),

  timeLimit: Joi.number()
    .min(1)
    .max(365)
    .optional()
    .allow(null)
    .messages({
      'number.min': 'Time limit must be at least 1 day',
      'number.max': 'Time limit cannot exceed 365 days',
    }),

  challengeCost: Joi.number()
    .min(100)
    .max(100000)
    .required()
    .messages({
      'number.min': 'Challenge cost must be at least ₹100',
      'number.max': 'Challenge cost cannot exceed ₹1,00,000',
      'any.required': 'Challenge cost is required',
    }),

  maxParticipants: Joi.number()
    .min(1)
    .max(10000)
    .optional()
    .messages({
      'number.min': 'Max participants must be at least 1',
      'number.max': 'Max participants cannot exceed 10,000',
    }),

  tradingHours: Joi.object({
    start: Joi.string()
      .pattern(timePattern)
      .required()
      .messages({
        'string.pattern.base': 'Trading start time must be in HH:MM format',
        'any.required': 'Trading start time is required',
      }),
    end: Joi.string()
      .pattern(timePattern)
      .required()
      .messages({
        'string.pattern.base': 'Trading end time must be in HH:MM format',
        'any.required': 'Trading end time is required',
      }),
    timezone: Joi.string()
      .valid('Asia/Kolkata', 'UTC')
      .default('Asia/Kolkata')
      .messages({
        'any.only': 'Timezone must be either Asia/Kolkata or UTC',
      }),
  })
    .optional()
    .default({
      start: '09:15',
      end: '15:30',
      timezone: 'Asia/Kolkata',
    }),
};

// Challenge operation schemas
export const challengeSchemas = {
  // Create challenge
  create: Joi.object({
    ...baseChallengeSchema,
  }),

  // Update challenge
  update: Joi.object({
    name: baseChallengeSchema.name.optional(),
    description: baseChallengeSchema.description.optional(),
    accountSize: baseChallengeSchema.accountSize.optional(),
    phase1Target: baseChallengeSchema.phase1Target.optional(),
    phase2Target: baseChallengeSchema.phase2Target.optional(),
    dailyDrawdown: baseChallengeSchema.dailyDrawdown.optional(),
    maxDrawdown: baseChallengeSchema.maxDrawdown.optional(),
    timeLimit: baseChallengeSchema.timeLimit.optional(),
    challengeCost: baseChallengeSchema.challengeCost.optional(),
    maxParticipants: baseChallengeSchema.maxParticipants.optional(),
    tradingHours: baseChallengeSchema.tradingHours.optional(),
    isActive: Joi.boolean().optional(),
  }).min(1).messages({
    'object.min': 'At least one field must be provided for update',
  }),

  // Challenge ID parameter
  challengeId: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid challenge ID format',
        'any.required': 'Challenge ID is required',
      }),
  }),

  // Query parameters for pagination and filtering
  queryParams: Joi.object({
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
      .valid('name', 'accountSize', 'challengeCost', 'createdAt', 'updatedAt')
      .default('createdAt')
      .messages({
        'any.only': 'Sort field must be one of: name, accountSize, challengeCost, createdAt, updatedAt',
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

    isActive: Joi.boolean()
      .optional()
      .messages({
        'boolean.base': 'isActive filter must be a boolean value',
      }),

    minAccountSize: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum account size cannot be negative',
      }),

    maxAccountSize: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum account size cannot be negative',
      }),

    minCost: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum cost cannot be negative',
      }),

    maxCost: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum cost cannot be negative',
      }),
  }),

  // Bulk operations
  bulkUpdate: Joi.object({
    challengeIds: Joi.array()
      .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
      .min(1)
      .max(100)
      .required()
      .messages({
        'array.min': 'At least one challenge ID is required',
        'array.max': 'Cannot update more than 100 challenges at once',
        'any.required': 'Challenge IDs are required',
      }),
    updateData: Joi.object({
      isActive: Joi.boolean().optional(),
    }).min(1).messages({
      'object.min': 'At least one update field is required',
    }),
  }),

  // Challenge status update
  updateStatus: Joi.object({
    isActive: Joi.boolean()
      .required()
      .messages({
        'any.required': 'Status is required',
      }),
  }),
};
