import { Router, Request, Response } from 'express';
import userRoutes from './userRoutes';
import authRoutes from './authRoutes';
import challengeRoutes from './challengeRoutes';
import { marketDataRoutes } from './marketDataRoutes';
import callbackRoutes from './callbackRoutes';
import { challengeParticipationRoutes } from './challengeParticipationRoutes';
import { tradeRoutes } from './tradeRoutes';
import { ordersRoutes } from './ordersRoutes';
import { withdrawalRoutes } from './withdrawalRoutes';
import { activityLogRoutes } from './activityLogRoutes';
import { adminRoutes } from './adminRoutes';
import { referralRoutes } from './referralRoutes';

const router = Router();

// Health check route
router.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

router.get('/open', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Market is open',
    timestamp: new Date().toISOString(),
  });
})

// API routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/challenges', challengeRoutes);
router.use('/challenge-participations', challengeParticipationRoutes);
router.use('/trades', tradeRoutes);
router.use('/orders', ordersRoutes);
router.use('/withdrawals', withdrawalRoutes);
router.use('/activity-logs', activityLogRoutes);
router.use('/market-data', marketDataRoutes);
router.use('/callback', callbackRoutes);
router.use('/admin', adminRoutes);
router.use('/referral', referralRoutes);

export default router;
