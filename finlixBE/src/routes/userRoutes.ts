import { Router } from 'express';
import { UserController } from '../controllers';
import { rateLimiter, validateBody, validateQuery, validateParams } from '../middleware';
import { userSchemas } from '../schemas';

const router = Router();

// Apply rate limiting to all user routes
router.use(rateLimiter);

// User routes
router.get('/', 
  validateQuery(userSchemas.queryParams),
  UserController.getAllUsers
);

router.get('/:id', 
  validateParams(userSchemas.userId),
  UserController.getUserById
);

router.post('/', 
  validateBody(userSchemas.createUser),
  UserController.createUser
);

router.put('/:id', 
  validateParams(userSchemas.userId),
  validateBody(userSchemas.updateUser),
  UserController.updateUser
);

router.delete('/:id', 
  validateParams(userSchemas.userId),
  UserController.deleteUser
);

export default router;
