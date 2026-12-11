import { Router } from 'express';
import * as users from '../controllers/user.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema, updateUserSchema, userQuerySchema } from '../validators/user.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.get('/', validate(userQuerySchema, 'query'), asyncHandler(users.list));
router.get('/options', asyncHandler(users.options));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(users.get));
router.get('/:id/performance', validate(idParamSchema, 'params'), asyncHandler(users.performance));
router.post('/', validate(createUserSchema), asyncHandler(users.create));
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateUserSchema), asyncHandler(users.update));
router.post('/:id/deactivate', validate(idParamSchema, 'params'), asyncHandler(users.deactivate));

export default router;
