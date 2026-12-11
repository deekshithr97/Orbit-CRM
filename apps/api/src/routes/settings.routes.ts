import { Router } from 'express';
import * as settings from '../controllers/settings.controller.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validate } from '../middleware/validate.js';
import { profileSchema, settingsSchema } from '../validators/user.js';

const router = Router();

router.get('/', asyncHandler(settings.get));
router.patch('/', validate(settingsSchema), asyncHandler(settings.update));
router.patch('/profile', validate(profileSchema), asyncHandler(settings.profile));

export default router;
