import { Router } from 'express';
import { ChallengeParticipationController, ChallengeAnalyticsController } from '../controllers';
import { authenticate, authorize, validateBody, validateParams, validateQuery } from '../middleware';
import { challengeParticipationSchemas } from '../schemas';

const router = Router();

router.post(
  '/purchase',
  authenticate,
  validateBody(challengeParticipationSchemas.purchase),
  ChallengeParticipationController.requestPurchase
);

router.get(
  '/pending',
  authenticate,
  authorize('admin'),
  ChallengeParticipationController.getPendingPurchases
);

router.get(
  '/my',
  authenticate,
  validateQuery(challengeParticipationSchemas.myChallengesQuery),
  ChallengeAnalyticsController.getMyChallenges
);

router.get(
  '/my/holdings',
  authenticate,
  validateQuery(challengeParticipationSchemas.holdingsQuery),
  ChallengeAnalyticsController.getMyHoldings
);

router.get(
  '/my/holdings/:challengeId',
  authenticate,
  validateParams(challengeParticipationSchemas.holdingsByChallengeParams),
  ChallengeAnalyticsController.getMyHoldingsByChallenge
);

router.post(
  '/my/stocks-to-watch',
  authenticate,
  validateBody(challengeParticipationSchemas.stocksToWatch),
  ChallengeParticipationController.getMyStocksToWatch
);

router.patch(
  '/:id/approve',
  authenticate,
  authorize('admin'),
  validateParams(challengeParticipationSchemas.params),
  validateBody(challengeParticipationSchemas.adminNotes),
  ChallengeParticipationController.approvePurchase
);

router.patch(
  '/:id/reject',
  authenticate,
  authorize('admin'),
  validateParams(challengeParticipationSchemas.params),
  validateBody(challengeParticipationSchemas.rejection),
  ChallengeParticipationController.rejectPurchase
);

export { router as challengeParticipationRoutes };


