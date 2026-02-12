import { Router } from 'express';
import { AuthController } from '../controllers';
import { authenticate, rateLimiter, validateBody } from '../middleware';
import { authSchemas } from '../schemas';
import { decryptLoginCredentials } from '../middleware/decryptLogin';

const router = Router();

// Apply rate limiting to all auth routes
router.use(rateLimiter);

// Public routes (no authentication required)
router.post('/register', 
  validateBody(authSchemas.register),
  AuthController.register
);

router.post('/login', 
  decryptLoginCredentials, // Decrypt BEFORE validation
  validateBody(authSchemas.login),
  AuthController.login
);

router.post('/refresh-token', 
  validateBody(authSchemas.refreshToken),
  AuthController.refreshToken
);

// Protected routes (authentication required)
router.get('/profile', 
  authenticate,
  AuthController.getProfile
);

router.put('/profile', 
  authenticate,
  validateBody(authSchemas.updateProfile),
  AuthController.updateProfile
);

router.put('/change-password', 
  authenticate,
  validateBody(authSchemas.changePassword),
  AuthController.changePassword
);

router.post('/logout', 
  authenticate,
  AuthController.logout
);

export default router;
