import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

export const challengeParticipationSchemas = {
  purchase: Joi.object({
    challengeId: objectId.optional(),
    transactionId: Joi.string().trim().min(3).max(100).required(),
    paymentReference: Joi.string().trim().max(100).optional().allow(null, ''),
    amount: Joi.number().positive().optional(),
    notes: Joi.string().trim().max(500).optional().allow(null, ''),
  }),
  params: Joi.object({
    id: objectId.required(),
  }),
  adminNotes: Joi.object({
    notes: Joi.string().trim().max(500).optional().allow(null, ''),
  }),
  rejection: Joi.object({
    reason: Joi.string().trim().max(500).required(),
  }),
  myChallengesQuery: Joi.object({
    status: Joi.string().valid('active', 'inactive', 'all').optional(),
  }),
  holdingsQuery: Joi.object({
    challengeParticipationId: objectId.optional(),
  }),
  holdingsByChallengeParams: Joi.object({
    challengeId: objectId.required(),
  }),
  stocksToWatch: Joi.object({
    userId: objectId.required(),
    challengeParticipationId: objectId.required(),
  }),
};


