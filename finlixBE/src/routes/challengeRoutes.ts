import { Router } from 'express';
import { ChallengeController } from '../controllers';
import { authenticate, authorize, rateLimiter, validateBody, validateQuery, validateParams } from '../middleware';
import { challengeSchemas } from '../schemas';

const router = Router();

// Apply rate limiting to all challenge routes
router.use(rateLimiter);

// Public routes (no authentication required)
router.get('/', 
  validateQuery(challengeSchemas.queryParams),
  ChallengeController.getAllChallenges
);

router.get('/stats', 
  ChallengeController.getChallengeStats
);

router.get('/:id', 
  validateParams(challengeSchemas.challengeId),
  ChallengeController.getChallengeById
);

// Admin only routes (authentication and admin authorization required)
router.post('/', 
  authenticate,
  authorize('admin'),
  validateBody(challengeSchemas.create),
  ChallengeController.createChallenge
);

router.put('/:id', 
  authenticate,
  authorize('admin'),
  validateParams(challengeSchemas.challengeId),
  validateBody(challengeSchemas.update),
  ChallengeController.updateChallenge
);

router.put('/:id/status', 
  authenticate,
  authorize('admin'),
  validateParams(challengeSchemas.challengeId),
  validateBody(challengeSchemas.updateStatus),
  ChallengeController.updateChallengeStatus
);

router.delete('/:id', 
  authenticate,
  authorize('admin'),
  validateParams(challengeSchemas.challengeId),
  ChallengeController.deleteChallenge
);

router.delete('/:id/hard', 
  authenticate,
  authorize('admin'),
  validateParams(challengeSchemas.challengeId),
  ChallengeController.hardDeleteChallenge
);

router.patch('/bulk-update', 
  authenticate,
  authorize('admin'),
  validateBody(challengeSchemas.bulkUpdate),
  ChallengeController.bulkUpdateChallenges
);

export default router;
