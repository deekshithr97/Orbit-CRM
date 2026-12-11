import { Router } from 'express';
import * as dashboard from '../controllers/dashboard.controller.js';
import { asyncHandler } from '../utils/async-handler.js';

const router = Router();

router.get('/', asyncHandler(dashboard.dashboard));

export default router;
