import { Router } from 'express';
import { ReferralController } from '../controllers/referralController';
import { authenticate, authorize, validateBody } from '../middleware';
import { referralSchemas } from '../schemas';

const router = Router();

// Public: validate referral code (for signup form)
router.get('/validate/:code', ReferralController.validateCode);

// Protected: referral role only
router.use(authenticate, authorize('referral'));

router.get('/dashboard', ReferralController.getDashboard);
router.get('/code', ReferralController.getMyCode);
router.post('/referrals', validateBody(referralSchemas.createSubReferral), ReferralController.createSubReferral);
router.get('/referrals', ReferralController.getSubReferrals);
router.get('/users', ReferralController.getReferredUsers);
router.get('/users/:userId', ReferralController.getReferredUserDetail);
router.get('/subscriptions', ReferralController.getSubscriptions);
router.get('/earnings', ReferralController.getEarnings);

export const referralRoutes = router;
