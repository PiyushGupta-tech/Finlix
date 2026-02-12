import Joi from 'joi';

// Common validation patterns
const emailPattern = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{6,}$/;
const phonePattern = /^[\+]?[1-9][\d]{0,15}$/;
const userNamePattern = /^[a-zA-Z0-9_]+$/;

// Base schemas for reuse
const baseUserSchema = {
  firstName: Joi.string()
    .min(2)
    .max(50)
    .trim()
    .required()
    .messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name cannot exceed 50 characters',
      'any.required': 'First name is required',
    }),

  lastName: Joi.string()
    .min(2)
    .max(50)
    .trim()
    .required()
    .messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name cannot exceed 50 characters',
      'any.required': 'Last name is required',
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

  dob: Joi.date()
    .max('now')
    .required()
    .messages({
      'date.max': 'Date of birth cannot be in the future',
      'any.required': 'Date of birth is required',
    }),

  userName: Joi.string()
    .min(3)
    .max(30)
    .pattern(userNamePattern)
    .trim()
    .required()
    .messages({
      'string.min': 'Username must be at least 3 characters long',
      'string.max': 'Username cannot exceed 30 characters',
      'string.pattern.base': 'Username can only contain letters, numbers, and underscores',
      'any.required': 'Username is required',
    }),

  password: Joi.string()
    .min(6)
    .max(128)
    .pattern(passwordPattern)
    .required()
    .messages({
      'string.min': 'Password must be at least 6 characters long',
      'string.max': 'Password must be less than 128 characters',
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character',
      'any.required': 'Password is required',
    }),

  role: Joi.string()
    .valid('user', 'admin', 'referral')
    .default('user')
    .optional()
    .messages({
      'any.only': 'Role must be either "user", "admin", or "referral"',
    }),
};

// Authentication schemas
export const authSchemas = {
  // User registration
  register: Joi.object({
    firstName: baseUserSchema.firstName,
    lastName: baseUserSchema.lastName,
    email: baseUserSchema.email,
    phoneNumber: baseUserSchema.phoneNumber,
    dob: baseUserSchema.dob,
    userName: baseUserSchema.userName,
    password: baseUserSchema.password,
    role: baseUserSchema.role,
    termsAccepted: Joi.boolean()
      .valid(true)
      .required()
      .messages({
        'any.only': 'You must accept the Terms & Conditions to proceed',
        'any.required': 'Terms & Conditions acceptance is required',
      }),
    referralCode: Joi.string()
      .trim()
      .uppercase()
      .min(3)
      .max(30)
      .optional()
      .allow('')
      .messages({
        'string.min': 'Referral code must be at least 3 characters',
        'string.max': 'Referral code cannot exceed 30 characters',
      }),
  }),

  // User login
  login: Joi.object({
    email: baseUserSchema.email,
    password: Joi.string()
      .min(1)
      .required()
      .messages({
        'string.min': 'Password is required',
        'any.required': 'Password is required',
      }),
  }),

  // Update profile
  updateProfile: Joi.object({
    firstName: baseUserSchema.firstName.optional(),
    lastName: baseUserSchema.lastName.optional(),
    email: baseUserSchema.email.optional(),
    phoneNumber: baseUserSchema.phoneNumber.optional(),
    dob: baseUserSchema.dob.optional(),
    userName: baseUserSchema.userName.optional(),
    bankDetails: Joi.object({
      accountNumber: Joi.alternatives().try(
        Joi.number()
          .integer()
          .positive()
          .messages({
            'number.base': 'Account number must be a number',
          }),
        Joi.string()
          .trim()
          .messages({
            'string.base': 'Account number must be a string',
          }),
      ).optional(),
      accountHolderName: Joi.string()
        .min(2)
        .max(100)
        .trim()
        .optional()
        .allow('')
        .messages({
          'string.min': 'Account holder name must be at least 2 characters',
          'string.max': 'Account holder name cannot exceed 100 characters',
        }),
      ifscCode: Joi.string()
        .trim()
        .uppercase()
        .optional()
        .allow(''),
      bankName: Joi.string()
        .max(100)
        .trim()
        .optional()
        .allow('')
        .messages({
          'string.max': 'Bank name cannot exceed 100 characters',
        }),
    }).optional(),
    // Banking information
    upiInfo: Joi.string()
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.base': 'UPI info must be a string',
      }),
    accountNumber: Joi.string()
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.base': 'Account number must be a string',
      }),
    accountHolderName: Joi.string()
      .min(2)
      .max(100)
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.min': 'Account holder name must be at least 2 characters',
        'string.max': 'Account holder name cannot exceed 100 characters',
      }),
    ifscCode: Joi.string()
      .trim()
      .uppercase()
      .optional()
      .allow(''),
    bankName: Joi.string()
      .max(100)
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.max': 'Bank name cannot exceed 100 characters',
      }),
    // AngelOne credentials
    smartAPIKey: Joi.string()
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.base': 'Smart API Key must be a string',
      }),
    angelOneClientID: Joi.string()
      .trim()
      .optional()
      .allow('')
      .messages({
        'string.base': 'AngelOne Client ID must be a string',
      }),
  }).min(1).messages({
    'object.min': 'At least one field must be provided for update',
  }),

  // Change password
  changePassword: Joi.object({
    currentPassword: Joi.string()
      .min(1)
      .required()
      .messages({
        'string.min': 'Current password is required',
        'any.required': 'Current password is required',
      }),
    newPassword: baseUserSchema.password,
  }),

  // Refresh token
  refreshToken: Joi.object({
    refreshToken: Joi.string()
      .required()
      .messages({
        'any.required': 'Refresh token is required',
      }),
  }),
};
