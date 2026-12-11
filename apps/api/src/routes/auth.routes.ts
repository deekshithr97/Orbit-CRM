import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { loginRateLimiter } from '../middleware/rate-limit.js';
import { profileSchema } from '../validators/user.js';

const router = Router();

router.get('/csrf', auth.csrfToken);
router.post('/login', loginRateLimiter, validate(auth.loginSchema), asyncHandler(auth.login));
router.post('/logout', requireAuth, asyncHandler(auth.logout));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.patch('/me', requireAuth, validate(profileSchema), asyncHandler(auth.updateProfile));
router.post('/me/password', requireAuth, validate(auth.passwordSchema), asyncHandler(auth.changePassword));

export default router;
