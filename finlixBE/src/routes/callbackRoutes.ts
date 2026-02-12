import { Router } from 'express';
import { CallbackController } from '../controllers/callbackController';

const router = Router();

/**
 * @route   POST /api/v1/callback/generic
 * @desc    Generic OAuth callback endpoint
 * @access  Public
 */
router.post('/generic', CallbackController.genericCallback);

/**
 * @route   GET /api/v1/callback/generic
 * @desc    Generic OAuth callback endpoint (GET method)
 * @access  Public
 */
router.get('/generic', CallbackController.genericCallback);

/**
 * @route   POST /api/v1/callback/test
 * @desc    Test callback endpoint
 * @access  Public
 */
router.post('/test', CallbackController.testCallback);

/**
 * @route   GET /api/v1/callback/test
 * @desc    Test callback endpoint (GET method)
 * @access  Public
 */
router.get('/test', CallbackController.testCallback);

export default router;

