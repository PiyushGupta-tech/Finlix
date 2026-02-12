import { Router } from 'express';
import { AdminController } from '../controllers/adminController';
import { AdminReferralController } from '../controllers/adminReferralController';
import { authenticate, authorize, validateBody, validateQuery, decryptPassword } from '../middleware';
import { adminSchemas } from '../schemas';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', AdminController.getDashboardData);
router.get('/users', AdminController.listAllUsers);
router.patch('/users/status', validateBody(adminSchemas.changeStatusForUser), AdminController.changeStatusForUser);
router.get('/users/details', validateQuery(adminSchemas.getUserDetails), AdminController.getUserDetails);
router.get('/users/phases', AdminController.getUsersInAllPhases);

router.get('/withdrawals/history', AdminController.getWithdrawalHistory);
router.post(
  '/withdrawals/decision',
  validateBody(adminSchemas.approveOrRejectWithdrawalRequest),
  AdminController.approveOrRejectWithdrawalRequest
);

router.get('/challenges/approvals', AdminController.getChallengeApprovalHistory);
router.post(
  '/challenges/decision',
  validateBody(adminSchemas.approveOrRejectChallengeBuyRequest),
  AdminController.approveOrRejectChallengeBuyRequest
);

router.get('/notifications', validateQuery(adminSchemas.getNotificationsQuery), AdminController.getNotifications);

router.patch(
  '/users/password',
  decryptPassword, // Decrypt password BEFORE validation
  validateBody(adminSchemas.changeUserPassword),
  AdminController.changeUserPassword
);

// Referral management
router.get('/referrals/summary', AdminReferralController.getAffiliateSummary);
router.post(
  '/referrals',
  validateBody(adminSchemas.createReferralUser),
  AdminReferralController.createReferral
);
router.get('/referrals', AdminReferralController.listReferrals);
router.patch(
  '/referrals/:id',
  validateBody(adminSchemas.updateReferralUser),
  AdminReferralController.updateReferral
);
router.get('/referrals/:id/stats', AdminReferralController.getReferralStats);

export const adminRoutes = router;

