import Joi from 'joi';

const userNameSchema = Joi.string().min(3).max(50).trim();
const objectIdSchema = Joi.string().hex().length(24);

const changeStatusForUser = Joi.object({
  userName: userNameSchema.required(),
  Name: Joi.string().optional(),
});

const getUserDetails = Joi.object({
  userName: userNameSchema.optional(),
  userID: objectIdSchema.optional(),
}).or('userName', 'userID');

const approveOrRejectWithdrawalRequest = Joi.object({
  userName: userNameSchema.required(),
  Approved: Joi.boolean().required(),
  Reasoning: Joi.string().allow('', null).optional(),
  uuid: objectIdSchema.required(),
});

const approveOrRejectChallengeBuyRequest = Joi.object({
  Approved: Joi.boolean().required(),
  Reasoning: Joi.string().allow('', null).optional(),
  uuid: objectIdSchema.required(),
});

const getNotificationsQuery = Joi.object({
  limit: Joi.number().integer().min(1).max(200).optional(),
});

const changeUserPassword = Joi.object({
  userName: userNameSchema.optional(),
  userID: objectIdSchema.optional(),
  newPassword: Joi.string().min(6).max(128).required(),
}).or('userName', 'userID');

const createReferralUser = Joi.object({
  firstName: Joi.string().min(2).max(50).trim().required(),
  lastName: Joi.string().min(2).max(50).trim().required(),
  email: Joi.string().email().lowercase().trim().required(),
  userName: Joi.string().min(3).max(30).pattern(/^[a-zA-Z0-9_]+$/).trim().required(),
  password: Joi.string().min(6).max(128).required(),
  dob: Joi.date().optional(),
  referralCode: Joi.string().trim().uppercase().min(3).max(30).optional(),
  referralCommission: Joi.number().min(0).max(100).optional(),
});

const updateReferralUser = Joi.object({
  referralIsActive: Joi.boolean().optional(),
  referralCommission: Joi.number().min(0).max(100).optional(),
}).min(1);

export const adminSchemas = {
  changeStatusForUser,
  getUserDetails,
  approveOrRejectWithdrawalRequest,
  approveOrRejectChallengeBuyRequest,
  getNotificationsQuery,
  changeUserPassword,
  createReferralUser,
  updateReferralUser,
};

