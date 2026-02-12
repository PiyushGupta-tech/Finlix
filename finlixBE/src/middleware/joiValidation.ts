import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AppError } from './errorHandler';

/**
 * Generic Joi validation middleware
 * @param schema - Joi schema to validate against
 * @param source - Source of data to validate ('body', 'query', 'params')
 */
export const validate = (schema: Joi.ObjectSchema, source: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const data = req[source];
    
    const { error, value } = schema.validate(data, {
      abortEarly: false, // Get all validation errors
      stripUnknown: true, // Remove unknown fields
      convert: true, // Convert types when possible
    });

    if (error) {
      const errorMessages = error.details.map(detail => detail.message);
      throw new AppError(`Validation failed: ${errorMessages.join(', ')}`, 400);
    }

    // Replace the original data with validated and sanitized data
    req[source] = value;
    next();
  };
};

/**
 * Validate request body
 */
export const validateBody = (schema: Joi.ObjectSchema) => validate(schema, 'body');

/**
 * Validate query parameters
 */
export const validateQuery = (schema: Joi.ObjectSchema) => validate(schema, 'query');

/**
 * Validate route parameters
 */
export const validateParams = (schema: Joi.ObjectSchema) => validate(schema, 'params');

/**
 * Validate multiple sources at once
 */
export const validateMultiple = (validations: {
  body?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: string[] = [];

    // Validate body
    if (validations.body) {
      const { error, value } = validations.body.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
      });
      
      if (error) {
        errors.push(...error.details.map(detail => `Body: ${detail.message}`));
      } else {
        req.body = value;
      }
    }

    // Validate query
    if (validations.query) {
      const { error, value } = validations.query.validate(req.query, {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
      });
      
      if (error) {
        errors.push(...error.details.map(detail => `Query: ${detail.message}`));
      } else {
        req.query = value;
      }
    }

    // Validate params
    if (validations.params) {
      const { error, value } = validations.params.validate(req.params, {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
      });
      
      if (error) {
        errors.push(...error.details.map(detail => `Params: ${detail.message}`));
      } else {
        req.params = value;
      }
    }

    if (errors.length > 0) {
      throw new AppError(`Validation failed: ${errors.join(', ')}`, 400);
    }

    next();
  };
};

/**
 * Custom validation for MongoDB ObjectId
 */
export const validateObjectId = (field: string) => {
  return Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': `${field} must be a valid MongoDB ObjectId`,
      'any.required': `${field} is required`,
    });
};

/**
 * Custom validation for pagination
 */
export const validatePagination = () => {
  return Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sort: Joi.string().default('createdAt'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  });
};

/**
 * Custom validation for search
 */
export const validateSearch = () => {
  return Joi.object({
    search: Joi.string().min(1).max(100).optional(),
    ...validatePagination().describe().keys,
  });
};
