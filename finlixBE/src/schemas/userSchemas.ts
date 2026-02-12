import Joi from 'joi';

// Common validation patterns
const emailPattern = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
const phonePattern = /^[\+]?[1-9][\d]{0,15}$/;

// User operation schemas
export const userSchemas = {
  // Create user (admin only)
  createUser: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .trim()
      .required()
      .messages({
        'string.min': 'Name must be at least 2 characters long',
        'string.max': 'Name cannot exceed 50 characters',
        'any.required': 'Name is required',
      }),

    email: Joi.string()
      .email()
      .pattern(emailPattern)
      .lowercase()
      .trim()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'string.pattern.base': 'Please provide a valid email address',
        'any.required': 'Email is required',
      }),

    phoneNumber: Joi.string()
      .pattern(phonePattern)
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.pattern.base': 'Please provide a valid phone number (e.g., +1234567890)',
      }),

    password: Joi.string()
      .min(6)
      .max(128)
      .required()
      .messages({
        'string.min': 'Password must be at least 6 characters long',
        'string.max': 'Password must be less than 128 characters',
        'any.required': 'Password is required',
      }),

    role: Joi.string()
      .valid('user', 'admin')
      .default('user')
      .messages({
        'any.only': 'Role must be either "user" or "admin"',
      }),
  }),

  // Update user
  updateUser: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .trim()
      .optional()
      .messages({
        'string.min': 'Name must be at least 2 characters long',
        'string.max': 'Name cannot exceed 50 characters',
      }),

    email: Joi.string()
      .email()
      .pattern(emailPattern)
      .lowercase()
      .trim()
      .optional()
      .messages({
        'string.email': 'Please provide a valid email address',
        'string.pattern.base': 'Please provide a valid email address',
      }),

    phoneNumber: Joi.string()
      .pattern(phonePattern)
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.pattern.base': 'Please provide a valid phone number (e.g., +1234567890)',
      }),

    role: Joi.string()
      .valid('user', 'admin')
      .optional()
      .messages({
        'any.only': 'Role must be either "user" or "admin"',
      }),

    isActive: Joi.boolean()
      .optional()
      .messages({
        'boolean.base': 'isActive must be a boolean value',
      }),
  }).min(1).messages({
    'object.min': 'At least one field must be provided for update',
  }),

  // Query parameters for pagination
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
      .valid('name', 'email', 'role', 'createdAt', 'updatedAt')
      .default('createdAt')
      .messages({
        'any.only': 'Sort field must be one of: name, email, role, createdAt, updatedAt',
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

    role: Joi.string()
      .valid('user', 'admin')
      .optional()
      .messages({
        'any.only': 'Role filter must be either "user" or "admin"',
      }),

    isActive: Joi.boolean()
      .optional()
      .messages({
        'boolean.base': 'isActive filter must be a boolean value',
      }),
  }),

  // User ID parameter
  userId: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid user ID format',
        'any.required': 'User ID is required',
      }),
  }),
};
