import Joi from 'joi';

const phonePattern = /^[\+]?[1-9][\d]{0,15}$/;

export const referralSchemas = {
  createSubReferral: Joi.object({
    firstName: Joi.string().min(2).max(50).trim().optional(),
    lastName: Joi.string().min(2).max(50).trim().optional(),
    email: Joi.string().email().lowercase().trim().required(),
    phoneNumber: Joi.string().pattern(phonePattern).trim().required(),
    userName: Joi.string().min(3).max(30).pattern(/^[a-zA-Z0-9_]+$/).trim().optional(),
    password: Joi.string().min(6).max(128).optional(),
    referralCode: Joi.string().trim().uppercase().min(3).max(30).optional(),
    referralCommission: Joi.number().min(0).max(100).optional(),
  }),
};
