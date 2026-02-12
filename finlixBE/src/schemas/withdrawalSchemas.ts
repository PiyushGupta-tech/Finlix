import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

const bankDetailsSchema = Joi.object({
  accountNumber: Joi.string().trim().pattern(/^[0-9]{9,18}$/).required(),
  ifscCode: Joi.string().trim().uppercase().pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/).required(),
  accountHolderName: Joi.string().trim().min(2).max(100).required(),
  bankName: Joi.string().trim().max(100).optional().allow(null, ''),
});

export const withdrawalSchemas = {
  request: Joi.object({
    challengeParticipationId: objectId.required(),
    amount: Joi.number().positive().max(100000000).required(),
    bankDetails: bankDetailsSchema.required(),
    notes: Joi.string().trim().max(500).optional().allow(null, ''),
  }),
  params: Joi.object({
    id: objectId.required(),
  }),
  approve: Joi.object({
    transactionId: Joi.string().trim().max(100).optional().allow(null, ''),
    notes: Joi.string().trim().max(500).optional().allow(null, ''),
  }),
  complete: Joi.object({
    transactionId: Joi.string().trim().max(100).optional().allow(null, ''),
    notes: Joi.string().trim().max(500).optional().allow(null, ''),
  }),
  reject: Joi.object({
    reason: Joi.string().trim().max(500).required(),
  }),
};


